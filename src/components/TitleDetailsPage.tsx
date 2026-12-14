import {
  ArrowLeft,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Film,
  Grip,
  Play,
  Plus,
  Search,
  Share2,
  Star,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {Language, Translations, TrendingItem} from '../i18n';
import {
  fetchTmdbDetails,
  fetchTmdbSeason,
  searchTmdbCatalog,
  type TmdbDetailsPayload,
  type TmdbEpisodeItem,
} from '../lib/tmdbClient';
import type {AccountModalLaunch} from './AccountModal';
import {
  type CatalogGenreFilter,
  type CatalogNavSection,
  LandscapeTitleCard,
} from './CatalogScreen';
import {KinooScrollLogo, KinooWordmark} from './KinooWordmark';
import {ProfileHoverMenu} from './ProfileHoverMenu';

export type TitleReaction = 'like' | 'dislike' | null;
type DetailsTab = 'episodes' | 'related' | 'details';

interface TitleDetailsPageProps {
  item: TrendingItem;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  copy: Translations['catalog'];
  homeAria: string;
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  myList: TrendingItem[];
  continueProgress?: number;
  reaction: TitleReaction;
  onSetReaction: (item: TrendingItem, reaction: TitleReaction) => void;
  onToggleMyList: (item: TrendingItem) => void;
  onPlayTitle: (item: TrendingItem) => void;
  onSelectTitle: (item: TrendingItem) => void;
  onBackToCatalog: (targetSection?: CatalogNavSection, targetGenre?: CatalogGenreFilter) => void;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onViewLanding: () => void;
  onSignOut: () => void;
}

function preloadImageUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), 4500);
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
}

function formatEpisodeDuration(minutes: number | undefined, minSuffix: string): string {
  if (!minutes || minutes <= 0) return '';
  return `${minutes} ${minSuffix}`;
}

function mapGenreNameToFilter(genreName: string): CatalogGenreFilter {
  const norm = genreName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (norm.includes('acao') || norm.includes('action') || norm.includes('accion') || norm.includes('aventura')) {
    return 'action';
  }
  if (norm.includes('drama')) return 'drama';
  if (norm.includes('comedia') || norm.includes('comedy')) return 'comedy';
  if (norm.includes('ficcao') || norm.includes('sci-fi') || norm.includes('ciencia') || norm.includes('fantasia') || norm.includes('fantasy')) {
    return 'scifi';
  }
  if (norm.includes('suspense') || norm.includes('thriller') || norm.includes('misterio') || norm.includes('crime') || norm.includes('terror')) {
    return 'thriller';
  }
  if (norm.includes('animacao') || norm.includes('animation') || norm.includes('animacion') || norm.includes('familia') || norm.includes('family')) {
    return 'animation';
  }
  return 'all';
}

function getProgressBarWidthClass(progress: number): string {
  if (progress >= 82) return 'w-4/5';
  if (progress >= 65) return 'w-2/3';
  if (progress >= 45) return 'w-1/2';
  if (progress >= 28) return 'w-1/3';
  return 'w-1/4';
}

export function TitleDetailsPage({
  item,
  language,
  onChangeLanguage,
  copy,
  homeAria,
  activeAvatarUrl,
  activeDisplayName,
  myList,
  continueProgress = 0,
  reaction,
  onSetReaction,
  onToggleMyList,
  onPlayTitle,
  onSelectTitle,
  onBackToCatalog,
  onOpenAccount,
  onViewLanding,
  onSignOut,
}: TitleDetailsPageProps) {
  const isSeries = item.mediaType === 'tv';
  const dp = copy.detailsPage;

  const [details, setDetails] = useState<TmdbDetailsPayload | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(true);
  const [logoError, setLogoError] = useState(false);

  const [activeTab, setActiveTab] = useState<DetailsTab>(isSeries ? 'episodes' : 'related');
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);
  const [episodes, setEpisodes] = useState<TmdbEpisodeItem[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState<boolean>(false);

  const [showInlineTrailer, setShowInlineTrailer] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [headerSolid, setHeaderSolid] = useState(false);

  // Header quick actions state (Search, Categories grid)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TrendingItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const seasonMenuRef = useRef<HTMLDivElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const categoriesRef = useRef<HTMLDivElement | null>(null);

  const myListIds = useMemo(() => new Set(myList.map((entry) => entry.id)), [myList]);
  const inList = myListIds.has(item.id);

  // Scroll listener for sticky top bar background
  useEffect(() => {
    const onScroll = () => setHeaderSolid(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close open dropdowns on outside click / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSeasonMenuOpen(false);
        setShowInlineTrailer(false);
        setCategoriesOpen(false);
        if (!searchQuery.trim()) setSearchOpen(false);
      }
    };
    const onOutside = (e: MouseEvent) => {
      if (seasonMenuRef.current && !seasonMenuRef.current.contains(e.target as Node)) {
        setSeasonMenuOpen(false);
      }
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
      if (
        searchOpen &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        if (!searchQuery.trim()) setSearchOpen(false);
        setSearchResults([]);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onOutside);
    };
  }, [searchOpen, searchQuery]);

  // Live header search on Details page
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      searchTmdbCatalog(trimmed, language, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setSearchResults((results ?? []).slice(0, 6));
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearchResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearching(false);
        });
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, language]);

  const prevItemIdRef = useRef<string | null>(item.id);

  // Reset per-title state and load rich TMDB details + preload artwork
  useEffect(() => {
    if (prevItemIdRef.current !== item.id) {
      prevItemIdRef.current = item.id;
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
    setLogoError(false);
    setShowInlineTrailer(false);
    setSelectedSeason(1);
    setSeasonMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    setCategoriesOpen(false);
    setActiveTab(item.mediaType === 'tv' ? 'episodes' : 'related');
    setEpisodes([]);

    if (!item.tmdbId || !item.mediaType) {
      setDetails(null);
      setDetailsLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setDetailsLoading(true);
    setDetails(null);

    fetchTmdbDetails(item.mediaType, item.tmdbId, language, controller.signal)
      .then(async (data) => {
        if (cancelled) return;
        if (data && data.configured !== false) {
          const preloadTasks: Promise<unknown>[] = [];
          if (data.titleLogo) preloadTasks.push(preloadImageUrl(data.titleLogo));
          if (data.backdrop) preloadTasks.push(preloadImageUrl(data.backdrop));
          await Promise.all(preloadTasks);
          if (cancelled) return;
          setDetails(data);
          if (data.seasons && data.seasons.length > 0) {
            setSelectedSeason(data.seasons[0].seasonNumber);
          }
        } else {
          setDetails(null);
        }
      })
      .catch(() => {
        if (!cancelled) setDetails(null);
      })
      .finally(() => {
        if (!cancelled) setDetailsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [item.id, item.tmdbId, item.mediaType, language]);

  // Load season episodes for TV series
  useEffect(() => {
    if (!isSeries || !item.tmdbId) {
      setEpisodes([]);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setEpisodesLoading(true);

    fetchTmdbSeason(item.tmdbId, selectedSeason, language, controller.signal)
      .then((payload) => {
        if (cancelled) return;
        setEpisodes(payload?.episodes ?? []);
      })
      .catch(() => {
        if (!cancelled) setEpisodes([]);
      })
      .finally(() => {
        if (!cancelled) setEpisodesLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isSeries, item.tmdbId, selectedSeason, language]);

  const titleText = details?.title || item.title;
  const synopsisText = details?.synopsis || item.synopsis;
  const taglineText = details?.tagline;
  const backdropUrl = details?.backdrop || item.backdrop || item.poster;
  const titleLogoUrl = !logoError ? details?.titleLogo || item.titleLogo || '' : '';
  const yearText = details?.year || item.year;
  const ratingText = details?.rating || item.rating;
  const durationText = details?.duration || item.duration;
  const voteValue = details?.voteAverage ?? item.voteAverage;
  const genreString = details?.genre || item.genre || '';
  const genreParts = genreString
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean);
  const trailerKey = details?.trailerKey;
  const castList = details?.cast ?? [];
  const directorsList = details?.directors ?? [];
  const producersList = details?.producers ?? [];
  const studiosList = details?.studios ?? [];
  const spokenLanguages = details?.spokenLanguages ?? [];
  const countriesList = details?.countries ?? [];
  const statusText = details?.status;
  const numberOfEpisodes = details?.numberOfEpisodes;

  const seasons = useMemo(() => {
    if (!isSeries) return [];
    if (details?.seasons && details.seasons.length > 0) return details.seasons;
    return [{seasonNumber: 1, name: `${dp.seasonLabel} 1`, episodeCount: 0}];
  }, [isSeries, details?.seasons, dp.seasonLabel]);

  const relatedItems = useMemo(() => details?.recommendations ?? [], [details?.recommendations]);
  const activeSeasonMeta =
    seasons.find((s) => s.seasonNumber === selectedSeason) ?? seasons[0];

  const handleShare = async () => {
    const shareTitle = `${titleText} · Kinoo`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({title: shareTitle, text: synopsisText, url: shareUrl});
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareTitle}\n${shareUrl}`);
        setCopiedFeedback(true);
        window.setTimeout(() => setCopiedFeedback(false), 2000);
      }
    } catch {
      // Ignore user share cancellation
    }
  };

  const navItems: ReadonlyArray<{id: CatalogNavSection; label: string}> = [
    {id: 'home', label: copy.nav.home},
    {id: 'movies', label: copy.nav.movies},
    {id: 'series', label: copy.nav.series},
  ];

  const genreMenuItems: ReadonlyArray<{id: CatalogGenreFilter; label: string}> = [
    {id: 'all', label: copy.genres.all},
    {id: 'action', label: copy.genres.action},
    {id: 'drama', label: copy.genres.drama},
    {id: 'comedy', label: copy.genres.comedy},
    {id: 'scifi', label: copy.genres.scifi},
    {id: 'thriller', label: copy.genres.thriller},
    {id: 'animation', label: copy.genres.animation},
  ];

  const metadataParts = [
    typeof voteValue === 'number' && voteValue > 0 ? `TMDB ${voteValue.toFixed(1)}/10` : '',
    yearText,
    durationText,
    ratingText,
  ].filter(Boolean);

  const primaryActionVerb = continueProgress > 0 ? dp.resumePrefix : dp.watchEpisodePrefix;
  const primaryCtaLabel = isSeries
    ? `${primaryActionVerb} ${dp.seasonShort}${selectedSeason}, ${dp.episodeShort} 1`
    : continueProgress > 0
      ? dp.resumePrefix
      : dp.watchMovie;

  const tabs: ReadonlyArray<{id: DetailsTab; label: string}> = isSeries
    ? [
        {id: 'episodes', label: dp.tabs.episodes},
        {id: 'related', label: dp.tabs.related},
        {id: 'details', label: dp.tabs.details},
      ]
    : [
        {id: 'related', label: dp.tabs.related},
        {id: 'details', label: dp.tabs.details},
      ];

  const originParam =
    typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#050507] text-white">
      {/* Shared Sticky 3-Zone Top Bar (Prime Video floating frosted glass bar on scroll) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 pointer-events-none transition-[padding] duration-300 ease-out ${
          headerSolid ? 'px-4 sm:px-7 md:px-10' : 'px-0'
        }`}
      >
        <div className="pointer-events-auto relative w-full">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-[background-color,border-color,border-radius,box-shadow,backdrop-filter] duration-300 ease-out ${
              headerSolid
                ? 'rounded-b-2xl border-x border-b border-white/[0.08] bg-[#141416]/[0.84] backdrop-blur-[32px] backdrop-saturate-150 shadow-[0_14px_38px_rgba(0,0,0,0.75)]'
                : 'rounded-none border-x border-b border-transparent bg-transparent'
            }`}
          />
          <div
            className={`relative z-10 flex h-14 w-full items-center justify-between gap-4 transition-[padding] duration-300 ${
              headerSolid ? 'px-4 sm:px-6' : 'px-4 sm:px-6 md:px-7'
            }`}
          >
          <div className="flex items-center gap-5 lg:gap-7 shrink-0">
            <button
              type="button"
              onClick={() => onBackToCatalog('home', 'all')}
              aria-label={homeAria}
              className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <KinooScrollLogo expanded={headerSolid} heightClass="h-6 sm:h-7" />
            </button>

            <nav aria-label={copy.nav.home} className="hidden md:flex items-center gap-1 text-[13.5px] font-semibold">
              {navItems.map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => onBackToCatalog(nav.id, 'all')}
                  className="relative cursor-pointer px-4 py-1.5 rounded-lg text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  {nav.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Live Quick Search on Details */}
            <div ref={searchContainerRef} className="relative flex items-center">
              <motion.div
                initial={false}
                animate={{
                  width: searchOpen ? 236 : 38,
                  borderColor: searchOpen
                    ? 'rgba(255, 255, 255, 0.32)'
                    : 'rgba(255, 255, 255, 0)',
                  backgroundColor: searchOpen
                    ? 'rgba(20, 20, 22, 0.92)'
                    : 'rgba(0, 0, 0, 0)',
                }}
                transition={{
                  width: {duration: 0.62, ease: [0.22, 1, 0.36, 1]},
                  borderColor: {duration: 0.48, ease: [0.22, 1, 0.36, 1]},
                  backgroundColor: {duration: 0.48, ease: [0.22, 1, 0.36, 1]},
                }}
                className={`flex h-[38px] items-center overflow-hidden rounded-full border ${
                  searchOpen ? 'backdrop-blur-md' : 'hover:bg-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!searchOpen) {
                      setSearchOpen(true);
                      setCategoriesOpen(false);
                      window.setTimeout(() => searchInputRef.current?.focus(), 220);
                    } else {
                      searchInputRef.current?.focus();
                    }
                  }}
                  aria-label={copy.searchOpenAria}
                  aria-expanded={searchOpen}
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center text-white/85 transition-colors duration-200 hover:text-white cursor-pointer focus-visible:outline-none"
                >
                  <Search className="h-[18px] w-[18px]" />
                </button>

                <motion.div
                  initial={false}
                  animate={{opacity: searchOpen ? 1 : 0}}
                  transition={{
                    duration: searchOpen ? 0.44 : 0.22,
                    delay: searchOpen ? 0.16 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`flex min-w-0 flex-1 items-center gap-1.5 pr-3 ${
                    searchOpen ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    tabIndex={searchOpen ? 0 : -1}
                    className="w-full min-w-0 bg-transparent text-xs sm:text-[13px] text-white placeholder:text-white/45 focus:outline-none"
                  />
                  <button
                    type="button"
                    tabIndex={searchOpen ? 0 : -1}
                    onClick={() => {
                      if (searchQuery) {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      } else {
                        setSearchOpen(false);
                      }
                    }}
                    aria-label={copy.clearSearchAria}
                    className="shrink-0 text-white/55 transition-colors hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              </motion.div>

              <AnimatePresence>
                {searchOpen && searchQuery.trim().length > 0 && (
                  <motion.div
                    initial={{opacity: 0, y: -6, scale: 0.98}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: -4, scale: 0.98}}
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="absolute right-0 top-full mt-2.5 z-50 w-72 sm:w-80 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141416]/[0.86] p-2 backdrop-blur-[40px] backdrop-saturate-150 shadow-[0_24px_60px_rgba(0,0,0,0.82)]"
                  >
                    {isSearching ? (
                      <div className="space-y-2 p-2">
                        {Array.from({length: 3}).map((_, idx) => (
                          <div key={idx} className="t-card-skeleton h-12 rounded-xl" />
                        ))}
                      </div>
                    ) : searchResults.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-white/60">
                        {copy.searchEmpty}
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((hit) => (
                          <button
                            key={hit.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                              onSelectTitle(hit);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-white/[0.08] cursor-pointer"
                          >
                            <img
                              src={hit.backdrop || hit.poster}
                              alt={hit.title}
                              referrerPolicy="no-referrer"
                              className="h-10 w-16 shrink-0 rounded-md object-cover bg-[#141416]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-white">
                                {hit.title}
                              </p>
                              <p className="truncate text-[11px] text-white/55 tabular-nums">
                                {[hit.year, hit.genre.split('·')[0]?.trim()]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Categories 9-dot Grid Shortcut */}
            <div ref={categoriesRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-label={copy.categoriesAria}
                aria-expanded={categoriesOpen}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
                  categoriesOpen ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Grip className="h-[19px] w-[19px]" strokeWidth={2} />
              </button>

              <AnimatePresence>
                {categoriesOpen && (
                  <motion.div
                    initial={{opacity: 0, y: -6, scale: 0.97}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: -4, scale: 0.98}}
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="absolute right-0 top-full mt-2.5 z-50 w-56 rounded-2xl border border-white/[0.08] bg-[#141416]/[0.86] p-3 backdrop-blur-[40px] backdrop-saturate-150 shadow-[0_22px_54px_rgba(0,0,0,0.82)]"
                  >
                    <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
                      {copy.categoriesHeading}
                    </p>
                    <div className="space-y-0.5">
                      {genreMenuItems.map((genre) => (
                        <button
                          key={genre.id}
                          type="button"
                          onClick={() => {
                            setCategoriesOpen(false);
                            onBackToCatalog('home', genre.id);
                          }}
                          className="flex w-full items-center rounded-xl px-2.5 py-2 text-left text-[13px] text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          {genre.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bookmark / My List Shortcut */}
            <button
              type="button"
              onClick={() => onBackToCatalog('myList', 'all')}
              aria-label={copy.myListShortcutAria}
              className="group flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
            >
              <Bookmark
                className="h-[18px] w-[18px] transition-[fill] duration-150 group-hover:fill-current"
                strokeWidth={2}
              />
            </button>

            <ProfileHoverMenu
              language={language}
              onChangeLanguage={onChangeLanguage}
              copy={copy.profileMenu}
              activeAvatarUrl={activeAvatarUrl}
              activeDisplayName={activeDisplayName}
              onOpenAccount={onOpenAccount}
              onOpenMyList={() => onBackToCatalog('myList', 'all')}
              onViewLanding={onViewLanding}
              onSignOut={onSignOut}
            />
          </div>
        </div>
        </div>
      </header>

      {/* Prime Video-inspired Atmospheric Hero Detail Stage */}
      <main>
        <section className="relative flex min-h-[82vh] w-full flex-col justify-between overflow-hidden bg-[#050507] pt-20 pb-10 sm:pt-24 sm:pb-14">
          {showInlineTrailer && trailerKey ? (
            <div className="absolute inset-0 z-10 bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0&modestbranding=1${originParam}`}
                title={`${titleText} — ${dp.trailerTooltip}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
              <button
                type="button"
                onClick={() => setShowInlineTrailer(false)}
                aria-label={dp.closeTrailerAction}
                className="absolute right-6 top-20 z-30 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/80 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:border-[#E50914] cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>{dp.closeTrailerAction}</span>
              </button>
            </div>
          ) : (
            <>
              {backdropUrl ? (
                <img
                  src={backdropUrl}
                  alt={titleText}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[58%_18%]"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#230307] via-[#0b0102] to-[#050507]"
                />
              )}

              {/* Directional Scrims preserving bright atmospheric photography on the right */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/68 via-38% to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 via-30% to-transparent"
              />
            </>
          )}

          {/* Top-Left Back Navigation & Title Artwork */}
          <div className="relative z-20 w-full px-4 sm:px-6 md:px-10 lg:px-12">
            <button
              type="button"
              onClick={() => onBackToCatalog()}
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-white/70 transition-colors duration-150 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{dp.backToCatalog}</span>
            </button>

            <div className="mt-5 sm:mt-7 max-w-2xl">
              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-white/75">
                <KinooWordmark className="h-4 w-auto" />
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span>{copy.featuredEyebrow}</span>
              </div>

              {titleLogoUrl ? (
                <>
                  <h1 className="sr-only">{titleText}</h1>
                  <div className="mt-3.5">
                    <img
                      src={titleLogoUrl}
                      alt={titleText}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="max-h-24 sm:max-h-32 max-w-[300px] sm:max-w-[460px] w-auto object-contain object-left select-none drop-shadow-[0_10px_34px_rgba(0,0,0,0.95)]"
                    />
                  </div>
                </>
              ) : detailsLoading ? (
                <>
                  <h1 className="sr-only">{titleText}</h1>
                  <div className="t-card-skeleton mt-3.5 h-20 sm:h-28 w-64 sm:w-80 rounded-xl border border-white/10" />
                </>
              ) : (
                <h1 className="mt-3.5 font-display text-[clamp(2.1rem,4.2vw,3.5rem)] font-extrabold leading-[1.06] tracking-tight text-white [text-wrap:balance] drop-shadow-[0_6px_26px_rgba(0,0,0,0.9)]">
                  {titleText}
                </h1>
              )}
            </div>
          </div>

          {/* Bottom Split: Left Action Column + Center Narrative & Right Credits */}
          <div className="relative z-20 mt-14 sm:mt-24 flex w-full flex-col gap-10 px-4 sm:px-6 md:px-10 lg:flex-row lg:items-end lg:gap-12 lg:px-12">
            {/* Left Action Stack (Prime Video layout in Kinoo Crimson & Glass) */}
            <div className="w-full lg:w-[316px] shrink-0">
              {/* Circular Icon Toolbar with Hover Tooltips Underneath */}
              <div className="flex items-center gap-2.5">
                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={() => onToggleMyList(item)}
                    aria-label={inList ? copy.addedToList : copy.addToList}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                      inList
                        ? 'border-white bg-white text-black'
                        : 'border-white/25 bg-black/55 text-white hover:border-white'
                    }`}
                  >
                    {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                  >
                    {inList ? copy.inListTooltip : copy.listTooltip}
                  </span>
                </div>

                {trailerKey && (
                  <div className="relative group/btn">
                    <button
                      type="button"
                      onClick={() => setShowInlineTrailer((prev) => !prev)}
                      aria-label={showInlineTrailer ? dp.closeTrailerAction : dp.trailerAction}
                      className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                        showInlineTrailer
                          ? 'border-white bg-white text-black'
                          : 'border-white/25 bg-black/55 text-white hover:border-white'
                      }`}
                    >
                      <Clapperboard className="h-4 w-4" />
                    </button>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                    >
                      {dp.trailerTooltip}
                    </span>
                  </div>
                )}

                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={() => onSetReaction(item, reaction === 'like' ? null : 'like')}
                    aria-label={dp.likeTooltip}
                    aria-pressed={reaction === 'like'}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                      reaction === 'like'
                        ? 'border-white bg-white text-black'
                        : 'border-white/25 bg-black/55 text-white hover:border-white'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                  >
                    {dp.likeTooltip}
                  </span>
                </div>

                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={() => onSetReaction(item, reaction === 'dislike' ? null : 'dislike')}
                    aria-label={dp.dislikeTooltip}
                    aria-pressed={reaction === 'dislike'}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                      reaction === 'dislike'
                        ? 'border-white bg-white text-black'
                        : 'border-white/25 bg-black/55 text-white hover:border-white'
                    }`}
                  >
                    <ThumbsDown className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                  >
                    {dp.dislikeTooltip}
                  </span>
                </div>

                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label={dp.shareTooltip}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-[transform,border-color] duration-150 hover:scale-105 hover:border-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className={`pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      copiedFeedback
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-0.5 group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0'
                    }`}
                  >
                    {copiedFeedback ? dp.copiedNotice : dp.shareTooltip}
                  </span>
                </div>
              </div>

              {/* High-Contrast Primary Play / Resume CTA + Optional Resume Bar */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onPlayTitle(item)}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold tracking-wide text-black shadow-[0_8px_28px_rgba(255,255,255,0.2)] transition-[transform,background-color,box-shadow] duration-200 hover:scale-[1.015] hover:bg-white/90 hover:shadow-[0_10px_34px_rgba(255,255,255,0.28)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current shrink-0" />
                  <span>{primaryCtaLabel}</span>
                </button>

                {continueProgress > 0 && (
                  <div
                    aria-hidden="true"
                    className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/20"
                  >
                    <div
                      className={`h-full rounded-full bg-white ${getProgressBarWidthClass(
                        continueProgress,
                      )}`}
                    />
                  </div>
                )}
              </div>

              {/* Stacked Secondary Actions */}
              {trailerKey && (
                <button
                  type="button"
                  onClick={() => setShowInlineTrailer((prev) => !prev)}
                  className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/[0.1] px-4 py-3 text-left text-xs sm:text-[13px] font-semibold text-white/95 backdrop-blur-md transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.16] cursor-pointer whitespace-nowrap"
                >
                  <span>{showInlineTrailer ? dp.closeTrailerAction : dp.trailerAction}</span>
                  <Clapperboard className="h-4 w-4 text-white/75 shrink-0" />
                </button>
              )}

              <div className="mt-3.5 flex items-center gap-2 text-xs font-medium text-white/85">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
                <span>{dp.includedLabel}</span>
              </div>
            </div>

            {/* Center Narrative + Interactive Genres & Right Credits Summary */}
            <div className="flex flex-1 min-w-0 flex-col justify-end gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                {taglineText && (
                  <p className="mb-2 text-xs sm:text-[13px] font-semibold text-white/75 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {taglineText}
                  </p>
                )}

                {synopsisText && (
                  <p className="text-sm sm:text-[15.5px] leading-relaxed text-white/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                    {synopsisText}
                  </p>
                )}

                {(genreParts.length > 0 || metadataParts.length > 0) && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-[13px] font-medium text-white/80 tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {genreParts.slice(0, 3).map((genreName, idx) => {
                      const mappedFilter = mapGenreNameToFilter(genreName);
                      const isInteractive = mappedFilter !== 'all';
                      return (
                        <span key={`${genreName}-${idx}`} className="inline-flex items-center gap-2.5">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-white/35">
                              ·
                            </span>
                          )}
                          {isInteractive ? (
                            <button
                              type="button"
                              onClick={() => onBackToCatalog('home', mappedFilter)}
                              className="text-white underline decoration-white/35 underline-offset-4 transition-colors hover:decoration-white cursor-pointer"
                            >
                              {genreName}
                            </button>
                          ) : (
                            <span>{genreName}</span>
                          )}
                        </span>
                      );
                    })}

                    {metadataParts.map((part, idx) => {
                      const showDot = genreParts.length > 0 || idx > 0;
                      const isRating = part === ratingText && Boolean(ratingText);
                      const isScore = part.startsWith('TMDB ');
                      return (
                        <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5">
                          {showDot && (
                            <span aria-hidden="true" className="text-white/35 mr-1">
                              ·
                            </span>
                          )}
                          {isScore && (
                            <Star className="h-3.5 w-3.5 fill-white text-white" />
                          )}
                          <span className={isRating ? 'font-semibold text-white' : ''}>
                            {part}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {(castList.length > 0 || directorsList.length > 0 || ratingText) && (
                <div className="shrink-0 space-y-2 text-xs sm:text-[13px] text-white/75 lg:max-w-[270px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                  {castList.length > 0 && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-white">{dp.castHeading}: </span>
                      <span>{castList.slice(0, 4).join(', ')}</span>
                    </p>
                  )}
                  {directorsList.length > 0 && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-white">
                        {isSeries ? dp.creatorHeading : dp.directorHeading}:{' '}
                      </span>
                      <span>{directorsList.slice(0, 2).join(', ')}</span>
                    </p>
                  )}
                  {(ratingText || details?.originalLanguage) && (
                    <div className="flex items-center gap-2 pt-1 text-[11px] font-bold tracking-wide text-white/90 tabular-nums">
                      {ratingText && (
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-white/25 bg-white/10 px-1.5 text-white">
                          {ratingText}
                        </span>
                      )}
                      {details?.originalLanguage && (
                        <span className="inline-flex h-6 items-center justify-center rounded border border-white/20 bg-black/50 px-2 text-white/80">
                          {details.originalLanguage}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom Season Dropdown & Tabbed Content (Episodes · Related · Details) */}
        <section className="relative w-full px-4 pt-5 pb-20 sm:px-6 md:px-10 lg:px-12">
          {isSeries && seasons.length > 0 && (
            <div ref={seasonMenuRef} className="relative mb-5 inline-block">
              <button
                type="button"
                onClick={() => setSeasonMenuOpen((prev) => !prev)}
                aria-expanded={seasonMenuOpen}
                className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
              >
                <span>{activeSeasonMeta?.name || `${dp.seasonLabel} ${selectedSeason}`}</span>
                <ChevronDown
                  className={`h-4 w-4 text-white/75 transition-transform duration-200 ${
                    seasonMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {seasonMenuOpen && (
                  <motion.div
                    initial={{opacity: 0, y: -6, scale: 0.97}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: -4, scale: 0.98}}
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="absolute left-0 mt-2 z-30 min-w-[230px] max-h-72 overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#141416]/[0.88] p-1.5 backdrop-blur-[32px] backdrop-saturate-150 shadow-[0_20px_50px_rgba(0,0,0,0.88)]"
                  >
                    {seasons.map((season) => {
                      const active = season.seasonNumber === selectedSeason;
                      return (
                        <button
                          key={season.seasonNumber}
                          type="button"
                          onClick={() => {
                            setSelectedSeason(season.seasonNumber);
                            setSeasonMenuOpen(false);
                            setActiveTab('episodes');
                          }}
                          className={`flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-white text-black font-semibold'
                              : 'text-white/80 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{season.name}</span>
                          {season.episodeCount > 0 && (
                            <span
                              className={`text-[11px] tabular-nums shrink-0 ${
                                active ? 'text-black/70' : 'text-white/50'
                              }`}
                            >
                              {season.episodeCount} {dp.episodesCountSuffix}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Underlined Section Tabs */}
          <div
            role="tablist"
            className="no-scrollbar flex items-center gap-7 overflow-x-auto border-b border-white/10"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-3 text-sm sm:text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                    selected ? 'text-white' : 'text-white/55 hover:text-white/90'
                  }`}
                >
                  <span>{tab.label}</span>
                  {selected && (
                    <motion.span
                      layoutId="details-tab-underline"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-white"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content */}
          <div className="mt-7">
            {activeTab === 'episodes' && isSeries ? (
              episodesLoading ? (
                <div className="space-y-3.5">
                  {Array.from({length: 4}).map((_, idx) => (
                    <div
                      key={idx}
                      className="t-card-skeleton h-32 w-full rounded-xl border border-white/10"
                    />
                  ))}
                </div>
              ) : episodes.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0b0b0f] px-6 py-14 text-center">
                  <Film className="mx-auto h-8 w-8 text-white/55" />
                  <p className="mt-3 text-sm text-white/70">{dp.noEpisodes}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {episodes.map((ep) => {
                    const epDuration = formatEpisodeDuration(ep.runtime, dp.minutesShort);
                    const epMeta = [epDuration, ep.airDate?.slice(0, 4) ?? ''].filter(Boolean);
                    return (
                      <button
                        key={ep.episodeNumber}
                        type="button"
                        onClick={() => onPlayTitle(item)}
                        className="group flex w-full flex-col gap-4 rounded-xl border border-white/10 bg-[#0c0c0e]/90 p-3.5 text-left transition-colors duration-200 hover:border-white/25 hover:bg-[#161618] sm:flex-row sm:items-center sm:gap-5 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[#141416] sm:w-56">
                          {ep.stillUrl ? (
                            <img
                              src={ep.stillUrl}
                              alt={ep.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                              <Film className="h-6 w-6 text-white/50" />
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg">
                              <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-white tabular-nums">
                              {dp.seasonShort}
                              {selectedSeason} · {dp.episodeShort} {ep.episodeNumber} — {ep.name}
                            </h3>
                            {epMeta.length > 0 && (
                              <span className="text-xs font-medium text-white/55 tabular-nums shrink-0">
                                {epMeta.join(' · ')}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 line-clamp-2 sm:line-clamp-3 text-sm leading-relaxed text-white/70">
                            {ep.overview}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : activeTab === 'related' ? (
              detailsLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {Array.from({length: 8}).map((_, idx) => (
                    <div
                      key={idx}
                      className="t-card-skeleton aspect-[16/10] w-full rounded-xl border border-white/10"
                    />
                  ))}
                </div>
              ) : relatedItems.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0b0b0f] px-6 py-14 text-center">
                  <Film className="mx-auto h-8 w-8 text-white/55" />
                  <p className="mt-3 text-sm text-white/70">{dp.noRelated}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {relatedItems.map((rel) => (
                    <LandscapeTitleCard
                      key={rel.id}
                      item={rel}
                      inList={myListIds.has(rel.id)}
                      fluidWidth
                      watchLabel={copy.watchNow}
                      infoLabel={copy.moreInfo}
                      addLabel={copy.addToList}
                      addedLabel={copy.addedToList}
                      playTooltip={copy.playTooltip}
                      listTooltip={copy.listTooltip}
                      inListTooltip={copy.inListTooltip}
                      detailsTooltip={copy.detailsTooltip}
                      onPlay={onPlayTitle}
                      onSelect={onSelectTitle}
                      onToggleList={onToggleMyList}
                    />
                  ))}
                </div>
              )
            ) : (
              /* Prime Video-inspired 2-Column Bento Cards for Details */
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
                {/* Left Column: Summary Card + Creators & Cast Card */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-[#0b0b0f]/90 p-5 sm:p-6">
                    <h3 className="font-display text-base sm:text-lg font-bold text-white">
                      {titleText}
                    </h3>

                    {(genreParts.length > 0 || metadataParts.length > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] font-medium text-white/75 tabular-nums">
                        {genreParts.map((genreName, idx) => {
                          const mappedFilter = mapGenreNameToFilter(genreName);
                          return (
                            <span key={`${genreName}-det-${idx}`} className="inline-flex items-center gap-2">
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-white/35">
                                  ·
                                </span>
                              )}
                              {mappedFilter !== 'all' ? (
                                <button
                                  type="button"
                                  onClick={() => onBackToCatalog('home', mappedFilter)}
                                  className="text-white underline decoration-white/35 underline-offset-4 hover:decoration-white cursor-pointer"
                                >
                                  {genreName}
                                </button>
                              ) : (
                                <span>{genreName}</span>
                              )}
                            </span>
                          );
                        })}

                        {metadataParts.map((part, idx) => (
                          <span key={`${part}-det-${idx}`} className="inline-flex items-center gap-2">
                            {(genreParts.length > 0 || idx > 0) && (
                              <span aria-hidden="true" className="text-white/35">
                                ·
                              </span>
                            )}
                            <span>{part}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {synopsisText && (
                      <p className="mt-4 text-sm leading-relaxed text-white/80">
                        {synopsisText}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#0b0b0f]/90 p-5 sm:p-6">
                    <h3 className="font-display text-base font-bold text-white">
                      {dp.creatorsCastCardHeading}
                    </h3>

                    <dl className="mt-4 space-y-3.5 text-sm">
                      {directorsList.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[136px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">
                            {isSeries ? dp.creatorHeading : dp.directorHeading}
                          </dt>
                          <dd className="text-white/90">{directorsList.join(', ')}</dd>
                        </div>
                      )}

                      {producersList.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[136px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.producersHeading}</dt>
                          <dd className="text-white/90">{producersList.join(', ')}</dd>
                        </div>
                      )}

                      {castList.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[136px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.castHeading}</dt>
                          <dd className="text-white/90">{castList.join(', ')}</dd>
                        </div>
                      )}

                      {studiosList.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[136px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.studiosHeading}</dt>
                          <dd className="text-white/75">{studiosList.join(', ')}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>

                {/* Right Column: Classification Card + Languages Card */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-[#0b0b0f]/90 p-5 sm:p-6">
                    <h3 className="font-display text-base font-bold text-white">
                      {dp.classificationCardHeading}
                    </h3>

                    <dl className="mt-4 space-y-3.5 text-sm tabular-nums">
                      {ratingText && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.ratingHeading}</dt>
                          <dd>
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-white/25 bg-white/10 px-2 text-xs font-bold text-white">
                              {ratingText}
                            </span>
                          </dd>
                        </div>
                      )}

                      {(details?.releaseDate || yearText) && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.releaseHeading}</dt>
                          <dd className="text-white/90">{details?.releaseDate || yearText}</dd>
                        </div>
                      )}

                      {durationText && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.durationHeading}</dt>
                          <dd className="text-white/90">{durationText}</dd>
                        </div>
                      )}

                      {isSeries && numberOfEpisodes && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.episodesTotalHeading}</dt>
                          <dd className="text-white/90">
                            {numberOfEpisodes} {dp.episodesCountSuffix}
                          </dd>
                        </div>
                      )}

                      {statusText && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.statusHeading}</dt>
                          <dd className="text-white/90">{statusText}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#0b0b0f]/90 p-5 sm:p-6">
                    <h3 className="font-display text-base font-bold text-white">
                      {dp.languagesCardHeading}
                    </h3>

                    <dl className="mt-4 space-y-3.5 text-sm">
                      {details?.originalLanguage && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.originalLanguageHeading}</dt>
                          <dd className="text-white/90">{details.originalLanguage}</dd>
                        </div>
                      )}

                      {spokenLanguages.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.spokenLanguagesHeading}</dt>
                          <dd className="text-white/85">{spokenLanguages.join(', ')}</dd>
                        </div>
                      )}

                      {countriesList.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                          <dt className="font-semibold text-white/55">{dp.originHeading}</dt>
                          <dd className="text-white/85">{countriesList.join(', ')}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Right Back to Top Button (Prime Video pattern) */}
          <div className="mt-10 flex justify-end">
            <button
              type="button"
              onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
              aria-label={dp.backToTopAria}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/80 backdrop-blur-md transition-[border-color,background-color,color,transform] duration-150 hover:border-white/40 hover:bg-white/[0.15] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
