import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  BookOpen,
  History,
  Menu,
  Moon,
  RefreshCw,
  Server,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import {
  ActiveView,
  BootTargetId,
  BuildVerification,
  FeedSourceKind,
  RecoveryBuild,
  ToastMessage,
  ZipInspectionResult,
} from './types';
import {
  CACHED_FALLBACK_BUILDS,
  FLEX_BOARD_NAME,
  formatBytes,
  OFFICIAL_RECOVERY_FEED_URL,
  parseRecoveryFeedJson,
} from './data/builds';
import { BOOT_TARGETS, getBootTargetById } from './data/targets';
import { TROUBLESHOOTING_ITEMS, VERSION_LOG, WIKI_ARTICLES } from './data/docs';
import { BrandMarkSvg, HeroPipelineSvg } from './components/FlatSvgs';
import { BuildFetcher } from './components/BuildFetcher';
import { BootTargetSelector } from './components/BootTargetSelector';
import { ScriptGenerator } from './components/ScriptGenerator';
import { TroubleshootingAccordion } from './components/TroubleshootingAccordion';
import { BackendRunnerView } from './components/BackendRunnerView';
import { WikiView } from './components/WikiView';
import { VersionLogView } from './components/VersionLogView';
import { Toast } from './components/Toast';

const THEME_STORAGE_KEY = 'chromeos-flex-web-theme';

interface BackendBuildsResponse {
  builds: RecoveryBuild[];
  rawCount: number;
  cached: boolean;
  fetchedAt: string;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') {
        return false;
      }
      return true;
    } catch {
      return true;
    }
  });

  const [activeView, setActiveView] = useState<ActiveView>('builder');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [builds, setBuilds] = useState<RecoveryBuild[]>(CACHED_FALLBACK_BUILDS);
  const [selectedBuildId, setSelectedBuildId] = useState<string>(CACHED_FALLBACK_BUILDS[0].id);
  const [feedSource, setFeedSource] = useState<FeedSourceKind>('cached');
  const [feedNotice, setFeedNotice] = useState<string | null>(
    'Connecting to backend machine to pull live official ChromeOS Flex builds...'
  );
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  const [verifications, setVerifications] = useState<Record<string, BuildVerification>>({});
  const [inspections, setInspections] = useState<Record<string, ZipInspectionResult>>({});
  const [busyBuildId, setBusyBuildId] = useState<string | null>(null);

  const [selectedTargetId, setSelectedTargetId] = useState<BootTargetId>('virtualbox');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors inside restricted iframes.
    }
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, text, kind });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const handleCopyText = useCallback(
    (value: string, label: string) => {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(value)
          .then(() => showToast(label, 'success'))
          .catch(() => {
            fallbackCopy(value, label, showToast);
          });
      } else {
        fallbackCopy(value, label, showToast);
      }
    },
    [showToast]
  );

  const selectedBuild =
    builds.find((item) => item.id === selectedBuildId) ?? builds[0] ?? CACHED_FALLBACK_BUILDS[0];
  const selectedTarget = getBootTargetById(selectedTargetId);
  const latestVersion = VERSION_LOG[0]?.version ?? '1.1';

  const handleFetchOfficial = useCallback(
    async (forceRefresh = true, silentToast = false) => {
      setIsFetching(true);
      try {
        const res = await fetch(`/api/recovery-builds${forceRefresh ? '?refresh=1' : ''}`);
        if (!res.ok) {
          throw new Error(`Backend HTTP ${res.status}`);
        }
        const data = (await res.json()) as BackendBuildsResponse;
        if (!Array.isArray(data.builds) || data.builds.length === 0) {
          throw new Error('No reven builds returned from backend');
        }

        setBuilds(data.builds);
        setSelectedBuildId((prev) => {
          const prevChannel = builds.find((b) => b.id === prev)?.channel ?? 'stable';
          return data.builds.find((b) => b.channel === prevChannel)?.id ?? data.builds[0].id;
        });
        setFeedSource('live');
        setLastUpdated(new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setFeedNotice(
          `Pulled ${data.builds.length} live official reven channel builds from ${data.rawCount} Google feed entries via backend.`
        );
        if (!silentToast) {
          showToast(`Fetched ${data.builds.length} live official builds via backend`, 'success');
        }
      } catch {
        setBuilds(CACHED_FALLBACK_BUILDS);
        setFeedSource('cached');
        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setFeedNotice(
          'Backend could not reach Google right now. Showing verified offline RevenMPKeys-v11 snapshot — or click Paste Raw JSON.'
        );
        if (!silentToast) {
          showToast('Live feed unavailable; using verified offline snapshot', 'warning');
        }
      } finally {
        setIsFetching(false);
      }
    },
    [builds, showToast]
  );

  // Auto-pull real live builds through the backend machine on initial load
  useEffect(() => {
    void handleFetchOfficial(false, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerifyBuild = useCallback(
    async (build: RecoveryBuild) => {
      setBusyBuildId(build.id);
      try {
        const res = await fetch('/api/verify-build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: build.url }),
        });
        const data = (await res.json()) as BuildVerification & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        setVerifications((prev) => ({ ...prev, [build.id]: data }));
        if (data.exists) {
          showToast(`${build.channelLabel} verified: HTTP ${data.status} OK`, 'success');
        } else {
          showToast(`${build.channelLabel} returned HTTP ${data.status}`, 'warning');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Verification failed', 'warning');
      } finally {
        setBusyBuildId(null);
      }
    },
    [showToast]
  );

  const handleInspectZip = useCallback(
    async (build: RecoveryBuild) => {
      setBusyBuildId(build.id);
      try {
        const res = await fetch('/api/inspect-zip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: build.url }),
        });
        const data = (await res.json()) as ZipInspectionResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        setInspections((prev) => ({ ...prev, [build.id]: data }));
        const entryName = data.entries[0]?.filename;
        showToast(
          entryName ? `Verified inner image: ${entryName}` : 'Inspected remote archive trailer',
          'success'
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Archive inspection failed', 'warning');
      } finally {
        setBusyBuildId(null);
      }
    },
    [showToast]
  );

  const handleImportRawJson = useCallback(
    (rawText: string): { ok: boolean; error?: string } => {
      try {
        const parsedJson: unknown = JSON.parse(rawText);
        const result = parseRecoveryFeedJson(parsedJson, 'manual');
        if (result.builds.length === 0) {
          return {
            ok: false,
            error: result.error ?? 'No valid ChromeOS Flex (reven) entries found.',
          };
        }

        setBuilds(result.builds);
        setSelectedBuildId(result.builds[0].id);
        setFeedSource('manual');
        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setFeedNotice(
          `Loaded ${result.builds.length} reven channel build(s) locally from pasted JSON (${result.totalEntriesInspected} total entries inspected).`
        );
        showToast(`Imported ${result.builds.length} build(s) from raw JSON`, 'success');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? `Invalid JSON syntax: ${err.message}`
              : 'Invalid JSON syntax. Verify brackets and quotes.',
        };
      }
    },
    [showToast]
  );

  const handleResetCached = useCallback(() => {
    setBuilds(CACHED_FALLBACK_BUILDS);
    setSelectedBuildId(CACHED_FALLBACK_BUILDS[0].id);
    setFeedSource('cached');
    setLastUpdated(null);
    setFeedNotice(
      'Reset to verified snapshot. Click Fetch Latest Official Builds to query Google live via backend.'
    );
    showToast('Restored verified offline snapshot', 'info');
  }, [showToast]);

  const navigateTo = (view: ActiveView, anchorId?: string) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'builder', label: 'Builder' },
    { id: 'runner', label: 'Backend Runner' },
    { id: 'wiki', label: 'Wiki' },
    { id: 'versions', label: 'Version Log' },
  ];

  const feedStatusBadgeText =
    feedSource === 'live'
      ? 'Backend Live Feed'
      : feedSource === 'manual'
        ? 'Manual JSON'
        : 'Verified Snapshot';

  const peakDiskGb = Math.max(
    10,
    Math.ceil(
      (selectedBuild.zipFilesizeBytes + selectedBuild.uncompressedBytes) / 1024 ** 3 +
        selectedTarget.extraOverheadGb +
        1
    )
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#fff7ed] dark:bg-[#120b07] text-[#1c0f07] dark:text-[#fff7ed] transition-colors">
      {/* Zone-disciplined 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#fff7ed] dark:bg-[#120b07] border-b-2 border-[#ea580c]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigateTo('builder')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            <BrandMarkSvg className="w-8 h-8 shrink-0" />
            <span className="font-bold text-lg tracking-tight text-[#1c0f07] dark:text-[#fff7ed] whitespace-nowrap">
              ChromeOS Flex Web
            </span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#ea580c] text-[#9a3412] dark:text-[#fb923c]'
                      : 'border-transparent text-[#5c341d] dark:text-[#e9c8b0] hover:text-[#9a3412] dark:hover:text-[#ffedd5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveView('builder');
                void handleFetchOfficial(true, false);
              }}
              disabled={isFetching}
              className="btn-orange-primary !hidden sm:!inline-flex !min-h-[38px] !py-1.5 !px-4"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Fetching...' : 'Fetch Builds'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden btn-orange-secondary !min-h-[38px] !p-2"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#fdba74] dark:border-[#4d2c19] bg-[#ffedd5] dark:bg-[#1b120c] px-4 py-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`btn-orange-tab w-full ${
                    activeView === item.id ? 'btn-orange-tab-active' : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('builder');
                void handleFetchOfficial(true, false);
              }}
              disabled={isFetching}
              className="btn-orange-primary w-full sm:hidden"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Fetching...' : 'Fetch Latest Official Builds'}</span>
            </button>
          </div>
        )}
      </header>

      {/* Status Bar & Theme Switch */}
      <div className="bg-[#ffedd5] dark:bg-[#1b120c] border-b border-[#fdba74] dark:border-[#4d2c19]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#5c341d] dark:text-[#fdba74] min-w-0">
            <span className="font-semibold text-[#9a3412] dark:text-[#ffedd5]">
              Board: <span className="font-mono">{FLEX_BOARD_NAME}</span>
            </span>
            <span aria-hidden="true" className="text-[#c2410c] dark:text-[#ea580c]">
              ·
            </span>
            <span className="font-semibold text-[#9a3412] dark:text-[#fb923c]">
              {feedStatusBadgeText}
            </span>
            <span aria-hidden="true" className="text-[#c2410c] dark:text-[#ea580c] hidden sm:inline">
              ·
            </span>
            <span className="font-mono truncate max-w-[320px] sm:max-w-[460px] hidden sm:inline text-[#7c4a2d] dark:text-[#e9c8b0]">
              {OFFICIAL_RECOVERY_FEED_URL}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="btn-orange-secondary !min-h-[34px] !py-1 !px-3 !text-xs"
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} orange theme`}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1220px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeView === 'runner' ? (
          <BackendRunnerView
            selectedBuild={selectedBuild}
            selectedTarget={selectedTarget}
            onBackToBuilder={() => navigateTo('builder')}
            onJobBuildReceived={(liveBuild) => {
              setBuilds((prev) => {
                const exists = prev.some((b) => b.channel === liveBuild.channel);
                if (!exists) {
                  return [liveBuild, ...prev];
                }
                return prev.map((b) => (b.channel === liveBuild.channel ? liveBuild : b));
              });
              setSelectedBuildId(liveBuild.id);
              setFeedSource('live');
            }}
            onNotify={showToast}
          />
        ) : activeView === 'wiki' ? (
          <WikiView
            articles={WIKI_ARTICLES}
            targets={BOOT_TARGETS}
            onBackToBuilder={() => navigateTo('builder')}
          />
        ) : activeView === 'versions' ? (
          <VersionLogView
            entries={VERSION_LOG}
            onBackToBuilder={() => navigateTo('builder')}
          />
        ) : (
          <div className="space-y-12 sm:space-y-14">
            {/* Pure solid orange Home Hero Section */}
            <section className="rounded-2xl bg-[#c2410c] dark:bg-[#b83a09] border-2 border-[#7c2d12] dark:border-[#fdba74] p-6 sm:p-8 lg:p-10 text-white">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <p className="text-xs font-semibold text-[#ffedd5] tracking-wide">
                    Live Backend Recovery Utility · Version {latestVersion}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.1] tracking-tight text-white">
                    Build bootable ChromeOS Flex images from your browser
                  </h1>
                  <p className="text-sm sm:text-base text-[#ffedd5] leading-relaxed max-w-xl">
                    Backed by a live Node.js server that pulls Google&apos;s real <span className="font-mono font-semibold">reven</span> feed, confirms every <span className="font-mono">.bin.zip</span> exists on Google&apos;s CDN, inspects the inner disk image, and exports ready-to-run setup scripts.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('builder', 'step-1')}
                      className="btn-orange-hero"
                    >
                      <ArrowDown className="w-4 h-4" />
                      <span>Start Step 1</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('runner')}
                      className="btn-orange-secondary"
                    >
                      <Server className="w-4 h-4" />
                      <span>Open Backend Runner</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('builder', 'step-3')}
                      className="btn-orange-secondary"
                    >
                      <Terminal className="w-4 h-4" />
                      <span>Script Generator</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <HeroPipelineSvg className="w-full h-auto" />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#fdba74] grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <div>
                  <p className="text-xs text-[#ffedd5]">Selected Build</p>
                  <p className="text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5 truncate">
                    {selectedBuild.channelLabel} · {selectedBuild.platformVersion}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#ffedd5]">Archive Download</p>
                  <p className="text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5">
                    {formatBytes(selectedBuild.zipFilesizeBytes)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#ffedd5]">Selected Target</p>
                  <p className="text-base sm:text-lg font-bold mt-0.5 truncate">
                    {selectedTarget.shortTitle} ({selectedTarget.outputExtension})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#ffedd5]">Recommended Free Disk</p>
                  <p className="text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5">
                    {peakDiskGb} GB minimum
                  </p>
                </div>
              </div>
            </section>

            {/* Step 1: Fetch Official ChromeOS Flex Build */}
            <BuildFetcher
              builds={builds}
              selectedBuild={selectedBuild}
              feedSource={feedSource}
              feedNotice={feedNotice}
              lastUpdated={lastUpdated}
              isFetching={isFetching}
              verifications={verifications}
              inspections={inspections}
              busyBuildId={busyBuildId}
              onSelectBuild={(build) => {
                setSelectedBuildId(build.id);
                showToast(`Selected ${build.channelLabel} (${build.platformVersion})`, 'info');
              }}
              onFetchOfficial={() => void handleFetchOfficial(true, false)}
              onVerifyBuild={(build) => void handleVerifyBuild(build)}
              onInspectZip={(build) => void handleInspectZip(build)}
              onImportRawJson={handleImportRawJson}
              onResetCached={handleResetCached}
              onCopyText={handleCopyText}
            />

            <hr className="border-[#fdba74] dark:border-[#3a2214]" />

            {/* Step 2: Choose Your Boot Target */}
            <BootTargetSelector
              targets={BOOT_TARGETS}
              selectedTarget={selectedTarget}
              selectedBuild={selectedBuild}
              onSelectTarget={(targetId) => {
                setSelectedTargetId(targetId);
                const t = getBootTargetById(targetId);
                showToast(`Switched target to ${t.shortTitle} (${t.outputExtension})`, 'info');
              }}
            />

            <hr className="border-[#fdba74] dark:border-[#3a2214]" />

            {/* Step 3: Automated Setup Script Generator */}
            <ScriptGenerator
              build={selectedBuild}
              target={selectedTarget}
              onCopyText={handleCopyText}
              onNotify={showToast}
            />

            <hr className="border-[#fdba74] dark:border-[#3a2214]" />

            {/* Step 4: Boot Troubleshooting Checklist */}
            <TroubleshootingAccordion
              items={TROUBLESHOOTING_ITEMS}
              selectedTarget={selectedTarget}
              onCopyText={handleCopyText}
            />
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t-2 border-[#ea580c] bg-[#ffedd5] dark:bg-[#1b120c] mt-12">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#5c341d] dark:text-[#fdba74]">
          <div className="flex items-center gap-2.5">
            <BrandMarkSvg className="w-6 h-6 shrink-0" />
            <span className="font-semibold text-[#1c0f07] dark:text-[#fff7ed]">
              ChromeOS Flex Web
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Version {latestVersion}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('runner')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#9a3412] dark:text-[#fdba74] hover:underline cursor-pointer"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Backend Runner</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('wiki')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#9a3412] dark:text-[#fdba74] hover:underline cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Wiki</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('versions')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#9a3412] dark:text-[#fdba74] hover:underline cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Version Log</span>
            </button>
            <a
              href={OFFICIAL_RECOVERY_FEED_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#9a3412] dark:text-[#fdba74] hover:underline"
            >
              Official Recovery Feed
            </a>
          </div>
        </div>
      </footer>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function fallbackCopy(
  value: string,
  label: string,
  onDone: (text: string, kind?: ToastMessage['kind']) => void
) {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    onDone(label, 'success');
  } catch {
    onDone('Clipboard unavailable in this browser context', 'warning');
  }
}
