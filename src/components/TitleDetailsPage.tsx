import {
  ArrowLeft,
  ArrowUp,
  Captions,
  Check,
  ChevronDown,
  Clapperboard,
  Film,
  LayoutGrid,
  Play,
  Plus,
  Search,
  Share2,
  Star,
  ThumbsDown,
  ThumbsUp,
  X,
  Zap,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import type {Language, Translations, TrendingItem} from '../i18n';
import {
  type AdaptiveThemePalette,
  DEFAULT_ADAPTIVE_THEME,
  extractAdaptiveTheme,
  getCachedAdaptiveTheme,
} from '../lib/adaptiveColor';
import {
  fetchTmdbDetails,
  fetchTmdbImageConfiguration,
  fetchTmdbSeason,
  searchTmdbCatalog,
  type TmdbDetailsPayload,
  type TmdbEpisodeItem,
  type TmdbPersonRef,
} from '../lib/tmdbClient';
import {preloadImageUrl} from '../lib/tmdbImages';
import type {AccountModalLaunch} from './AccountModal';
import {
  type CatalogGenreFilter,
  type CatalogNavSection,
  LandscapeTitleCard,
} from './CatalogScreen';
import {
  isEntryInProgress,
  type WatchHistoryEntry,
  type WatchProgressUpdate,
} from '../lib/watchHistory';
import {useMobileScrollLock} from '../lib/mobileScrollLock';
import {CINEMA_EASE, FadeUpReveal, ScrollProgressHairline, VIEWPORT_ONCE} from './CinemaMotion';
import {KinooMonogram} from './KinooWordmark';
import {MobileBottomNav} from './MobileBottomNav';
import {NetflixCurvedHeroFrame} from './NetflixCurvedHeroFrame';
import {PrimeRatingBadge} from './PrimeRatingBadge';
import {ProfileHoverMenu} from './ProfileHoverMenu';
import {TmdbImage} from './TmdbImage';

export type TitleReaction = 'like' | 'dislike' | null;

interface TitleDetailsPageProps {
  item: TrendingItem;
  language: Language;
  copy: Translations['catalog'];
  homeAria: string;
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  myList: TrendingItem[];
  continueProgress?: number;
  watchEntry?: WatchHistoryEntry;
  reaction: TitleReaction;
  onSetReaction: (item: TrendingItem, reaction: TitleReaction) => void;
  onToggleMyList: (item: TrendingItem) => void;
  onPlayTitle: (item: TrendingItem, update?: WatchProgressUpdate) => void;
  onPlayTrailer: (item: TrendingItem) => void;
  onSelectTitle: (item: TrendingItem) => void;
  onSelectPerson?: (person: TmdbPersonRef) => void;
  onBackToCatalog: (targetSection?: CatalogNavSection, targetGenre?: CatalogGenreFilter) => void;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onViewLanding: () => void;
  onSignOut: () => void;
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

export function TitleDetailsPage({
  item,
  language,
  copy,
  homeAria,
  activeAvatarUrl,
  activeDisplayName,
  myList,
  continueProgress = 0,
  watchEntry,
  reaction,
  onSetReaction,
  onToggleMyList,
  onPlayTitle,
  onPlayTrailer,
  onSelectTitle,
  onSelectPerson,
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

  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);
  const [episodes, setEpisodes] = useState<TmdbEpisodeItem[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState<boolean>(false);

  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [headerSolid, setHeaderSolid] = useState(false);

  // Header quick actions state (Search, Categories grid)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TrendingItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [adaptiveTheme, setAdaptiveTheme] = useState<AdaptiveThemePalette>(DEFAULT_ADAPTIVE_THEME);

  const seasonMenuRef = useRef<HTMLDivElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchDropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const categoriesRef = useRef<HTMLDivElement | null>(null);
  const categoriesMobileSheetRef = useRef<HTMLDivElement | null>(null);

  useMobileScrollLock(categoriesOpen);

  const blurSearchInputs = useCallback(() => {
    mobileSearchInputRef.current?.blur();
    searchInputRef.current?.blur();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const closeSearch = useCallback(
    (clearQuery = false) => {
      blurSearchInputs();
      if (clearQuery) {
        setSearchQuery('');
        setSearchResults([]);
      }
      setSearchOpen(false);
    },
    [blurSearchInputs],
  );

  useEffect(() => {
    if (!searchOpen) {
      mobileSearchInputRef.current?.blur();
      searchInputRef.current?.blur();
    }
  }, [searchOpen]);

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
        setCategoriesOpen(false);
        if (searchOpen) {
          if (!searchQuery.trim()) {
            closeSearch();
          } else {
            blurSearchInputs();
          }
        }
      }
    };
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (seasonMenuRef.current && !seasonMenuRef.current.contains(target)) {
        setSeasonMenuOpen(false);
      }
      const inCategories = Boolean(categoriesRef.current?.contains(target));
      const inMobileCategoriesSheet = Boolean(categoriesMobileSheetRef.current?.contains(target));
      if (!inCategories && !inMobileCategoriesSheet) {
        setCategoriesOpen(false);
      }
      const inDesktopSearch = Boolean(searchContainerRef.current?.contains(target));
      const inMobileSearch = Boolean(mobileSearchContainerRef.current?.contains(target));
      const inSearchDropdown = Boolean(searchDropdownRef.current?.contains(target));
      if (searchOpen && !inDesktopSearch && !inMobileSearch && !inSearchDropdown) {
        if (!searchQuery.trim()) {
          closeSearch(true);
        } else if (
          typeof document !== 'undefined' &&
          document.activeElement === mobileSearchInputRef.current
        ) {
          blurSearchInputs();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onOutside);
    };
  }, [searchOpen, searchQuery, closeSearch, blurSearchInputs]);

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
    setSelectedSeason(1);
    setSeasonMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    setCategoriesOpen(false);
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

    void fetchTmdbImageConfiguration(controller.signal).catch(() => {});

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
  const backdropUrl = details?.backdrop || item.backdrop || details?.posterOriginal || item.poster;

  useEffect(() => {
    if (!backdropUrl) {
      setAdaptiveTheme(DEFAULT_ADAPTIVE_THEME);
      return;
    }

    const immediate = getCachedAdaptiveTheme(backdropUrl);
    if (immediate) {
      setAdaptiveTheme(immediate);
    }

    let cancelled = false;
    void extractAdaptiveTheme(backdropUrl).then((palette) => {
      if (!cancelled) {
        setAdaptiveTheme(palette);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [backdropUrl]);

  const titleLogoUrl = !logoError
    ? details?.titleLogo || item.titleLogoHigh || item.titleLogo || ''
    : '';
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
  const castRefs: TmdbPersonRef[] =
    details?.castProfiles && details.castProfiles.length > 0
      ? details.castProfiles.map((p) => ({id: p.id, name: p.name, profileUrl: p.profileUrl}))
      : castList.map((name) => ({name}));
  const directorRefs: TmdbPersonRef[] =
    details?.directorProfiles && details.directorProfiles.length > 0
      ? details.directorProfiles
      : directorsList.map((name) => ({name}));
  const producerRefs: TmdbPersonRef[] =
    details?.producerProfiles && details.producerProfiles.length > 0
      ? details.producerProfiles
      : producersList.map((name) => ({name}));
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
    const shareTitle = `${titleText} · Kalifix`;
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
    {id: 'series', label: copy.nav.series},
    {id: 'movies', label: copy.nav.movies},
    {id: 'trending', label: copy.nav.trending},
    {id: 'myList', label: copy.nav.myList},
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

  const scoreParts = [
    typeof item.imdbRating === 'number' && item.imdbRating > 0
      ? `IMDb ${item.imdbRating.toFixed(1)}/10`
      : '',
    typeof voteValue === 'number' && voteValue > 0 ? `TMDB ${voteValue.toFixed(1)}/10` : '',
  ].filter(Boolean);

  const isResumable = watchEntry ? isEntryInProgress(watchEntry) : continueProgress > 0 && continueProgress < 95;
  const activeProgress = isResumable ? (watchEntry?.progress ?? continueProgress) : 0;
  const resumeSeason = isResumable && watchEntry?.seasonNumber ? watchEntry.seasonNumber : selectedSeason;
  const resumeEpisode = isResumable && watchEntry?.episodeNumber ? watchEntry.episodeNumber : 1;
  const primaryActionVerb = isResumable ? dp.resumePrefix : dp.watchEpisodePrefix;
  const primaryCtaLabel = isSeries
    ? `${primaryActionVerb} ${dp.seasonShort}${resumeSeason}, ${dp.episodeShort} ${resumeEpisode}`
    : isResumable
      ? dp.resumePrefix
      : dp.watchMovie;

  const summaryMetaParts = [
    yearText,
    ratingText,
    genreParts[0] ?? '',
    durationText,
    ...scoreParts,
  ].filter(Boolean);

  const hasDetailsCol1 = Boolean(
    genreParts.length > 0 ||
      details?.releaseDate ||
      yearText ||
      durationText ||
      (isSeries && numberOfEpisodes) ||
      studiosList.length > 0,
  );
  const hasDetailsCol2 = Boolean(
    details?.originalLanguage ||
      spokenLanguages.length > 0 ||
      countriesList.length > 0 ||
      ratingText ||
      castRefs.length > 0 ||
      details?.hasCaptions === true ||
      statusText,
  );
  const hasDetailsCol3 = Boolean(
    castRefs.length > 0 || directorRefs.length > 0 || producerRefs.length > 0,
  );

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-clip bg-black text-white">
      {/* Top Hero Adaptive Color Backdrop matching CatalogScreen */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{backgroundColor: adaptiveTheme.base}}
        transition={{duration: 0.9, ease: CINEMA_EASE}}
        className="catalog-mask-hero-fade pointer-events-none absolute inset-x-0 top-0 z-0 h-[calc(62svh+180px)] min-h-[590px] max-h-[720px] sm:h-[calc(min(77vh,740px)+210px)] sm:min-h-[700px] sm:max-h-[950px] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="catalog-mask-top-wash pointer-events-none absolute inset-0 transition-opacity duration-700"
          style={{
            background: `
              radial-gradient(ellipse 68% 78% at 20% 8%, ${adaptiveTheme.topLeftGlow} 0%, transparent 72%),
              radial-gradient(ellipse 68% 78% at 80% 8%, ${adaptiveTheme.topRightGlow} 0%, transparent 72%)
            `,
          }}
        />
        <motion.div
          initial={false}
          animate={{backgroundColor: adaptiveTheme.glow}}
          transition={{duration: 0.9, ease: CINEMA_EASE}}
          className="catalog-mask-hero-bloom absolute inset-0 opacity-65"
        />
      </motion.div>

      {/* Full-page blurred cover image backdrop behind hero & frosted glass cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <TmdbImage
          src={backdropUrl}
          fallbackSrcs={[details?.backdropCard, item.backdropCard, details?.poster, item.poster]}
          category={details?.backdrop || item.backdrop ? 'backdrop' : 'poster'}
          sizes="100vw"
          maxSrcSetWidth={1280}
          alt=""
          wrapperClassName="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
          className="h-full w-full scale-110 object-cover object-center opacity-28 blur-[72px] saturate-110"
          fallback={
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1a1a24_0%,#050507_70%)]" />
          }
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.30)_0%,rgba(0,0,0,0.56)_54%,rgba(0,0,0,0.88)_100%)]" />
      </div>

      {/* Shared Sticky Floating Glass Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[45] px-3 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] sm:px-5 sm:pt-3 md:px-7 lg:px-9">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 via-black/35 to-transparent transition-opacity duration-300 ${
            headerSolid ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div className="pointer-events-auto relative mx-auto w-full max-w-[1880px]">
          <div className="relative z-10 flex h-[66px] md:h-[76px] w-full items-center justify-between gap-2 md:gap-6 px-2 sm:px-4 md:px-6 lg:px-7">
          {/* Mobile Full-Width Inline Search Mode (<md) */}
          {searchOpen && (
            <div
              ref={mobileSearchContainerRef}
              className="liquid-glass-nav relative flex w-full items-center gap-1.5 rounded-full px-1.5 md:hidden"
            >
              <button
                type="button"
                onClick={() => closeSearch(true)}
                aria-label={copy.clearSearchAria}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-[18px] w-[18px]" />
              </button>
              <input
                ref={mobileSearchInputRef}
                type="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  } else if (e.key === 'Escape') {
                    closeSearch();
                  }
                }}
                placeholder={copy.searchPlaceholder}
                className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (searchQuery) {
                    setSearchQuery('');
                    mobileSearchInputRef.current?.focus();
                  } else {
                    closeSearch(true);
                  }
                }}
                aria-label={copy.clearSearchAria}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
          )}

          <div
            className={`items-center gap-3 md:gap-6 lg:gap-8 shrink-0 ${
              searchOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            <button
              type="button"
              onClick={() => onBackToCatalog('home', 'all')}
              aria-label={homeAria}
              className="liquid-glass-nav flex md:hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/90 hover:text-white hover:border-white/35 active:scale-95 transition-[transform,color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
            >
              <ArrowLeft className="h-[19px] w-[19px]" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => onBackToCatalog('home', 'all')}
              aria-label={homeAria}
              className="hidden md:inline-flex items-center rounded-md p-1 transition-transform duration-200 hover:scale-[1.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
            >
              <KinooMonogram className="h-8 w-auto" />
            </button>

            <nav
              aria-label={copy.nav.home}
              className="liquid-glass-nav hidden md:flex items-center gap-0.5 lg:gap-1 rounded-full p-1 text-[13.5px]"
            >
              {navItems.map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => onBackToCatalog(nav.id, 'all')}
                  className="relative z-10 cursor-pointer rounded-full px-4 py-[7px] lg:px-5 font-normal text-white/55 transition-colors duration-200 hover:bg-black/20 hover:text-white whitespace-nowrap select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  {nav.label}
                </button>
              ))}
            </nav>
          </div>

          <div
            className={`items-center gap-1 sm:gap-3.5 shrink-0 ${
              searchOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Mobile Search Trigger */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                setCategoriesOpen(false);
                window.requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
              }}
              aria-label={copy.searchOpenAria}
              aria-expanded={searchOpen}
              className="liquid-glass-nav flex md:hidden h-11 w-11 items-center justify-center rounded-full text-white/90 hover:text-white hover:border-white/35 active:scale-95 transition-[transform,color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={2} />
            </button>

            {/* Desktop Liquid Glass Live Quick Search on Details */}
            <div ref={searchContainerRef} className="hidden md:flex relative items-center">
              <motion.div
                initial={false}
                animate={{
                  width: searchOpen ? 280 : 40,
                }}
                transition={{
                  width: {duration: 0.42, ease: [0.22, 1, 0.36, 1]},
                }}
                className={`liquid-glass-nav flex h-10 items-center rounded-full transition-[border-color] duration-200 ${
                  searchOpen ? 'border-white/45' : 'hover:border-white/35'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!searchOpen) {
                      setSearchOpen(true);
                      setCategoriesOpen(false);
                      window.setTimeout(() => searchInputRef.current?.focus(), 180);
                    } else {
                      searchInputRef.current?.focus();
                    }
                  }}
                  aria-label={copy.searchOpenAria}
                  aria-expanded={searchOpen}
                  className={`relative z-10 flex h-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                    searchOpen ? 'w-10 pl-0.5 text-white/80 hover:text-white' : 'w-10 text-white/85 hover:text-white'
                  }`}
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>

                <motion.div
                  initial={false}
                  animate={{opacity: searchOpen ? 1 : 0}}
                  transition={{
                    duration: searchOpen ? 0.28 : 0.14,
                    delay: searchOpen ? 0.1 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`relative z-10 flex min-w-0 flex-1 items-center gap-2 overflow-hidden pr-2 ${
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
                    className="w-full min-w-0 bg-transparent pl-0.5 text-[13.5px] font-normal tracking-[-0.005em] text-white caret-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    tabIndex={searchOpen ? 0 : -1}
                    onClick={() => {
                      if (searchQuery) {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      } else {
                        closeSearch();
                      }
                    }}
                    aria-label={copy.clearSearchAria}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white/75 transition-colors duration-150 hover:bg-white/[0.22] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </motion.div>
              </motion.div>
            </div>

            {/* Categories Grid Shortcut (Bottom Sheet on mobile, Netflix obsidian popover on sm+) */}
            <div ref={categoriesRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-label={copy.categoriesAria}
                aria-expanded={categoriesOpen}
                data-active={categoriesOpen ? 'true' : undefined}
                className={`liquid-glass-nav flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-full transition-[transform,color,border-color] duration-200 hover:scale-[1.03] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
                  categoriesOpen ? 'border-white/45 text-white' : 'text-white/90 hover:text-white hover:border-white/35'
                }`}
              >
                <LayoutGrid className="h-[19px] w-[19px]" strokeWidth={2} />
              </button>

              {/* Desktop Categories Popover (>= sm) */}
              <AnimatePresence>
                {categoriesOpen && (
                  <motion.div
                    initial={{opacity: 0, y: 10, scale: 0.98}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: 8, scale: 0.98}}
                    transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                    className="hidden sm:block sm:absolute sm:right-0 sm:top-full sm:z-50 sm:mt-2.5 sm:w-60 sm:max-h-[calc(100dvh-5.5rem)] sm:overflow-y-auto sm:rounded-2xl sm:border sm:border-white/[0.12] sm:bg-[linear-gradient(135deg,rgba(255,255,255,0.085)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%),linear-gradient(180deg,rgba(12,12,16,0.56)_0%,rgba(12,12,16,0.68)_100%)] sm:p-2.5 backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
                  >
                    <p className="px-3 pb-2 pt-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55">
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
                          className="flex w-full items-center rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-white/85 transition-colors hover:bg-white/[0.1] hover:text-white cursor-pointer"
                        >
                          {genre.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile Categories Bottom Sheet (< sm) portaled above MobileBottomNav */}
              {typeof document !== 'undefined' &&
                createPortal(
                  <AnimatePresence>
                    {categoriesOpen && (
                      <>
                        <motion.div
                          aria-hidden="true"
                          initial={{opacity: 0}}
                          animate={{opacity: 1}}
                          exit={{opacity: 0}}
                          transition={{duration: 0.16}}
                          onClick={() => setCategoriesOpen(false)}
                          className="fixed inset-0 z-[69] bg-black/65 backdrop-blur-sm touch-none sm:hidden"
                        />
                        <div
                          ref={categoriesMobileSheetRef}
                          className="fixed inset-x-0 bottom-0 z-[70] sm:hidden"
                        >
                          <motion.div
                            initial={{opacity: 0, y: 20, scale: 0.99}}
                            animate={{opacity: 1, y: 0, scale: 1}}
                            exit={{opacity: 0, y: 16, scale: 0.99}}
                            transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                            className="max-h-[82dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-white/[0.12] bg-[linear-gradient(135deg,rgba(255,255,255,0.085)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%),linear-gradient(180deg,rgba(12,12,16,0.68)_0%,rgba(12,12,16,0.82)_100%)] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] backdrop-blur-xl shadow-[0_-18px_50px_rgba(0,0,0,0.65)]"
                          >
                            <div
                              aria-hidden="true"
                              className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-white/25"
                            />
                            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
                              {copy.categoriesHeading}
                            </p>
                            <div className="space-y-1">
                              {genreMenuItems.map((genre) => (
                                <button
                                  key={genre.id}
                                  type="button"
                                  onClick={() => {
                                    setCategoriesOpen(false);
                                    onBackToCatalog('home', genre.id);
                                  }}
                                  className="flex min-h-[44px] w-full items-center rounded-md px-3 py-2.5 text-left text-[15px] text-white/85 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  {genre.label}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        </div>
                      </>
                    )}
                  </AnimatePresence>,
                  document.body,
                )}
            </div>

            <div className="hidden md:block">
              <ProfileHoverMenu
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

        {/* Search dropdown shared cleanly under header for mobile & desktop */}
        <AnimatePresence>
          {searchOpen && searchQuery.trim().length > 0 && (
            <motion.div
              ref={searchDropdownRef}
              initial={{opacity: 0, y: -6, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -4, scale: 0.98}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
              className="fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top,0px))] z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[368px] overflow-hidden rounded-2xl sm:rounded-[22px] border border-white/[0.12] bg-[linear-gradient(135deg,rgba(255,255,255,0.085)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%),linear-gradient(180deg,rgba(12,12,16,0.56)_0%,rgba(12,12,16,0.68)_100%)] backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
            >
                {isSearching ? (
                  <div className="divide-y divide-white/[0.08]">
                    {Array.from({length: 4}).map((_, idx) => (
                      <div key={idx} className="flex items-center gap-3 px-3.5 py-2.5">
                        <div className="t-card-skeleton h-11 w-[78px] shrink-0 rounded-lg" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="t-card-skeleton h-3.5 w-3/4 rounded-md" />
                          <div className="t-card-skeleton h-3 w-1/2 rounded-md" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchResults.length === 0 ? (
                  <p className="px-4 py-6 text-center text-[13px] text-white/65">
                    {copy.searchEmpty}
                  </p>
                ) : (
                  <div className="max-h-[60dvh] overflow-y-auto divide-y divide-white/[0.08]">
                    {searchResults.map((hit) => {
                      const matchPct =
                        typeof hit.voteAverage === 'number' && hit.voteAverage > 0
                          ? Math.min(99, Math.max(60, Math.round(hit.voteAverage * 10)))
                          : null;
                      const genreLabel = hit.genre.split('·')[0]?.trim() || '';
                      return (
                        <button
                          key={hit.id}
                          type="button"
                          onClick={() => {
                            closeSearch(true);
                            onSelectTitle(hit);
                          }}
                          className="group/hit flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:bg-white/[0.1] cursor-pointer"
                        >
                          <div className="relative h-11 w-[78px] shrink-0 overflow-hidden rounded-lg bg-black/40 ring-1 ring-inset ring-white/[0.1]">
                            <TmdbImage
                              src={hit.backdropCard || hit.backdrop || hit.posterThumb || hit.poster}
                              fallbackSrcs={[hit.backdrop, hit.poster]}
                              category={hit.backdropCard || hit.backdrop ? 'backdrop' : 'poster'}
                              sizes="78px"
                              maxSrcSetWidth={780}
                              alt={hit.title}
                              className="h-full w-full object-cover object-center transition-transform duration-200 group-hover/hit:scale-[1.04]"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-150 group-hover/hit:opacity-100"
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/85 bg-black/50 text-white backdrop-blur-sm">
                                <Play className="h-3 w-3 fill-current translate-x-[0.5px]" />
                              </span>
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-semibold leading-snug text-white/95 group-hover/hit:text-white">
                              {hit.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] font-medium text-white/65 tabular-nums">
                              {matchPct !== null && (
                                <span className="font-semibold text-[#46d369]">
                                  {matchPct}%
                                </span>
                              )}
                              {matchPct !== null && (hit.year || genreLabel) && (
                                <span aria-hidden="true" className="text-white/35">
                                  ·
                                </span>
                              )}
                              {hit.year && <span>{hit.year}</span>}
                              {hit.year && genreLabel && (
                                <span aria-hidden="true" className="text-white/35">
                                  ·
                                </span>
                              )}
                              {genreLabel && <span className="truncate">{genreLabel}</span>}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Netflix-inspired Curved Framed Hero Card */}
      <ScrollProgressHairline />
      <main className="relative z-10">
        <section className="relative w-full max-w-[1880px] mx-auto px-3 sm:px-5 md:px-7 lg:px-9 pt-[calc(4.5rem+env(safe-area-inset-top,0px))] sm:pt-[82px] md:pt-[86px] pb-4 sm:pb-6">
          <NetflixCurvedHeroFrame
            glowColor={adaptiveTheme.bottomShadow}
            rimColor={adaptiveTheme.bottomRim}
            className="bg-[#0c0c10] h-[62svh] min-h-[430px] max-h-[540px] sm:h-[68vh] sm:min-h-[500px] sm:max-h-[740px] md:h-[72vh] lg:h-[75vh] xl:h-[77vh] flex flex-col justify-end p-5 pb-6 sm:p-9 sm:pb-14 md:p-11 md:pb-16 lg:p-14 lg:pb-[70px]"
          >
            {/* Crisp Movie Backdrop inside curved card without dimming the cover photo */}
            <motion.div
              initial={{scale: 1.05, opacity: 0.6}}
              animate={{scale: 1, opacity: 1}}
              transition={{duration: 0.95, ease: CINEMA_EASE}}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden select-none"
            >
              <TmdbImage
                priority
                src={backdropUrl}
                fallbackSrcs={[details?.backdropCard, item.backdropCard, details?.poster, item.poster]}
                category={details?.backdrop || item.backdrop ? 'backdrop' : 'poster'}
                includeOriginalInSrcSet
                sizes="(max-width: 1880px) 100vw, 1880px"
                alt={titleText}
                wrapperClassName="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
                className="h-full w-full object-cover object-[50%_15%] sm:object-[55%_18%]"
                fallback={
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#230307] via-[#0b0102] to-[#050508]"
                  />
                }
              />
            </motion.div>

            {/* Bottom-Left Title Artwork & Action Stack (clean cover without duplicated text) */}
            <div className="relative z-20 flex w-fit max-w-2xl flex-col items-start gap-5 sm:gap-7">
              {/* Soft blur shadow strictly behind title artwork & buttons */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 bg-[radial-gradient(ellipse_90%_85%_at_45%_55%,rgba(0,0,0,0.68)_0%,rgba(0,0,0,0.30)_55%,transparent_80%)] blur-xl"
              />
              <motion.div
                initial={{opacity: 0, y: 24}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.72, delay: 0.1, ease: CINEMA_EASE}}
                className="w-full"
              >
                {titleLogoUrl ? (
                  <>
                    <h1 className="sr-only">{titleText}</h1>
                    <div>
                      <img
                        src={titleLogoUrl}
                        alt={titleText}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoError(true)}
                        className="max-h-20 sm:max-h-32 md:max-h-40 lg:max-h-44 max-w-[78vw] sm:max-w-[480px] lg:max-w-[560px] w-auto object-contain object-left select-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.96)] drop-shadow-[0_14px_42px_rgba(0,0,0,0.95)]"
                      />
                    </div>
                  </>
                ) : detailsLoading ? (
                  <>
                    <h1 className="sr-only">{titleText}</h1>
                    <div className="t-card-skeleton h-16 sm:h-28 w-52 sm:w-88 rounded-xl border border-white/10" />
                  </>
                ) : (
                  <h1 className="font-display text-[clamp(2.1rem,7vw,4.35rem)] font-extrabold leading-[1.04] tracking-[-0.025em] text-white [text-wrap:balance] drop-shadow-[0_8px_30px_rgba(0,0,0,0.92)]">
                    {titleText}
                  </h1>
                )}
              </motion.div>

              <motion.div
                initial={{opacity: 0, y: 24}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.68, delay: 0.2, ease: CINEMA_EASE}}
                className="relative z-20 flex w-full flex-col items-start gap-3"
              >
                <div className="flex w-full flex-wrap items-center gap-2.5 sm:gap-3">
                  {/* Primary Netflix Play / Resume CTA */}
                  <button
                    type="button"
                    onClick={() =>
                      onPlayTitle(
                        item,
                        isSeries
                          ? {
                              seasonNumber: resumeSeason,
                              episodeNumber: resumeEpisode,
                              restart: watchEntry?.completed ? true : undefined,
                            }
                          : watchEntry?.completed
                            ? {restart: true}
                            : undefined,
                      )
                    }
                    className="inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-white px-6 sm:px-7 py-2.5 text-[15px] sm:text-base font-bold tracking-tight text-black shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-[transform,background-color] duration-150 hover:bg-white/85 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-[18px] w-[18px] fill-current shrink-0" />
                    <span>{primaryCtaLabel}</span>
                  </button>

                  {/* Secondary Netflix Frosted Slate Trailer CTA */}
                  {trailerKey && (
                    <button
                      type="button"
                      onClick={() => onPlayTrailer(item)}
                      className="liquid-glass-btn-slate inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-2 rounded-md px-5 sm:px-6 py-2.5 text-[15px] sm:text-base font-bold tracking-tight text-white transition-[transform,box-shadow,background] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                    >
                      <Clapperboard className="relative z-10 h-[18px] w-[18px] shrink-0" />
                      <span className="relative z-10">{dp.trailerTooltip}</span>
                    </button>
                  )}

                  {/* Inline Netflix Circular Action Icons */}
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <div className="relative group/btn">
                      <button
                        type="button"
                        onClick={() => onToggleMyList(item)}
                        aria-label={inList ? copy.addedToList : copy.addToList}
                        className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          inList
                            ? 'border-white bg-white text-black'
                            : 'border-white/55 bg-[#181818]/65 text-white hover:border-white hover:bg-white/15'
                        }`}
                      >
                        {inList ? (
                          <Check className="h-[18px] w-[18px] stroke-[2.5]" />
                        ) : (
                          <Plus className="h-[18px] w-[18px]" />
                        )}
                      </button>
                      <span
                        role="tooltip"
                        className="hidden sm:block pointer-events-none absolute left-1/2 bottom-full mb-2.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                      >
                        {inList ? copy.inListTooltip : copy.listTooltip}
                      </span>
                    </div>

                    <div className="relative group/btn">
                      <button
                        type="button"
                        onClick={() => onSetReaction(item, reaction === 'like' ? null : 'like')}
                        aria-label={dp.likeTooltip}
                        aria-pressed={reaction === 'like'}
                        className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          reaction === 'like'
                            ? 'border-white bg-white/20 text-white'
                            : 'border-white/55 bg-[#181818]/65 text-white hover:border-white hover:bg-white/15'
                        }`}
                      >
                        {reaction === 'like' ? (
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[18px] w-[18px]">
                            <rect x="2.5" y="10" width="4" height="11" rx="1" />
                            <path d="M8.5 10.3l3.1-7a1.85 1.85 0 0 1 1.75-1.15c1.1 0 1.9.9 1.8 2l-.45 4.85h4.7a2.1 2.1 0 0 1 2.05 2.45l-1.25 7.1a2.3 2.3 0 0 1-2.25 1.95H8.5V10.3z" />
                          </svg>
                        ) : (
                          <ThumbsUp className="h-[17px] w-[17px]" />
                        )}
                      </button>
                      <span
                        role="tooltip"
                        className="hidden sm:block pointer-events-none absolute left-1/2 bottom-full mb-2.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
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
                        className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          reaction === 'dislike'
                            ? 'border-white bg-white/20 text-white'
                            : 'border-white/55 bg-[#181818]/65 text-white hover:border-white hover:bg-white/15'
                        }`}
                      >
                        {reaction === 'dislike' ? (
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[18px] w-[18px]">
                            <rect x="2.5" y="3" width="4" height="11" rx="1" />
                            <path d="M8.5 13.7l3.1 7a1.85 1.85 0 0 0 1.75 1.15c1.1 0 1.9-.9 1.8-2l-.45-4.85h4.7a2.1 2.1 0 0 0 2.05-2.45l-1.25-7.1a2.3 2.3 0 0 0-2.25-1.95H8.5v10.2z" />
                          </svg>
                        ) : (
                          <ThumbsDown className="h-[17px] w-[17px]" />
                        )}
                      </button>
                      <span
                        role="tooltip"
                        className="hidden sm:block pointer-events-none absolute left-1/2 bottom-full mb-2.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                      >
                        {dp.dislikeTooltip}
                      </span>
                    </div>

                    <div className="relative group/btn">
                      <button
                        type="button"
                        onClick={handleShare}
                        aria-label={dp.shareTooltip}
                        className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-white/55 bg-[#181818]/65 text-white backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 hover:border-white hover:bg-white/15 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <Share2 className="h-[17px] w-[17px]" />
                      </button>
                      <span
                        role="tooltip"
                        className={`pointer-events-none absolute right-0 sm:right-auto sm:left-1/2 bottom-full mb-2.5 z-30 sm:-translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          copiedFeedback
                            ? 'opacity-100 translate-y-0'
                            : 'hidden sm:block opacity-0 translate-y-1 group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0'
                        }`}
                      >
                        {copiedFeedback ? dp.copiedNotice : dp.shareTooltip}
                      </span>
                    </div>
                  </div>
                </div>

                {isResumable && activeProgress > 0 && (
                  <progress
                    value={activeProgress}
                    max={100}
                    aria-label={primaryCtaLabel}
                    className="block h-1 w-48 sm:w-64 appearance-none overflow-hidden rounded-full bg-white/25 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-white/25 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#E50914] [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-[#E50914]"
                  />
                )}
              </motion.div>
            </div>
          </NetflixCurvedHeroFrame>
        </section>

        {/* Bottom Netflix-style Summary Banner, Episodes (Series), Mais detalhes (3-Column Grid) & Related */}
        <section className="relative w-full max-w-[1880px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 pt-2 pb-28 sm:pt-3 md:pb-20 space-y-8 sm:space-y-10">
          {/* 1. Horizontal Summary Banner Card */}
          <FadeUpReveal
            distance={20}
            className="rounded-2xl sm:rounded-[22px] border border-white/[0.12] bg-[linear-gradient(135deg,rgba(255,255,255,0.085)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%)] backdrop-blur-xl px-5 py-5 sm:px-8 sm:py-6 lg:px-10 lg:py-7 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
          >
            <h2 className="font-display text-lg sm:text-[22px] font-bold tracking-tight text-white">
              {titleText}
            </h2>

            {summaryMetaParts.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13.5px] font-semibold text-white/80 tabular-nums">
                {summaryMetaParts.map((part, idx) => {
                  const isScore = part.startsWith('TMDB ') || part.startsWith('IMDb ');
                  return (
                    <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5">
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-white/40 mr-0.5">
                          •
                        </span>
                      )}
                      {isScore && <Star className="h-3.5 w-3.5 fill-white text-white shrink-0" />}
                      <span>{part}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {(taglineText || synopsisText || castRefs.length > 0 || directorRefs.length > 0) && (
              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-0">
                {(taglineText || synopsisText) && (
                  <div
                    className={`space-y-1.5 ${
                      castRefs.length > 0 || directorRefs.length > 0
                        ? 'lg:col-span-6 lg:pr-8'
                        : 'lg:col-span-12'
                    }`}
                  >
                    {taglineText && (
                      <p className="text-sm sm:text-[15px] font-semibold text-white/90">
                        {taglineText}
                      </p>
                    )}
                    {synopsisText && (
                      <p className="text-sm sm:text-[15px] leading-relaxed text-white/80">
                        {synopsisText}
                      </p>
                    )}
                  </div>
                )}

                {(castRefs.length > 0 || directorRefs.length > 0) && (
                  <div
                    className={`space-y-2 text-sm sm:text-[14.5px] leading-relaxed text-white/80 ${
                      synopsisText
                        ? 'lg:col-span-6 lg:border-l lg:border-white/[0.12] lg:pl-8'
                        : 'lg:col-span-12'
                    }`}
                  >
                    {castRefs.length > 0 && (
                      <p>
                        <span className="font-semibold text-white">{dp.castHeading}: </span>
                        {castRefs.slice(0, 5).map((person, idx, arr) => (
                          <span key={`${person.id ?? person.name}-sum-${idx}`}>
                            {onSelectPerson ? (
                              <button
                                type="button"
                                onClick={() => onSelectPerson(person)}
                                className="inline text-left text-white/85 transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm cursor-pointer"
                              >
                                {person.name}
                              </button>
                            ) : (
                              <span>{person.name}</span>
                            )}
                            {idx < arr.length - 1 ? ', ' : ''}
                          </span>
                        ))}
                      </p>
                    )}

                    {directorRefs.length > 0 && (
                      <p>
                        <span className="font-semibold text-white">
                          {isSeries ? dp.creatorHeading : dp.directorHeading}:{' '}
                        </span>
                        {directorRefs.slice(0, 3).map((person, idx, arr) => (
                          <span key={`${person.id ?? person.name}-sum-dir-${idx}`}>
                            {onSelectPerson ? (
                              <button
                                type="button"
                                onClick={() => onSelectPerson(person)}
                                className="inline text-left text-white/85 transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm cursor-pointer"
                              >
                                {person.name}
                              </button>
                            ) : (
                              <span>{person.name}</span>
                            )}
                            {idx < arr.length - 1 ? ', ' : ''}
                          </span>
                        ))}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </FadeUpReveal>

          {/* 2. Episodes Section (Series only) */}
          {isSeries && (
            <div>
              <div className="mb-4 sm:mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {dp.tabs.episodes}
                </h2>

                {seasons.length > 0 && (
                  <div ref={seasonMenuRef} className="relative inline-block">
                    <button
                      type="button"
                      onClick={() => setSeasonMenuOpen((prev) => !prev)}
                      aria-expanded={seasonMenuOpen}
                      className="inline-flex min-h-[44px] items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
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
                          className="absolute right-0 sm:left-0 sm:right-auto mt-2 z-30 min-w-[230px] max-w-[85vw] max-h-72 overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#141416]/[0.92] p-1.5 backdrop-blur-[32px] backdrop-saturate-150 shadow-[0_20px_50px_rgba(0,0,0,0.88)]"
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
                                }}
                                className={`flex min-h-[44px] sm:min-h-0 w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 sm:py-2 text-left text-sm sm:text-[13px] transition-colors cursor-pointer ${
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
              </div>

              {episodesLoading ? (
                <div className="space-y-3.5">
                  {Array.from({length: 4}).map((_, idx) => (
                    <div
                      key={idx}
                      className="t-card-skeleton h-32 w-full rounded-2xl border border-white/10"
                    />
                  ))}
                </div>
              ) : episodes.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center">
                  <Film className="mx-auto h-8 w-8 text-white/55" />
                  <p className="mt-3 text-sm text-white/70">{dp.noEpisodes}</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {episodes.map((ep, idx) => {
                    const epDuration = formatEpisodeDuration(ep.runtime, dp.minutesShort);
                    const epMeta = [epDuration, ep.airDate?.slice(0, 4) ?? ''].filter(Boolean);
                    return (
                      <motion.button
                        key={ep.episodeNumber}
                        type="button"
                        initial={{opacity: 0, y: 24}}
                        whileInView={{opacity: 1, y: 0}}
                        viewport={VIEWPORT_ONCE}
                        transition={{
                          duration: 0.5,
                          delay: Math.min(idx, 6) * 0.045,
                          ease: CINEMA_EASE,
                        }}
                        onClick={() =>
                          onPlayTitle(item, {
                            seasonNumber: selectedSeason,
                            episodeNumber: ep.episodeNumber,
                            durationSec: ep.runtime ? ep.runtime * 60 : undefined,
                            restart: true,
                          })
                        }
                        className="group flex w-full flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-3.5 text-left transition-colors duration-200 hover:border-white/25 hover:bg-white/[0.08] sm:flex-row sm:items-center sm:gap-5 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-[#141416] sm:w-64">
                          <TmdbImage
                            src={
                              ep.stillUrl ||
                              ep.stillThumbUrl ||
                              activeSeasonMeta?.posterUrl ||
                              details?.backdropCard
                            }
                            fallbackSrcs={[
                              ep.stillThumbUrl,
                              activeSeasonMeta?.posterUrl,
                              details?.backdropCard,
                              item.poster,
                            ]}
                            category={
                              ep.stillUrl || ep.stillThumbUrl
                                ? 'still'
                                : activeSeasonMeta?.posterUrl
                                  ? 'poster'
                                  : 'backdrop'
                            }
                            includeOriginalInSrcSet
                            sizes="(max-width: 639px) 100vw, 256px"
                            alt={ep.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            fallback={
                              <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                                <Film className="h-6 w-6 text-white/50" />
                              </div>
                            }
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-black/25 sm:bg-black/35 opacity-95 sm:opacity-0 transition-opacity duration-200 sm:group-hover:opacity-100"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white backdrop-blur-sm sm:border-0 sm:bg-white sm:text-black shadow-lg">
                              <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-display text-base sm:text-[17px] font-bold text-white tabular-nums">
                              {dp.seasonShort}
                              {selectedSeason} · {dp.episodeShort} {ep.episodeNumber} — {ep.name}
                            </h3>
                            {epMeta.length > 0 && (
                              <span className="text-xs sm:text-[13px] font-medium text-white/60 tabular-nums shrink-0">
                                {epMeta.join(' · ')}
                              </span>
                            )}
                          </div>
                          {ep.overview && (
                            <p className="mt-2 line-clamp-2 sm:line-clamp-3 text-sm sm:text-[15px] leading-relaxed text-white/75">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. Mais detalhes — 3-Column Bento Grid matching reference */}
          {(hasDetailsCol1 || hasDetailsCol2 || hasDetailsCol3) && (
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white mb-4">
                {dp.moreDetailsHeading}
              </h2>

              <FadeUpReveal distance={22} className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {hasDetailsCol1 && (
                  <div className="rounded-2xl border border-white/[0.1] bg-[linear-gradient(155deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.035)_55%,rgba(255,255,255,0.02)_100%)] backdrop-blur-md p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] space-y-4">
                    {genreParts.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.genresHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {genreParts.map((genreName, idx) => {
                            const mappedFilter = mapGenreNameToFilter(genreName);
                            return (
                              <span key={`${genreName}-det-${idx}`}>
                                {mappedFilter !== 'all' ? (
                                  <button
                                    type="button"
                                    onClick={() => onBackToCatalog('home', mappedFilter)}
                                    className="inline text-left text-white/75 transition-colors hover:text-white hover:underline underline-offset-4 cursor-pointer"
                                  >
                                    {genreName}
                                  </button>
                                ) : (
                                  <span>{genreName}</span>
                                )}
                                {idx < genreParts.length - 1 ? ', ' : ''}
                              </span>
                            );
                          })}
                        </p>
                      </div>
                    )}

                    {(details?.releaseDate || yearText) && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.releaseHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70 tabular-nums">
                          {details?.releaseDate || yearText}
                        </p>
                      </div>
                    )}

                    {durationText && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.durationHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70 tabular-nums">
                          {durationText}
                        </p>
                      </div>
                    )}

                    {isSeries && numberOfEpisodes && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.episodesTotalHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70 tabular-nums">
                          {numberOfEpisodes} {dp.episodesCountSuffix}
                        </p>
                      </div>
                    )}

                    {studiosList.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.studiosHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {studiosList.join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {hasDetailsCol2 && (
                  <div className="rounded-2xl border border-white/[0.1] bg-[linear-gradient(155deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.035)_55%,rgba(255,255,255,0.02)_100%)] backdrop-blur-md p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] space-y-4">
                    {details?.originalLanguage && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.originalLanguageHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {details.originalLanguage}
                        </p>
                      </div>
                    )}

                    {spokenLanguages.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.spokenLanguagesHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {spokenLanguages.join(', ')}
                        </p>
                      </div>
                    )}

                    {countriesList.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.originHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {countriesList.join(', ')}
                        </p>
                      </div>
                    )}

                    {(ratingText || castRefs.length > 0 || details?.hasCaptions === true) && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.ratingHeading}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          {ratingText && <PrimeRatingBadge rating={ratingText} />}

                          {castRefs.length > 0 && (
                            <span
                              aria-label={dp.xrayBadgeLabel}
                              className="inline-flex h-[22px] min-w-[24px] select-none items-center justify-center rounded-[4px] border border-white/20 bg-white/[0.14] px-1.5 text-white/95 backdrop-blur-sm shadow-sm"
                            >
                              <Zap className="h-3.5 w-3.5 fill-current" strokeWidth={1.8} />
                            </span>
                          )}

                          {details?.hasCaptions === true && (
                            <span
                              aria-label={dp.captionsBadgeLabel}
                              className="inline-flex h-[22px] min-w-[24px] select-none items-center justify-center rounded-[4px] border border-white/20 bg-white/[0.14] px-1.5 text-white/95 backdrop-blur-sm shadow-sm"
                            >
                              <Captions className="h-3.5 w-3.5" strokeWidth={2} />
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {statusText && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.statusHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {statusText}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {hasDetailsCol3 && (
                  <div className="rounded-2xl border border-white/[0.1] bg-[linear-gradient(155deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.035)_55%,rgba(255,255,255,0.02)_100%)] backdrop-blur-md p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] space-y-4">
                    {castRefs.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.castHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {castRefs.slice(0, 12).map((person, idx, arr) => (
                            <span key={`${person.id ?? person.name}-det-cast-${idx}`}>
                              {onSelectPerson ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectPerson(person)}
                                  className="inline text-left text-white/75 transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm cursor-pointer"
                                >
                                  {person.name}
                                </button>
                              ) : (
                                <span>{person.name}</span>
                              )}
                              {idx < arr.length - 1 ? ', ' : ''}
                            </span>
                          ))}
                        </p>
                      </div>
                    )}

                    {directorRefs.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {isSeries ? dp.creatorHeading : dp.directorHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {directorRefs.map((person, idx, arr) => (
                            <span key={`${person.id ?? person.name}-det-dir-${idx}`}>
                              {onSelectPerson ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectPerson(person)}
                                  className="inline text-left text-white/75 transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm cursor-pointer"
                                >
                                  {person.name}
                                </button>
                              ) : (
                                <span>{person.name}</span>
                              )}
                              {idx < arr.length - 1 ? ', ' : ''}
                            </span>
                          ))}
                        </p>
                      </div>
                    )}

                    {producerRefs.length > 0 && (
                      <div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-white">
                          {dp.producersHeading}
                        </h3>
                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-white/70">
                          {producerRefs.slice(0, 6).map((person, idx, arr) => (
                            <span key={`${person.id ?? person.name}-det-prod-${idx}`}>
                              {onSelectPerson ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectPerson(person)}
                                  className="inline text-left text-white/75 transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm cursor-pointer"
                                >
                                  {person.name}
                                </button>
                              ) : (
                                <span>{person.name}</span>
                              )}
                              {idx < arr.length - 1 ? ', ' : ''}
                            </span>
                          ))}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </FadeUpReveal>
            </div>
          )}

          {/* 4. Related Titles Section */}
          {(detailsLoading || relatedItems.length > 0) && (
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white mb-4">
                {dp.tabs.related}
              </h2>

              {detailsLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {Array.from({length: 12}).map((_, idx) => (
                    <div
                      key={idx}
                      className="t-card-skeleton aspect-[2/3] w-full rounded-[20px] sm:rounded-[22px]"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {relatedItems.map((rel, idx) => (
                    <motion.div
                      key={rel.id}
                      initial={{opacity: 0, y: 24, scale: 0.97}}
                      whileInView={{opacity: 1, y: 0, scale: 1}}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        duration: 0.5,
                        delay: Math.min(idx, 8) * 0.045,
                        ease: CINEMA_EASE,
                      }}
                    >
                      <LandscapeTitleCard
                        item={rel}
                        inList={myListIds.has(rel.id)}
                        fluidWidth
                        watchLabel={copy.watchNow}
                        resumeLabel={copy.resumeTooltip}
                        includedLabel={dp.includedLabel}
                        matchSuffix={language === 'en' ? 'match' : language === 'es' ? 'para ti' : 'relevante'}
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
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bottom-Right Back to Top Button */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
              aria-label={dp.backToTopAria}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/80 backdrop-blur-md transition-[border-color,background-color,color,transform] duration-150 hover:border-white/40 hover:bg-white/[0.15] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <MobileBottomNav
        activeSection={null}
        labels={copy.nav}
        onSelectSection={(section) => onBackToCatalog(section, 'all')}
        profileSlot={
          <ProfileHoverMenu
            copy={copy.profileMenu}
            activeAvatarUrl={activeAvatarUrl}
            activeDisplayName={activeDisplayName}
            onOpenAccount={onOpenAccount}
            onOpenMyList={() => onBackToCatalog('myList', 'all')}
            onViewLanding={onViewLanding}
            onSignOut={onSignOut}
            avatarSizeClass="h-9 w-9"
            dockMode
          />
        }
      />
    </div>
  );
}
