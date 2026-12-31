import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { BootTargetSpec, WikiArticle } from '../types';
import { GptLayoutDiagramSvg, TargetSchematicSvg } from './FlatSvgs';

interface WikiViewProps {
  articles: WikiArticle[];
  targets: BootTargetSpec[];
  onBackToBuilder: () => void;
}

export function WikiView({ articles, targets, onBackToBuilder }: WikiViewProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((article) => {
      if (activeCategory !== 'All' && article.category !== activeCategory) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack = [
        article.title,
        article.summary,
        article.category,
        ...article.sections.flatMap((s) => [s.heading, ...s.body, ...(s.bullets ?? [])]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [articles, query, activeCategory]);

  return (
    <div className="space-y-8">
      {/* Pure solid orange Wiki Banner */}
      <div className="rounded-2xl bg-[#c2410c] dark:bg-[#9a3412] border-2 border-[#7c2d12] dark:border-[#fdba74] p-6 sm:p-8 text-white">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffedd5] mb-2">
              <BookOpen className="w-4 h-4" />
              <span>ChromeOS Flex Web Documentation</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Feature Wiki</h1>
            <p className="mt-2 text-sm sm:text-base text-[#ffedd5] max-w-2xl leading-relaxed">
              Every feature, recovery feed rule, disk format conversion, script toggle, and troubleshooting priority documented in one searchable reference.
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

      {/* Search & Category Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-lg">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#9a3412] dark:text-[#fb923c] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search wiki topics (CORS, Ventoy, VDI, xorriso, UEFI...)"
            aria-label="Search wiki"
            className="w-full rounded-lg border-2 border-[#fdba74] dark:border-[#7c2d12] focus:border-[#ea580c] focus:outline-none bg-white dark:bg-[#1b120c] text-[#1c0f07] dark:text-[#fff7ed] text-sm pl-10 pr-4 py-2.5"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`btn-orange-tab ${activeCategory === cat ? 'btn-orange-tab-active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] p-8 text-center">
          <p className="text-base font-bold text-[#1c0f07] dark:text-[#fff7ed]">
            No wiki topics matched &quot;{query}&quot;
          </p>
          <p className="text-sm text-[#5c341d] dark:text-[#fdba74] mt-1 mb-4">
            Try searching for reven, VirtualBox, QEMU, Ventoy, PowerShell, or UEFI.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory('All');
            }}
            className="btn-orange-secondary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="rounded-xl bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] p-6 flex flex-col gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-[#c2410c] dark:text-[#fb923c] mb-1">
                  {article.category}
                </p>
                <h2 className="text-xl font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                  {article.title}
                </h2>
                <p className="text-sm text-[#5c341d] dark:text-[#fdba74] mt-1.5 leading-relaxed">
                  {article.summary}
                </p>
              </div>

              <div className="space-y-4 pt-2 border-t border-[#fdba74] dark:border-[#4d2c19]">
                {article.sections.map((section) => (
                  <div key={section.heading} className="space-y-2">
                    <h3 className="text-sm font-bold text-[#9a3412] dark:text-[#fb923c]">
                      {section.heading}
                    </h3>
                    {section.body.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="text-sm text-[#1c0f07] dark:text-[#e9c8b0] leading-relaxed"
                      >
                        {paragraph}
                      </p>
                    ))}
                    {section.bullets && (
                      <ul className="space-y-1.5 pt-1">
                        {section.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#5c341d] dark:text-[#ffedd5] leading-relaxed"
                          >
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-sm bg-[#ea580c] shrink-0 mt-2"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reference Comparison Matrix Table */}
      <div className="rounded-xl bg-white dark:bg-[#1b120c] border-2 border-[#ea580c] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#fdba74] dark:border-[#4d2c19] bg-[#ffedd5] dark:bg-[#24150c]">
          <h2 className="text-xl font-bold text-[#1c0f07] dark:text-[#fff7ed]">
            Boot Target Reference Matrix
          </h2>
          <p className="text-sm text-[#5c341d] dark:text-[#fdba74] mt-1">
            Side-by-side summary of output formats, firmware requirements, and minimum hardware specs.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#fdba74] dark:border-[#4d2c19] bg-[#fff7ed] dark:bg-[#120b07] text-[#9a3412] dark:text-[#fb923c]">
                <th className="py-3 px-4 font-bold">Target</th>
                <th className="py-3 px-4 font-bold">Output</th>
                <th className="py-3 px-4 font-bold">Firmware</th>
                <th className="py-3 px-4 font-bold">Controller</th>
                <th className="py-3 px-4 font-bold text-right">RAM / Disk</th>
              </tr>
            </thead>
            <tbody>
              {targets.map((target) => (
                <tr
                  key={target.id}
                  className="border-b border-[#fdba74] dark:border-[#3a2214] last:border-b-0 hover:bg-[#fff7ed] dark:hover:bg-[#24150c]"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <TargetSchematicSvg targetId={target.id} className="w-10 h-7 shrink-0 hidden sm:block" />
                      <div>
                        <p className="font-bold text-[#1c0f07] dark:text-[#fff7ed]">
                          {target.optionLetter}: {target.shortTitle}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[#9a3412] dark:text-[#fdba74]">
                    {target.outputExtension}
                  </td>
                  <td className="py-3 px-4 text-[#5c341d] dark:text-[#e9c8b0]">
                    {target.firmwareMode}
                  </td>
                  <td className="py-3 px-4 text-[#5c341d] dark:text-[#e9c8b0]">
                    {target.diskController}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1c0f07] dark:text-[#ffedd5] whitespace-nowrap">
                    {target.recommendedRamGb} GB / {target.recommendedDiskGb} GB
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GPT Partition Architecture Diagram */}
      <div className="rounded-xl bg-white dark:bg-[#1b120c] border border-[#fdba74] dark:border-[#4d2c19] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[#1c0f07] dark:text-[#fff7ed] mb-1">
          ChromeOS Flex Disk Architecture (12-Partition GPT vs ISO 9660)
        </h2>
        <p className="text-sm text-[#5c341d] dark:text-[#fdba74] mb-4 leading-relaxed">
          Understanding why <span className="font-mono">.bin</span>, <span className="font-mono">.img</span>, <span className="font-mono">.vdi</span>, <span className="font-mono">.qcow2</span>, and <span className="font-mono">.vmdk</span> boot cleanly as virtual hard drives while <span className="font-mono">.iso</span> CD-ROM emulation remains experimental.
        </p>
        <GptLayoutDiagramSvg className="w-full h-auto" />
      </div>
    </div>
  );
}
