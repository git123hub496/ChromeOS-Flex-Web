import { useMemo, useState } from 'react';
import { Check, Copy, Download, Folder, SlidersHorizontal, Terminal } from 'lucide-react';
import { BootTargetSpec, RecoveryBuild, ScriptOptions, ScriptPlatform } from '../types';
import {
  generateSetupScript,
  getOneLineRunCommand,
  getScriptFilename,
} from '../data/scriptGenerator';

interface ScriptGeneratorProps {
  build: RecoveryBuild;
  target: BootTargetSpec;
  onCopyText: (value: string, label: string) => void;
  onNotify: (text: string, kind?: 'info' | 'success' | 'warning') => void;
}

export function ScriptGenerator({
  build,
  target,
  onCopyText,
  onNotify,
}: ScriptGeneratorProps) {
  const [platform, setPlatform] = useState<ScriptPlatform>('bash');
  const [copiedScript, setCopiedScript] = useState(false);
  const [options, setOptions] = useState<ScriptOptions>({
    outputDir: './chromeos-flex',
    keepZip: false,
    lookupLiveFeed: true,
    vmRamMb: 4096,
    vmCpus: 2,
  });

  const scriptText = useMemo(
    () => generateSetupScript(build, target, platform, options),
    [build, target, platform, options]
  );

  const scriptLines = useMemo(() => scriptText.split('\n'), [scriptText]);
  const scriptFilename = getScriptFilename(target, build, platform);
  const runCommand = getOneLineRunCommand(scriptFilename, platform);
  const isVmTarget = target.id === 'virtualbox' || target.id === 'qemu' || target.id === 'vmware';

  const handleCopyScript = () => {
    onCopyText(
      scriptText,
      `Copied ${platform === 'bash' ? 'Bash (.sh)' : 'PowerShell (.ps1)'} setup script`
    );
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleDownloadScript = () => {
    const mime = platform === 'bash' ? 'text/x-shellscript;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([scriptText], { type: mime });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = scriptFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
    onNotify(`Downloaded ${scriptFilename}`, 'success');
  };

  return (
    <section id="step-3" className="scroll-mt-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c] tracking-wide mb-1.5">
            Step 3 of 4 · Automated Export
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1c0f07] dark:text-[#fff7ed] tracking-tight">
            One-Click Automated Setup Script Generator
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#5c341d] dark:text-[#fdba74] max-w-2xl leading-relaxed">
            Tailored for <span className="font-semibold">{build.channelLabel} ({build.chromeVersion})</span> and <span className="font-semibold">{target.shortTitle} ({target.outputExtension})</span>. Every generated script checks tools, validates 10 GB free disk space, unzips, and converts automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopyScript}
            className="btn-orange-secondary"
          >
            {copiedScript ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedScript ? 'Copied Script' : 'Copy Command'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadScript}
            className="btn-orange-primary"
          >
            <Download className="w-4 h-4" />
            <span>Download {platform === 'bash' ? '.sh' : '.ps1'} Script</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] overflow-hidden">
        {/* Platform Tabs & Script Options Toolbar */}
        <div className="p-4 sm:p-5 bg-[#ffedd5] dark:bg-[#24150c] border-b border-[#fdba74] dark:border-[#4d2c19] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5" role="tablist" aria-label="Script platform">
              <button
                type="button"
                role="tab"
                aria-selected={platform === 'bash'}
                onClick={() => setPlatform('bash')}
                className={`btn-orange-tab ${platform === 'bash' ? 'btn-orange-tab-active' : ''}`}
              >
                <Terminal className="w-4 h-4" />
                <span>Linux / macOS / WSL (Bash)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={platform === 'powershell'}
                onClick={() => setPlatform('powershell')}
                className={`btn-orange-tab ${platform === 'powershell' ? 'btn-orange-tab-active' : ''}`}
              >
                <Terminal className="w-4 h-4" />
                <span>Windows (PowerShell)</span>
              </button>
            </div>

            <div className="text-xs font-mono text-[#7c2d12] dark:text-[#fdba74] tabular-nums">
              {scriptFilename} · {scriptLines.length} lines
            </div>
          </div>

          {/* Options row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-[#7c2d12] dark:text-[#fdba74] inline-flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5" />
                <span>Output Directory</span>
              </span>
              <input
                type="text"
                value={options.outputDir}
                onChange={(e) => setOptions((prev) => ({ ...prev, outputDir: e.target.value }))}
                placeholder="./chromeos-flex"
                className="rounded-md border border-[#ea580c] bg-white dark:bg-[#120b07] text-[#1c0f07] dark:text-[#fff7ed] font-mono text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#ea580c]"
              />
            </label>

            <label className="flex items-center gap-2.5 rounded-md border border-[#fdba74] dark:border-[#4d2c19] bg-white dark:bg-[#120b07] px-3 py-2 cursor-pointer self-end min-h-[38px]">
              <input
                type="checkbox"
                checked={options.lookupLiveFeed}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, lookupLiveFeed: e.target.checked }))
                }
                className="w-4 h-4 accent-[#ea580c] cursor-pointer"
              />
              <span className="text-xs font-semibold text-[#1c0f07] dark:text-[#ffedd5]">
                Pull latest URL from JSON feed
              </span>
            </label>

            <label className="flex items-center gap-2.5 rounded-md border border-[#fdba74] dark:border-[#4d2c19] bg-white dark:bg-[#120b07] px-3 py-2 cursor-pointer self-end min-h-[38px]">
              <input
                type="checkbox"
                checked={options.keepZip}
                onChange={(e) => setOptions((prev) => ({ ...prev, keepZip: e.target.checked }))}
                className="w-4 h-4 accent-[#ea580c] cursor-pointer"
              />
              <span className="text-xs font-semibold text-[#1c0f07] dark:text-[#ffedd5]">
                Keep .bin.zip after unzip
              </span>
            </label>

            {isVmTarget ? (
              <div className="flex items-center gap-2 self-end">
                <label className="flex flex-col gap-1 text-xs flex-1">
                  <span className="font-semibold text-[#7c2d12] dark:text-[#fdba74] inline-flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>VM RAM</span>
                  </span>
                  <select
                    value={options.vmRamMb}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, vmRamMb: Number(e.target.value) }))
                    }
                    className="rounded-md border border-[#ea580c] bg-white dark:bg-[#120b07] text-[#1c0f07] dark:text-[#fff7ed] font-mono text-xs px-2 py-2"
                  >
                    <option value={4096}>4096 MB</option>
                    <option value={6144}>6144 MB</option>
                    <option value={8192}>8192 MB</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs w-20">
                  <span className="font-semibold text-[#7c2d12] dark:text-[#fdba74]">CPUs</span>
                  <select
                    value={options.vmCpus}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, vmCpus: Number(e.target.value) }))
                    }
                    className="rounded-md border border-[#ea580c] bg-white dark:bg-[#120b07] text-[#1c0f07] dark:text-[#fff7ed] font-mono text-xs px-2 py-2"
                  >
                    <option value={2}>2</option>
                    <option value={4}>4</option>
                    <option value={6}>6</option>
                  </select>
                </label>
              </div>
            ) : (
              <div className="rounded-md border border-[#fdba74] dark:border-[#4d2c19] bg-[#fff7ed] dark:bg-[#120b07] px-3 py-2 self-end text-xs text-[#7c4a2d] dark:text-[#fdba74]">
                VM RAM/CPU flags appear for Options C, D, and E.
              </div>
            )}
          </div>
        </div>

        {/* Script Code Viewer */}
        <div className="bg-[#120b07] text-[#ffedd5] overflow-auto max-h-[460px] code-scroll">
          <pre className="p-4 sm:p-5 text-xs leading-6 font-mono">
            <code>
              {scriptLines.map((line, idx) => {
                const isComment = line.trimStart().startsWith('#');
                return (
                  <div key={idx} className="flex">
                    <span
                      aria-hidden="true"
                      className="select-none w-10 pr-4 text-right text-[#9a5c38] shrink-0 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                    <span className={isComment ? 'text-[#fdba74]' : 'text-[#fff7ed]'}>
                      {line || ' '}
                    </span>
                  </div>
                );
              })}
            </code>
          </pre>
        </div>

        {/* One-line launch helper */}
        <div className="p-4 bg-[#fff7ed] dark:bg-[#24150c] border-t border-[#fdba74] dark:border-[#4d2c19] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#9a3412] dark:text-[#fb923c] mb-1">
              After downloading {scriptFilename}, run:
            </p>
            <code className="block font-mono text-xs sm:text-sm text-[#1c0f07] dark:text-[#ffedd5] truncate">
              {runCommand}
            </code>
          </div>
          <button
            type="button"
            onClick={() => onCopyText(runCommand, 'Copied run command')}
            className="btn-orange-secondary !min-h-[36px] !py-1.5 !px-3"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Run Line</span>
          </button>
        </div>
      </div>
    </section>
  );
}
