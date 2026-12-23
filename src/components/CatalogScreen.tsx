import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Info,
  LayoutGrid,
  Play,
  Plus,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import type {Language, Translations, TrendingItem} from '../i18n';
import {
  type AdaptiveThemePalette,
  DEFAULT_ADAPTIVE_THEME,
  extractAdaptiveTheme,
  getCachedAdaptiveTheme,
} from '../lib/adaptiveColor';
import {
  buildCatalogCategoryDefinitions,
  type CatalogCategoryDefinition,
  matchesCatalogGenreFilter,
  type PersonalizationSignals,
} from '../lib/catalogArchitecture';
import {
  fetchBecauseWatchedShelf,
  fetchPersonalizedRecommendations,
  fetchTmdbCatalog,
  fetchTmdbDetails,
  fetchTmdbImageConfiguration,
  fetchTmdbMovieCategory,
  fetchTmdbPersonCredits,
  fetchTmdbSeriesCategory,
  fetchTmdbSpecialCategory,
  searchTmdbCatalog,
  type TmdbCatalogShelf,
  type TmdbDetailsPayload,
  type TmdbPersonCreditsPayload,
  type TmdbPersonRef,
} from '../lib/tmdbClient';
import {
  buildTmdbFallbackCandidates,
  buildTmdbSrcSet,
  preloadImageUrl,
} from '../lib/tmdbImages';
import {
  formatRemainingTime,
  type TitleReactionValue,
  type WatchHistoryEntry,
} from '../lib/watchHistory';
import {useMobileScrollLock} from '../lib/mobileScrollLock';
import type {AccountModalLaunch} from './AccountModal';
import {CINEMA_EASE, ScrollProgressHairline, VIEWPORT_ONCE} from './CinemaMotion';
import {KinooCardMark, KinooMonogram} from './KinooWordmark';
import {MobileBottomNav} from './MobileBottomNav';
import {MobileBottomSheet} from './MobileBottomSheet';
import {PersonalizedTitleArtwork} from './PersonalizedTitleArtwork';
import {PrimeRatingBadge} from './PrimeRatingBadge';
import {ProfileHoverMenu} from './ProfileHoverMenu';
import {TmdbImage} from './TmdbImage';

export type CatalogNavSection = 'home' | 'series' | 'movies' | 'trending' | 'myList';
export type CatalogGenreFilter =
  | 'all'
  | 'action'
  | 'drama'
  | 'comedy'
  | 'scifi'
  | 'thriller'
  | 'animation';

export type ContinueWatchingEntry = WatchHistoryEntry;

interface CatalogScreenProps {
  language: Language;
  copy: Translations['catalog'];
  homeAria: string;
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  myList: TrendingItem[];
  watchHistory: WatchHistoryEntry[];
  reactions: Record<string, TitleReactionValue>;
  navSection?: CatalogNavSection;
  onChangeNavSection?: (section: CatalogNavSection) => void;
  genreFilter?: CatalogGenreFilter;
  onChangeGenreFilter?: (genre: CatalogGenreFilter) => void;
  selectedPerson?: TmdbPersonRef | null;
  onClearSelectedPerson?: () => void;
  onToggleMyList: (item: TrendingItem) => void;
  onRemoveFromContinue?: (item: TrendingItem) => void;
  onSelectTitle: (item: TrendingItem) => void;
  onPlayTitle: (item: TrendingItem) => void;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onViewLanding: () => void;
  onSignOut: () => void;
}

type PersonMediaFilter = 'all' | 'movie' | 'tv' | 'documentary';

const PERSON_FILTER_LABELS: Record<
  Language,
  {
    subtitle: string;
    empty: string;
    back: string;
    tabs: Record<PersonMediaFilter, string>;
  }
> = {
  pt: {
    subtitle: 'Filmes, séries e documentários com',
    empty: 'Nenhum título encontrado neste filtro para esta pessoa.',
    back: 'Voltar',
    tabs: {
      all: 'Todos',
      movie: 'Filmes',
      tv: 'Séries',
      documentary: 'Documentários',
    },
  },
  en: {
    subtitle: 'Movies, series and documentaries featuring',
    empty: 'No titles found under this filter for this person.',
    back: 'Back',
    tabs: {
      all: 'All',
      movie: 'Movies',
      tv: 'Series',
      documentary: 'Documentaries',
    },
  },
  es: {
    subtitle: 'Películas, series y documentales con',
    empty: 'No se encontraron títulos en este filtro para esta persona.',
    back: 'Volver',
    tabs: {
      all: 'Todos',
      movie: 'Películas',
      tv: 'Series',
      documentary: 'Documentales',
    },
  },
};

function isDocumentaryItem(item: TrendingItem): boolean {
  if (item.genreIds?.includes(99)) return true;
  const norm = (item.genre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return norm.includes('document');
}

const HOVER_CARD_OPEN_EVENT = 'kinoo:hover-card-open';

interface HoverCardAnchor {
  left: number;
  top: number;
  width: number;
  originY: 'top' | 'bottom';
}

export interface LandscapeTitleCardProps {
  item: TrendingItem;
  inList: boolean;
  progress?: number;
  remainingLabel?: string;
  showProgress?: boolean;
  fluidWidth?: boolean;
  watchLabel: string;
  resumeLabel?: string;
  includedLabel?: string;
  matchSuffix?: string;
  infoLabel: string;
  addLabel: string;
  addedLabel: string;
  playTooltip: string;
  listTooltip: string;
  inListTooltip: string;
  detailsTooltip: string;
  removeFromContinueTooltip?: string;
  onPlay: (item: TrendingItem) => void;
  onSelect: (item: TrendingItem) => void;
  onToggleList: (item: TrendingItem) => void;
  onRemoveFromContinue?: (item: TrendingItem) => void;
}

export function LandscapeTitleCard({
  item,
  inList,
  progress = 0,
  remainingLabel = '',
  showProgress = false,
  fluidWidth = false,
  watchLabel,
  resumeLabel,
  matchSuffix = 'relevante',
  infoLabel,
  addLabel,
  addedLabel,
  playTooltip,
  listTooltip,
  inListTooltip,
  detailsTooltip,
  removeFromContinueTooltip = 'Remover de Continuar assistindo',
  onPlay,
  onSelect,
  onToggleList,
  onRemoveFromContinue,
}: LandscapeTitleCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hoverAnchor, setHoverAnchor] = useState<HoverCardAnchor | null>(null);
  const cardBoxRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const instanceId = useId();

  const hoverImage = item.backdropCard || item.backdrop || item.poster;
  const hoverCategory = item.backdropCard || item.backdrop ? 'backdrop' : 'poster';
  const logoUrl = !logoFailed ? item.titleLogo : undefined;
  const hasProgress = showProgress && progress > 0;
  const normalizedProgress = Math.max(1, Math.min(99, progress));

  useEffect(() => {
    setLogoFailed(false);
  }, [item.titleLogo, item.id]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeImmediately = useCallback(() => {
    clearTimers();
    setIsHovered(false);
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsHovered(false);
    }, 95);
  }, []);

  const handleCardMouseEnter = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 640 || !window.matchMedia('(hover: hover)').matches) return;

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      const el = cardBoxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (rect.width <= 0 || rect.bottom <= 0 || rect.top >= vh) return;

      const expandedWidth = Math.min(
        Math.max(Math.round(rect.width * 1.65), 312),
        vw - 24,
      );
      const centerLeft = rect.left + (rect.width - expandedWidth) / 2;
      const left = Math.max(12, Math.min(vw - expandedWidth - 12, Math.round(centerLeft)));
      const imgHeight = Math.round((expandedWidth * 9) / 16);
      const panelEstimate = item.synopsis ? 184 : 138;
      const idealTop = Math.round(rect.top - 10);
      const maxTop = Math.max(66, vh - (imgHeight + panelEstimate) - 14);
      const top = Math.max(66, Math.min(idealTop, maxTop));
      const originY: 'top' | 'bottom' = top < idealTop ? 'bottom' : 'top';

      window.dispatchEvent(new CustomEvent<string>(HOVER_CARD_OPEN_EVENT, {detail: instanceId}));
      setHoverAnchor({left, top, width: expandedWidth, originY});
      setIsHovered(true);
    }, 180);
  }, [instanceId, item.synopsis]);

  const handlePortalMouseEnter = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onOtherHoverOpen = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (custom.detail !== instanceId) {
        closeImmediately();
      }
    };
    window.addEventListener(HOVER_CARD_OPEN_EVENT, onOtherHoverOpen);
    return () => {
      window.removeEventListener(HOVER_CARD_OPEN_EVENT, onOtherHoverOpen);
      clearTimers();
    };
  }, [instanceId, closeImmediately, clearTimers]);

  useEffect(() => {
    if (!isHovered) return;

    const handleDismiss = () => closeImmediately();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeImmediately();
    };

    window.addEventListener('scroll', handleDismiss, {capture: true, passive: true});
    window.addEventListener('resize', handleDismiss, {passive: true});
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleDismiss, {capture: true});
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isHovered, closeImmediately]);

  const primaryActionLabel = hasProgress ? resumeLabel || playTooltip : watchLabel;

  return (
    <article
      className={`group/card relative ${
        fluidWidth
          ? 'w-full'
          : 'w-[38vw] min-w-[136px] max-w-[164px] sm:w-[172px] md:w-[188px] lg:w-[200px] shrink-0'
      }`}
    >
      <div
        ref={cardBoxRef}
        onMouseEnter={handleCardMouseEnter}
        onMouseLeave={scheduleClose}
        className="relative aspect-[2/3] w-full overflow-hidden rounded-[20px] sm:rounded-[22px] bg-[#141414] shadow-[0_14px_34px_rgba(0,0,0,0.58)] transition-[box-shadow,transform] duration-300 ease-out active:scale-[0.985] sm:active:scale-100"
      >
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={item.title}
          className="block h-full w-full text-left focus-visible:outline-none cursor-pointer"
        >
          <PersonalizedTitleArtwork
            item={item}
            sizes="(max-width: 639px) 38vw, 200px"
            hasProgress={hasProgress}
            imageClassName="h-full w-full object-cover object-center transition-transform duration-500 ease-out sm:group-hover/card:scale-[1.03]"
          />
        </button>

        <h3 className="sr-only">{item.title}</h3>

        {showProgress && remainingLabel && (
          <span className="liquid-glass-nav pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-full px-2.5 py-1 text-[10px] font-semibold leading-none tracking-tight text-white/95 tabular-nums">
            {remainingLabel}
          </span>
        )}

        {showProgress && (
          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-20 h-[4px] overflow-hidden rounded-full bg-white/30 backdrop-blur-sm">
            <div
              role="progressbar"
              aria-label={`${item.title} (${progress}%)`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={normalizedProgress}
              style={{width: `${normalizedProgress}%`}}
              className="h-full rounded-full bg-[linear-gradient(90deg,#C80812_0%,#E50914_65%,#FF5C63_100%)] shadow-[0_0_8px_rgba(229,9,20,0.85)]"
            />
          </div>
        )}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isHovered && hoverAnchor && (
              <motion.div
                key={`hover-${instanceId}`}
                initial={{opacity: 0, scale: 0.94}}
                animate={{opacity: 1, scale: 1}}
                exit={{opacity: 0, scale: 0.96, transition: {duration: 0.12, ease: [0.16, 1, 0.3, 1]}}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                onMouseEnter={handlePortalMouseEnter}
                onMouseLeave={scheduleClose}
                style={{
                  left: hoverAnchor.left,
                  top: hoverAnchor.top,
                  width: hoverAnchor.width,
                  transformOrigin: hoverAnchor.originY === 'bottom' ? 'center bottom' : 'center top',
                  pointerEvents: isHovered ? 'auto' : 'none',
                }}
                className="fixed z-[55] hidden sm:block overflow-hidden rounded-2xl border border-white/[0.14] bg-[linear-gradient(135deg,rgba(255,255,255,0.095)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%),linear-gradient(180deg,rgba(12,12,16,0.52)_0%,rgba(12,12,16,0.68)_100%)] backdrop-blur-xl backdrop-saturate-150 shadow-[0_22px_56px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.16)]"
              >
                {/* Top 16:9 artwork preview (crystal clear, localized backdrop halo behind title logo only) */}
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-black/40">
                  <button
                    type="button"
                    onClick={() => {
                      closeImmediately();
                      onSelect(item);
                    }}
                    aria-label={item.title}
                    className="group/portal-img block h-full w-full text-left focus-visible:outline-none cursor-pointer"
                  >
                    <TmdbImage
                      src={hoverImage}
                      fallbackSrcs={[item.backdrop, item.poster, item.posterThumb]}
                      category={hoverCategory}
                      sizes={`${hoverAnchor.width}px`}
                      maxSrcSetWidth={1280}
                      alt={item.title}
                      className="h-full w-full object-cover object-[50%_24%] transition-transform duration-500 ease-out group-hover/portal-img:scale-[1.03]"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                          <Film className="h-8 w-8 text-white/50" />
                        </div>
                      }
                    />
                  </button>

                  <KinooCardMark />

                  {logoUrl && (
                    <div
                      className={`pointer-events-none absolute left-3.5 right-3.5 z-10 flex items-end justify-start ${
                        hasProgress ? 'bottom-3' : 'bottom-2.5'
                      }`}
                    >
                      <div className="relative inline-flex max-w-[70%]">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-x-4 -inset-y-2.5 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.45)_54%,transparent_80%)] blur-lg"
                        />
                        <img
                          src={logoUrl}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setLogoFailed(true)}
                          className="relative z-10 max-h-10 w-auto object-contain object-left select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                        />
                      </div>
                    </div>
                  )}

                  {hasProgress && (
                    <progress
                      value={normalizedProgress}
                      max={100}
                      aria-label={`${item.title} (${progress}%)`}
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 block h-[3px] w-full appearance-none overflow-hidden bg-white/25 [&::-webkit-progress-bar]:bg-white/25 [&::-webkit-progress-value]:bg-[#E50914] [&::-moz-progress-bar]:bg-[#E50914]"
                    />
                  )}
                </div>

                {/* Frosted Glass Preview Info Panel */}
                <div className="px-4 pt-3.5 pb-4">
                  {/* Circular Icon Row: Play, Add/Check, Remove (when resuming), and right-aligned More Info ChevronDown */}
                  <div className="flex items-center gap-2">
                    <div className="relative group/hoverbtn">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeImmediately();
                          onPlay(item);
                        }}
                        aria-label={`${primaryActionLabel}: ${item.title}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-[0_4px_14px_rgba(0,0,0,0.35)] transition-[background-color,transform] duration-150 hover:bg-white/85 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current translate-x-[0.5px]" />
                      </button>
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-0 bottom-full mb-2 z-30 rounded-md bg-white px-2.5 py-1 text-[11px] font-bold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                      >
                        {primaryActionLabel}
                      </span>
                    </div>

                    <div className="relative group/hoverbtn">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleList(item);
                        }}
                        aria-label={inList ? addedLabel : addLabel}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          inList
                            ? 'border-white/85 bg-white/[0.22] text-white hover:bg-white/[0.3]'
                            : 'border-white/30 bg-white/[0.10] text-white hover:border-white/75 hover:bg-white/[0.20]'
                        }`}
                      >
                        {inList ? (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        ) : (
                          <Plus className="h-4 w-4" strokeWidth={2.2} />
                        )}
                      </button>
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-1/2 bottom-full mb-2 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-bold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                      >
                        {inList ? inListTooltip : listTooltip}
                      </span>
                    </div>

                    {showProgress && onRemoveFromContinue && (
                      <div className="relative group/hoverbtn">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeImmediately();
                            onRemoveFromContinue(item);
                          }}
                          aria-label={`${removeFromContinueTooltip}: ${item.title}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/[0.10] text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,border-color,color,transform] duration-150 hover:border-white/75 hover:bg-white/[0.20] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <X className="h-4 w-4" strokeWidth={2.2} />
                        </button>
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-1/2 bottom-full mb-2 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-bold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                        >
                          {removeFromContinueTooltip}
                        </span>
                      </div>
                    )}

                    <div className="relative ml-auto group/hoverbtn">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeImmediately();
                          onSelect(item);
                        }}
                        aria-label={`${infoLabel}: ${item.title}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/[0.10] text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,border-color,transform] duration-150 hover:border-white/75 hover:bg-white/[0.20] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <ChevronDown className="h-4 w-4" strokeWidth={2.3} />
                      </button>
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute right-0 bottom-full mb-2 z-30 rounded-md bg-white px-2.5 py-1 text-[11px] font-bold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                      >
                        {detailsTooltip}
                      </span>
                    </div>
                  </div>

                  {!logoUrl && (
                    <h4 className="mt-3 font-display text-[15px] font-bold leading-snug tracking-tight text-white truncate">
                      {item.title}
                    </h4>
                  )}

                  {/* Netflix Match % + ClassInd + Year/Duration/Remaining + HD */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-white/80 tabular-nums">
                    {typeof item.voteAverage === 'number' && item.voteAverage > 0 && (
                      <span className="font-bold text-[#46d369]">
                        {Math.min(99, Math.max(60, Math.round(item.voteAverage * 10)))}%{' '}
                        {matchSuffix}
                      </span>
                    )}
                    {item.rating && <PrimeRatingBadge rating={item.rating} size="sm" />}
                    {hasProgress && remainingLabel ? (
                      <span className="font-medium text-white/85">{remainingLabel}</span>
                    ) : (
                      <>
                        {item.duration && <span>{item.duration}</span>}
                        {!item.duration && item.year && <span>{item.year}</span>}
                      </>
                    )}
                    <span className="rounded-[4px] border border-white/30 bg-white/[0.06] px-1.5 py-[1px] text-[9.5px] font-semibold uppercase tracking-wider text-white/80 leading-none">
                      HD
                    </span>
                  </div>

                  {/* Genre dot chain (Netflix signature) */}
                  {item.genre && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-medium text-white/90">
                      {item.genre
                        .split(/[·,]/)
                        .map((part) => part.trim())
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((part, idx, arr) => (
                          <span key={part} className="inline-flex items-center gap-1.5">
                            <span>{part}</span>
                            {idx < arr.length - 1 && (
                              <span aria-hidden="true" className="text-white/40 text-[10px]">
                                •
                              </span>
                            )}
                          </span>
                        ))}
                    </div>
                  )}

                  {item.synopsis && (
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.45] text-white/60">
                      {item.synopsis}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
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
  const bodyGradId = `catalog-rank-body-${uid}`;
  const sheenGradId = `catalog-rank-sheen-${uid}`;
  const outerRimMaskId = `catalog-rank-mask-${uid}`;
  const glowFilterId = `catalog-rank-glow-${uid}`;
  const isDoubleDigit = rank >= 10;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${rank}. ${item.title}`}
      className={`group/card relative flex shrink-0 items-end text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-[20px] active:scale-[0.98] sm:active:scale-100 transition-transform duration-150 cursor-pointer ${
        isDoubleDigit
          ? 'w-[214px] pl-[78px] sm:w-[298px] sm:pl-[112px] md:w-[322px] md:pl-[124px]'
          : 'w-[188px] pl-[52px] sm:w-[264px] sm:pl-[78px] md:w-[284px] md:pl-[86px]'
      }`}
    >
      {/* Sculptural Liquid Glass Top-10 SVG numeral tucked BEHIND the left edge of the poster card */}
      <svg
        viewBox={isDoubleDigit ? '0 0 185 150' : '0 0 116 150'}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 bottom-0 z-0 overflow-visible select-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/card:-translate-x-1.5 ${
          isDoubleDigit
            ? 'h-[128px] w-[142px] sm:h-[188px] sm:w-[208px] md:h-[206px] md:w-[228px]'
            : 'h-[132px] w-[100px] sm:h-[194px] sm:w-[146px] md:h-[212px] md:w-[160px]'
        }`}
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="32%" stopColor="#DCE8FF" stopOpacity="0.11" />
            <stop offset="68%" stopColor="#121622" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="38%" stopColor="#E4EEFF" stopOpacity="0.50" />
            <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={sheenGradId} x1="0" y1="0" x2="116" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="62%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.14" />
          </linearGradient>
          <mask
            id={outerRimMaskId}
            maskUnits="userSpaceOnUse"
            x="-40"
            y="-40"
            width="280"
            height="240"
          >
            <rect x="-40" y="-40" width="280" height="240" fill="white" />
            <text
              x={isDoubleDigit ? 90 : 54}
              y="138"
              textAnchor="middle"
              fill="black"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              fontWeight={800}
              fontSize={isDoubleDigit ? 156 : 178}
              letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
            >
              {rank}
            </text>
          </mask>
          <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.68" />
          </filter>
        </defs>

        <g filter={`url(#${glowFilterId})`}>
          <text
            x={isDoubleDigit ? 90 : 54}
            y="138"
            textAnchor="middle"
            fill="none"
            stroke={`url(#${rimGradId})`}
            strokeWidth="4.8"
            strokeLinejoin="round"
            mask={`url(#${outerRimMaskId})`}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            fontWeight={800}
            fontSize={isDoubleDigit ? 156 : 178}
            letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
          >
            {rank}
          </text>
          <text
            x={isDoubleDigit ? 90 : 54}
            y="138"
            textAnchor="middle"
            fill={`url(#${bodyGradId})`}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            fontWeight={800}
            fontSize={isDoubleDigit ? 156 : 178}
            letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
          >
            {rank}
          </text>
          <text
            x={isDoubleDigit ? 90 : 54}
            y="138"
            textAnchor="middle"
            fill={`url(#${sheenGradId})`}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            fontWeight={800}
            fontSize={isDoubleDigit ? 156 : 178}
            letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
          >
            {rank}
          </text>
        </g>
      </svg>

      {/* Poster card sits ABOVE (z-10) so the right side of the numeral tucks cleanly behind it */}
      <div className="relative z-10 aspect-[2/3] w-full overflow-hidden rounded-[20px] sm:rounded-[22px] bg-[#141414] shadow-[-12px_10px_30px_rgba(0,0,0,0.82)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/card:scale-[1.03] sm:group-hover/card:shadow-[-16px_14px_40px_rgba(0,0,0,0.9)]">
        <PersonalizedTitleArtwork
          item={item}
          sizes="(max-width: 639px) 136px, 200px"
          imageClassName="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/card:scale-[1.04]"
        />
      </div>
    </button>
  );
}

interface ShelfRowProps {
  category: CatalogCategoryDefinition;
  language: Language;
  signals: PersonalizationSignals;
  progressMap?: Record<string, number>;
  remainingMap?: Record<string, string>;
  myListIds: Set<string>;
  scrollLeftAria: string;
  scrollRightAria: string;
  watchLabel: string;
  includedLabel: string;
  infoLabel: string;
  addLabel: string;
  addedLabel: string;
  playTooltip: string;
  resumeTooltip: string;
  listTooltip: string;
  inListTooltip: string;
  detailsTooltip: string;
  removeFromContinueTooltip: string;
  emptyShelfNotice: string;
  onPlay: (item: TrendingItem) => void;
  onSelect: (item: TrendingItem) => void;
  onToggleList: (item: TrendingItem) => void;
  onRemoveFromContinue?: (item: TrendingItem) => void;
}

function CatalogShelfRow({
  category,
  language,
  signals,
  progressMap,
  remainingMap,
  myListIds,
  scrollLeftAria,
  scrollRightAria,
  watchLabel,
  includedLabel,
  infoLabel,
  addLabel,
  addedLabel,
  playTooltip,
  resumeTooltip,
  listTooltip,
  inListTooltip,
  detailsTooltip,
  removeFromContinueTooltip,
  emptyShelfNotice,
  onPlay,
  onSelect,
  onToggleList,
  onRemoveFromContinue,
}: ShelfRowProps) {
  const signalsRef = useRef(signals);
  signalsRef.current = signals;
  const sectionRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const isStaticSource = category.loadingStrategy === 'immediate';
  const [isActivated, setIsActivated] = useState(category.loadingStrategy !== 'lazy_viewport');
  const [items, setItems] = useState<TrendingItem[]>(category.initialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(category.pagination.enabled);
  const [isLoading, setIsLoading] = useState(!isStaticSource);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(isStaticSource);

  useEffect(() => {
    if (isStaticSource) {
      setItems(category.initialItems);
      setHasMore(false);
      setIsLoading(false);
      setHasLoaded(true);
      setIsActivated(true);
    }
  }, [isStaticSource, category.initialItems]);

  useEffect(() => {
    if (isStaticSource) return;

    setItems([]);
    setPage(1);
    setHasMore(category.pagination.enabled);
    setIsLoading(true);
    setIsLoadingMore(false);
    setHasLoaded(false);
    setIsActivated(category.loadingStrategy !== 'lazy_viewport');
  }, [
    isStaticSource,
    category.cacheKey,
    category.loadingStrategy,
    category.pagination.enabled,
  ]);

  useEffect(() => {
    if (isStaticSource || isActivated) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsActivated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsActivated(true);
          observer.disconnect();
        }
      },
      {rootMargin: '360px 0px'},
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isStaticSource, isActivated]);

  const fetchShelfPage = useCallback(
    async (targetPage: number, signal?: AbortSignal) => {
      const currentSignals = signalsRef.current;

      if (category.dataSource === 'tmdb_personalized_movies') {
        return fetchPersonalizedRecommendations(
          {
            targetType: 'movie',
            anchors: currentSignals.anchors,
            preferredGenreIds: currentSignals.preferredGenreIds,
            excludeIds: currentSignals.excludeIds,
            dislikedIds: currentSignals.dislikedIds,
            lang: language,
            page: targetPage,
          },
          signal,
        );
      }

      if (category.dataSource === 'tmdb_personalized_series') {
        return fetchPersonalizedRecommendations(
          {
            targetType: 'tv',
            anchors: currentSignals.anchors,
            preferredGenreIds: currentSignals.preferredGenreIds,
            excludeIds: currentSignals.excludeIds,
            dislikedIds: currentSignals.dislikedIds,
            lang: language,
            page: targetPage,
          },
          signal,
        );
      }

      if (
        category.dataSource === 'tmdb_because_watched' &&
        category.anchorItem?.tmdbId &&
        category.anchorItem.mediaType
      ) {
        return fetchBecauseWatchedShelf(
          category.anchorItem.mediaType,
          category.anchorItem.tmdbId,
          language,
          targetPage,
          [...currentSignals.dislikedIds, ...currentSignals.excludeIds],
          signal,
        );
      }

      if (category.dataSource === 'tmdb_series_category' && category.seriesCategoryId) {
        return fetchTmdbSeriesCategory(category.seriesCategoryId, language, targetPage, signal);
      }

      if (category.dataSource === 'tmdb_movie_category' && category.movieCategoryId) {
        return fetchTmdbMovieCategory(category.movieCategoryId, language, targetPage, signal);
      }

      if (category.dataSource === 'tmdb_special_category' && category.specialCategoryId) {
        return fetchTmdbSpecialCategory(category.specialCategoryId, language, targetPage, signal);
      }

      return {configured: true, items: [], page: targetPage, hasMore: false};
    },
    [
      category.dataSource,
      category.seriesCategoryId,
      category.movieCategoryId,
      category.specialCategoryId,
      category.anchorItem?.tmdbId,
      category.anchorItem?.mediaType,
      language,
    ],
  );

  // Initial fetch once shelf becomes active
  useEffect(() => {
    if (isStaticSource || !isActivated) return;

    const controller = new AbortController();
    let cancelled = false;
    setIsLoading(true);

    fetchShelfPage(1, controller.signal)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setPage(1);
        setHasMore(res.hasMore && category.pagination.enabled && category.pagination.maxPages > 1);
        setHasLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setItems([]);
        setHasMore(false);
        setHasLoaded(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    isStaticSource,
    isActivated,
    category.cacheKey,
    category.pagination.enabled,
    category.pagination.maxPages,
    fetchShelfPage,
  ]);

  const loadNextPage = useCallback(() => {
    if (
      isStaticSource ||
      !category.pagination.enabled ||
      !hasMore ||
      isLoading ||
      isLoadingMore ||
      page >= category.pagination.maxPages
    ) {
      return;
    }

    const nextPage = page + 1;
    setIsLoadingMore(true);

    fetchShelfPage(nextPage)
      .then((res) => {
        setItems((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const appended = res.items.filter((item) => !seen.has(item.id));
          return appended.length > 0 ? [...prev, ...appended] : prev;
        });
        setPage(nextPage);
        setHasMore(
          res.hasMore &&
            res.items.length > 0 &&
            nextPage < category.pagination.maxPages,
        );
      })
      .catch(() => {
        setHasMore(false);
      })
      .finally(() => {
        setIsLoadingMore(false);
      });
  }, [
    isStaticSource,
    category.pagination.enabled,
    category.pagination.maxPages,
    hasMore,
    isLoading,
    isLoadingMore,
    page,
    fetchShelfPage,
  ]);

  const syncScrollButtons = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 12);
    const remainingPx = el.scrollWidth - (el.scrollLeft + el.clientWidth);
    setCanRight(remainingPx > 12 || (hasMore && !isLoadingMore));

    if (remainingPx < 280 && hasMore && !isLoading && !isLoadingMore) {
      loadNextPage();
    }
  }, [hasMore, isLoading, isLoadingMore, loadNextPage]);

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
    if (direction === 'right') {
      const remainingPx = el.scrollWidth - (el.scrollLeft + el.clientWidth + distance);
      if (remainingPx < 360) {
        loadNextPage();
      }
    }
  };

  if (hasLoaded && items.length === 0) {
    if (category.emptyBehavior === 'hide') return null;
    return (
      <section ref={sectionRef} className="relative px-4 sm:px-6 md:px-7">
        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
          {category.title}
        </h2>
        <p className="mt-3 rounded-xl border border-white/10 bg-[#0d0d11] px-4 py-6 text-sm text-white/65">
          {emptyShelfNotice}
        </p>
      </section>
    );
  }

  return (
    <motion.section
      ref={sectionRef}
      initial={{opacity: 0, y: 28}}
      whileInView={{opacity: 1, y: 0}}
      viewport={VIEWPORT_ONCE}
      transition={{duration: 0.62, ease: CINEMA_EASE}}
      className="group/shelf relative"
    >
      <div className="mb-3.5 px-4 sm:px-6 md:px-7">
        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
          {category.title}
        </h2>
        {category.subtitle && (
          <p className="mt-0.5 text-xs text-white/55">{category.subtitle}</p>
        )}
      </div>

      <div className="relative">
        {!isLoading && canLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={scrollLeftAria}
            className="hidden md:flex absolute left-2 top-1/2 z-20 h-20 w-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/10 bg-black/75 text-white/85 opacity-0 backdrop-blur-md transition-[opacity,border-color,background-color,color] duration-200 group-hover/shelf:opacity-100 hover:border-white/45 hover:bg-black hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {!isLoading && canRight && (
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={scrollRightAria}
            className="hidden md:flex absolute right-2 top-1/2 z-20 h-20 w-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/10 bg-black/75 text-white/85 opacity-0 backdrop-blur-md transition-[opacity,border-color,background-color,color] duration-200 group-hover/shelf:opacity-100 hover:border-white/45 hover:bg-black hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        <div
          ref={railRef}
          onScroll={syncScrollButtons}
          className={`mobile-snap-rail no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto overflow-y-hidden py-2.5 sm:py-3 [&>*]:snap-start ${
            category.kind === 'ranked'
              ? 'pl-5 pr-4 sm:px-6 md:px-7'
              : 'px-4 sm:px-6 md:px-7'
          }`}
        >
          {isLoading ? (
            Array.from({length: 5}).map((_, idx) => (
              <div
                key={`skeleton-${category.id}-${idx}`}
                className={
                  category.kind === 'ranked'
                    ? 't-card-skeleton aspect-[7/10] w-[140px] sm:w-[204px] shrink-0 rounded-[20px] sm:rounded-[22px]'
                    : 't-card-skeleton aspect-[2/3] w-[38vw] min-w-[136px] max-w-[164px] sm:w-[172px] md:w-[188px] lg:w-[200px] shrink-0 rounded-[20px] sm:rounded-[22px]'
                }
              />
            ))
          ) : (
            <>
              {(category.kind === 'ranked' ? items.slice(0, 10) : items).map((item, idx) => {
                const inList = myListIds.has(item.id);

                if (category.kind === 'ranked') {
                  return (
                    <motion.div
                      key={`${category.id}-${item.id}`}
                      initial={{opacity: 0, y: 22, scale: 0.96}}
                      whileInView={{opacity: 1, y: 0, scale: 1}}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        duration: 0.52,
                        delay: Math.min(idx, 6) * 0.05,
                        ease: CINEMA_EASE,
                      }}
                      className="shrink-0"
                    >
                      <CatalogRankedCard
                        item={item}
                        rank={idx + 1}
                        onSelect={onSelect}
                      />
                    </motion.div>
                  );
                }

                return (
                  <motion.div
                    key={`${category.id}-${item.id}`}
                    initial={{opacity: 0, y: 22, scale: 0.97}}
                    whileInView={{opacity: 1, y: 0, scale: 1}}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: 0.52,
                      delay: Math.min(idx, 6) * 0.05,
                      ease: CINEMA_EASE,
                    }}
                    className="shrink-0"
                  >
                    <LandscapeTitleCard
                      item={item}
                      inList={inList}
                      progress={progressMap?.[item.id] ?? 0}
                      remainingLabel={remainingMap?.[item.id] ?? ''}
                      showProgress={category.kind === 'continue'}
                      watchLabel={watchLabel}
                      resumeLabel={resumeTooltip}
                      includedLabel={includedLabel}
                      matchSuffix={language === 'en' ? 'match' : language === 'es' ? 'para ti' : 'relevante'}
                      infoLabel={infoLabel}
                      addLabel={addLabel}
                      addedLabel={addedLabel}
                      playTooltip={category.kind === 'continue' ? resumeTooltip : playTooltip}
                      listTooltip={listTooltip}
                      inListTooltip={inListTooltip}
                      detailsTooltip={detailsTooltip}
                      removeFromContinueTooltip={removeFromContinueTooltip}
                      onPlay={onPlay}
                      onSelect={onSelect}
                      onToggleList={onToggleList}
                      onRemoveFromContinue={
                        category.kind === 'continue' ? onRemoveFromContinue : undefined
                      }
                    />
                  </motion.div>
                );
              })}

              {isLoadingMore &&
                Array.from({length: 2}).map((_, idx) => (
                  <div
                    key={`more-${category.id}-${idx}`}
                    className="t-card-skeleton aspect-[2/3] w-[38vw] min-w-[136px] max-w-[164px] sm:w-[172px] md:w-[188px] lg:w-[200px] shrink-0 rounded-[20px] sm:rounded-[22px]"
                  />
                ))}
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}

export function CatalogScreen({
  language,
  copy,
  homeAria,
  activeAvatarUrl,
  activeDisplayName,
  myList,
  watchHistory,
  reactions,
  navSection: controlledNavSection,
  onChangeNavSection,
  genreFilter: controlledGenre,
  onChangeGenreFilter,
  selectedPerson = null,
  onClearSelectedPerson,
  onToggleMyList,
  onRemoveFromContinue,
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
  const [heroBackdropErrorIdx, setHeroBackdropErrorIdx] = useState(0);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TrendingItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [personCredits, setPersonCredits] = useState<TmdbPersonCreditsPayload | null>(null);
  const [personAvatarErrorIdx, setPersonAvatarErrorIdx] = useState(0);
  const [isLoadingPerson, setIsLoadingPerson] = useState(false);
  const [personFilter, setPersonFilter] = useState<PersonMediaFilter>('all');
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const [headerSolid, setHeaderSolid] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement | null>(null);
  const categoriesRef = useRef<HTMLDivElement | null>(null);
  const categoriesMobileSheetRef = useRef<HTMLDivElement | null>(null);
  const [adaptiveTheme, setAdaptiveTheme] = useState<AdaptiveThemePalette>(DEFAULT_ADAPTIVE_THEME);
  const detailsCacheRef = useRef<Record<string, TmdbDetailsPayload>>({});
  const heroTouchStartXRef = useRef<number | null>(null);
  const heroDidSwipeRef = useRef(false);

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

  const myListIds = useMemo(() => new Set(myList.map((item) => item.id)), [myList]);
  const {progressMap, remainingMap} = useMemo(() => {
    const pMap: Record<string, number> = {};
    const rMap: Record<string, string> = {};
    for (const entry of watchHistory) {
      if (!entry.completed && entry.progress > 0 && entry.progress < 95) {
        pMap[entry.item.id] = entry.progress;
        rMap[entry.item.id] = formatRemainingTime(entry, language);
      }
    }
    return {progressMap: pMap, remainingMap: rMap};
  }, [watchHistory, language]);

  const scrollRestoredRef = useRef(false);

  // Sticky top bar scroll tracking & refresh scroll preservation
  useEffect(() => {
    const onScroll = () => {
      setHeaderSolid(window.scrollY > 28);
      if (scrollRestoredRef.current) {
        try {
          window.sessionStorage.setItem(
            'kinoo:catalog-scroll:v1',
            String(Math.round(window.scrollY)),
          );
        } catch {
          // Ignore storage errors
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isLoading || scrollRestoredRef.current) return;
    scrollRestoredRef.current = true;
    try {
      const raw = window.sessionStorage.getItem('kinoo:catalog-scroll:v1');
      const savedY = raw ? Number(raw) : 0;
      if (Number.isFinite(savedY) && savedY > 0) {
        window.requestAnimationFrame(() => {
          window.scrollTo({top: savedY, behavior: 'auto'});
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, [isLoading]);

  // Close empty search bar and categories menu on outside click / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (searchOpen) {
          if (!searchQuery.trim()) {
            closeSearch();
          } else {
            blurSearchInputs();
          }
        }
        setCategoriesOpen(false);
      }
    };
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktopSearch = Boolean(searchContainerRef.current?.contains(target));
      const inMobileSearch = Boolean(mobileSearchContainerRef.current?.contains(target));

      if (searchOpen && !inDesktopSearch && !inMobileSearch) {
        if (!searchQuery.trim()) {
          closeSearch();
        } else if (
          typeof document !== 'undefined' &&
          document.activeElement === mobileSearchInputRef.current
        ) {
          blurSearchInputs();
        }
      }

      const inCategories = Boolean(categoriesRef.current?.contains(target));
      const inMobileCategoriesSheet = Boolean(categoriesMobileSheetRef.current?.contains(target));
      if (!inCategories && !inMobileCategoriesSheet) {
        setCategoriesOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onOutside);
    };
  }, [searchOpen, searchQuery, closeSearch, blurSearchInputs]);

  // Fetch catalog shelves & TMDB image configuration on language change or retry
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setIsLoading(true);
    setHasError(false);

    void fetchTmdbImageConfiguration(controller.signal).catch(() => {});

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

  // Fetch real filmography credits when user clicks a cast/creator/director name
  useEffect(() => {
    if (!selectedPerson) {
      setPersonCredits(null);
      setIsLoadingPerson(false);
      setPersonFilter('all');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setPersonFilter('all');
    setPersonAvatarErrorIdx(0);
    setIsLoadingPerson(true);

    fetchTmdbPersonCredits(selectedPerson, language, controller.signal)
      .then((payload) => {
        if (!cancelled) {
          setPersonCredits(payload);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPersonCredits({configured: true, items: []});
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingPerson(false);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedPerson, language]);

  // Clear person filter when user starts typing a free-text search query
  useEffect(() => {
    if (searchQuery.trim().length > 0 && selectedPerson) {
      onClearSelectedPerson?.();
    }
  }, [searchQuery, selectedPerson, onClearSelectedPerson]);

  const personAllItems = useMemo(() => personCredits?.items ?? [], [personCredits]);
  const personCounts = useMemo(() => {
    let movie = 0;
    let tv = 0;
    let documentary = 0;
    for (const item of personAllItems) {
      if (isDocumentaryItem(item)) documentary += 1;
      if (item.mediaType === 'movie') movie += 1;
      if (item.mediaType === 'tv') tv += 1;
    }
    return {all: personAllItems.length, movie, tv, documentary};
  }, [personAllItems]);

  const filteredPersonItems = useMemo(() => {
    if (personFilter === 'movie') {
      return personAllItems.filter((item) => item.mediaType === 'movie');
    }
    if (personFilter === 'tv') {
      return personAllItems.filter((item) => item.mediaType === 'tv');
    }
    if (personFilter === 'documentary') {
      return personAllItems.filter(isDocumentaryItem);
    }
    return personAllItems;
  }, [personAllItems, personFilter]);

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
  const isPersonMode = Boolean(selectedPerson && !isSearchMode);
  useEffect(() => {
    if (
      isLoading ||
      hasError ||
      spotlightPool.length <= 1 ||
      heroPaused ||
      isSearchMode ||
      isPersonMode ||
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
    setHeroBackdropErrorIdx(0);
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

  const {categories: catalogCategories, signals: personalizationSignals} = useMemo(
    () =>
      buildCatalogCategoryDefinitions({
        language,
        copy,
        navSection,
        activeGenre,
        watchHistory,
        myList,
        reactions,
        tmdbShelves: shelves,
      }),
    [language, copy, navSection, activeGenre, watchHistory, myList, reactions, shelves],
  );

  // Unique filtered items when a genre filter is selected
  const activeGenreGridItems = useMemo(() => {
    if (activeGenre === 'all' || navSection === 'myList') return [];
    const seen = new Set<string>();
    const collected: TrendingItem[] = [];
    for (const category of catalogCategories) {
      for (const item of category.initialItems) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          collected.push(item);
        }
      }
    }
    return collected;
  }, [activeGenre, navSection, catalogCategories]);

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
  const heroBackdropPrimary =
    activeDetails?.backdrop ??
    activeFeatured?.backdrop ??
    activeDetails?.posterOriginal ??
    activeFeatured?.poster ??
    '';
  const heroBackdropCategory =
    activeDetails?.backdrop || activeFeatured?.backdrop ? 'backdrop' : 'poster';
  const heroBackdropCandidates = useMemo(
    () =>
      buildTmdbFallbackCandidates(heroBackdropPrimary, heroBackdropCategory, [
        activeDetails?.backdropCard,
        activeFeatured?.backdropCard,
        activeDetails?.poster,
        activeFeatured?.poster,
      ]),
    [
      heroBackdropPrimary,
      heroBackdropCategory,
      activeDetails?.backdropCard,
      activeFeatured?.backdropCard,
      activeDetails?.poster,
      activeFeatured?.poster,
    ],
  );
  const heroBackdrop = heroBackdropCandidates[heroBackdropErrorIdx] ?? '';
  const heroBackdropSrcSet = useMemo(
    () =>
      heroBackdrop && heroBackdropErrorIdx === 0
        ? buildTmdbSrcSet(heroBackdrop, heroBackdropCategory, {includeOriginal: true})
        : undefined,
    [heroBackdrop, heroBackdropErrorIdx, heroBackdropCategory],
  );
  const heroLogoUrl = !heroLogoError
    ? (activeDetails?.titleLogo ?? activeFeatured?.titleLogoHigh ?? activeFeatured?.titleLogo ?? '')
    : '';
  const featuredInList = activeFeatured ? myListIds.has(activeFeatured.id) : false;

  const heroMetaParts = [
    heroYear,
    heroRating,
    heroDuration,
    typeof heroVote === 'number' && heroVote > 0 ? heroVote.toFixed(1) : '',
    heroGenre,
  ].filter(Boolean);
  const heroIsDoc = activeFeatured ? isDocumentaryItem(activeFeatured) : false;
  const heroKickerLabel =
    language === 'en'
      ? heroIsDoc
        ? 'DOCUMENTARY'
        : activeFeatured?.mediaType === 'tv'
          ? 'SERIES'
          : 'FILM'
      : language === 'es'
        ? heroIsDoc
          ? 'DOCUMENTAL'
          : activeFeatured?.mediaType === 'tv'
            ? 'SERIE'
            : 'PELÍCULA'
        : heroIsDoc
          ? 'DOCUMENTÁRIO'
          : activeFeatured?.mediaType === 'tv'
            ? 'SÉRIE'
            : 'FILME';

  const filteredMyListRow = useMemo(
    () =>
      myList.filter((item) => {
        if (navSection === 'movies' && item.mediaType !== 'movie') return false;
        if (navSection === 'series' && item.mediaType !== 'tv') return false;
        return matchesCatalogGenreFilter(item, activeGenre);
      }),
    [myList, navSection, activeGenre],
  );

  const adaptiveThemeSourceUrl = useMemo(() => {
    if (isSearchMode) {
      return (
        searchResults[0]?.backdrop ??
        searchResults[0]?.backdropCard ??
        searchResults[0]?.poster ??
        heroBackdrop
      );
    }
    if (isPersonMode) {
      return (
        filteredPersonItems[0]?.backdrop ??
        filteredPersonItems[0]?.backdropCard ??
        filteredPersonItems[0]?.poster ??
        heroBackdrop
      );
    }
    if (navSection === 'myList') {
      return (
        filteredMyListRow[0]?.backdrop ??
        filteredMyListRow[0]?.backdropCard ??
        filteredMyListRow[0]?.poster ??
        myList[0]?.backdrop ??
        myList[0]?.poster ??
        heroBackdrop
      );
    }
    return (
      heroBackdrop ||
      activeFeatured?.backdrop ||
      activeFeatured?.backdropCard ||
      activeFeatured?.poster ||
      ''
    );
  }, [
    isSearchMode,
    searchResults,
    isPersonMode,
    filteredPersonItems,
    navSection,
    filteredMyListRow,
    myList,
    heroBackdrop,
    activeFeatured,
  ]);

  useEffect(() => {
    if (!adaptiveThemeSourceUrl) {
      setAdaptiveTheme(DEFAULT_ADAPTIVE_THEME);
      return;
    }

    const immediate = getCachedAdaptiveTheme(adaptiveThemeSourceUrl);
    if (immediate) {
      setAdaptiveTheme(immediate);
    }

    let cancelled = false;
    void extractAdaptiveTheme(adaptiveThemeSourceUrl).then((palette) => {
      if (!cancelled) {
        setAdaptiveTheme(palette);
      }
    });

    if (spotlightPool.length > 1) {
      const nextSlide = spotlightPool[(safeFeaturedIndex + 1) % spotlightPool.length];
      const nextUrl = nextSlide?.backdrop ?? nextSlide?.backdropCard ?? nextSlide?.poster;
      if (nextUrl && !getCachedAdaptiveTheme(nextUrl)) {
        void extractAdaptiveTheme(nextUrl);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [adaptiveThemeSourceUrl, spotlightPool, safeFeaturedIndex]);

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-clip bg-black text-white">
      {/* Top Hero Adaptive Netflix Color Backdrop fading smoothly before Continue Watching */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{backgroundColor: adaptiveTheme.base}}
        transition={{duration: 0.9, ease: CINEMA_EASE}}
        className="catalog-mask-hero-fade pointer-events-none absolute inset-x-0 top-0 z-0 h-[calc(64svh+150px)] min-h-[560px] max-h-[690px] sm:h-[calc(min(76vh,760px)+185px)] sm:min-h-[680px] sm:max-h-[945px] overflow-hidden"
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

      {/* Full-page blurred cover image backdrop behind hero & shelves */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <AnimatePresence mode="sync">
          {adaptiveThemeSourceUrl ? (
            <motion.div
              key={adaptiveThemeSourceUrl}
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.7, ease: CINEMA_EASE}}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <TmdbImage
                src={adaptiveThemeSourceUrl}
                fallbackSrcs={[
                  heroBackdrop,
                  activeDetails?.backdropCard,
                  activeFeatured?.backdropCard,
                  activeDetails?.poster,
                  activeFeatured?.poster,
                ]}
                category={heroBackdropCategory}
                sizes="100vw"
                maxSrcSetWidth={1280}
                alt=""
                wrapperClassName="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
                className="h-full w-full scale-110 object-cover object-center opacity-28 blur-[72px] saturate-110"
                fallback={
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1a1a24_0%,#050507_70%)]" />
                }
              />
            </motion.div>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1a1a24_0%,#050507_70%)]" />
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.30)_0%,rgba(0,0,0,0.56)_54%,rgba(0,0,0,0.88)_100%)]" />
      </div>
      <ScrollProgressHairline />
      {/* Sticky Floating Glass Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[45] px-3 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] sm:px-6 sm:pt-3 md:px-7">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 via-black/35 to-transparent transition-opacity duration-300 ${
            headerSolid ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div className="pointer-events-auto relative mx-auto w-full">
          <div className="relative z-10 flex h-[66px] md:h-[76px] w-full items-center justify-between gap-2 md:gap-6 px-2 sm:px-4 md:px-6 lg:px-7">
          {/* Mobile Full-Width Inline Search Mode (<md) */}
          {searchOpen && (
            <div
              ref={mobileSearchContainerRef}
              className="liquid-glass-nav flex w-full items-center gap-1.5 rounded-full px-1.5 md:hidden"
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
                    closeSearch();
                  }
                }}
                aria-label={copy.clearSearchAria}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
          )}

          {/* Zone 1: Brand + Navigation Links */}
          <div
            className={`items-center gap-4 sm:gap-6 lg:gap-8 shrink-0 ${
              searchOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setNavSection('home');
                setSearchQuery('');
                onClearSelectedPerson?.();
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              aria-label={homeAria}
              className="inline-flex items-center rounded-md p-1 transition-transform duration-200 hover:scale-[1.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
            >
              <KinooMonogram className="h-7 sm:h-8 w-auto" />
            </button>

            <nav
              aria-label={copy.nav.home}
              className="liquid-glass-nav hidden md:flex items-center gap-1 rounded-full p-1.5 text-[13.5px]"
            >
              {navItems.map((nav) => {
                const active = navSection === nav.id && !isSearchMode && !isPersonMode;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setNavSection(nav.id);
                      setSearchQuery('');
                      onClearSelectedPerson?.();
                      window.scrollTo({top: 0, behavior: 'smooth'});
                    }}
                    className={`relative z-10 cursor-pointer rounded-full px-4 py-1.5 lg:px-5 transition-colors duration-200 whitespace-nowrap select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                      active
                        ? 'font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
                        : 'font-medium text-white/75 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalog-nav-glass-pill"
                        aria-hidden="true"
                        className="liquid-glass-nav-active pointer-events-none absolute inset-0 rounded-full"
                        initial={false}
                        transition={{type: 'spring', stiffness: 380, damping: 30}}
                      />
                    )}
                    <span className="relative z-10">{nav.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 2: Mobile 44px Triggers + Desktop Netflix Search, Categories & Square Profile Avatar */}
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

            {/* Desktop Liquid Glass Expanding Search Capsule */}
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
                  animate={{
                    opacity: searchOpen ? 1 : 0,
                  }}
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
                data-active={categoriesOpen || activeGenre !== 'all' ? 'true' : undefined}
                className={`liquid-glass-nav relative flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-full transition-[transform,color,border-color] duration-200 hover:scale-[1.03] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
                  categoriesOpen || activeGenre !== 'all'
                    ? 'border-white/45 text-white'
                    : 'text-white/90 hover:text-white hover:border-white/35'
                }`}
              >
                <LayoutGrid className="h-[19px] w-[19px]" strokeWidth={2} />
                {activeGenre !== 'all' && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E50914]"
                  />
                )}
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
                              closeSearch(true);
                              setCategoriesOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors cursor-pointer ${
                              selected
                                ? 'bg-white/[0.14] font-semibold text-white'
                                : 'font-medium text-white/85 hover:bg-white/[0.1] hover:text-white'
                            }`}
                          >
                            <span>{genre.label}</span>
                            {selected && <Check className="h-3.5 w-3.5 text-[#E50914]" strokeWidth={2.5} />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile Categories Bottom Sheet (< sm) portaled above MobileBottomNav & draggable */}
              <MobileBottomSheet
                open={categoriesOpen}
                onClose={() => setCategoriesOpen(false)}
                role="dialog"
                ariaLabel={copy.categoriesHeading}
                sheetRef={categoriesMobileSheetRef}
              >
                <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
                  {copy.categoriesHeading}
                </p>
                <div className="space-y-1">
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
                          closeSearch(true);
                          setCategoriesOpen(false);
                        }}
                        className={`flex min-h-[44px] w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-[15px] transition-colors cursor-pointer ${
                          selected
                            ? 'bg-white/[0.12] font-semibold text-white'
                            : 'text-white/85 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span>{genre.label}</span>
                        {selected && <Check className="h-4 w-4 text-[#E50914]" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              </MobileBottomSheet>
            </div>

            <div className="hidden md:block">
              <ProfileHoverMenu
                copy={copy.profileMenu}
                activeAvatarUrl={activeAvatarUrl}
                activeDisplayName={activeDisplayName}
                onOpenAccount={onOpenAccount}
                onOpenMyList={() => {
                  setNavSection('myList');
                  setSearchQuery('');
                  onClearSelectedPerson?.();
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                onViewLanding={onViewLanding}
                onSignOut={onSignOut}
              />
            </div>
          </div>
          </div>
        </div>
      </header>

      {/* Main Catalog Stage */}
      <main className="relative z-10 pb-24 md:pb-20">
        {isSearchMode ? (
          <section className="w-full px-4 pt-20 sm:px-6 sm:pt-28 md:px-7">
            <div className="mb-5 sm:mb-6 flex items-center justify-between gap-4">
              <h1 className="font-display text-lg sm:text-2xl font-bold text-white min-w-0 truncate">
                {copy.searchResultsPrefix}{' '}
                <span className="text-white">&ldquo;{searchQuery.trim()}&rdquo;</span>
              </h1>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] sm:min-h-0 px-2 text-xs sm:text-sm font-medium text-white/70 hover:text-white shrink-0 cursor-pointer"
              >
                {copy.clearFiltersButton}
              </button>
            </div>

            {isSearching ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {Array.from({length: 12}).map((_, idx) => (
                  <div
                    key={idx}
                    className="t-card-skeleton aspect-[2/3] w-full rounded-[20px] sm:rounded-[22px]"
                  />
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl px-6 py-16 text-center">
                <Film className="h-9 w-9 text-white/55" />
                <p className="mt-3 text-sm text-white/75">{copy.searchEmpty}</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-5 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                >
                  {copy.clearFiltersButton}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {searchResults.map((item) => (
                  <LandscapeTitleCard
                    key={item.id}
                    item={item}
                    inList={myListIds.has(item.id)}
                    fluidWidth
                    watchLabel={copy.watchNow}
                    resumeLabel={copy.resumeTooltip}
                    includedLabel={copy.detailsPage.includedLabel}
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
                ))}
              </div>
            )}
          </section>
        ) : isPersonMode && selectedPerson ? (
          <section className="w-full px-4 pt-20 sm:px-6 sm:pt-28 md:px-7">
            <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#141416] flex items-center justify-center">
                  {(() => {
                    const avatarCandidates = Array.from(
                      new Set(
                        [personCredits?.person?.profileUrl, selectedPerson.profileUrl].filter(
                          (u): u is string => Boolean(u),
                        ),
                      ),
                    );
                    const activeAvatar = avatarCandidates[personAvatarErrorIdx];
                    return activeAvatar ? (
                      <img
                        key={activeAvatar}
                        src={activeAvatar}
                        alt={personCredits?.person?.name || selectedPerson.name}
                        referrerPolicy="no-referrer"
                        onError={() => setPersonAvatarErrorIdx((prev) => prev + 1)}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <User className="h-7 w-7 text-white/50" />
                    );
                  })()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-medium text-white/60">
                    {PERSON_FILTER_LABELS[language].subtitle}
                  </p>
                  <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white truncate">
                    {personCredits?.person?.name || selectedPerson.name}
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onClearSelectedPerson?.()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs sm:text-sm font-medium text-white/85 transition-colors hover:bg-white/[0.14] hover:text-white cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{PERSON_FILTER_LABELS[language].back}</span>
              </button>
            </div>

            {/* Filter tabs: Todos / Filmes / Séries / Documentários */}
            <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
              {(['all', 'movie', 'tv', 'documentary'] as const).map((tabKey) => {
                const isActive = personFilter === tabKey;
                const count = personCounts[tabKey];
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setPersonFilter(tabKey)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isActive
                        ? 'bg-white text-black'
                        : 'bg-white/[0.06] text-white/80 hover:bg-white/[0.14] hover:text-white'
                    }`}
                  >
                    <span>{PERSON_FILTER_LABELS[language].tabs[tabKey]}</span>
                    {!isLoadingPerson && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive ? 'text-black/65' : 'text-white/50'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {isLoadingPerson ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {Array.from({length: 12}).map((_, idx) => (
                  <div
                    key={idx}
                    className="t-card-skeleton aspect-[2/3] w-full rounded-[20px] sm:rounded-[22px]"
                  />
                ))}
              </div>
            ) : filteredPersonItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl px-6 py-16 text-center">
                <Film className="h-9 w-9 text-white/55" />
                <p className="mt-3 text-sm text-white/75">
                  {PERSON_FILTER_LABELS[language].empty}
                </p>
                {personFilter !== 'all' && personCounts.all > 0 && (
                  <button
                    type="button"
                    onClick={() => setPersonFilter('all')}
                    className="mt-5 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                  >
                    {PERSON_FILTER_LABELS[language].tabs.all}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {filteredPersonItems.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{opacity: 0, y: 24, scale: 0.97}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    transition={{
                      duration: 0.48,
                      delay: Math.min(idx, 10) * 0.045,
                      ease: CINEMA_EASE,
                    }}
                  >
                    <LandscapeTitleCard
                      item={item}
                      inList={myListIds.has(item.id)}
                      fluidWidth
                      watchLabel={copy.watchNow}
                      resumeLabel={copy.resumeTooltip}
                      includedLabel={copy.detailsPage.includedLabel}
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
          </section>
        ) : isLoading ? (
          <div>
            <div className="px-3 pt-[62px] sm:px-6 sm:pt-[74px] md:px-7 md:pt-[76px]">
              <div className="t-card-skeleton h-[64svh] min-h-[430px] max-h-[540px] sm:h-[76vh] sm:min-h-[520px] sm:max-h-[760px] w-full rounded-2xl sm:rounded-[26px] border border-white/10" />
            </div>
            <div className="mt-7 sm:mt-8 space-y-8 px-4 sm:px-6 md:px-7">
              {Array.from({length: 3}).map((_, rowIdx) => (
                <div key={rowIdx} className="space-y-3">
                  <div className="t-card-skeleton h-6 w-48 rounded-md" />
                  <div className="flex gap-3 sm:gap-4 overflow-hidden">
                    {Array.from({length: 7}).map((_, cardIdx) => (
                      <div
                        key={cardIdx}
                        className="t-card-skeleton aspect-[2/3] w-[38vw] min-w-[136px] max-w-[164px] sm:w-[172px] md:w-[188px] lg:w-[200px] shrink-0 rounded-[20px] sm:rounded-[22px]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : hasError ? (
          <section className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 pt-32 sm:pt-40 text-center">
            <Film className="h-10 w-10 text-white/65" />
            <p className="mt-4 text-base text-white/80">{copy.catalogUnavailable}</p>
            <button
              type="button"
              onClick={() => setReloadTick((prev) => prev + 1)}
              className="mt-6 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
            >
              {copy.retryLoad}
            </button>
          </section>
        ) : (
          <>
            {/* Auto-advancing + Touch-Swipeable Framed Cinema Hero Billboard */}
            {activeFeatured && navSection !== 'myList' && (
              <div className="relative px-3 pt-[calc(4.5rem+env(safe-area-inset-top,0px))] sm:px-6 sm:pt-[82px] md:px-7 md:pt-[86px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-7 inset-x-[4%] z-0 h-32 rounded-full opacity-90 blur-3xl transition-[background] duration-700"
                  style={{
                    background: `
                      radial-gradient(ellipse 44% 92% at 16% 45%, ${adaptiveTheme.bottomLeftShadow} 0%, transparent 76%),
                      radial-gradient(ellipse 48% 96% at 50% 45%, ${adaptiveTheme.bottomCenterShadow} 0%, transparent 76%),
                      radial-gradient(ellipse 44% 92% at 84% 45%, ${adaptiveTheme.bottomRightShadow} 0%, transparent 76%)
                    `,
                  }}
                />
                <section
                  onMouseEnter={() => setHeroPaused(true)}
                  onMouseLeave={() => setHeroPaused(false)}
                  onTouchStart={(e) => {
                    heroTouchStartXRef.current = e.touches[0]?.clientX ?? null;
                    heroDidSwipeRef.current = false;
                    setHeroPaused(true);
                  }}
                  onTouchEnd={(e) => {
                    const startX = heroTouchStartXRef.current;
                    heroTouchStartXRef.current = null;
                    setHeroPaused(false);
                    if (startX === null || spotlightPool.length <= 1) return;
                    const endX = e.changedTouches[0]?.clientX ?? startX;
                    const deltaX = endX - startX;
                    if (Math.abs(deltaX) < 42) return;
                    heroDidSwipeRef.current = true;
                    if (deltaX < 0) {
                      setFeaturedIndex((prev) => (prev + 1) % spotlightPool.length);
                    } else {
                      setFeaturedIndex(
                        (prev) => (prev - 1 + spotlightPool.length) % spotlightPool.length,
                      );
                    }
                  }}
                  style={{
                    boxShadow: `
                      -20px 28px 80px -16px ${adaptiveTheme.bottomLeftShadow},
                      0 34px 92px -12px ${adaptiveTheme.bottomCenterShadow},
                      20px 28px 80px -16px ${adaptiveTheme.bottomRightShadow},
                      0 16px 46px -8px ${adaptiveTheme.bottomRim},
                      0 24px 70px rgba(0, 0, 0, 0.88)
                    `,
                  }}
                  className="group/hero relative z-10 flex h-[64svh] min-h-[430px] max-h-[540px] sm:h-[76vh] sm:min-h-[520px] sm:max-h-[760px] w-full items-end overflow-hidden rounded-2xl sm:rounded-[26px] border border-white/[0.12] bg-[#0e0e10] pb-6 pt-8 sm:pb-11 sm:pt-10 transition-shadow duration-700"
                >
                  <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/hero:scale-[1.02]">
                    <AnimatePresence mode="sync">
                      {heroBackdrop ? (
                        <motion.img
                          key={`${activeFeatured.id}-${heroBackdrop}`}
                          src={heroBackdrop}
                          srcSet={heroBackdropSrcSet}
                          sizes={heroBackdropSrcSet ? '(max-width: 640px) 100vw, 1440px' : undefined}
                          alt={heroTitle}
                          loading="eager"
                          decoding="async"
                          fetchPriority="high"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroBackdropErrorIdx((prev) => prev + 1)}
                          initial={{opacity: 0, scale: 1.03}}
                          animate={{opacity: 1, scale: 1}}
                          exit={{opacity: 0}}
                          transition={{duration: 0.9, ease: [0.22, 1, 0.36, 1]}}
                          className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
                        />
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* Full-banner click target opening title details (sits behind foreground buttons & indicators) */}
                  <button
                    type="button"
                    onClick={() => {
                      if (heroDidSwipeRef.current) {
                        heroDidSwipeRef.current = false;
                        return;
                      }
                      onSelectTitle(activeFeatured);
                    }}
                    aria-label={heroTitle}
                    className="absolute inset-0 z-[1] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
                  />

                  {/* Subtle Desktop Carousel Prev / Next Arrows */}
                  {spotlightPool.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setFeaturedIndex(
                            (prev) => (prev - 1 + spotlightPool.length) % spotlightPool.length,
                          )
                        }
                        aria-label={copy.prevFeaturedAria}
                        className="hidden sm:flex absolute left-3 top-1/2 z-20 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 backdrop-blur-md opacity-0 transition-[opacity,background-color,transform] duration-200 group-hover/hero:opacity-100 hover:bg-black/75 hover:text-white active:scale-95 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeaturedIndex((prev) => (prev + 1) % spotlightPool.length)}
                        aria-label={copy.nextFeaturedAria}
                        className="hidden sm:flex absolute right-3 top-1/2 z-20 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 backdrop-blur-md opacity-0 transition-[opacity,background-color,transform] duration-200 group-hover/hero:opacity-100 hover:bg-black/75 hover:text-white active:scale-95 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}

                  <div className="pointer-events-none relative z-10 flex w-full flex-col sm:flex-row sm:items-end sm:justify-between gap-4 sm:gap-6 px-4 sm:px-10 md:px-12">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeFeatured.id}
                        initial={{opacity: 0, y: 26}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: -12}}
                        transition={{duration: 0.62, ease: CINEMA_EASE}}
                        className="relative w-full max-w-[540px]"
                      >
                        {/* Dedicated soft dark blur shadow strictly behind texts, title logo & buttons */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 bg-[radial-gradient(ellipse_92%_86%_at_38%_56%,rgba(0,0,0,0.78)_0%,rgba(0,0,0,0.42)_54%,transparent_80%)] blur-xl"
                        />

                        <motion.div
                          initial={{opacity: 0, y: 14}}
                          animate={{opacity: 1, y: 0}}
                          transition={{duration: 0.5, delay: 0.04, ease: CINEMA_EASE}}
                          className="inline-flex items-center gap-2"
                        >
                          <span className="text-[11px] sm:text-[13px] font-bold uppercase tracking-[0.26em] text-white/95 [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                            {heroKickerLabel}
                          </span>
                        </motion.div>

                        <h1 className="sr-only">{heroTitle}</h1>

                        {heroLogoUrl ? (
                          <motion.div
                            initial={{opacity: 0, y: 20, scale: 0.97}}
                            animate={{opacity: 1, y: 0, scale: 1}}
                            transition={{duration: 0.65, delay: 0.1, ease: CINEMA_EASE}}
                            className="mt-2 sm:mt-3"
                          >
                            <img
                              src={heroLogoUrl}
                              alt={heroTitle}
                              referrerPolicy="no-referrer"
                              onError={() => setHeroLogoError(true)}
                              className="max-h-16 sm:max-h-32 max-w-[78vw] sm:max-w-[440px] w-auto object-contain object-left select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] drop-shadow-[0_14px_34px_rgba(0,0,0,0.95)]"
                            />
                          </motion.div>
                        ) : heroLogoError ? (
                          <motion.p
                            initial={{opacity: 0, y: 18}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.6, delay: 0.1, ease: CINEMA_EASE}}
                            className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white [text-shadow:0_4px_20px_rgba(0,0,0,0.98)]"
                          >
                            {heroTitle}
                          </motion.p>
                        ) : (
                          <div className="t-card-skeleton mt-2 sm:mt-3 h-14 sm:h-24 w-48 sm:w-72 rounded-xl border border-white/10" />
                        )}

                        {/* Unboxed tabular metadata with crisp dark text shadow */}
                        {heroMetaParts.length > 0 && (
                          <motion.div
                            initial={{opacity: 0, y: 14}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.55, delay: 0.18, ease: CINEMA_EASE}}
                            className="mt-2.5 sm:mt-3.5 flex flex-wrap items-center gap-x-2 sm:gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold text-white/95 tabular-nums [text-shadow:0_2px_10px_rgba(0,0,0,0.98),0_1px_3px_rgba(0,0,0,0.95)]"
                          >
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
                                    <span aria-hidden="true" className="text-white/50">
                                      ·
                                    </span>
                                  )}
                                  {isVote && (
                                    <Star className="h-3.5 w-3.5 fill-[#F5C518] text-[#F5C518] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]" />
                                  )}
                                  <span
                                    className={
                                      part === heroRating ? 'font-bold text-white' : ''
                                    }
                                  >
                                    {part}
                                  </span>
                                </span>
                              );
                            })}
                          </motion.div>
                        )}

                        {heroSynopsis && (
                          <motion.p
                            initial={{opacity: 0, y: 16}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.6, delay: 0.24, ease: CINEMA_EASE}}
                            className="mt-2.5 sm:mt-3.5 line-clamp-2 sm:line-clamp-3 max-w-lg text-[13.5px] sm:text-[15px] leading-relaxed text-white/90 [text-shadow:0_2px_12px_rgba(0,0,0,0.98),0_1px_3px_rgba(0,0,0,0.95)]"
                          >
                            {heroSynopsis}
                          </motion.p>
                        )}

                        {/* Netflix Action Buttons */}
                        <motion.div
                          initial={{opacity: 0, y: 18}}
                          animate={{opacity: 1, y: 0}}
                          transition={{duration: 0.6, delay: 0.32, ease: CINEMA_EASE}}
                          className="pointer-events-auto mt-4 sm:mt-5 flex w-full sm:w-auto flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => onPlayTitle(activeFeatured)}
                            className="inline-flex min-h-[46px] sm:min-h-[48px] flex-1 min-w-[132px] sm:flex-none items-center justify-center gap-2.5 rounded-md bg-white px-6 sm:px-7 py-2.5 text-[15px] sm:text-base font-bold tracking-tight text-black shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-[transform,background-color] duration-150 hover:bg-white/85 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                          >
                            <Play className="h-[18px] w-[18px] fill-current shrink-0" />
                            <span>{copy.watchNow}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectTitle(activeFeatured)}
                            className="liquid-glass-btn-slate inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-2 rounded-md px-5 sm:px-6 py-2.5 text-[15px] sm:text-base font-bold tracking-tight text-white transition-[transform,box-shadow,background] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                          >
                            <Info className="relative z-10 h-[18px] w-[18px] shrink-0" />
                            <span className="relative z-10">{copy.moreInfo}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleMyList(activeFeatured)}
                            aria-label={featuredInList ? copy.addedToList : copy.addToList}
                            title={featuredInList ? copy.addedToList : copy.addToList}
                            className={`flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full border-2 backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                              featuredInList
                                ? 'border-white bg-white text-black'
                                : 'border-white/55 bg-[#181818]/65 text-white hover:border-white hover:bg-white/15'
                            }`}
                          >
                            {featuredInList ? (
                              <Check className="h-[18px] w-[18px] stroke-[2.5]" />
                            ) : (
                              <Plus className="h-[18px] w-[18px]" />
                            )}
                          </button>
                        </motion.div>
                      </motion.div>
                    </AnimatePresence>

                    {/* Minimal slide indicators (visible on mobile and desktop) */}
                    {spotlightPool.length > 1 && (
                      <div className="pointer-events-auto flex items-center justify-center sm:justify-end gap-1.5 shrink-0 pt-1 sm:pt-0 sm:pb-1">
                        {spotlightPool.map((spot, idx) => {
                          const isCurrent = idx === safeFeaturedIndex;
                          return (
                            <button
                              key={spot.id}
                              type="button"
                              onClick={() => setFeaturedIndex(idx)}
                              aria-label={spot.title}
                              className="flex min-h-[28px] items-center px-0.5 cursor-pointer"
                            >
                              <span
                                className={`block h-1 rounded-full transition-all duration-300 shadow-[0_1px_4px_rgba(0,0,0,0.85)] ${
                                  isCurrent
                                    ? 'w-7 bg-white'
                                    : 'w-2.5 bg-white/35 hover:bg-white/65'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* My List Header (horizontal genre bar removed; filter lives in header Categories menu) */}
            {navSection === 'myList' && (
              <div className="relative z-20 w-full px-4 sm:px-6 md:px-7 pt-20 sm:pt-28">
                <div className="mb-2 sm:mb-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
                    <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                      {copy.nav.myList}
                    </h1>
                    <p className="text-xs sm:text-sm font-medium text-white/65 tabular-nums">
                      {filteredMyListRow.length}{' '}
                      {filteredMyListRow.length === 1
                        ? copy.myListCountSingular
                        : copy.myListCountPlural}
                    </p>
                  </div>
                  <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-white/60">
                    {copy.myListSubtitle}
                  </p>
                </div>
              </div>
            )}

            {/* Catalog Content Area */}
            <div
              className={`relative z-10 ${
                navSection === 'myList'
                  ? 'mt-5 sm:mt-6'
                  : !activeFeatured
                    ? 'pt-20 sm:pt-28'
                    : 'mt-4 sm:mt-6'
              } space-y-8 sm:space-y-10`}
            >
              {navSection === 'myList' ? (
                myList.length === 0 ? (
                  <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,rgba(229,9,20,0.2),transparent_75%)]"
                      />
                      <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#E50914]">
                        <Bookmark className="h-5 w-5" />
                      </div>
                      <h2 className="relative mt-4 font-display text-xl font-bold text-white">
                        {copy.myListEmptyTitle}
                      </h2>
                      <p className="relative mt-2 text-sm text-white/65">{copy.myListEmptyBody}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setNavSection('home');
                          setActiveGenre('all');
                        }}
                        className="relative mt-6 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                      >
                        {copy.exploreCatalogButton}
                      </button>
                    </div>
                  </div>
                ) : filteredMyListRow.length === 0 ? (
                  <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-10 text-center backdrop-blur-xl">
                      <p className="text-sm text-white/75">{copy.filteredEmpty}</p>
                      <button
                        type="button"
                        onClick={() => setActiveGenre('all')}
                        className="mt-4 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                      >
                        {copy.clearFiltersButton}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid w-full grid-cols-2 gap-3 sm:gap-4 px-4 sm:grid-cols-3 sm:px-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 md:px-7">
                    {filteredMyListRow.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList
                        fluidWidth
                        watchLabel={copy.watchNow}
                        resumeLabel={copy.resumeTooltip}
                        includedLabel={copy.detailsPage.includedLabel}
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
                      className="mt-4 min-h-[44px] rounded-full bg-white px-6 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                    >
                      {copy.clearFiltersButton}
                    </button>
                  </div>
                ) : (
                  <div className="grid w-full grid-cols-2 gap-3 sm:gap-4 px-4 sm:grid-cols-3 sm:px-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 md:px-7">
                    {activeGenreGridItems.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList={myListIds.has(item.id)}
                        fluidWidth
                        watchLabel={copy.watchNow}
                        resumeLabel={copy.resumeTooltip}
                        includedLabel={copy.detailsPage.includedLabel}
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
                    ))}
                  </div>
                )
              ) : (
                <>
                  {catalogCategories.map((category) => (
                    <CatalogShelfRow
                      key={category.id}
                      category={category}
                      language={language}
                      signals={personalizationSignals}
                      progressMap={progressMap}
                      remainingMap={remainingMap}
                      myListIds={myListIds}
                      scrollLeftAria={copy.scrollLeftAria}
                      scrollRightAria={copy.scrollRightAria}
                      watchLabel={copy.watchNow}
                      includedLabel={copy.detailsPage.includedLabel}
                      infoLabel={copy.moreInfo}
                      addLabel={copy.addToList}
                      addedLabel={copy.addedToList}
                      playTooltip={copy.playTooltip}
                      resumeTooltip={copy.resumeTooltip}
                      listTooltip={copy.listTooltip}
                      inListTooltip={copy.inListTooltip}
                      detailsTooltip={copy.detailsTooltip}
                      removeFromContinueTooltip={copy.removeFromContinueTooltip}
                      emptyShelfNotice={copy.emptyShelfNotice}
                      onPlay={onPlayTitle}
                      onSelect={onSelectTitle}
                      onToggleList={onToggleMyList}
                      onRemoveFromContinue={onRemoveFromContinue}
                    />
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </main>

      <MobileBottomNav
        activeSection={isSearchMode || isPersonMode ? null : navSection}
        labels={copy.nav}
        onSelectSection={(section) => {
          setNavSection(section);
          closeSearch(true);
          onClearSelectedPerson?.();
          setCategoriesOpen(false);
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        profileSlot={
          <ProfileHoverMenu
            copy={copy.profileMenu}
            activeAvatarUrl={activeAvatarUrl}
            activeDisplayName={activeDisplayName}
            onOpenAccount={onOpenAccount}
            onOpenMyList={() => {
              setNavSection('myList');
              setSearchQuery('');
              onClearSelectedPerson?.();
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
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
