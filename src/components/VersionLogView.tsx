import { ArrowLeft, History } from 'lucide-react';
import { VersionEntry } from '../types';

interface VersionLogViewProps {
  entries: VersionEntry[];
  onBackToBuilder: () => void;
}

export function VersionLogView({ entries, onBackToBuilder }: VersionLogViewProps) {
  const latestVersion = entries[0]?.version ?? '1.0';

  return (
    <div className="space-y-8">
      {/* Pure solid orange Version Log Banner */}
      <div className="rounded-2xl bg-[#c2410c] dark:bg-[#9a3412] border-2 border-[#7c2d12] dark:border-[#fdba74] p-6 sm:p-8 text-white">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffedd5] mb-2">
              <History className="w-4 h-4" />
              <span>Release History · Current Version {latestVersion}</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Version Log</h1>
            <p className="mt-2 text-sm sm:text-base text-[#ffedd5] max-w-2xl leading-relaxed">
              Every update to ChromeOS Flex Web is tracked here, incrementing by 0.1 per release. New user-facing features are also documented inside the Wiki.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToBuilder}
            className="btn-orange-hero"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Builder</span>
          </button>
        </div>
      </div>

      {/* Release entries */}
      <div className="space-y-5">
        {entries.map((entry, entryIndex) => (
          <article
            key={entry.version}
            className="rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#fdba74] dark:border-[#4d2c19]">
              <div className="flex items-baseline gap-3">
                <h2 className="text-2xl font-bold font-mono tabular-nums text-[#1c0f07] dark:text-[#fff7ed]">
                  Version {entry.version}
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#c2410c] dark:text-[#fb923c]">
                  {entry.date}
                </span>
              </div>
              {entryIndex === 0 && (
                <span className="text-xs font-semibold text-[#7c4a2d] dark:text-[#fdba74]">
                  Latest Release
                </span>
              )}
            </div>

            <p className="mt-4 text-sm sm:text-base text-[#5c341d] dark:text-[#e9c8b0] leading-relaxed">
              {entry.summary}
            </p>

            <ul className="mt-5 space-y-3">
              {entry.changes.map((change, idx) => (
                <li
                  key={`${entry.version}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 rounded-lg bg-[#fff7ed] dark:bg-[#120b07] border border-[#fdba74] dark:border-[#4d2c19] p-3.5"
                >
                  <span className="font-mono text-xs font-bold text-[#9a3412] dark:text-[#fb923c] sm:w-28 shrink-0">
                    {change.category}
                  </span>
                  <span className="text-sm text-[#1c0f07] dark:text-[#fff7ed] leading-relaxed">
                    {change.text}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
