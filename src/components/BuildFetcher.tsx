import { ChangeEvent, DragEvent, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  BuildVerification,
  FeedSourceKind,
  RecoveryBuild,
  ZipInspectionResult,
} from '../types';
import {
  formatBytes,
  getSampleRawJson,
  OFFICIAL_RECOVERY_FEED_URL,
} from '../data/builds';

interface BuildFetcherProps {
  builds: RecoveryBuild[];
  selectedBuild: RecoveryBuild;
  feedSource: FeedSourceKind;
  feedNotice: string | null;
  lastUpdated: string | null;
  isFetching: boolean;
  verifications: Record<string, BuildVerification>;
  inspections: Record<string, ZipInspectionResult>;
  busyBuildId: string | null;
  onSelectBuild: (build: RecoveryBuild) => void;
  onFetchOfficial: () => void;
  onVerifyBuild: (build: RecoveryBuild) => void;
  onInspectZip: (build: RecoveryBuild) => void;
  onImportRawJson: (rawText: string) => { ok: boolean; error?: string };
  onResetCached: () => void;
  onCopyText: (value: string, label: string) => void;
}

export function BuildFetcher({
  builds,
  selectedBuild,
  feedSource,
  feedNotice,
  lastUpdated,
  isFetching,
  verifications,
  inspections,
  busyBuildId,
  onSelectBuild,
  onFetchOfficial,
  onVerifyBuild,
  onInspectZip,
  onImportRawJson,
  onResetCached,
  onCopyText,
}: BuildFetcherProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [expandedBuildId, setExpandedBuildId] = useState<string | null>(null);

  const handleOpenModal = () => {
    setJsonError(null);
    setIsModalOpen(true);
  };

  const handleSubmitJson = () => {
    const trimmed = rawJsonInput.trim();
    if (!trimmed) {
      setJsonError('Paste JSON from cloudready_recovery2.json or load a local .json file first.');
      return;
    }
    const result = onImportRawJson(trimmed);
    if (result.ok) {
      setJsonError(null);
      setIsModalOpen(false);
    } else {
      setJsonError(result.error ?? 'Could not parse JSON payload.');
    }
  };

  const handleFileLoad = async (file: File) => {
    try {
      const text = await file.text();
      setRawJsonInput(text);
      setJsonError(null);
    } catch {
      setJsonError('Failed to read the selected file.');
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileLoad(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileLoad(file);
    }
  };

  const sourceLabel =
    feedSource === 'live'
      ? 'Live official feed (via backend)'
      : feedSource === 'manual'
        ? 'Custom JSON imported'
        : 'Verified snapshot (offline fallback)';

  return (
    <section id="step-1" className="scroll-mt-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c] tracking-wide mb-1.5">
            Step 1 of 4 · Official Recovery Source
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1c0f07] dark:text-[#fff7ed] tracking-tight">
            Fetch Official ChromeOS Flex Build
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#5c341d] dark:text-[#fdba74] max-w-2xl leading-relaxed">
            Our backend machine pulls Google&apos;s live <span className="font-mono text-[0.9em]">reven</span> recovery feed directly without browser CORS issues, verifies every download file exists on Google&apos;s servers, and inspects the inner <span className="font-mono">.bin</span> entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onFetchOfficial}
            disabled={isFetching}
            className="btn-orange-primary"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span>{isFetching ? 'Fetching Builds...' : 'Fetch Latest Official Builds'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenModal}
            className="btn-orange-secondary"
          >
            <FileJson className="w-4 h-4" />
            <span>Paste Raw JSON</span>
          </button>

          {feedSource === 'manual' && (
            <button
              type="button"
              onClick={onResetCached}
              className="btn-orange-secondary"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Snapshot</span>
            </button>
          )}
        </div>
      </div>

      {/* Feed state notice bar */}
      <div className="mb-6 rounded-lg border border-[#fdba74] dark:border-[#7c2d12] bg-[#ffedd5] dark:bg-[#24150c] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="text-[#5c341d] dark:text-[#ffedd5] leading-relaxed">
          <span className="font-bold text-[#9a3412] dark:text-[#fb923c]">{sourceLabel}</span>
          <span className="mx-2 text-[#c2410c] dark:text-[#ea580c]" aria-hidden="true">
            ·
          </span>
          <span>
            {feedNotice ??
              'Select a channel build card below to configure your boot target and script generator.'}
          </span>
          {lastUpdated && (
            <>
              <span className="mx-2 text-[#c2410c] dark:text-[#ea580c]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#7c4a2d] dark:text-[#fdba74]">
                Updated {lastUpdated}
              </span>
            </>
          )}
        </div>
        <a
          href={OFFICIAL_RECOVERY_FEED_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#9a3412] dark:text-[#fdba74] hover:underline whitespace-nowrap shrink-0"
        >
          <span>Open Raw Feed</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Build Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
        {builds.map((build) => {
          const isSelected = build.id === selectedBuild.id;
          const isExpanded = expandedBuildId === build.id;
          const verification = verifications[build.id];
          const inspection = inspections[build.id];
          const isBusy = busyBuildId === build.id;

          return (
            <article
              key={build.id}
              onClick={() => onSelectBuild(build)}
              className={`rounded-xl p-5 flex flex-col justify-between transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#c2410c] dark:bg-[#9a3412] border-2 border-[#7c2d12] dark:border-[#fdba74] text-white'
                  : 'bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] hover:border-[#ea580c] dark:hover:border-[#f97316] text-[#1c0f07] dark:text-[#fff7ed]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-[#ffedd5]' : 'text-[#c2410c] dark:text-[#fb923c]'
                      }`}
                    >
                      {build.channelLabel} Channel · Board: {build.board}
                    </p>
                    <h3 className="text-lg sm:text-xl font-bold mt-0.5 tabular-nums tracking-tight truncate">
                      ChromeOS {build.chromeVersion}
                    </h3>
                  </div>
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border-2 ${
                      isSelected
                        ? 'bg-[#1b120c] border-[#ffedd5] text-[#fb923c]'
                        : 'bg-[#ffedd5] dark:bg-[#2b190f] border-[#ea580c] dark:border-[#7c2d12] text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-4 h-4" />
                  </div>
                </div>

                <p
                  className={`text-xs font-mono tabular-nums mb-3 ${
                    isSelected ? 'text-[#ffedd5]' : 'text-[#7c4a2d] dark:text-[#fdba74]'
                  }`}
                >
                  Platform {build.platformVersion} · Size: {formatBytes(build.zipFilesizeBytes)}
                </p>

                <p
                  className={`text-sm leading-relaxed mb-4 ${
                    isSelected ? 'text-white' : 'text-[#5c341d] dark:text-[#e9c8b0]'
                  }`}
                >
                  {build.desc}
                </p>

                <div
                  className={`rounded-lg p-3 mb-3 border ${
                    isSelected
                      ? 'bg-[#1b120c] border-[#fdba74] text-[#ffedd5]'
                      : 'bg-[#fff7ed] dark:bg-[#120b07] border-[#fdba74] dark:border-[#4d2c19] text-[#5c341d] dark:text-[#fdba74]'
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold mb-1 ${
                      isSelected ? 'text-[#fb923c]' : 'text-[#9a3412] dark:text-[#fb923c]'
                    }`}
                  >
                    Official Archive Filename
                  </p>
                  <p className="font-mono text-xs break-all leading-relaxed">{build.filename}</p>
                </div>

                {/* Live backend verification readout */}
                {verification && (
                  <div
                    className={`rounded-lg p-2.5 mb-3 text-xs border font-mono ${
                      isSelected
                        ? 'bg-[#7c2d12] border-[#fdba74] text-[#fff7ed]'
                        : 'bg-[#ffedd5] dark:bg-[#24150c] border-[#ea580c] text-[#1c0f07] dark:text-[#ffedd5]'
                    }`}
                  >
                    <p className="font-bold">
                      {verification.exists
                        ? `Verified HTTP ${verification.status} OK`
                        : `Unavailable (HTTP ${verification.status})`}
                      {verification.contentLength
                        ? ` · ${formatBytes(verification.contentLength)}`
                        : ''}
                    </p>
                    {verification.lastModified && (
                      <p className="text-[11px] mt-0.5 opacity-90">
                        Modified: {verification.lastModified}
                      </p>
                    )}
                  </div>
                )}

                {inspection && inspection.entries[0] && (
                  <div
                    className={`rounded-lg p-2.5 mb-3 text-xs border font-mono ${
                      isSelected
                        ? 'bg-[#1b120c] border-[#fdba74] text-[#ffedd5]'
                        : 'bg-[#fff7ed] dark:bg-[#120b07] border-[#ea580c] text-[#1c0f07] dark:text-[#ffedd5]'
                    }`}
                  >
                    <p className="font-bold text-[#fb923c]">Inner ZIP entry confirmed:</p>
                    <p className="break-all mt-0.5">{inspection.entries[0].filename}</p>
                    <p className="text-[11px] mt-0.5 opacity-90">
                      {formatBytes(inspection.entries[0].uncompressedBytes)} · {inspection.entries[0].compressionMethod}
                    </p>
                  </div>
                )}

                {/* Live backend check triggers */}
                <div
                  className="flex flex-wrap items-center gap-2 mb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onVerifyBuild(build)}
                    className="btn-orange-secondary !min-h-[34px] !py-1 !px-2.5 !text-xs"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{isBusy ? 'Checking...' : 'Verify Exists'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onInspectZip(build)}
                    className="btn-orange-secondary !min-h-[34px] !py-1 !px-2.5 !text-xs"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Inspect .bin</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedBuildId(isExpanded ? null : build.id);
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold mb-4 cursor-pointer hover:underline ${
                    isSelected ? 'text-[#ffedd5]' : 'text-[#9a3412] dark:text-[#fb923c]'
                  }`}
                >
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{isExpanded ? 'Hide checksum & details' : 'Show checksum & details'}</span>
                </button>

                {isExpanded && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`rounded-lg p-3 mb-4 text-xs space-y-1.5 border ${
                      isSelected
                        ? 'bg-[#7c2d12] border-[#fdba74] text-[#fff7ed]'
                        : 'bg-[#ffedd5] dark:bg-[#24150c] border-[#fdba74] dark:border-[#4d2c19] text-[#5c341d] dark:text-[#ffedd5]'
                    }`}
                  >
                    <p className="font-mono tabular-nums">
                      Uncompressed: {formatBytes(build.uncompressedBytes)}
                    </p>
                    <p className="font-mono break-all">SHA-1: {build.sha1}</p>
                    <p className="font-mono">HWID: {build.hwidMatches.join(', ')}</p>
                    <p className="pt-1 leading-relaxed">{build.releaseNote}</p>
                  </div>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-3 pt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <a
                  href={`/api/download-image?url=${encodeURIComponent(build.url)}`}
                  className={`${isSelected ? 'btn-orange-hero' : 'btn-orange-primary'} flex-1`}
                >
                  <Download className="w-4 h-4" />
                  <span>Download .bin.zip</span>
                </a>
                <button
                  type="button"
                  onClick={() => onCopyText(build.url, `Copied ${build.channelLabel} download URL`)}
                  className="btn-orange-secondary"
                  title="Copy direct official download URL"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy URL</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Raw JSON Import Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="raw-json-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3
                  id="raw-json-title"
                  className="text-xl font-bold text-[#1c0f07] dark:text-[#fff7ed]"
                >
                  Import Raw cloudready_recovery2.json
                </h3>
                <p className="text-sm text-[#5c341d] dark:text-[#fdba74] mt-1">
                  Paste the raw JSON array from Google&apos;s recovery feed or drop a downloaded <span className="font-mono">.json</span> file. Everything is parsed locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="btn-orange-secondary !min-h-[36px] !p-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                isDragging
                  ? 'border-[#ea580c] bg-[#ffedd5] dark:bg-[#3a1f0f]'
                  : 'border-[#fdba74] dark:border-[#7c2d12] bg-[#fff7ed] dark:bg-[#120b07]'
              }`}
            >
              <div className="text-xs sm:text-sm text-[#5c341d] dark:text-[#ffedd5]">
                Drop a <span className="font-mono">cloudready_recovery2.json</span> file here or choose from disk.
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="btn-orange-secondary !min-h-[36px] !py-1.5 !px-3 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Load .json File</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={handleFileInputChange}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setRawJsonInput(getSampleRawJson());
                    setJsonError(null);
                  }}
                  className="btn-orange-secondary !min-h-[36px] !py-1.5 !px-3"
                >
                  <span>Insert Sample</span>
                </button>
              </div>
            </div>

            <label htmlFor="raw-json-textarea" className="sr-only">
              Raw JSON payload
            </label>
            <textarea
              id="raw-json-textarea"
              value={rawJsonInput}
              onChange={(e) => {
                setRawJsonInput(e.target.value);
                if (jsonError) {
                  setJsonError(null);
                }
              }}
              placeholder='[{"channel": "STABLE", "chrome_version": "...", "url": "https://dl.google.com/..."}]'
              rows={9}
              className="w-full rounded-lg border-2 border-[#fdba74] dark:border-[#7c2d12] focus:border-[#ea580c] focus:outline-none bg-[#120b07] text-[#ffedd5] font-mono text-xs p-3.5 code-scroll"
            />

            {jsonError && (
              <p className="mt-3 text-sm font-semibold text-[#9a3412] dark:text-[#fdba74] bg-[#ffedd5] dark:bg-[#3a1f0f] border border-[#ea580c] rounded-lg px-3 py-2">
                {jsonError}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn-orange-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitJson}
                className="btn-orange-primary"
              >
                <Check className="w-4 h-4" />
                <span>Parse &amp; Apply Builds</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
