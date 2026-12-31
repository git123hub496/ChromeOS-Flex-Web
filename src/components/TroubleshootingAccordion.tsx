import { useState } from 'react';
import { ChevronDown, ChevronUp, Copy } from 'lucide-react';
import { BootTargetId, BootTargetSpec, TroubleshootingItem } from '../types';

interface TroubleshootingAccordionProps {
  items: TroubleshootingItem[];
  selectedTarget: BootTargetSpec;
  onCopyText: (value: string, label: string) => void;
}

const TARGET_LABELS: Record<BootTargetId, string> = {
  usb: 'USB',
  ventoy: 'Ventoy',
  virtualbox: 'VirtualBox',
  qemu: 'QEMU/KVM',
  vmware: 'VMware',
  iso: 'Hybrid ISO',
};

export function TroubleshootingAccordion({
  items,
  selectedTarget,
  onCopyText,
}: TroubleshootingAccordionProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'target'>('all');
  const [openIds, setOpenIds] = useState<string[]>([items[0]?.id ?? 'uefi-mode']);

  const visibleItems =
    filterMode === 'all'
      ? items
      : items.filter((item) => item.appliesTo.includes(selectedTarget.id));

  const toggleItem = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <section id="step-4" className="scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c] tracking-wide mb-1.5">
            Step 4 of 4 · Quick Fixes
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1c0f07] dark:text-[#fff7ed] tracking-tight">
            Boot Troubleshooting Checklist
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#5c341d] dark:text-[#fdba74] max-w-2xl leading-relaxed">
            Resolve the most frequent UEFI, Secure Boot, virtual disk controller, memory, and display blockers without guessing.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`btn-orange-tab ${filterMode === 'all' ? 'btn-orange-tab-active' : ''}`}
          >
            All Fixes ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('target')}
            className={`btn-orange-tab ${filterMode === 'target' ? 'btn-orange-tab-active' : ''}`}
          >
            {selectedTarget.shortTitle} Only
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {visibleItems.map((item, idx) => {
          const isOpen = openIds.includes(item.id);
          const targetListText = item.appliesTo.map((id) => TARGET_LABELS[id]).join(' · ');

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-colors overflow-hidden ${
                isOpen
                  ? 'border-2 border-[#ea580c] bg-white dark:bg-[#1b120c]'
                  : 'border-[#fdba74] dark:border-[#4d2c19] bg-white dark:bg-[#1b120c] hover:border-[#ea580c]'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#9a3412] dark:text-[#fb923c] mb-1">
                    {item.severityLabel}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#7c4a2d] dark:text-[#fdba74]">{targetListText}</span>
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                    {String(idx + 1).padStart(2, '0')}. {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5c341d] dark:text-[#e9c8b0] mt-1 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="w-8 h-8 rounded-md bg-[#ffedd5] dark:bg-[#2b190f] border border-[#ea580c] text-[#9a3412] dark:text-[#fdba74] flex items-center justify-center shrink-0 mt-1"
                >
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-[#fdba74] dark:border-[#4d2c19] bg-[#fff7ed] dark:bg-[#120b07] space-y-4">
                  <p className="text-xs sm:text-sm text-[#5c341d] dark:text-[#fdba74]">
                    <span className="font-bold text-[#9a3412] dark:text-[#fb923c]">
                      Common symptoms:{' '}
                    </span>
                    {item.symptoms}
                  </p>

                  <ol className="space-y-2">
                    {item.fixSteps.map((step, stepIndex) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 text-sm text-[#1c0f07] dark:text-[#fff7ed] leading-relaxed"
                      >
                        <span className="font-mono text-xs font-bold text-[#c2410c] dark:text-[#fb923c] pt-0.5 tabular-nums shrink-0">
                          {stepIndex + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {item.diagnosticCommand && (
                    <div className="rounded-lg bg-[#1b120c] border border-[#ea580c] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#fb923c] mb-1">
                          {item.diagnosticCommand.label}
                        </p>
                        <code className="block font-mono text-xs text-[#ffedd5] break-all">
                          {item.diagnosticCommand.code}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onCopyText(
                            item.diagnosticCommand!.code,
                            `Copied: ${item.diagnosticCommand!.label}`
                          )
                        }
                        className="btn-orange-secondary !min-h-[34px] !py-1 !px-3"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
