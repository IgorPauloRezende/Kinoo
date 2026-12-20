import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Grip,
  Info,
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
import {KinooCardMark, KinooScrollLogo, KinooWordmark} from './KinooWordmark';
import {MobileBottomNav} from './MobileBottomNav';
import {MobileBottomSheet} from './MobileBottomSheet';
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
  includedLabel = 'Incluído no Kinoo',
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

  const cardImage = item.backdropCard || item.backdrop || item.poster;
  const cardCategory = item.backdropCard || item.backdrop ? 'backdrop' : 'poster';
  const logoUrl = !logoFailed ? item.titleLogo : undefined;
  const hasProgress = showProgress && progress > 0;
  const normalizedProgress = Math.max(1, Math.min(99, progress));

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
        Math.max(Math.round(rect.width * 1.12), Math.round(rect.width) + 28, 328),
        vw - 24,
      );
      const centerLeft = rect.left + (rect.width - expandedWidth) / 2;
      const left = Math.max(12, Math.min(vw - expandedWidth - 12, Math.round(centerLeft)));
      const imgHeight = Math.round((expandedWidth * 10) / 16);
      const panelEstimate = item.synopsis ? 226 : 164;
      const idealTop = Math.round(rect.top - 12);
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
          : 'w-[68vw] min-w-[208px] max-w-[268px] sm:w-[276px] md:w-[296px] shrink-0'
      }`}
    >
      <div
        ref={cardBoxRef}
        onMouseEnter={handleCardMouseEnter}
        onMouseLeave={scheduleClose}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0d11] transition-[border-color,box-shadow,transform] duration-300 ease-out active:scale-[0.985] sm:active:scale-100 sm:group-hover/card:border-white/30"
      >
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={item.title}
          className="block h-full w-full text-left focus-visible:outline-none cursor-pointer"
        >
          <TmdbImage
            src={cardImage}
            fallbackSrcs={[item.backdrop, item.poster, item.posterThumb]}
            category={cardCategory}
            sizes="(max-width: 639px) 68vw, 296px"
            maxSrcSetWidth={1280}
            alt={item.title}
            className="h-full w-full object-cover object-[50%_26%] transition-transform duration-500 ease-out sm:group-hover/card:scale-[1.03]"
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                <Film className="h-7 w-7 text-white/50" />
              </div>
            }
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 via-45% to-transparent"
          />
        </button>

        <KinooCardMark />

        {/* Title artwork image only */}
        <div
          className={`pointer-events-none absolute inset-x-3 z-10 flex items-end justify-between gap-2 ${
            showProgress ? 'bottom-3' : 'bottom-2.5'
          }`}
        >
          <div className="min-w-0 flex-1">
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
          </div>

          {showProgress && remainingLabel && (
            <span className="shrink-0 rounded-md bg-black/75 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-tight text-white/95 backdrop-blur-sm tabular-nums">
              {remainingLabel}
            </span>
          )}
        </div>

        {showProgress && (
          <progress
            value={normalizedProgress}
            max={100}
            aria-label={`${item.title} (${progress}%)`}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 block h-1 w-full appearance-none overflow-hidden bg-white/20 [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-[#E50914] [&::-moz-progress-bar]:bg-[#E50914]"
          />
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
                className="fixed z-[55] hidden sm:block overflow-hidden rounded-xl border border-white/15 bg-[#0e0e13] shadow-[0_26px_64px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.06)]"
              >
                {/* Top artwork preview */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141418]">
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
                      src={cardImage}
                      fallbackSrcs={[item.backdrop, item.poster, item.posterThumb]}
                      category={cardCategory}
                      sizes={`${hoverAnchor.width}px`}
                      maxSrcSetWidth={1280}
                      alt={item.title}
                      className="h-full w-full object-cover object-[50%_24%] transition-transform duration-500 ease-out group-hover/portal-img:scale-[1.03]"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                          <Film className="h-8 w-8 text-white/50" />
                        </div>
                      }
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0e13] via-black/25 via-42% to-transparent"
                    />
                  </button>

                  <KinooCardMark />

                  {logoUrl && (
                    <div
                      className={`pointer-events-none absolute inset-x-3.5 z-10 flex items-end justify-between gap-2 ${
                        hasProgress ? 'bottom-3' : 'bottom-2.5'
                      }`}
                    >
                      <img
                        src={logoUrl}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setLogoFailed(true)}
                        className="max-h-10 max-w-[70%] w-auto object-contain object-left select-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]"
                      />
                    </div>
                  )}

                  {hasProgress && (
                    <progress
                      value={normalizedProgress}
                      max={100}
                      aria-label={`${item.title} (${progress}%)`}
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 block h-[3.5px] w-full appearance-none overflow-hidden bg-white/25 [&::-webkit-progress-bar]:bg-white/25 [&::-webkit-progress-value]:bg-[#E50914] [&::-moz-progress-bar]:bg-[#E50914]"
                    />
                  )}
                </div>

                {/* Obsidian expanded info panel */}
                <div className="px-4 pt-2.5 pb-4">
                  <h4 className="font-display text-[17px] font-bold leading-snug tracking-tight text-white truncate">
                    {item.title}
                  </h4>

                  <div className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-white/90">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E50914] text-white"
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    <span className="truncate">{includedLabel}</span>
                  </div>

                  {/* Primary white Play/Resume CTA + circular actions */}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeImmediately();
                        onPlay(item);
                      }}
                      className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13.5px] font-bold tracking-tight text-black shadow-sm transition-[background-color,transform] duration-150 hover:bg-white/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-4 w-4 fill-current shrink-0" />
                      <span>{primaryActionLabel}</span>
                    </button>

                    <div className="relative group/hoverbtn">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeImmediately();
                          onSelect(item);
                        }}
                        aria-label={`${infoLabel}: ${item.title}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white transition-[background-color,border-color,transform] duration-150 hover:bg-white/22 hover:border-white/35 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-1/2 bottom-full mb-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                      >
                        {detailsTooltip}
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
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          inList
                            ? 'border-white bg-white text-black hover:bg-white/90'
                            : 'border-white/15 bg-white/12 text-white hover:bg-white/22 hover:border-white/35'
                        }`}
                      >
                        {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                      <span
                        role="tooltip"
                        className={`pointer-events-none absolute bottom-full mb-1.5 z-30 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0 ${
                          showProgress && onRemoveFromContinue ? 'left-1/2 -translate-x-1/2' : 'right-0'
                        }`}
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
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white transition-[background-color,border-color,color,transform] duration-150 hover:bg-white hover:text-black hover:border-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute right-0 bottom-full mb-1.5 z-30 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-black shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hoverbtn:opacity-100 group-hover/hoverbtn:translate-y-0 group-focus-within/hoverbtn:opacity-100 group-focus-within/hoverbtn:translate-y-0"
                        >
                          {removeFromContinueTooltip}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Metadata row: ClassInd + CC + Year + Duration + Rating */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-white/75 tabular-nums">
                    {item.rating && (
                      <PrimeRatingBadge rating={item.rating} size="sm" />
                    )}
                    {item.year && <span>{item.year}</span>}
                    {item.duration && <span>{item.duration}</span>}
                    {typeof item.voteAverage === 'number' && item.voteAverage > 0 && (
                      <span className="inline-flex items-center gap-1 text-white/85">
                        <Star className="h-3 w-3 fill-[#F5C518] text-[#F5C518]" />
                        {item.voteAverage.toFixed(1)}
                      </span>
                    )}
                    {hasProgress && remainingLabel && (
                      <span className="font-semibold text-white/90">{remainingLabel}</span>
                    )}
                  </div>

                  {/* 3-line synopsis */}
                  {item.synopsis && (
                    <p className="mt-2 line-clamp-3 text-[12px] leading-[1.45] text-white/70">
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
  const isDoubleDigit = rank >= 10;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${rank}. ${item.title}`}
      className={`group/card relative flex shrink-0 items-end text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-2xl active:scale-[0.98] sm:active:scale-100 transition-transform duration-150 cursor-pointer ${
        isDoubleDigit
          ? 'w-[214px] pl-[78px] sm:w-[298px] sm:pl-[112px] md:w-[322px] md:pl-[124px]'
          : 'w-[188px] pl-[52px] sm:w-[264px] sm:pl-[78px] md:w-[284px] md:pl-[86px]'
      }`}
    >
      {/* Sculptural Top-10 SVG numeral tucked BEHIND the left edge of the poster card */}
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
          <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#C8C8D2" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#5E5E68" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <text
          x={isDoubleDigit ? 90 : 54}
          y="138"
          textAnchor="middle"
          fill="#060609"
          stroke={`url(#${rimGradId})`}
          strokeWidth="5.5"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          fontWeight={900}
          fontSize={isDoubleDigit ? 156 : 178}
          letterSpacing={isDoubleDigit ? '-0.11em' : '-0.06em'}
        >
          {rank}
        </text>
      </svg>

      {/* Poster card sits ABOVE (z-10) so the right side of the numeral tucks cleanly behind it */}
      <div className="relative z-10 aspect-[2/3] w-full overflow-hidden rounded-xl sm:rounded-2xl border border-white/15 bg-[#0e0e10] shadow-[-12px_10px_30px_rgba(0,0,0,0.88)] transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/card:scale-[1.035] sm:group-hover/card:border-white/50 sm:group-hover/card:shadow-[-16px_14px_40px_rgba(0,0,0,0.92)]">
        <TmdbImage
          src={item.poster || item.backdrop}
          fallbackSrcs={[item.posterThumb, item.backdropCard, item.backdrop]}
          category={item.poster ? 'poster' : 'backdrop'}
          sizes="(max-width: 639px) 136px, 200px"
          alt={item.title}
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover/card:scale-105"
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#141416]">
              <Film className="h-7 w-7 text-white/50" />
            </div>
          }
        />

        <KinooCardMark />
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
                    ? 't-card-skeleton aspect-[7/10] w-[140px] sm:w-[204px] shrink-0 rounded-xl sm:rounded-2xl border border-white/10'
                    : 't-card-skeleton aspect-[16/10] w-[68vw] min-w-[208px] max-w-[268px] sm:w-[276px] md:w-[296px] shrink-0 rounded-xl border border-white/10'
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
                    className="t-card-skeleton aspect-[16/10] w-[68vw] min-w-[208px] max-w-[268px] sm:w-[276px] md:w-[296px] shrink-0 rounded-xl border border-white/10"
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
    {id: 'movies', label: copy.nav.movies},
    {id: 'series', label: copy.nav.series},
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

  const filteredMyListRow = useMemo(
    () =>
      myList.filter((item) => {
        if (navSection === 'movies' && item.mediaType !== 'movie') return false;
        if (navSection === 'series' && item.mediaType !== 'tv') return false;
        return matchesCatalogGenreFilter(item, activeGenre);
      }),
    [myList, navSection, activeGenre],
  );

  const myListStageItem = filteredMyListRow[0] ?? myList[0] ?? activeFeatured ?? null;
  const catalogStageItem =
    navSection === 'myList' && !isSearchMode
      ? myListStageItem
      : isSearchMode
        ? (searchResults[0] ?? activeFeatured ?? null)
        : (activeFeatured ?? null);
  const catalogStageBackdrop =
    catalogStageItem?.backdrop ?? catalogStageItem?.backdropCard ?? catalogStageItem?.poster ?? '';
  const catalogStageCategory: 'backdrop' | 'poster' =
    catalogStageItem?.backdrop || catalogStageItem?.backdropCard ? 'backdrop' : 'poster';

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#050508] text-white">
      {/* Unified Atmospheric Kinoo Studio Backdrop across the Catalog */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[560px] sm:h-[680px] overflow-hidden"
      >
        {catalogStageBackdrop && (
          <TmdbImage
            src={catalogStageBackdrop}
            fallbackSrcs={[catalogStageItem?.poster, catalogStageItem?.posterThumb]}
            category={catalogStageCategory}
            sizes="100vw"
            maxSrcSetWidth={1280}
            alt=""
            className="h-full w-full scale-110 object-cover object-[50%_22%] opacity-[0.22] blur-3xl saturate-125"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_64%_at_18%_0%,rgba(229,9,20,0.22),transparent_68%),radial-gradient(ellipse_62%_50%_at_84%_8%,rgba(229,9,20,0.11),transparent_72%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-[#050508]/78 to-[#050508]" />
      </div>
      <ScrollProgressHairline />
      {/* Sticky Top Bar (compact 48px bar on mobile + floating 3-zone bar on md+) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 pointer-events-none pt-safe transition-[padding] duration-300 ease-out ${
          headerSolid || isSearchMode || searchOpen ? 'px-2.5 sm:px-7 md:px-10' : 'px-0'
        }`}
      >
        <div className="pointer-events-auto relative w-full">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-[background-color,border-color,border-radius,box-shadow,backdrop-filter] duration-300 ease-out ${
              headerSolid || isSearchMode || searchOpen
                ? 'rounded-b-2xl border-x border-b border-white/[0.08] bg-[#141416]/[0.88] backdrop-blur-[32px] backdrop-saturate-150 shadow-[0_14px_38px_rgba(0,0,0,0.75)]'
                : 'rounded-none border-x border-b border-transparent bg-gradient-to-b from-black/75 via-black/30 to-transparent md:bg-none'
            }`}
          />
          <div
            className={`relative z-10 flex h-12 md:h-14 w-full items-center justify-between gap-2 md:gap-4 transition-[padding] duration-300 ${
              headerSolid || isSearchMode || searchOpen ? 'px-3 sm:px-6' : 'px-3 sm:px-6 md:px-7'
            }`}
          >
            {/* Mobile Full-Width Inline Search Mode (<md) */}
            {searchOpen && (
              <div
                ref={mobileSearchContainerRef}
                className="flex w-full items-center gap-1.5 md:hidden"
              >
                <button
                  type="button"
                  onClick={() => closeSearch(true)}
                  aria-label={copy.clearSearchAria}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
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
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
            )}

            {/* Zone 1: Brand + Desktop Navigation */}
            <div
              className={`items-center gap-5 lg:gap-7 shrink-0 ${
                searchOpen ? 'hidden md:flex' : 'flex'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setNavSection('home');
                  setActiveGenre('all');
                  setSearchQuery('');
                  onClearSelectedPerson?.();
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                aria-label={homeAria}
                className="inline-flex min-h-[44px] md:min-h-0 shrink-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
              >
                <KinooScrollLogo expanded={headerSolid || isSearchMode || isPersonMode} heightClass="h-7 sm:h-8" />
              </button>

              <nav aria-label={copy.nav.home} className="hidden md:flex items-center gap-1 text-[13.5px] font-semibold">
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
                      className={`relative cursor-pointer px-4 py-1.5 rounded-lg transition-colors whitespace-nowrap select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                        active
                          ? 'text-white'
                          : 'text-white/80 hover:text-white hover:bg-white/[0.08]'
                      }`}
                    >
                      <span className="relative z-10">{nav.label}</span>
                      {active && (
                        <motion.div
                          layoutId="catalog-nav-prime-active"
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-0 rounded-lg border border-white/[0.18] bg-gradient-to-b from-white/[0.22] via-white/[0.13] to-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
                          initial={false}
                          transition={{type: 'spring', stiffness: 360, damping: 32}}
                        >
                          <span className="absolute inset-0 overflow-hidden rounded-lg">
                            <span className="absolute inset-0 bg-[radial-gradient(ellipse_68%_60%_at_50%_0%,rgba(255,255,255,0.52)_0%,rgba(255,255,255,0.16)_44%,transparent_76%)]" />
                          </span>
                          <span className="absolute -top-[1px] left-1/2 h-[2px] w-9 -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-white to-transparent opacity-95 blur-[0.5px]" />
                          <span className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 rounded-full bg-white/30 blur-md" />
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Zone 3: Mobile 44px Triggers + Desktop Fluid Search, Categories, My List & Profile */}
            <div
              className={`items-center gap-0.5 sm:gap-2 shrink-0 ${
                searchOpen ? 'hidden md:flex' : 'flex'
              }`}
            >
              {/* Mobile Search Trigger (opens full-width inline bar) */}
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setCategoriesOpen(false);
                  window.requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
                }}
                aria-label={copy.searchOpenAria}
                aria-expanded={searchOpen}
                className="flex md:hidden h-11 w-11 items-center justify-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/15 hover:text-white active:bg-white/20 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
              >
                <Search className="h-[19px] w-[19px]" />
              </button>

              {/* Desktop Fluid Expanding Search */}
              <div ref={searchContainerRef} className="hidden md:flex relative items-center">
                <motion.div
                  initial={false}
                  animate={{
                    width: searchOpen ? 244 : 36,
                    borderColor: searchOpen
                      ? 'rgba(255, 255, 255, 0.32)'
                      : 'rgba(255, 255, 255, 0)',
                  }}
                  transition={{
                    width: {duration: 0.62, ease: [0.22, 1, 0.36, 1]},
                    borderColor: {duration: 0.48, ease: [0.22, 1, 0.36, 1]},
                  }}
                  className={`flex h-9 items-center overflow-hidden rounded-full border transition-[background-color,backdrop-filter] duration-150 ${
                    searchOpen
                      ? 'bg-[#141416]/[0.92] backdrop-blur-md'
                      : 'bg-transparent hover:bg-white/15 active:bg-white/20'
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
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors duration-150 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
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
                      className="w-full min-w-0 bg-transparent text-[13px] text-white placeholder:text-white/45 focus:outline-none"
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
                      className="shrink-0 text-white/55 transition-colors hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                </motion.div>
              </div>

              {/* Categories 9-dot Grid Shortcut (Bottom Sheet on mobile, popover on sm+) */}
              <div ref={categoriesRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCategoriesOpen((prev) => !prev)}
                  aria-label={copy.categoriesAria}
                  aria-expanded={categoriesOpen}
                  className={`flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
                    categoriesOpen || activeGenre !== 'all'
                      ? 'bg-white/15 text-white'
                      : 'text-white/80 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <Grip className="h-[19px] w-[19px]" strokeWidth={2} />
                </button>

                {/* Desktop Categories Popover (>= sm) */}
                <AnimatePresence>
                  {categoriesOpen && (
                    <motion.div
                      initial={{opacity: 0, y: 10, scale: 0.98}}
                      animate={{opacity: 1, y: 0, scale: 1}}
                      exit={{opacity: 0, y: 8, scale: 0.98}}
                      transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                      className="hidden sm:block sm:absolute sm:right-0 sm:top-full sm:z-50 sm:mt-2.5 sm:w-56 sm:max-h-[calc(100dvh-5.5rem)] sm:overflow-y-auto sm:rounded-2xl sm:border sm:border-white/[0.08] sm:bg-[#141416]/[0.88] sm:p-3 backdrop-blur-[40px] backdrop-saturate-150 shadow-[0_22px_54px_rgba(0,0,0,0.82)]"
                    >
                      <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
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
                              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-white text-black font-semibold'
                                  : 'text-white/85 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <span>{genre.label}</span>
                              {selected && <Check className="h-3.5 w-3.5 text-black" />}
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
                          className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[15px] transition-colors cursor-pointer ${
                            selected
                              ? 'bg-white text-black font-semibold'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span>{genre.label}</span>
                          {selected && <Check className="h-4 w-4 text-black" />}
                        </button>
                      );
                    })}
                  </div>
                </MobileBottomSheet>
              </div>

              {/* Bookmark / My List Shortcut (Desktop; on mobile this lives in MobileBottomNav) */}
              <button
                type="button"
                onClick={() => {
                  setNavSection(navSection === 'myList' && !isSearchMode && !isPersonMode ? 'home' : 'myList');
                  setSearchQuery('');
                  onClearSelectedPerson?.();
                  setCategoriesOpen(false);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                aria-label={copy.myListShortcutAria}
                aria-pressed={navSection === 'myList' && !isSearchMode && !isPersonMode}
                className={`hidden md:flex group h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
                  navSection === 'myList' && !isSearchMode && !isPersonMode
                    ? 'bg-white text-black'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Bookmark
                  className={`h-[18px] w-[18px] transition-[fill] duration-150 ${
                    navSection === 'myList' && !isSearchMode && !isPersonMode
                      ? 'fill-current'
                      : 'group-hover:fill-current'
                  }`}
                  strokeWidth={2}
                />
              </button>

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
              <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({length: 8}).map((_, idx) => (
                  <div
                    key={idx}
                    className="t-card-skeleton aspect-[16/10] w-full rounded-xl border border-white/10"
                  />
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0d0d11] px-6 py-16 text-center">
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
              <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {searchResults.map((item) => (
                  <LandscapeTitleCard
                    key={item.id}
                    item={item}
                    inList={myListIds.has(item.id)}
                    fluidWidth
                    watchLabel={copy.watchNow}
                    resumeLabel={copy.resumeTooltip}
                    includedLabel={copy.detailsPage.includedLabel}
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
              <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({length: 8}).map((_, idx) => (
                  <div
                    key={idx}
                    className="t-card-skeleton aspect-[16/10] w-full rounded-xl border border-white/10"
                  />
                ))}
              </div>
            ) : filteredPersonItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0d0d11] px-6 py-16 text-center">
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
              <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            <div className="px-3 pt-[58px] sm:px-6 sm:pt-[70px] md:px-7">
              <div className="t-card-skeleton h-[64svh] min-h-[430px] max-h-[540px] sm:h-[76vh] sm:min-h-[520px] sm:max-h-[760px] w-full rounded-2xl sm:rounded-[26px] border border-white/10" />
            </div>
            <div className="mt-7 sm:mt-8 space-y-8 px-4 sm:px-6 md:px-7">
              {Array.from({length: 3}).map((_, rowIdx) => (
                <div key={rowIdx} className="space-y-3">
                  <div className="t-card-skeleton h-6 w-48 rounded-md" />
                  <div className="flex gap-3 sm:gap-4 overflow-hidden">
                    {Array.from({length: 5}).map((_, cardIdx) => (
                      <div
                        key={cardIdx}
                        className="t-card-skeleton aspect-[16/10] w-[68vw] min-w-[208px] max-w-[268px] sm:w-[276px] md:w-[296px] shrink-0 rounded-xl"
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
              <div className="px-3 pt-[58px] sm:px-6 sm:pt-[70px] md:px-7">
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
                  className="group/hero relative flex h-[64svh] min-h-[430px] max-h-[540px] sm:h-[76vh] sm:min-h-[520px] sm:max-h-[760px] w-full items-end overflow-hidden rounded-2xl sm:rounded-[26px] border border-white/[0.12] bg-[#0e0e10] pb-5 pt-8 sm:pb-11 sm:pt-10 shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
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

                  {/* Soft bottom-left + bottom portrait contrast scrims preserving vivid photography */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-black/80 via-black/35 via-42% to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/90 via-black/45 via-45% sm:from-black/75 sm:via-black/25 sm:via-36% to-transparent"
                  />

                  <div className="pointer-events-none relative z-10 flex w-full flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-6 px-4 sm:px-10 md:px-12">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeFeatured.id}
                        initial={{opacity: 0, y: 26}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: -12}}
                        transition={{duration: 0.62, ease: CINEMA_EASE}}
                        className="w-full max-w-xl"
                      >
                        <motion.div
                          initial={{opacity: 0, y: 14}}
                          animate={{opacity: 1, y: 0}}
                          transition={{duration: 0.5, delay: 0.04, ease: CINEMA_EASE}}
                          className="inline-flex items-center"
                        >
                          <KinooWordmark className="h-5 sm:h-6 w-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]" />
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
                              className="max-h-16 sm:max-h-32 max-w-[78vw] sm:max-w-[420px] w-auto object-contain object-left select-none drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)]"
                            />
                          </motion.div>
                        ) : heroLogoError ? (
                          <motion.p
                            initial={{opacity: 0, y: 18}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.6, delay: 0.1, ease: CINEMA_EASE}}
                            className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
                          >
                            {heroTitle}
                          </motion.p>
                        ) : (
                          <div className="t-card-skeleton mt-2 sm:mt-3 h-14 sm:h-24 w-48 sm:w-72 rounded-xl border border-white/10" />
                        )}

                        {/* Unboxed tabular metadata */}
                        {heroMetaParts.length > 0 && (
                          <motion.div
                            initial={{opacity: 0, y: 14}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.55, delay: 0.18, ease: CINEMA_EASE}}
                            className="mt-2.5 sm:mt-3.5 flex flex-wrap items-center gap-x-2 sm:gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-white/85 tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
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
                                    <span aria-hidden="true" className="text-white/40">
                                      ·
                                    </span>
                                  )}
                                  {isVote && (
                                    <Star className="h-3.5 w-3.5 fill-white text-white" />
                                  )}
                                  <span
                                    className={
                                      part === heroRating ? 'font-semibold text-white' : ''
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
                            className="mt-2.5 sm:mt-3.5 line-clamp-2 sm:line-clamp-3 max-w-lg text-[13.5px] sm:text-[15px] leading-relaxed text-white/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                          >
                            {heroSynopsis}
                          </motion.p>
                        )}

                        <motion.div
                          initial={{opacity: 0, y: 18}}
                          animate={{opacity: 1, y: 0}}
                          transition={{duration: 0.6, delay: 0.32, ease: CINEMA_EASE}}
                          className="pointer-events-auto mt-4 sm:mt-5 flex w-full sm:w-auto flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => onPlayTitle(activeFeatured)}
                            className="inline-flex min-h-[46px] sm:min-h-0 flex-1 min-w-[132px] sm:flex-none items-center justify-center gap-2 rounded-xl bg-white px-5 sm:px-6 py-2.5 text-sm font-semibold tracking-wide text-black shadow-[0_6px_22px_rgba(0,0,0,0.35)] transition-[transform,background-color,box-shadow] duration-200 hover:scale-[1.02] hover:bg-white/90 hover:shadow-[0_8px_28px_rgba(0,0,0,0.45)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>{copy.watchNow}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectTitle(activeFeatured)}
                            className="inline-flex min-h-[46px] sm:min-h-0 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.2] px-4 sm:px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/30 hover:bg-white/[0.28] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
                          >
                            <Info className="h-4 w-4 shrink-0" />
                            <span>{copy.moreInfo}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleMyList(activeFeatured)}
                            aria-label={featuredInList ? copy.addedToList : copy.addToList}
                            title={featuredInList ? copy.addedToList : copy.addToList}
                            className={`flex h-[46px] w-[46px] sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                              featuredInList
                                ? 'border-white bg-white text-black'
                                : 'border-white/15 bg-white/[0.2] text-white hover:border-white/30 hover:bg-white/[0.28]'
                            }`}
                          >
                            {featuredInList ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Plus className="h-4 w-4" />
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
                                className={`block h-1 rounded-full transition-all duration-300 ${
                                  isCurrent
                                    ? 'w-7 bg-white'
                                    : 'w-2.5 bg-white/30 hover:bg-white/60'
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

            {/* Genre Filter Bar */}
            <div
              className={`w-full px-4 sm:px-6 md:px-7 ${
                navSection === 'myList' || !activeFeatured ? 'pt-20 sm:pt-28' : 'mt-4 sm:mt-6'
              } relative z-20`}
            >
              {navSection === 'myList' && (
                <div className="mb-5 sm:mb-6">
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
              )}

              <div
                role="tablist"
                aria-label={copy.genresLabel}
                className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-white/10"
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
                      className={`relative flex min-h-[44px] sm:min-h-0 items-center pb-0 sm:pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected ? 'text-white font-semibold' : 'text-white/60 hover:text-white/90'
                      }`}
                    >
                      <span>{genre.label}</span>
                      {selected && (
                        <span
                          className={`absolute inset-x-0 bottom-0 h-0.5 ${
                            navSection === 'myList' ? 'bg-[#E50914]' : 'bg-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog Content Area */}
            <div className="relative z-10 mt-6 sm:mt-8 space-y-8 sm:space-y-10">
              {navSection === 'myList' ? (
                myList.length === 0 ? (
                  <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d13]/85 px-6 py-12 text-center backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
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
                    <div className="rounded-2xl border border-white/10 bg-[#0d0d13]/80 px-6 py-10 text-center backdrop-blur-xl">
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
                  <div className="grid w-full grid-cols-1 gap-3.5 sm:gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 xl:grid-cols-4 md:px-7">
                    {filteredMyListRow.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList
                        fluidWidth
                        watchLabel={copy.watchNow}
                        resumeLabel={copy.resumeTooltip}
                        includedLabel={copy.detailsPage.includedLabel}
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
                  <div className="grid w-full grid-cols-1 gap-3.5 sm:gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 xl:grid-cols-4 md:px-7">
                    {activeGenreGridItems.map((item) => (
                      <LandscapeTitleCard
                        key={item.id}
                        item={item}
                        inList={myListIds.has(item.id)}
                        fluidWidth
                        watchLabel={copy.watchNow}
                        resumeLabel={copy.resumeTooltip}
                        includedLabel={copy.detailsPage.includedLabel}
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
      />
    </div>
  );
}
