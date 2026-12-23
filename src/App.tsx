import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, RotateCcw, SlidersHorizontal, Sun } from 'lucide-react';
import { AboutModal } from './components/AboutModal';
import { Logo } from './components/Logo';
import { ProfileView } from './components/ProfileView';
import { ResultItem } from './components/ResultItem';
import { ResultSkeleton } from './components/ResultSkeleton';
import { SearchInput } from './components/SearchInput';
import { SettingsPanel } from './components/SettingsPanel';
import { useSettings } from './hooks/useSettings';
import { fetchSearchResults, fetchServiceStatus, logResultSelection } from './lib/api';
import { QUICK_DISCOVERY_QUERIES } from './shared/constants';
import type {
  ConnectionFilter,
  ContentTypeFilter,
  SearchResponse,
  SearchResultItem,
  SuggestionItem,
} from './shared/types';

function readInitialLocationState(): {
  view: 'home' | 'results';
  query: string;
  contentType?: ContentTypeFilter;
} {
  if (typeof window === 'undefined') return { view: 'home', query: '' };
  const params = new URLSearchParams(window.location.search);
  const rawType = params.get('type');
  const contentType: ContentTypeFilter | undefined =
    rawType === 'all' ||
    rawType === 'websites' ||
    rawType === 'profiles' ||
    rawType === 'onchain_profiles' ||
    rawType === 'offchain_profiles'
      ? rawType
      : undefined;
  if (params.has('q') || contentType) {
    return { view: 'results', query: params.get('q') ?? '', contentType };
  }
  return { view: 'home', query: '' };
}

const PAGE_SIZE = 10;

export default function App() {
  const {
    settings,
    resolvedTheme,
    currentLanguage,
    updateSettings,
    resetFilters,
    toggleTheme,
  } = useSettings();

  const initial = readInitialLocationState();
  const [view, setView] = useState<'home' | 'results'>(initial.view);
  const [inputValue, setInputValue] = useState(initial.query);
  const [activeQuery, setActiveQuery] = useState(initial.query);

  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [activeProfileDomain, setActiveProfileDomain] = useState<string | null>(null);
  const [lastSnapshotDate, setLastSnapshotDate] = useState('2026-12-23');
  const [scanTimestamp, setScanTimestamp] = useState('2026-12-23 00:53 UTC');
  const [blockHeight, setBlockHeight] = useState<number>(360826);
  const [indexCounts, setIndexCounts] = useState<{
    websites: number;
    onchainProfiles: number;
    offchainProfiles: number;
  } | null>(null);

  const searchAbortRef = useRef<AbortController | null>(null);

  // Sync URL ?type= filter on initial mount if present
  useEffect(() => {
    if (initial.contentType && initial.contentType !== settings.contentType) {
      updateSettings({ contentType: initial.contentType });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchServiceStatus()
      .then((res) => {
        if (res.lastSnapshotDate) setLastSnapshotDate(res.lastSnapshotDate);
        if (res.scanTimestampDisplay) setScanTimestamp(res.scanTimestampDisplay);
        if (typeof res.blockHeight === 'number') setBlockHeight(res.blockHeight);
        setIndexCounts({
          websites: res.totalWebsites,
          onchainProfiles: res.totalOnchainProfiles ?? 0,
          offchainProfiles: res.totalOffchainProfiles ?? 0,
        });
      })
      .catch(() => {
        // Keep fallback snapshot metadata
      });
  }, []);

  // Sync page title & canonical URL for SEO without exposing private query data unnecessarily
  useEffect(() => {
    if (view === 'results') {
      if (activeQuery.trim()) {
        document.title = 'Search results — DSEARCH';
      } else if (settings.contentType === 'websites') {
        document.title = 'Indexed Websites — DSEARCH';
      } else if (settings.contentType === 'onchain_profiles') {
        document.title = 'On-Chain Profiles — DSEARCH';
      } else if (settings.contentType === 'offchain_profiles') {
        document.title = 'Off-Chain Profiles — DSEARCH';
      } else {
        document.title = 'All Indexed Entries — DSEARCH';
      }
    } else {
      document.title = 'DSEARCH — Handshake (HNS) Decentralized Web Search';
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      const origin = window.location.origin;
      const basePath = window.location.pathname || '/';
      canonical.setAttribute('href', `${origin}${basePath}`);
    }
  }, [view, activeQuery, settings.contentType]);

  // Listen to browser Back/Forward
  useEffect(() => {
    const onPopState = () => {
      const next = readInitialLocationState();
      setView(next.view);
      setInputValue(next.query);
      setActiveQuery(next.query);
      if (next.contentType) {
        updateSettings({ contentType: next.contentType });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [updateSettings]);

  // Execute search whenever activeQuery, view, or relevant settings change
  useEffect(() => {
    if (view !== 'results') return;

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setLoading(true);
    setError(null);

    fetchSearchResults(activeQuery, settings, {
      offset: 0,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setSearchData(res);
        setResults(res.results);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setError('Unable to load search results right now. Please try again.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [view, activeQuery, settings.domainScope, settings.contentType, settings.connectionType, settings.language]);

  const navigateToSearch = useCallback((query: string) => {
    const trimmed = query.trim();
    setInputValue(trimmed);
    setActiveQuery(trimmed);
    setView('results');

    const url = new URL(window.location.href);
    url.searchParams.set('q', trimmed);
    url.searchParams.delete('type');
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToContentType = useCallback(
    (contentType: ContentTypeFilter) => {
      updateSettings({
        contentType,
        domainScope: 'tld',
        connectionType: 'all',
      });
      setInputValue('');
      setActiveQuery('');
      setView('results');

      const url = new URL(window.location.href);
      url.searchParams.set('q', '');
      if (contentType === 'all') {
        url.searchParams.delete('type');
      } else {
        url.searchParams.set('type', contentType);
      }
      window.history.pushState({}, '', `${url.pathname}${url.search}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [updateSettings],
  );

  const navigateHome = useCallback(() => {
    setView('home');
    setInputValue('');
    setActiveQuery('');
    setSearchData(null);
    setResults([]);
    setError(null);
    const url = new URL(window.location.href);
    url.search = '';
    window.history.pushState({}, '', url.pathname);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleLoadMore = async () => {
    if (!searchData || !searchData.hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchSearchResults(activeQuery, settings, {
        offset: results.length,
        limit: PAGE_SIZE,
      });
      setSearchData(next);
      setResults((prev) => {
        const existingIds = new Set(prev.map((r) => r.id));
        const uniqueNext = next.results.filter((r) => !existingIds.has(r.id));
        return [...prev, ...uniqueNext];
      });
    } catch {
      setError('Failed to load additional results.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleWebsiteSelect = (item: SearchResultItem | SuggestionItem) => {
    logResultSelection({
      query: activeQuery || inputValue,
      resultCount: searchData?.total ?? 0,
      selectedResult: item.url,
    });
  };

  const handleProfileOpen = (domain: string) => {
    logResultSelection({
      query: activeQuery || inputValue,
      resultCount: searchData?.total ?? 0,
      selectedResult: `hns://${domain}/`,
    });
    setActiveProfileDomain(domain);
  };

  const hasNonDefaultFilters =
    settings.domainScope !== 'tld' ||
    settings.contentType !== 'all' ||
    settings.connectionType !== 'all' ||
    settings.language !== 'EN';

  const activeFilterSummary: string[] = [];
  if (settings.domainScope !== 'tld') {
    activeFilterSummary.push(
      settings.domainScope === 'sld' ? 'Scope: SLD' : 'Scope: TLD & SLD',
    );
  }
  if (settings.contentType !== 'all') {
    const labelMap: Record<Exclude<ContentTypeFilter, 'all'>, string> = {
      websites: 'Websites only',
      profiles: 'Profiles only',
      onchain_profiles: 'On-chain profiles only',
      offchain_profiles: 'Off-chain profiles only',
    };
    activeFilterSummary.push(labelMap[settings.contentType]);
  }
  if (settings.connectionType === 'dnssec') {
    activeFilterSummary.push('DNSSEC only');
  }
  if (settings.language !== 'EN') {
    activeFilterSummary.push(`Language: ${currentLanguage.name} (${currentLanguage.code})`);
  }

  const footerIndexLinks = indexCounts ? (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 tabular-nums">
      <button
        type="button"
        onClick={() => navigateToContentType('websites')}
        className="hover:text-[#4263EB] dark:hover:text-[#8096FF] hover:underline underline-offset-2 transition-colors cursor-pointer"
      >
        {indexCounts.websites.toLocaleString('en-US')}{' '}
        {indexCounts.websites === 1 ? 'website' : 'websites'}
      </button>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={() => navigateToContentType('onchain_profiles')}
        className="hover:text-[#4263EB] dark:hover:text-[#8096FF] hover:underline underline-offset-2 transition-colors cursor-pointer"
      >
        {indexCounts.onchainProfiles.toLocaleString('en-US')} on-chain{' '}
        {indexCounts.onchainProfiles === 1 ? 'profile' : 'profiles'}
      </button>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={() => navigateToContentType('offchain_profiles')}
        className="hover:text-[#4263EB] dark:hover:text-[#8096FF] hover:underline underline-offset-2 transition-colors cursor-pointer"
      >
        {indexCounts.offchainProfiles.toLocaleString('en-US')} off-chain{' '}
        {indexCounts.offchainProfiles === 1 ? 'profile' : 'profiles'}
      </button>
    </div>
  ) : null;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#101216] text-[#17191F] dark:text-[#F3F4F6] transition-colors duration-150">
      {view === 'home' ? (
        <>
          {/* Minimal Homepage Header */}
          <header className="w-full px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={navigateHome}
              aria-label="DSEARCH Home"
              className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4263EB] rounded-md cursor-pointer"
            >
              <Logo />
            </button>

            <nav
              aria-label="Header actions"
              className="flex items-center gap-1 sm:gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[13.5px] font-medium text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open search settings"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors shrink-0 cursor-pointer"
              >
                <SlidersHorizontal size={17} strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors shrink-0 cursor-pointer"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun size={17} strokeWidth={1.85} />
                ) : (
                  <Moon size={17} strokeWidth={1.85} />
                )}
              </button>
            </nav>
          </header>

          {/* Centered Search Hero */}
          <main className="flex-1 flex flex-col items-center justify-center px-5 sm:px-6 pb-20 sm:pb-28 pt-8">
            <div className="w-full max-w-[580px] flex flex-col items-center text-center animate-dsearch-in">
              <h1
                className="text-[clamp(2rem,4.4vw,3.15rem)] font-bold tracking-[-0.03em] leading-[1.12] text-[#17191F] dark:text-[#F3F4F6]"
                style={{ textWrap: 'balance' }}
              >
                Search The Root
              </h1>

              <p className="mt-3.5 text-[15px] sm:text-[16.5px] leading-[1.5] text-[#737984] dark:text-[#9CA3AF] max-w-[52ch]">
                Discover decentralized websites, identities on the non-slave rootzone.
              </p>

              <div className="mt-7 w-full text-start">
                <SearchInput
                  value={inputValue}
                  onChange={setInputValue}
                  onSubmit={navigateToSearch}
                  onSelectProfile={handleProfileOpen}
                  onSelectWebsite={handleWebsiteSelect}
                  settings={settings}
                  variant="hero"
                  autoFocusDesktop
                />
              </div>

              {/* Clean unboxed discovery shortcuts */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-[12.5px] text-[#737984] dark:text-[#9CA3AF]">
                <span>Try:</span>
                {QUICK_DISCOVERY_QUERIES.map((q, idx) => (
                  <span key={q} className="inline-flex items-center gap-2">
                    {idx > 0 && (
                      <span aria-hidden="true" className="opacity-45">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => navigateToSearch(q)}
                      className="text-[#737984] dark:text-[#9CA3AF] hover:text-[#4263EB] dark:hover:text-[#8096FF] hover:underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  </span>
                ))}
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => navigateToSearch('')}
                  className="text-[#4263EB] dark:text-[#8096FF] font-medium hover:underline underline-offset-2 cursor-pointer"
                >
                  Browse all indexed
                </button>
              </div>
            </div>
          </main>

          {/* Minimal Footer */}
          <footer className="w-full px-5 sm:px-8 py-4 border-t border-[#E8EAED] dark:border-[#292D35] flex flex-col md:flex-row items-center justify-between gap-2 text-[12px] text-[#737984] dark:text-[#9CA3AF]">
            <span>dsearch · Search the decentralized web.</span>
            {footerIndexLinks}
            <div className="flex flex-wrap items-center justify-center gap-2 tabular-nums">
              <span>HNS Block {blockHeight.toLocaleString('en-US')}</span>
              <span aria-hidden="true">·</span>
              <span>{scanTimestamp}</span>
            </div>
          </footer>
        </>
      ) : (
        <>
          {/* Compact Results Header */}
          <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-[#101216]/95 backdrop-blur-sm border-b border-[#E8EAED] dark:border-[#292D35]">
            <div className="px-4 sm:px-8 py-3 flex items-center gap-3 sm:gap-6">
              <button
                type="button"
                onClick={navigateHome}
                aria-label="Return to DSEARCH homepage"
                className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4263EB] rounded-md cursor-pointer"
              >
                <Logo compact />
              </button>

              <div className="flex-1 min-w-0 max-w-[680px]">
                <SearchInput
                  value={inputValue}
                  onChange={setInputValue}
                  onSubmit={navigateToSearch}
                  onSelectProfile={handleProfileOpen}
                  onSelectWebsite={handleWebsiteSelect}
                  settings={settings}
                  variant="header"
                />
              </div>

              <div className="ms-auto flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setAboutOpen(true)}
                  className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors whitespace-nowrap cursor-pointer"
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open search settings"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal size={17} strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors cursor-pointer"
                >
                  {resolvedTheme === 'dark' ? (
                    <Sun size={17} strokeWidth={1.85} />
                  ) : (
                    <Moon size={17} strokeWidth={1.85} />
                  )}
                </button>
              </div>
            </div>

            {/* Inline Content Type & Security Filter Tabs */}
            <div className="px-4 sm:px-8 lg:ps-[156px] flex items-center gap-5 overflow-x-auto no-scrollbar">
              {(
                [
                  { value: 'all', label: 'All' },
                  { value: 'websites', label: 'Websites' },
                  { value: 'onchain_profiles', label: 'On-chain profiles' },
                  { value: 'offchain_profiles', label: 'Off-chain profiles' },
                ] as Array<{ value: ContentTypeFilter; label: string }>
              ).map((tab) => {
                const active = settings.contentType === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => updateSettings({ contentType: tab.value })}
                    className={`relative py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                      active
                        ? 'text-[#4263EB] dark:text-[#8096FF] border-[#4263EB] dark:border-[#8096FF]'
                        : 'text-[#737984] dark:text-[#9CA3AF] border-transparent hover:text-[#17191F] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <span className="h-3.5 w-px bg-[#E8EAED] dark:bg-[#292D35] shrink-0" aria-hidden="true" />

              {(
                [
                  { value: 'all', label: 'All connections' },
                  { value: 'dnssec', label: 'DNSSEC only' },
                ] as Array<{ value: ConnectionFilter; label: string }>
              ).map((opt) => {
                const active = settings.connectionType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateSettings({ connectionType: opt.value })}
                    className={`py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                      active
                        ? 'text-[#17191F] dark:text-[#F3F4F6] border-[#17191F] dark:border-[#F3F4F6]'
                        : 'text-[#737984] dark:text-[#9CA3AF] border-transparent hover:text-[#17191F] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Left-aligned Desktop Results Column (~760px max) */}
          <main className="flex-1 w-full px-4 sm:px-8 lg:ps-[156px] pt-5 pb-16">
            <div className="w-full max-w-[760px]">
              {/* Results meta summary */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-3 border-b border-[#E8EAED] dark:border-[#292D35] text-[12.5px] text-[#737984] dark:text-[#9CA3AF]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                  {loading ? (
                    <span>Searching Handshake index…</span>
                  ) : searchData ? (
                    <>
                      <span>
                        {searchData.total} {searchData.total === 1 ? 'result' : 'results'}
                        {activeQuery.trim() ? ` for “${activeQuery.trim()}”` : ' in static index'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {settings.domainScope === 'tld'
                          ? 'TLD scope'
                          : settings.domainScope === 'sld'
                          ? 'SLD scope'
                          : 'TLD & SLD scope'}
                      </span>
                      {activeFilterSummary
                        .filter((s) => !s.startsWith('Scope:'))
                        .map((label) => (
                          <span key={label} className="inline-flex items-center gap-2">
                            <span aria-hidden="true">·</span>
                            <span className="text-[#17191F] dark:text-[#F3F4F6] font-medium">
                              {label}
                            </span>
                          </span>
                        ))}
                    </>
                  ) : null}
                </div>

                <div className="flex items-center gap-3">
                  {hasNonDefaultFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      Reset filters
                    </button>
                  )}
                  <span className="text-[12px] text-[#737984]/85 dark:text-[#9CA3AF]/80">
                    Static index
                  </span>
                </div>
              </div>

              {/* Error State */}
              {error && (
                <div className="my-8 rounded-xl border border-[#D94B4B]/30 bg-[#D94B4B]/5 px-5 py-4 text-[14px] text-[#17191F] dark:text-[#F3F4F6]">
                  {error}
                </div>
              )}

              {/* Loading State */}
              {loading && <ResultSkeleton count={5} />}

              {/* Empty State */}
              {!loading && !error && results.length === 0 && (
                <div className="py-16 text-start">
                  <h2 className="text-[20px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                    No results found
                  </h2>
                  <p className="mt-2 text-[14.5px] text-[#737984] dark:text-[#9CA3AF] max-w-[52ch]">
                    Try another search or adjust your search settings.
                    {settings.domainScope === 'sld' &&
                      ' Note: the current static snapshot only contains Handshake TLD entries.'}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {hasNonDefaultFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-4 py-2 rounded-xl text-[13.5px] font-medium bg-[#17191F] text-white hover:bg-[#2a2e38] dark:bg-[#F3F4F6] dark:text-[#101216] dark:hover:bg-white transition-colors cursor-pointer"
                      >
                        Clear filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigateToSearch('')}
                      className="px-4 py-2 rounded-xl text-[13.5px] font-medium border border-[#E8EAED] dark:border-[#292D35] text-[#17191F] dark:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20] transition-colors cursor-pointer"
                    >
                      Show all indexed entries
                    </button>
                  </div>
                </div>
              )}

              {/* Results List */}
              {!loading && !error && results.length > 0 && (
                <section aria-label="Search results" className="animate-dsearch-in">
                  {results.map((item) => (
                    <ResultItem
                      key={item.id}
                      item={item}
                      onOpenProfile={handleProfileOpen}
                      onSelectWebsite={handleWebsiteSelect}
                    />
                  ))}

                  {/* Load More Pagination */}
                  {searchData?.hasMore && (
                    <div className="pt-8">
                      <button
                        type="button"
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#20242c] transition-colors disabled:opacity-60 cursor-pointer tabular-nums"
                      >
                        {loadingMore
                          ? 'Loading more…'
                          : `Load more results (${searchData.total - results.length} remaining)`}
                      </button>
                    </div>
                  )}

                  {!searchData?.hasMore && results.length > 0 && (
                    <p className="pt-8 text-[12.5px] text-[#737984] dark:text-[#9CA3AF]">
                      End of indexed results · HNS block {blockHeight.toLocaleString('en-US')} snapshot ({lastSnapshotDate}). Loaded statically from JSON.
                    </p>
                  )}
                </section>
              )}
            </div>
          </main>

          {/* Compact Results Footer */}
          <footer className="w-full px-4 sm:px-8 lg:ps-[156px] py-5 border-t border-[#E8EAED] dark:border-[#292D35] text-[12px] text-[#737984] dark:text-[#9CA3AF]">
            <div className="max-w-[760px] flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-2 tabular-nums">
              {footerIndexLinks ?? <span>dsearch · Search the decentralized web.</span>}
              <span>Block {blockHeight.toLocaleString('en-US')} · {scanTimestamp}</span>
            </div>
          </footer>
        </>
      )}

      {/* Drawers & Modals */}
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
        onResetFilters={resetFilters}
      />

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

      {activeProfileDomain && (
        <ProfileView
          domain={activeProfileDomain}
          onClose={() => setActiveProfileDomain(null)}
        />
      )}
    </div>
  );
}
