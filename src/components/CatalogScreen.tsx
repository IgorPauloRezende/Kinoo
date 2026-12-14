import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Info,
  LayoutGrid,
  Play,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import type {Language, Translations, TrendingItem} from '../i18n';
import {
  fetchTmdbCatalog,
  fetchTmdbDetails,
  searchTmdbCatalog,
  type TmdbCatalogShelf,
  type TmdbDetailsPayload,
} from '../lib/tmdbClient';
import type {AccountModalLaunch} from './AccountModal';
import {KinooWordmark} from './KinooWordmark';
import {ProfileHoverMenu} from './ProfileHoverMenu';

export type CatalogNavSection = 'home' | 'series' | 'movies' | 'trending' | 'myList';
export type CatalogGenreFilter =
  | 'all'
  | 'action'
  | 'drama'
  | 'comedy'
  | 'scifi'
  | 'thriller'
  | 'animation';

export interface ContinueWatchingEntry {
  item: TrendingItem;
  progress: number;
  updatedAt: number;
}

interface CatalogScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  copy: Translations['catalog'];
  homeAria: string;
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  myList: TrendingItem[];
  continueWatching: ContinueWatchingEntry[];
  navSection?: CatalogNavSection;
  onChangeNavSection?: (section: CatalogNavSection) => void;
  genreFilter?: CatalogGenreFilter;
  onChangeGenreFilter?: (genre: CatalogGenreFilter) => void;
  onToggleMyList: (item: TrendingItem) => void;
  onSelectTitle: (item: TrendingItem) => void;
  onPlayTitle: (item: TrendingItem) => void;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onViewLanding: () => void;
  onSignOut: () => void;
}

const GENRE_MATCHERS: Record<Exclude<CatalogGenreFilter, 'all'>, string[]> = {
  action: ['acao', 'action', 'accion', 'aventura', 'adventure'],
  drama: ['drama'],
  comedy: ['comedia', 'comedy'],
  scifi: ['ficcao', 'sci-fi', 'ciencia ficcion', 'ciencia-ficcao', 'fantasia', 'fantasy'],
  thriller: ['suspense', 'thriller', 'misterio', 'mystery', 'crime', 'crimen', 'terror', 'horror'],
  animation: ['animacao', 'animation', 'animacion', 'familia', 'family'],
};

function normalizeMatchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function matchesGenreFilter(item: TrendingItem, genre: CatalogGenreFilter): boolean {
  if (genre === 'all') return true;
  const hay = normalizeMatchText(item.genre || '');
  return GENRE_MATCHERS[genre].some((token) => hay.includes(token));
}

function getProgressWidthClass(progress: number): string {
  if (progress >= 82) return 'w-4/5';
  if (progress >= 65) return 'w-2/3';
  if (progress >= 45) return 'w-1/2';
  if (progress >= 28) return 'w-1/3';
  return 'w-1/4';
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

export interface LandscapeTitleCardProps {
  item: TrendingItem;
  inList: boolean;
  progress?: number;
  showProgress?: boolean;
  fluidWidth?: boolean;
  watchLabel: string;
  infoLabel: string;
  addLabel: string;
  addedLabel: string;
  playTooltip: string;
  listTooltip: string;
  inListTooltip: string;
  detailsTooltip: string;
  onPlay: (item: TrendingItem) => void;
  onSelect: (item: TrendingItem) => void;
  onToggleList: (item: TrendingItem) => void;
}

export function LandscapeTitleCard({
  item,
  inList,
  progress = 0,
  showProgress = false,
  fluidWidth = false,
  watchLabel,
  infoLabel,
  addLabel,
  addedLabel,
  playTooltip,
  listTooltip,
  inListTooltip,
  detailsTooltip,
  onPlay,
  onSelect,
  onToggleList,
}: LandscapeTitleCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const cardImage = item.backdrop || item.poster;
  const logoUrl = !logoFailed ? item.titleLogo : undefined;

  return (
    <article
      className={`group/card relative ${
        fluidWidth ? 'w-full' : 'w-[248px] sm:w-[296px] shrink-0'
      }`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0203] transition-[border-color,box-shadow] duration-300 ease-out group-hover/card:border-[#E50914]/75 group-hover/card:shadow-[0_14px_34px_rgba(229,9,20,0.22)]">
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={item.title}
          className="block h-full w-full text-left focus-visible:outline-none cursor-pointer"
        >
          {cardImage ? (
            <img
              src={cardImage}
              alt={item.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_26%] transition-transform duration-500 ease-out group-hover/card:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#180205]">
              <Film className="h-7 w-7 text-[#E50914]" />
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 via-55% to-transparent"
          />
        </button>

        {/* Quick hover actions with crisp Prime-style hover tooltips underneath */}
        <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
          <div className="relative group/btn">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlay(item);
              }}
              aria-label={`${watchLabel}: ${item.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E50914] text-white shadow-lg transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current translate-x-0.5" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
            >
              {playTooltip}
            </span>
          </div>

          <div className="relative group/btn">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleList(item);
              }}
              aria-label={inList ? addedLabel : addLabel}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                inList
                  ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                  : 'border-white/25 bg-black/75 text-white hover:border-white'
              }`}
            >
              {inList ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
            >
              {inList ? inListTooltip : listTooltip}
            </span>
          </div>

          <div className="relative group/btn">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(item);
              }}
              aria-label={`${infoLabel}: ${item.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white backdrop-blur-md transition-transform duration-150 hover:scale-110 hover:border-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full mt-1.5 z-30 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
            >
              {detailsTooltip}
            </span>
          </div>
        </div>

        {/* Title artwork image only (no visible title text) + unboxed metadata */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10">
          <h3 className="sr-only">{item.title}</h3>
          {logoUrl && (
            <img
              src={logoUrl}
              alt={item.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="max-h-9 sm:max-h-10 max-w-[74%] w-auto object-contain object-left select-none drop-shadow-[0_3px_12px_rgba(0,0,0,0.95)]"
            />
          )}
          <p className="mt-1 line-clamp-1 text-[11px] font-medium text-white/75 tabular-nums">
            {[item.year, item.rating, item.genre.split('·')[0]?.trim() ?? '']
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        {showProgress && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-white/20">
            <div className={`h-full bg-[#E50914] ${getProgressWidthClass(progress)}`} />
          </div>
        )}
      </div>
    </article>
  );
}

function CatalogRankedCard({
  item,
  rank,
  onSelect,
}: {
  item: TrendingItem;
  rank: number;
  onSelect: (item: TrendingItem) => void;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rimGradId = `catalog-rank-rim-${uid}`;
  const glowFilterId = `catalog-rank-glow-${uid}`;
  const [imgError, setImgError] = useState(false);
  const isDoubleDigit = rank >= 10;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={item.title}
      className={`group/card relative shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-2xl cursor-pointer ${
        isDoubleDigit
          ? 'w-[208px] sm:w-[244px] md:w-[258px] pl-10 sm:pl-11'
          : 'w-[194px] sm:w-[228px] md:w-[240px] pl-6'
      }`}
    >
      <div className="relative aspect-[7/10] w-full overflow-hidden rounded-2xl border border-[#7c1216]/55 bg-[#0c0203] transition-[border-color,box-shadow] duration-300 ease-out group-hover/card:border-[#E50914] group-hover/card:shadow-[0_14px_38px_rgba(229,9,20,0.28)]">
        {imgError || !(item.poster || item.backdrop) ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#250307] to-[#080102]">
            <Film className="h-7 w-7 text-[#ff3b43]" />
          </div>
        ) : (
          <img
            src={item.poster || item.backdrop}
            alt={item.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-105"
          />
        )}
      </div>

      {/* Sculptural Top-10 SVG numeral in front of the card matching Landing */}
      <svg
        viewBox={isDoubleDigit ? '0 0 112 114' : '0 0 84 114'}
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2.5 sm:bottom-3 z-30 overflow-visible select-none ${
          isDoubleDigit
            ? '-left-1.5 sm:-left-1 h-[96px] w-[98px] sm:h-[116px] sm:w-[118px] lg:h-[124px] lg:w-[126px]'
            : '-left-1 sm:-left-0.5 h-[102px] w-[76px] sm:h-[120px] sm:w-[90px] lg:h-[128px] lg:w-[96px]'
        }`}
      >
        <defs>
          <linearGradient id={rimGradId} x1="8" y1="10" x2="88" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF6B70" />
            <stop offset="45%" stopColor="#E50914" />
            <stop offset="100%" stopColor="#8A050D" />
          </linearGradient>
          <filter id={glowFilterId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.95" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#E50914" floodOpacity="0.45" />
          </filter>
        </defs>

        <text
          x={isDoubleDigit ? 50 : 36}
          y="98"
          textAnchor="middle"
          fill="#040001"
          stroke={`url(#${rimGradId})`}
          strokeWidth="5.2"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          filter={`url(#${glowFilterId})`}
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          fontWeight={800}
          fontSize={isDoubleDigit ? 88 : 98}
          letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
        >
          {rank}
        </text>
      </svg>
    </button>
  );
}

interface ShelfRowProps {
  title: string;
  kind: 'ranked' | 'landscape' | 'continue';
  items: TrendingItem[];
  progressMap?: Record<string, number>;
  myListIds: Set<string>;
  scrollLeftAria: string;
  scrollRightAria: string;
  watchLabel: string;
  infoLabel: string;
  addLabel: string;
  addedLabel: string;
  playTooltip: string;
  listTooltip: string;
  inListTooltip: string;
  detailsTooltip: string;
  onPlay: (item: TrendingItem) => void;
  onSelect: (item: TrendingItem) => void;
  onToggleList: (item: TrendingItem) => void;
}

function CatalogShelfRow({
  title,
  kind,
  items,
  progressMap,
  myListIds,
  scrollLeftAria,
  scrollRightAria,
  watchLabel,
  infoLabel,
  addLabel,
  addedLabel,
  playTooltip,
  listTooltip,
  inListTooltip,
  detailsTooltip,
  onPlay,
  onSelect,
  onToggleList,
}: ShelfRowProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const syncScrollButtons = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 12);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    syncScrollButtons();
  }, [items, syncScrollButtons]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (items.length === 0) return null;

  return (
    <section className="group/shelf relative">
      <div className="mb-3.5 flex items-baseline justify-between px-4 sm:px-6 md:px-7">
        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
          {title}
        </h2>
      </div>

      <div className="relative">
        {canLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={scrollLeftAria}
            className="hidden md:flex absolute left-2 top-1/2 z-20 h-20 w-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/10 bg-black/75 text-white/85 opacity-0 backdrop-blur-md transition-[opacity,border-color,background-color,color] duration-200 group-hover/shelf:opacity-100 hover:border-[#E50914] hover:bg-black hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {canRight && (
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={scrollRightAria}
            className="hidden md:flex absolute right-2 top-1/2 z-20 h-20 w-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/10 bg-black/75 text-white/85 opacity-0 backdrop-blur-md transition-[opacity,border-color,background-color,color] duration-200 group-hover/shelf:opacity-100 hover:border-[#E50914] hover:bg-black hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        <div
          ref={railRef}
          onScroll={syncScrollButtons}
          className="no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto overflow-y-hidden px-4 py-3 sm:px-6 md:px-7"
        >
          {items.map((item, idx) => {
            const inList = myListIds.has(item.id);

            if (kind === 'ranked') {
              return (
                <CatalogRankedCard
                  key={`${title}-${item.id}`}
                  item={item}
                  rank={idx + 1}
                  onSelect={onSelect}
                />
              );
            }

            return (
                <LandscapeTitleCard
                key={`${title}-${item.id}`}
                item={item}
                inList={inList}
                progress={progressMap?.[item.id] ?? 0}
                showProgress={kind === 'continue'}
                watchLabel={watchLabel}
                infoLabel={infoLabel}
                addLabel={addLabel}
                addedLabel={addedLabel}
                playTooltip={playTooltip}
                listTooltip={listTooltip}
                inListTooltip={inListTooltip}
                detailsTooltip={detailsTooltip}
                onPlay={onPlay}
                onSelect={onSelect}
                onToggleList={onToggleList}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function CatalogScreen({
  language,
  onChangeLanguage,
  copy,
  homeAria,
  activeAvatarUrl,
  activeDisplayName,
  myList,
  continueWatching,
  navSection: controlledNavSection,
  onChangeNavSection,
  genreFilter: controlledGenre,
  onChangeGenreFilter,
  onToggleMyList,
  onSelectTitle,
  onPlayTitle,
  onOpenAccount,
  onViewLanding,
  onSignOut,
}: CatalogScreenProps) {
  const [internalNavSection, setInternalNavSection] = useState<CatalogNavSection>('home');
  const navSection = controlledNavSection ?? internalNavSection;
  const setNavSection = useCallback(
    (next: CatalogNavSection) => {
      setInternalNavSection(next);
      onChangeNavSection?.(next);
    },
    [onChangeNavSection],
  );
  const [internalGenre, setInternalGenre] = useState<CatalogGenreFilter>('all');
  const activeGenre = controlledGenre ?? internalGenre;
  const setActiveGenre = useCallback(
    (next: CatalogGenreFilter) => {
      setInternalGenre(next);
      onChangeGenreFilter?.(next);
    },
    [onChangeGenreFilter],
  );
  const [shelves, setShelves] = useState<TmdbCatalogShelf[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [detailsCache, setDetailsCache] = useState<Record<string, TmdbDetailsPayload>>({});
  const [heroLogoError, setHeroLogoError] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TrendingItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const [headerSolid, setHeaderSolid] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const categoriesRef = useRef<HTMLDivElement | null>(null);
  const detailsCacheRef = useRef<Record<string, TmdbDetailsPayload>>({});

  const myListIds = useMemo(() => new Set(myList.map((item) => item.id)), [myList]);
  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of continueWatching) {
      map[entry.item.id] = entry.progress;
    }
    return map;
  }, [continueWatching]);

  // Sticky top bar scroll tracking
  useEffect(() => {
    const onScroll = () => setHeaderSolid(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close empty search bar and categories menu on outside click / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (searchOpen && !searchQuery.trim()) {
          setSearchOpen(false);
        }
        setCategoriesOpen(false);
      }
    };
    const onOutside = (e: MouseEvent) => {
      if (
        searchOpen &&
        !searchQuery.trim() &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onOutside);
    };
  }, [searchOpen, searchQuery]);

  // Fetch catalog shelves on language change or retry
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setIsLoading(true);
    setHasError(false);

    fetchTmdbCatalog(language, controller.signal)
      .then((data) => {
        if (cancelled) return;
        if (!data || data.length === 0) {
          setShelves([]);
          setHasError(true);
          return;
        }
        setShelves(data);
        setFeaturedIndex(0);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setHasError(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [language, reloadTick]);

  // Debounced live search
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
            setSearchResults(results ?? []);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearchResults([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearching(false);
          }
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, language]);

  // Spotlight pool filtered by nav section and preferring items that have both backdrop & titleLogo
  const spotlightPool = useMemo(() => {
    const allItems = shelves.flatMap((shelf) => shelf.items);
    const seen = new Set<string>();
    const deduped: TrendingItem[] = [];
    for (const item of allItems) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      if (navSection === 'movies' && item.mediaType !== 'movie') continue;
      if (navSection === 'series' && item.mediaType !== 'tv') continue;
      if (navSection === 'myList' && !myListIds.has(item.id)) continue;
      deduped.push(item);
    }
    const withLogoAndBackdrop = deduped.filter((item) => Boolean(item.backdrop && item.titleLogo));
    if (withLogoAndBackdrop.length > 0) return withLogoAndBackdrop.slice(0, 6);
    const withBackdrop = deduped.filter((item) => Boolean(item.backdrop));
    return (withBackdrop.length > 0 ? withBackdrop : deduped).slice(0, 6);
  }, [shelves, navSection, myListIds]);

  const safeFeaturedIndex =
    spotlightPool.length > 0 ? featuredIndex % spotlightPool.length : 0;
  const activeFeatured = spotlightPool[safeFeaturedIndex] ?? null;

  // Reset spotlight slide index when changing nav section
  useEffect(() => {
    setFeaturedIndex(0);
  }, [navSection]);

  // Automatic spotlight rotation
  const isSearchMode = searchQuery.trim().length > 0;
  useEffect(() => {
    if (
      isLoading ||
      hasError ||
      spotlightPool.length <= 1 ||
      heroPaused ||
      isSearchMode ||
      navSection === 'myList'
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % spotlightPool.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [isLoading, hasError, spotlightPool.length, heroPaused, isSearchMode, navSection]);

  // Fetch and preload details/logo/backdrop for active slide and pre-warm next slide
  useEffect(() => {
    setHeroLogoError(false);
    if (!activeFeatured?.tmdbId || !activeFeatured.mediaType) return;

    let cancelled = false;
    const controller = new AbortController();

    const ensureSlideCached = async (item: TrendingItem | undefined) => {
      if (!item?.tmdbId || !item.mediaType) return;
      const cacheKey = `${item.id}:${language}`;
      if (detailsCacheRef.current[cacheKey]) {
        const cached = detailsCacheRef.current[cacheKey];
        if (cached.titleLogo) void preloadImageUrl(cached.titleLogo);
        if (cached.backdrop) void preloadImageUrl(cached.backdrop);
        return;
      }

      try {
        const data = await fetchTmdbDetails(item.mediaType, item.tmdbId, language, controller.signal);
        if (cancelled || !data || data.configured === false) return;
        const preloadTasks: Promise<unknown>[] = [];
        if (data.titleLogo) preloadTasks.push(preloadImageUrl(data.titleLogo));
        if (data.backdrop) preloadTasks.push(preloadImageUrl(data.backdrop));
        await Promise.all(preloadTasks);
        if (cancelled) return;
        detailsCacheRef.current[cacheKey] = data;
        setDetailsCache((prev) => ({...prev, [cacheKey]: data}));
      } catch {
        // Ignore fetch aborts or transient issues
      }
    };

    void ensureSlideCached(activeFeatured).then(() => {
      if (!cancelled && spotlightPool.length > 1) {
        const nextSlide = spotlightPool[(safeFeaturedIndex + 1) % spotlightPool.length];
        void ensureSlideCached(nextSlide);
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeFeatured, safeFeaturedIndex, spotlightPool, language]);

  const activeDetails = activeFeatured ? detailsCache[`${activeFeatured.id}:${language}`] : undefined;

  // Build visible shelves based on navSection & activeGenre
  const filteredShelves = useMemo(() => {
    if (navSection === 'myList') {
      const items = myList.filter((item) => matchesGenreFilter(item, activeGenre));
      return [
        {
          key: 'myList',
          title: copy.shelves.myList,
          kind: 'landscape' as const,
          items,
        },
      ];
    }

    const mapped = shelves
      .map((shelf) => {
        let items = shelf.items;
        if (navSection === 'movies') {
          items = items.filter((item) => item.mediaType === 'movie');
        } else if (navSection === 'series') {
          items = items.filter((item) => item.mediaType === 'tv');
        }
        items = items.filter((item) => matchesGenreFilter(item, activeGenre));

        return {
          key: shelf.id,
          title: copy.shelves[shelf.id],
          kind:
            shelf.kind === 'ranked' &&
            activeGenre === 'all' &&
            navSection !== 'series' &&
            navSection !== 'movies'
              ? ('ranked' as const)
              : ('landscape' as const),
          items,
        };
      })
      .filter((shelf) => shelf.items.length > 0);

    if (navSection === 'trending') {
      return mapped.filter(
        (s) =>
          s.key === 'trending' || s.key === 'popular_movies' || s.key === 'acclaimed_series',
      );
    }

    return mapped;
  }, [shelves, navSection, activeGenre, myList, copy.shelves]);

  // Unique filtered items when a genre filter is selected
  const activeGenreGridItems = useMemo(() => {
    if (activeGenre === 'all' || navSection === 'myList') return [];
    const seen = new Set<string>();
    const collected: TrendingItem[] = [];
    for (const shelf of filteredShelves) {
      for (const item of shelf.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          collected.push(item);
        }
      }
    }
    return collected;
  }, [activeGenre, navSection, filteredShelves]);

  const navItems: ReadonlyArray<{id: CatalogNavSection; label: string}> = [
    {id: 'home', label: copy.nav.home},
    {id: 'series', label: copy.nav.series},
    {id: 'movies', label: copy.nav.movies},
    {id: 'trending', label: copy.nav.trending},
    {id: 'myList', label: copy.nav.myList},
  ];

  const genreItems: ReadonlyArray<{id: CatalogGenreFilter; label: string}> = [
    {id: 'all', label: copy.genres.all},
    {id: 'action', label: copy.genres.action},
    {id: 'drama', label: copy.genres.drama},
    {id: 'comedy', label: copy.genres.comedy},
    {id: 'scifi', label: copy.genres.scifi},
    {id: 'thriller', label: copy.genres.thriller},
    {id: 'animation', label: copy.genres.animation},
  ];

  const heroTitle = activeDetails?.title ?? activeFeatured?.title ?? '';
  const heroYear = activeDetails?.year ?? activeFeatured?.year ?? '';
  const heroRating = activeDetails?.rating ?? activeFeatured?.rating ?? '';
  const heroDuration = activeDetails?.duration ?? activeFeatured?.duration ?? '';
  const heroVote = activeDetails?.voteAverage ?? activeFeatured?.voteAverage;
  const heroGenre = (activeDetails?.genre ?? activeFeatured?.genre ?? '').split('·')[0]?.trim();
  const heroSynopsis = activeDetails?.synopsis ?? activeFeatured?.synopsis ?? '';
  const heroBackdrop =
    activeDetails?.backdrop ?? activeFeatured?.backdrop ?? activeFeatured?.poster ?? '';
  const heroLogoUrl = !heroLogoError
    ? (activeDetails?.titleLogo ?? activeFeatured?.titleLogo ?? '')
    : '';
  const featuredInList = activeFeatured ? myListIds.has(activeFeatured.id) : false;

  const heroMetaParts = [
    heroYear,
    heroRating,
    heroDuration,
    typeof heroVote === 'number' && heroVote > 0 ? heroVote.toFixed(1) : '',
    heroGenre,
  ].filter(Boolean);

  const filteredContinueItems = useMemo(
    () =>
      continueWatching
        .map((entry) => entry.item)
        .filter((item) => {
          if (navSection === 'movies' && item.mediaType !== 'movie') return false;
          if (navSection === 'series' && item.mediaType !== 'tv') return false;
          return matchesGenreFilter(item, activeGenre);
        }),
    [continueWatching, navSection, activeGenre],
  );

  const filteredMyListRow = useMemo(
    () =>
      myList.filter((item) => {
        if (navSection === 'movies' && item.mediaType !== 'movie') return false;
        if (navSection === 'series' && item.mediaType !== 'tv') return false;
        return matchesGenreFilter(item, activeGenre);
      }),
    [myList, navSection, activeGenre],
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-black text-white">
      {/* Sticky 3-Zone Top Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
          headerSolid || isSearchMode
            ? 'border-b border-white/10 bg-[#050101]/90 backdrop-blur-xl'
            : 'bg-gradient-to-b from-black/85 via-black/45 to-transparent'
        }`}
      >
        <div className="flex h-14 w-full items-center justify-between gap-4 px-4 sm:px-6 md:px-7">
          {/* Zone 1: Brand + Primary Navigation */}
          <div className="flex items-center gap-5 lg:gap-7 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNavSection('home');
                setActiveGenre('all');
                setSearchQuery('');
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              aria-label={homeAria}
              className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <KinooWordmark className="h-5 w-auto sm:h-6" />
            </button>

            <nav aria-label={copy.nav.home} className="hidden md:flex items-center gap-1 lg:gap-2">
              {navItems.map((nav) => {
                const active = navSection === nav.id && !isSearchMode;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      setNavSection(nav.id);
                      setSearchQuery('');
                      window.scrollTo({top: 0, behavior: 'smooth'});
                    }}
                    className={`relative flex h-8 items-center justify-center rounded-full px-3 lg:px-4 text-[13.5px] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                      active
                        ? 'text-white font-semibold'
                        : 'font-medium text-white/65 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {active && (
                      <>
                        {/* Overhead crimson trapezoid light emitter + downward spotlight wash */}
                        <motion.span
                          layoutId="catalog-nav-spotlight"
                          transition={{type: 'spring', stiffness: 420, damping: 34}}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-1/2 -top-[11px] z-20 flex -translate-x-1/2 flex-col items-center"
                        >
                          <svg
                            viewBox="0 0 26 4"
                            fill="none"
                            className="relative z-10 h-[3.5px] w-[26px] drop-shadow-[0_1px_4px_rgba(229,9,20,0.85)]"
                          >
                            <defs>
                              <linearGradient
                                id={`nav-lamp-red-${nav.id}`}
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="4"
                                gradientUnits="userSpaceOnUse"
                              >
                                <stop offset="0%" stopColor="#FF333B" />
                                <stop offset="100%" stopColor="#C80710" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M2.2 0.25C2.35 0.08 2.55 0 2.75 0H23.25C23.45 0 23.65 0.08 23.8 0.25L25.9 3.4C26.05 3.65 25.88 4 25.58 4H0.42C0.12 4 -0.05 3.65 0.1 3.4L2.2 0.25Z"
                              fill={`url(#nav-lamp-red-${nav.id})`}
                            />
                          </svg>

                          {/* Tight red bloom directly beneath emitter */}
                          <span className="pointer-events-none -mt-0.5 h-3.5 w-9 rounded-full bg-[#E50914]/65 blur-[5px]" />

                          {/* Soft conical ambient light spilling onto the pill */}
                          <span className="pointer-events-none -mt-3 h-10 w-16 bg-[radial-gradient(ellipse_62%_82%_at_50%_0%,rgba(229,9,20,0.46)_0%,rgba(229,9,20,0.16)_52%,transparent_82%)] blur-[2px]" />
                        </motion.span>

                        {/* Frosted active pill receiving the top-down crimson illumination */}
                        <motion.span
                          layoutId="catalog-nav-pill"
                          transition={{type: 'spring', stiffness: 420, damping: 34}}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full bg-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_10px_rgba(0,0,0,0.28)]"
                        >
                          <span className="absolute inset-0 bg-[radial-gradient(ellipse_78%_72%_at_50%_0%,rgba(229,9,20,0.3)_0%,rgba(229,9,20,0.08)_55%,transparent_100%)]" />
                        </motion.span>
                      </>
                    )}
                    <span className="relative z-10">{nav.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 3: Fluid Expanding Search, Categories, My List & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div ref={searchContainerRef} className="relative flex items-center">
              <motion.div
                initial={false}
                animate={{
                  width: searchOpen ? 244 : 38,
                  borderColor: searchOpen
                    ? 'rgba(229, 9, 20, 0.72)'
                    : 'rgba(255, 255, 255, 0.08)',
                  backgroundColor: searchOpen
                    ? 'rgba(5, 1, 1, 0.9)'
                    : 'rgba(0, 0, 0, 0)',
                }}
                transition={{
                  width: {duration: 0.62, ease: [0.22, 1, 0.36, 1]},
                  borderColor: {duration: 0.48, ease: [0.22, 1, 0.36, 1]},
                  backgroundColor: {duration: 0.48, ease: [0.22, 1, 0.36, 1]},
                }}
                className="flex h-[38px] items-center overflow-hidden rounded-full border backdrop-blur-md"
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
                  animate={{
                    opacity: searchOpen ? 1 : 0,
                  }}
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
            </div>

            {/* Categories 9-dot Grid Shortcut (Prime Video pattern) */}
            <div ref={categoriesRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-label={copy.categoriesAria}
                aria-expanded={categoriesOpen}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
                  categoriesOpen || activeGenre !== 'all'
                    ? 'bg-white/15 text-white'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={2} />
              </button>

              <AnimatePresence>
                {categoriesOpen && (
                  <motion.div
                    initial={{opacity: 0, y: -6, scale: 0.97}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, y: -4, scale: 0.98}}
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="absolute right-0 top-full mt-2.5 z-50 w-56 rounded-2xl border border-[#7c1216]/75 bg-[#090203]/95 p-3 backdrop-blur-2xl shadow-[0_22px_54px_rgba(0,0,0,0.92)]"
                  >
                    <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-white/45">
                      {copy.categoriesHeading}
                    </p>
                    <div className="space-y-0.5">
                      {genreItems.map((genre) => {
                        const selected = activeGenre === genre.id;
                        return (
                          <button
                            key={genre.id}
                            type="button"
                            onClick={() => {
                              if (navSection === 'myList') {
                                setNavSection('home');
                              }
                              setActiveGenre(genre.id);
                              setSearchQuery('');
                              setCategoriesOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#E50914]/25 font-semibold text-white'
                                : 'text-white/80 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span>{genre.label}</span>
                            {selected && <Check className="h-3.5 w-3.5 text-[#ff4d55]" />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bookmark / My List Shortcut (Prime Video pattern) */}
            <button
              type="button"
              onClick={() => {
                setNavSection('myList');
                setSearchQuery('');
                setCategoriesOpen(false);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              aria-label={copy.myListShortcutAria}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
                navSection === 'myList' && !isSearchMode
                  ? 'bg-[#E50914]/25 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Bookmark
                className={`h-[18px] w-[18px] ${
                  navSection === 'myList' && !isSearchMode ? 'fill-current text-[#ff4d55]' : ''
                }`}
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
              onOpenMyList={() => {
                setNavSection('myList');
                setSearchQuery('');
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onViewLanding={onViewLanding}
              onSignOut={onSignOut}
            />
          </div>
        </div>

        {/* Mobile sub-nav strip */}
        <div className="no-scrollbar flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-2">
          {navItems.map((nav) => {
            const active = navSection === nav.id && !isSearchMode;
            return (
              <button
                key={`mobile-${nav.id}`}
                type="button"
                onClick={() => {
                  setNavSection(nav.id);
                  setSearchQuery('');
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                className={`relative flex h-7 items-center justify-center rounded-full px-3 text-xs whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                  active ? 'text-white font-semibold' : 'font-medium text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="catalog-nav-mobile-spotlight"
                      transition={{type: 'spring', stiffness: 420, damping: 34}}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 -top-[8px] z-20 flex -translate-x-1/2 flex-col items-center"
                    >
                      <svg
                        viewBox="0 0 22 4"
                        fill="none"
                        className="relative z-10 h-[3px] w-[22px] drop-shadow-[0_1px_3px_rgba(229,9,20,0.85)]"
                      >
                        <path
                          d="M2 0.25C2.12 0.08 2.3 0 2.5 0H19.5C19.7 0 19.88 0.08 20 0.25L21.9 3.4C22.05 3.65 21.88 4 21.6 4H0.4C0.12 4 -0.05 3.65 0.1 3.4L2 0.25Z"
                          fill="#E50914"
                        />
                      </svg>
                      <span className="pointer-events-none -mt-0.5 h-6 w-12 bg-[radial-gradient(ellipse_62%_82%_at_50%_0%,rgba(229,9,20,0.44)_0%,rgba(229,9,20,0.14)_52%,transparent_82%)] blur-[2px]" />
                    </motion.span>
                    <motion.span
                      layoutId="catalog-nav-mobile-pill"
                      transition={{type: 'spring', stiffness: 420, damping: 34}}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full bg-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                    >
                      <span className="absolute inset-0 bg-[radial-gradient(ellipse_78%_72%_at_50%_0%,rgba(229,9,20,0.28)_0%,transparent_100%)]" />
                    </motion.span>
                  </>
                )}
                <span className="relative z-10">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Catalog Stage */}
      <main className="pb-20">
        {isSearchMode ? (
          <section className="w-full px-4 pt-28 sm:px-6 sm:pt-32 md:px-7">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                {copy.searchResultsPrefix}{' '}
                <span className="text-[#ff4d55]">&ldquo;{searchQuery.trim()}&rdquo;</span>
              </h1>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-medium text-white/65 hover:text-white cursor-pointer"
              >
                {copy.clearFiltersButton}
              </button>
            </div>

            {isSearching ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({length: 8}).map((_, idx) => (
                  <div
                    key={idx}
                    className="t-card-skeleton aspect-[16/10] w-full rounded-xl border border-white/10"
                  />
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#080203] px-6 py-16 text-center">
                <Film className="h-9 w-9 text-[#E50914]/80" />
                <p className="mt-3 text-sm text-white/75">{copy.searchEmpty}</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-5 rounded-full border border-[#7c1216]/80 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white hover:border-[#E50914] cursor-pointer"
                >
                  {copy.clearFiltersButton}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {searchResults.map((item) => (
                  <LandscapeTitleCard
                    key={item.id}
                    item={item}
                    inList={myListIds.has(item.id)}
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
            )}
          </section>
        ) : isLoading ? (
          <div>
            <div className="t-card-skeleton h-[72vh] min-h-[480px] w-full" />
            <div className="mt-8 space-y-8 px-4 sm:px-6 md:px-7">
              {Array.from({length: 3}).map((_, rowIdx) => (
                <div key={rowIdx} className="space-y-3">
                  <div className="t-card-skeleton h-6 w-48 rounded-md" />
                  <div className="flex gap-4 overflow-hidden">
                    {Array.from({length: 5}).map((_, cardIdx) => (
                      <div
                        key={cardIdx}
                        className="t-card-skeleton aspect-[16/10] w-[260px] shrink-0 rounded-xl"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : hasError ? (
          <section className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 pt-40 text-center">
            <Film className="h-10 w-10 text-[#E50914]" />
            <p className="mt-4 text-base text-white/80">{copy.catalogUnavailable}</p>
            <button
              type="button"
              onClick={() => setReloadTick((prev) => prev + 1)}
              className="mt-6 rounded-full bg-[#E50914] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#ff1e27] cursor-pointer"
            >
              {copy.retryLoad}
            </button>
          </section>
        ) : (
          <>
            {/* Auto-advancing Cinema Hero Billboard */}
            {activeFeatured && navSection !== 'myList' && (
              <section
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                className="relative flex h-[76vh] min-h-[520px] max-h-[820px] sm:h-[82vh] w-full items-end overflow-hidden bg-black pt-24 pb-12 sm:pb-16"
              >
                <AnimatePresence mode="sync">
                  {heroBackdrop ? (
                    <motion.img
                      key={`${activeFeatured.id}-${heroBackdrop}`}
                      src={heroBackdrop}
                      alt={heroTitle}
                      referrerPolicy="no-referrer"
                      initial={{opacity: 0, scale: 1.03}}
                      animate={{opacity: 1, scale: 1}}
                      exit={{opacity: 0}}
                      transition={{duration: 0.9, ease: [0.22, 1, 0.36, 1]}}
                      className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
                    />
                  ) : null}
                </AnimatePresence>

                {/* Contrast scrims */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/65 via-45% to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/40 via-40% to-black/35"
                />

                <div className="relative z-10 flex w-full items-end justify-between gap-6 px-4 sm:px-6 md:px-7">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeFeatured.id}
                      initial={{opacity: 0, y: 10}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0, y: -6}}
                      transition={{duration: 0.55, ease: [0.22, 1, 0.36, 1]}}
                      className="max-w-xl"
                    >
                      <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#ff4d55] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                        {copy.featuredEyebrow}
                      </p>

                      <h1 className="sr-only">{heroTitle}</h1>

                      {heroLogoUrl ? (
                        <div className="mt-3">
                          <img
                            src={heroLogoUrl}
                            alt={heroTitle}
                            referrerPolicy="no-referrer"
                            onError={() => setHeroLogoError(true)}
                            className="max-h-24 sm:max-h-32 max-w-[280px] sm:max-w-[420px] w-auto object-contain object-left select-none drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)]"
                          />
                        </div>
                      ) : (
                        <div className="t-card-skeleton mt-3 h-20 sm:h-24 w-56 sm:w-72 rounded-xl border border-white/10" />
                      )}

                      {/* Unboxed tabular metadata */}
                      {heroMetaParts.length > 0 && (
                        <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-white/85 tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                          {heroMetaParts.map((part, idx) => {
                            const isVote =
                              typeof heroVote === 'number' &&
                              heroVote > 0 &&
                              part === heroVote.toFixed(1);
                            return (
                              <span
                                key={`${part}-${idx}`}
                                className="inline-flex items-center gap-1.5"
                              >
                                {idx > 0 && (
                                  <span aria-hidden="true" className="text-white/40">
                                    ·
                                  </span>
                                )}
                                {isVote && (
                                  <Star className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]" />
                                )}
                                <span
                                  className={
                                    part === heroRating ? 'font-semibold text-[#ff6b72]' : ''
                                  }
                                >
                                  {part}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {heroSynopsis && (
                        <p className="mt-3.5 line-clamp-3 max-w-lg text-sm sm:text-[15px] leading-relaxed text-white/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                          {heroSynopsis}
                        </p>
                      )}

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onPlayTitle(activeFeatured)}
                          className="inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] px-7 py-3 text-sm font-semibold tracking-wide text-white shadow-[0_0_28px_rgba(229,9,20,0.4)] transition-[transform,box-shadow] duration-200 hover:scale-[1.03] hover:shadow-[0_0_38px_rgba(229,9,20,0.6)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>{copy.watchNow}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTitle(activeFeatured)}
                          className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.1] px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/45 hover:bg-white/[0.16] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
                        >
                          <Info className="h-4 w-4" />
                          <span>{copy.moreInfo}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleMyList(activeFeatured)}
                          aria-label={featuredInList ? copy.addedToList : copy.addToList}
                          title={featuredInList ? copy.addedToList : copy.addToList}
                          className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
                            featuredInList
                              ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                              : 'border-white/25 bg-black/55 text-white hover:border-white/60'
                          }`}
                        >
                          {featuredInList ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Minimal progress indicators only (no left/right arrows) */}
                  {spotlightPool.length > 1 && (
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0 pb-1">
                      {spotlightPool.map((spot, idx) => {
                        const isCurrent = idx === safeFeaturedIndex;
                        return (
                          <button
                            key={spot.id}
                            type="button"
                            onClick={() => setFeaturedIndex(idx)}
                            aria-label={spot.title}
                            className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                              isCurrent
                                ? 'w-7 bg-[#E50914]'
                                : 'w-2.5 bg-white/30 hover:bg-white/60'
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Genre Filter Bar */}
            <div
              className={`w-full px-4 sm:px-6 md:px-7 ${
                navSection === 'myList' || !activeFeatured ? 'pt-28 sm:pt-32' : '-mt-3'
              } relative z-20`}
            >
              {navSection === 'myList' && (
                <h1 className="mb-4 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {copy.nav.myList}
                </h1>
              )}

              <div
                role="tablist"
                aria-label={copy.genresLabel}
                className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-white/10 pb-2.5"
              >
                {genreItems.map((genre) => {
                  const selected = activeGenre === genre.id;
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveGenre(genre.id)}
                      className={`relative pb-1 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected ? 'text-white font-semibold' : 'text-white/55 hover:text-white/90'
                      }`}
                    >
                      <span>{genre.label}</span>
                      {selected && (
                        <span className="absolute inset-x-0 -bottom-2.5 h-0.5 bg-[#E50914]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog Content Area */}
            <div className="mt-8 space-y-10">
              {navSection === 'myList' ? (
                filteredMyListRow.length === 0 ? (
                  <div className="mx-auto max-w-xl px-5 py-16 text-center">
                    <h2 className="font-display text-xl font-bold text-white">
                      {copy.myListEmptyTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/65">{copy.myListEmptyBody}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setNavSection('home');
                        setActiveGenre('all');
                      }}
                      className="mt-6 rounded-full bg-[#E50914] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#ff1e27] cursor-pointer"
                    >
                      {copy.exploreCatalogButton}
                    </button>
                  </div>
                ) : (
                  <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 xl:grid-cols-4 md:px-7">
                    {filteredMyListRow.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList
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
              ) : activeGenre !== 'all' ? (
                activeGenreGridItems.length === 0 ? (
                  <div className="mx-auto max-w-xl px-5 py-16 text-center">
                    <p className="text-sm text-white/70">{copy.filteredEmpty}</p>
                    <button
                      type="button"
                      onClick={() => setActiveGenre('all')}
                      className="mt-4 rounded-full border border-[#7c1216]/80 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white hover:border-[#E50914] cursor-pointer"
                    >
                      {copy.clearFiltersButton}
                    </button>
                  </div>
                ) : (
                  <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 xl:grid-cols-4 md:px-7">
                    {activeGenreGridItems.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList={myListIds.has(item.id)}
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
                <>
                  {filteredContinueItems.length > 0 && (
                    <CatalogShelfRow
                      title={copy.shelves.continueWatching}
                      kind="continue"
                      items={filteredContinueItems}
                      progressMap={progressMap}
                      myListIds={myListIds}
                      scrollLeftAria={copy.scrollLeftAria}
                      scrollRightAria={copy.scrollRightAria}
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
                  )}

                  {filteredMyListRow.length > 0 && (
                    <CatalogShelfRow
                      title={copy.shelves.myList}
                      kind="landscape"
                      items={filteredMyListRow}
                      myListIds={myListIds}
                      scrollLeftAria={copy.scrollLeftAria}
                      scrollRightAria={copy.scrollRightAria}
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
                  )}

                  {filteredShelves.map((shelf) => (
                    <CatalogShelfRow
                      key={shelf.key}
                      title={shelf.title}
                      kind={shelf.kind}
                      items={shelf.items}
                      myListIds={myListIds}
                      scrollLeftAria={copy.scrollLeftAria}
                      scrollRightAria={copy.scrollRightAria}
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
                </>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
