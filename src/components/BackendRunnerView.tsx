import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  BootTargetSpec,
  HostInfo,
  RecoveryBuild,
  RunnerJob,
} from '../types';
import { formatBytes } from '../data/builds';

interface BackendRunnerViewProps {
  selectedBuild: RecoveryBuild;
  selectedTarget: BootTargetSpec;
  onBackToBuilder: () => void;
  onJobBuildReceived: (build: RecoveryBuild) => void;
  onNotify: (text: string, kind?: 'info' | 'success' | 'warning') => void;
}

export function BackendRunnerView({
  selectedBuild,
  selectedTarget,
  onBackToBuilder,
  onJobBuildReceived,
  onNotify,
}: BackendRunnerViewProps) {
  const [hostInfo, setHostInfo] = useState<HostInfo | null>(null);
  const [hostLoading, setHostLoading] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);

  const [job, setJob] = useState<RunnerJob | null>(null);
  const [jobStarting, setJobStarting] = useState(false);
  const pollTimerRef = useRef<number | null>(null);

  const fetchHostInfo = useCallback(async () => {
    setHostLoading(true);
    setHostError(null);
    try {
      const res = await fetch('/api/host-info');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as HostInfo;
      setHostInfo(data);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : 'Unable to reach backend host diagnostics.');
    } finally {
      setHostLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHostInfo();
    return () => {
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, [fetchHostInfo]);

  const pollJob = useCallback(
    async (jobId: string) => {
      try {
        const res = await fetch(`/api/runner/jobs/${jobId}`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as RunnerJob;
        setJob(data);

        if (data.status === 'running') {
          pollTimerRef.current = window.setTimeout(() => {
            void pollJob(jobId);
          }, 600);
        } else if (data.status === 'completed') {
          if (data.build) {
            onJobBuildReceived(data.build);
          }
          onNotify('Backend pull and verification completed', 'success');
        } else if (data.status === 'failed') {
          onNotify(data.error ?? 'Backend job failed', 'warning');
        }
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Failed polling runner job', 'warning');
      }
    },
    [onJobBuildReceived, onNotify]
  );

  const startRunnerJob = async () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
    }
    setJobStarting(true);
    try {
      const res = await fetch('/api/runner/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: selectedBuild.channel,
          targetId: selectedTarget.id,
        }),
      });
      if (!res.ok) {
        throw new Error(`Backend returned HTTP ${res.status}`);
      }
      const initialJob = (await res.json()) as RunnerJob;
      setJob(initialJob);
      onNotify(`Started backend job ${initialJob.id}`, 'info');
      pollTimerRef.current = window.setTimeout(() => {
        void pollJob(initialJob.id);
      }, 350);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to start backend job', 'warning');
    } finally {
      setJobStarting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Pure solid orange banner */}
      <div className="rounded-2xl bg-[#c2410c] dark:bg-[#9a3412] border-2 border-[#7c2d12] dark:border-[#fdba74] p-6 sm:p-8 text-white">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffedd5] mb-2">
              <Server className="w-4 h-4" />
              <span>Live Server Machine · Real HTTP Verification</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Backend Runner</h1>
            <p className="mt-2 text-sm sm:text-base text-[#ffedd5] max-w-2xl leading-relaxed">
              This app runs on a real Node.js backend machine that pulls Google&apos;s live recovery feed without CORS limits, verifies the exact <span className="font-mono">.bin.zip</span> exists on Google&apos;s CDN, inspects the real inner <span className="font-mono">.bin</span> entry inside the archive, and exports verified setup scripts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToBuilder}
              className="btn-orange-secondary"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Builder</span>
            </button>
            <button
              type="button"
              onClick={() => void startRunnerJob()}
              disabled={jobStarting || job?.status === 'running'}
              className="btn-orange-hero"
            >
              <Play className="w-4 h-4" />
              <span>
                {job?.status === 'running' ? 'Running Job...' : 'Run Backend Pull & Verify'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Job Execution Console */}
      <div className="rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] overflow-hidden">
        <div className="p-4 sm:p-5 bg-[#ffedd5] dark:bg-[#24150c] border-b border-[#fdba74] dark:border-[#4d2c19] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1c0f07] dark:text-[#fff7ed] inline-flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#c2410c] dark:text-[#fb923c]" />
              <span>Execution Console</span>
            </h2>
            <p className="text-xs text-[#5c341d] dark:text-[#fdba74] mt-0.5">
              Target build: {selectedBuild.channelLabel} · Output format: {selectedTarget.shortTitle} ({selectedTarget.outputExtension})
            </p>
          </div>
          {job && (
            <span className="text-xs font-mono font-bold text-[#9a3412] dark:text-[#ffedd5]">
              Job {job.id} · {job.status.toUpperCase()}
            </span>
          )}
        </div>

        <div className="bg-[#120b07] text-[#ffedd5] p-4 sm:p-5 font-mono text-xs min-h-[200px] max-h-[340px] overflow-auto code-scroll space-y-2">
          {!job ? (
            <p className="text-[#d6a27e]">
              Click &quot;Run Backend Pull &amp; Verify&quot; above to pull the latest official cloudready_recovery2.json on the backend machine, verify the .bin.zip responds HTTP 200 OK on Google&apos;s servers, inspect the inner .bin entry via HTTP Range, and build verified script artifacts.
            </p>
          ) : (
            job.logs.map((entry, idx) => (
              <div key={`${entry.timestamp}-${idx}`} className="flex items-start gap-3 leading-relaxed">
                <span className="text-[#9a5c38] shrink-0 tabular-nums">
                  {new Date(entry.timestamp).toLocaleTimeString([], { hour12: false })}
                </span>
                <span
                  className={`w-16 shrink-0 font-bold ${
                    entry.level === 'ok'
                      ? 'text-[#fb923c]'
                      : entry.level === 'error'
                        ? 'text-[#fca5a5]'
                        : entry.level === 'warn'
                          ? 'text-[#fdba74]'
                          : 'text-[#e9c8b0]'
                  }`}
                >
                  [{entry.step}]
                </span>
                <span className="break-all text-[#fff7ed]">{entry.message}</span>
              </div>
            ))
          )}
        </div>

        {job && job.status === 'completed' && job.build && (
          <div className="p-4 sm:p-5 bg-[#fff7ed] dark:bg-[#24150c] border-t border-[#fdba74] dark:border-[#4d2c19] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-bold text-[#9a3412] dark:text-[#fb923c] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Verified live: {job.build.filename} ({formatBytes(job.verification?.contentLength ?? job.build.zipFilesizeBytes)})
                </span>
              </p>
              {job.zipInspection?.entries[0] && (
                <p className="font-mono text-xs text-[#5c341d] dark:text-[#ffedd5]">
                  Inner image: {job.zipInspection.entries[0].filename} · {formatBytes(job.zipInspection.entries[0].uncompressedBytes)} uncompressed · {job.zipInspection.entries[0].compressionMethod}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={`/api/runner/jobs/${job.id}/script?platform=bash`}
                className="btn-orange-primary !min-h-[36px] !py-1.5 !px-3"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .sh</span>
              </a>
              <a
                href={`/api/runner/jobs/${job.id}/script?platform=powershell`}
                className="btn-orange-secondary !min-h-[36px] !py-1.5 !px-3"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .ps1</span>
              </a>
              <a
                href={`/api/download-image?url=${encodeURIComponent(job.build.url)}`}
                className="btn-orange-secondary !min-h-[36px] !py-1.5 !px-3"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Proxy .bin.zip</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Live Backend Host Machine Specs & Installed Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-[#1c0f07] dark:text-[#fff7ed] inline-flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#c2410c] dark:text-[#fb923c]" />
              <span>Backend Machine Environment</span>
            </h2>
            <button
              type="button"
              onClick={() => void fetchHostInfo()}
              disabled={hostLoading}
              className="btn-orange-secondary !min-h-[34px] !py-1 !px-3 !text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${hostLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {hostError ? (
            <p className="text-sm text-[#9a3412] dark:text-[#fdba74]">{hostError}</p>
          ) : !hostInfo ? (
            <p className="text-sm text-[#7c4a2d] dark:text-[#fdba74]">Loading backend diagnostics...</p>
          ) : (
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#3a2214] pb-2">
                <dt className="text-[#5c341d] dark:text-[#fdba74]">Platform / Architecture</dt>
                <dd className="font-mono text-[#1c0f07] dark:text-[#fff7ed]">
                  {hostInfo.platform} / {hostInfo.arch}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#3a2214] pb-2">
                <dt className="text-[#5c341d] dark:text-[#fdba74]">Node Runtime</dt>
                <dd className="font-mono text-[#1c0f07] dark:text-[#fff7ed]">{hostInfo.nodeVersion}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#3a2214] pb-2">
                <dt className="text-[#5c341d] dark:text-[#fdba74]">CPU Cores / RAM Free</dt>
                <dd className="font-mono tabular-nums text-[#1c0f07] dark:text-[#fff7ed]">
                  {hostInfo.cpuCount} cores · {formatBytes(hostInfo.freeMemoryBytes)} / {formatBytes(hostInfo.totalMemoryBytes)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#3a2214] pb-2">
                <dt className="text-[#5c341d] dark:text-[#fdba74] inline-flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Workspace Disk Free</span>
                </dt>
                <dd className="font-mono tabular-nums text-[#1c0f07] dark:text-[#fff7ed]">
                  {hostInfo.freeDiskBytes !== null
                    ? `${formatBytes(hostInfo.freeDiskBytes)} / ${formatBytes(hostInfo.totalDiskBytes ?? 0)}`
                    : 'Unavailable'}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <dt className="text-[#5c341d] dark:text-[#fdba74] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Hardware KVM (/dev/kvm)</span>
                </dt>
                <dd className="font-mono font-semibold text-[#9a3412] dark:text-[#fb923c]">
                  {hostInfo.kvmAvailable ? 'Available' : 'Not exposed in container'}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#1c0f07] dark:text-[#fff7ed] mb-4">
            Installed Backend Utilities
          </h2>

          {!hostInfo ? (
            <p className="text-sm text-[#7c4a2d] dark:text-[#fdba74]">Checking installed utilities...</p>
          ) : (
            <ul className="space-y-2">
              {hostInfo.tools.map((tool) => (
                <li
                  key={tool.name}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#fff7ed] dark:bg-[#120b07] border border-[#fdba74] dark:border-[#3a2214] px-3 py-2 text-xs"
                >
                  <span className="font-mono font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                    {tool.name}
                  </span>
                  <span className="font-mono truncate max-w-[65%] text-right text-[#5c341d] dark:text-[#fdba74]">
                    {tool.available ? tool.version ?? 'Installed' : 'Not installed'}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-4 text-xs text-[#7c4a2d] dark:text-[#e9c8b0] leading-relaxed">
            This backend pulls live Google recovery JSON, verifies every `.bin.zip` returns HTTP 200 OK, inspects the real archive trailer, streams downloads, and exports verified setup scripts. Booting the full 9 GB x86 ChromeOS Flex disk image interactively requires hardware virtualization (`/dev/kvm` or VT-x/AMD-V) on a physical machine or nested VM host.
          </p>
        </div>
      </div>
    </div>
  );
}
