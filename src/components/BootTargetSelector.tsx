import { Check, HardDrive, Info, ShieldAlert } from 'lucide-react';
import { BootTargetId, BootTargetSpec, RecoveryBuild } from '../types';
import { formatBytes } from '../data/builds';
import { GptLayoutDiagramSvg, TargetSchematicSvg } from './FlatSvgs';

interface BootTargetSelectorProps {
  targets: BootTargetSpec[];
  selectedTarget: BootTargetSpec;
  selectedBuild: RecoveryBuild;
  onSelectTarget: (targetId: BootTargetId) => void;
}

export function BootTargetSelector({
  targets,
  selectedTarget,
  selectedBuild,
  onSelectTarget,
}: BootTargetSelectorProps) {
  const zipGb = selectedBuild.zipFilesizeBytes > 0 ? selectedBuild.zipFilesizeBytes / (1024 ** 3) : 1.5;
  const binGb = selectedBuild.uncompressedBytes > 0 ? selectedBuild.uncompressedBytes / (1024 ** 3) : 6.8;
  const totalPeakGb = zipGb + binGb + selectedTarget.extraOverheadGb;
  const recommendedFreeGb = Math.max(10, Math.ceil(totalPeakGb + 1));

  return (
    <section id="step-2" className="scroll-mt-24">
      <div className="mb-6">
        <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c] tracking-wide mb-1.5">
          Step 2 of 4 · Deployment Format
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#1c0f07] dark:text-[#fff7ed] tracking-tight">
          Choose Your Boot Target
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#5c341d] dark:text-[#fdba74] max-w-2xl leading-relaxed">
          Pick how you want to boot ChromeOS Flex (<span className="font-mono">{selectedBuild.channelLabel} {selectedBuild.chromeVersion}</span>). Setup instructions, disk estimates, and generated scripts update automatically.
        </p>
      </div>

      {/* Interactive 6-target selector grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6 items-stretch">
        {targets.map((target) => {
          const isSelected = target.id === selectedTarget.id;

          return (
            <button
              key={target.id}
              type="button"
              onClick={() => onSelectTarget(target.id)}
              aria-pressed={isSelected}
              className={`text-left rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#c2410c] dark:bg-[#9a3412] border-2 border-[#7c2d12] dark:border-[#fdba74] outline-2 outline-offset-2 outline-[#ea580c] text-white'
                  : 'bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] hover:border-[#ea580c] dark:hover:border-[#f97316] text-[#1c0f07] dark:text-[#fff7ed]'
              }`}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-center gap-3 min-w-0">
                  <TargetSchematicSvg targetId={target.id} className="w-16 h-11 shrink-0" />
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-[#ffedd5]' : 'text-[#c2410c] dark:text-[#fb923c]'
                      }`}
                    >
                      {target.optionLetter}
                      {target.isExperimental ? ' · Experimental' : ''}
                    </p>
                    <h3 className="text-base font-bold leading-snug truncate">{target.shortTitle}</h3>
                    <p
                      className={`text-xs font-mono ${
                        isSelected ? 'text-[#ffedd5]' : 'text-[#7c4a2d] dark:text-[#fdba74]'
                      }`}
                    >
                      Output: {target.outputExtension}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded flex items-center justify-center shrink-0 border-2 ${
                    isSelected
                      ? 'bg-[#1b120c] border-[#ffedd5] text-[#fb923c]'
                      : 'bg-[#ffedd5] dark:bg-[#2b190f] border-[#ea580c] dark:border-[#7c2d12] text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-3.5 h-3.5" />
                </div>
              </div>

              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  isSelected ? 'text-[#fff7ed]' : 'text-[#5c341d] dark:text-[#e9c8b0]'
                }`}
              >
                {target.conversionSummary}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Target Detail Panel */}
      <div className="rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-5 border-b border-[#fdba74] dark:border-[#4d2c19]">
          <div className="flex items-start gap-4">
            <TargetSchematicSvg targetId={selectedTarget.id} className="w-20 h-14 shrink-0 hidden sm:block" />
            <div>
              <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c]">
                {selectedTarget.optionLetter} · {selectedTarget.outputLabel}
                {selectedTarget.isExperimental ? ' · Experimental' : ''}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-[#1c0f07] dark:text-[#fff7ed] mt-0.5">
                {selectedTarget.name}
              </h3>
              <p className="mt-2 text-sm text-[#5c341d] dark:text-[#fdba74] max-w-2xl leading-relaxed">
                {selectedTarget.description}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-x-6 gap-y-2 text-xs shrink-0 bg-[#fff7ed] dark:bg-[#120b07] border border-[#fdba74] dark:border-[#4d2c19] rounded-lg p-3.5 min-w-[230px]">
            <div>
              <span className="font-semibold text-[#9a3412] dark:text-[#fb923c]">Firmware: </span>
              <span className="text-[#1c0f07] dark:text-[#ffedd5]">{selectedTarget.firmwareMode}</span>
            </div>
            <div>
              <span className="font-semibold text-[#9a3412] dark:text-[#fb923c]">Controller: </span>
              <span className="text-[#1c0f07] dark:text-[#ffedd5]">{selectedTarget.diskController}</span>
            </div>
            <div>
              <span className="font-semibold text-[#9a3412] dark:text-[#fb923c]">Graphics: </span>
              <span className="text-[#1c0f07] dark:text-[#ffedd5]">{selectedTarget.graphicsController}</span>
            </div>
            <div>
              <span className="font-semibold text-[#9a3412] dark:text-[#fb923c]">Target Specs: </span>
              <span className="font-mono tabular-nums text-[#1c0f07] dark:text-[#ffedd5]">
                {selectedTarget.recommendedRamGb} GB RAM / {selectedTarget.recommendedDiskGb} GB Disk
              </span>
            </div>
          </div>
        </div>

        {/* Option F GPT vs ISO Diagram */}
        {selectedTarget.id === 'iso' && (
          <div className="mt-5 rounded-lg bg-[#fff7ed] dark:bg-[#120b07] border border-[#ea580c] p-4">
            <div className="flex items-start gap-2.5 mb-3">
              <ShieldAlert className="w-4 h-4 text-[#c2410c] dark:text-[#fb923c] shrink-0 mt-0.5" />
              <div className="text-sm text-[#5c341d] dark:text-[#ffedd5] leading-relaxed">
                <strong className="text-[#9a3412] dark:text-[#fb923c]">
                  Why ChromeOS Flex is not a standard ISO 9660 image:
                </strong>{' '}
                Google builds ChromeOS Flex as a 12-partition writable GPT disk image with dual A/B kernels and an EFI-SYSTEM partition. Standard El Torito CD-ROM images are read-only single volumes, which is why wrapping it in an <span className="font-mono">.iso</span> via <span className="font-mono">xorriso</span> is experimental.
              </div>
            </div>
            <GptLayoutDiagramSvg className="w-full h-auto" />
          </div>
        )}

        {/* Ordered Setup Steps + Browser Disk Estimator */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-[#1c0f07] dark:text-[#fff7ed]">
              Setup Workflow for {selectedTarget.shortTitle}
            </h4>
            <ol className="space-y-3">
              {selectedTarget.steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-lg bg-[#fff7ed] dark:bg-[#120b07] border border-[#fdba74] dark:border-[#4d2c19] p-3.5"
                >
                  <span className="w-6 h-6 rounded bg-[#c2410c] text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                      {step.title}
                    </p>
                    <p className="text-xs sm:text-sm text-[#5c341d] dark:text-[#e9c8b0] mt-1 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="pt-1 space-y-1.5">
              {selectedTarget.postSetupNotes.map((note) => (
                <p
                  key={note}
                  className="flex items-start gap-2 text-xs text-[#7c4a2d] dark:text-[#fdba74] leading-relaxed"
                >
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#ea580c]" />
                  <span>{note}</span>
                </p>
              ))}
            </div>
          </div>

          {/* Live Browser-Side Disk Space Estimator */}
          <div className="rounded-lg bg-[#ffedd5] dark:bg-[#24150c] border border-[#ea580c] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <HardDrive className="w-4 h-4 text-[#c2410c] dark:text-[#fb923c]" />
                <h4 className="text-sm font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                  Disk Space Estimator
                </h4>
              </div>
              <p className="text-xs text-[#5c341d] dark:text-[#e9c8b0] mb-4 leading-relaxed">
                Calculated live in your browser from the selected {selectedBuild.channelLabel} build and {selectedTarget.outputExtension} conversion overhead.
              </p>

              <dl className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#4d2c19] pb-1.5">
                  <dt className="text-[#5c341d] dark:text-[#fdba74]">Archive (.bin.zip)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#1c0f07] dark:text-[#fff7ed]">
                    {formatBytes(selectedBuild.zipFilesizeBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#4d2c19] pb-1.5">
                  <dt className="text-[#5c341d] dark:text-[#fdba74]">Extracted (.bin)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#1c0f07] dark:text-[#fff7ed]">
                    {formatBytes(selectedBuild.uncompressedBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-[#fdba74] dark:border-[#4d2c19] pb-1.5">
                  <dt className="text-[#5c341d] dark:text-[#fdba74]">
                    Output ({selectedTarget.outputExtension}) overhead
                  </dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#1c0f07] dark:text-[#fff7ed]">
                    ~{selectedTarget.extraOverheadGb.toFixed(1)} GB
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <dt className="font-bold text-[#9a3412] dark:text-[#fb923c]">Recommended free space</dt>
                  <dd className="font-mono tabular-nums text-base font-bold text-[#9a3412] dark:text-[#fff7ed]">
                    {recommendedFreeGb} GB
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 pt-3 border-t border-[#fdba74] dark:border-[#4d2c19]">
              <p className="text-[11px] font-semibold text-[#7c2d12] dark:text-[#fdba74] mb-1">
                Required local tools (when running exported script)
              </p>
              <p className="font-mono text-xs text-[#1c0f07] dark:text-[#ffedd5]">
                Bash: {selectedTarget.requiredToolsBash.join(', ')}
              </p>
              <p className="font-mono text-xs text-[#1c0f07] dark:text-[#ffedd5] mt-0.5">
                PowerShell: {selectedTarget.requiredToolsPs.join(', ')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
