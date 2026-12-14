import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Film,
  Play,
  Plus,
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
  type TmdbDetailsPayload,
  type TmdbEpisodeItem,
} from '../lib/tmdbClient';
import type {AccountModalLaunch} from './AccountModal';
import {type CatalogNavSection, LandscapeTitleCard} from './CatalogScreen';
import {KinooWordmark} from './KinooWordmark';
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
  reaction: TitleReaction;
  onSetReaction: (item: TrendingItem, reaction: TitleReaction) => void;
  onToggleMyList: (item: TrendingItem) => void;
  onPlayTitle: (item: TrendingItem) => void;
  onSelectTitle: (item: TrendingItem) => void;
  onBackToCatalog: (targetSection?: CatalogNavSection) => void;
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

export function TitleDetailsPage({
  item,
  language,
  onChangeLanguage,
  copy,
  homeAria,
  activeAvatarUrl,
  activeDisplayName,
  myList,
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

  const seasonMenuRef = useRef<HTMLDivElement | null>(null);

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
      }
    };
    const onOutside = (e: MouseEvent) => {
      if (seasonMenuRef.current && !seasonMenuRef.current.contains(e.target as Node)) {
        setSeasonMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onOutside);
    };
  }, []);

  // Reset per-title state and load rich TMDB details + preload artwork
  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'smooth'});
    setLogoError(false);
    setShowInlineTrailer(false);
    setSelectedSeason(1);
    setSeasonMenuOpen(false);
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
  const studiosList = details?.studios ?? [];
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
    {id: 'series', label: copy.nav.series},
    {id: 'movies', label: copy.nav.movies},
    {id: 'trending', label: copy.nav.trending},
    {id: 'myList', label: copy.nav.myList},
  ];

  const metadataParts = [
    ...genreParts.slice(0, 2),
    typeof voteValue === 'number' && voteValue > 0 ? `TMDB ${voteValue.toFixed(1)}/10` : '',
    yearText,
    durationText,
    ratingText,
    '4K HDR',
  ].filter(Boolean);

  const primaryCtaLabel = isSeries
    ? `${dp.watchEpisodePrefix} ${dp.seasonShort}${selectedSeason}, ${dp.episodeShort} 1`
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

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-black text-white">
      {/* Shared Sticky 3-Zone Top Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
          headerSolid
            ? 'border-b border-white/10 bg-[#050101]/90 backdrop-blur-xl'
            : 'bg-gradient-to-b from-black/85 via-black/45 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-8 px-5 sm:px-10 md:px-14">
          <div className="flex items-center gap-6 lg:gap-9 shrink-0">
            <button
              type="button"
              onClick={() => onBackToCatalog('home')}
              aria-label={homeAria}
              className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <KinooWordmark className="h-6 w-auto sm:h-7" />
            </button>

            <nav aria-label={copy.nav.home} className="hidden md:flex items-center gap-6">
              {navItems.map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => onBackToCatalog(nav.id)}
                  className="py-1 text-[13.5px] font-medium text-white/70 transition-colors duration-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm"
                >
                  {nav.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ProfileHoverMenu
              language={language}
              onChangeLanguage={onChangeLanguage}
              copy={copy.profileMenu}
              activeAvatarUrl={activeAvatarUrl}
              activeDisplayName={activeDisplayName}
              onOpenAccount={onOpenAccount}
              onOpenMyList={() => onBackToCatalog('myList')}
              onViewLanding={onViewLanding}
              onSignOut={onSignOut}
            />
          </div>
        </div>
      </header>

      {/* Prime Video-inspired Atmospheric Hero Detail Stage */}
      <main>
        <section className="relative flex min-h-[78vh] w-full flex-col justify-between overflow-hidden bg-black pt-24 pb-10 sm:pt-28 sm:pb-14">
          {showInlineTrailer && trailerKey ? (
            <div className="absolute inset-0 z-10 bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0&modestbranding=1`}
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
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_20%]"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#230307] via-[#0b0102] to-black"
                />
              )}

              {/* Contrast Scrims */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/82 via-42% to-black/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/55 via-45% to-black/45"
              />
            </>
          )}

          {/* Top-Left Title Artwork & Back Navigation */}
          <div className="relative z-20 mx-auto w-full max-w-[1600px] px-5 sm:px-10 md:px-14">
            <button
              type="button"
              onClick={() => onBackToCatalog()}
              className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-white/75 transition-colors duration-150 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{dp.backToCatalog}</span>
            </button>

            <div className="mt-6 sm:mt-8 max-w-2xl">
              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#ff4d55]">
                <KinooWordmark className="h-4 w-auto" />
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span>{copy.featuredEyebrow}</span>
              </div>

              {titleLogoUrl ? (
                <>
                  <h1 className="sr-only">{titleText}</h1>
                  <div className="mt-4">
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
                  <div className="t-card-skeleton mt-4 h-20 sm:h-28 w-64 sm:w-80 rounded-xl border border-white/10" />
                </>
              ) : (
                <h1 className="mt-4 font-display text-[clamp(2rem,4vw,3.35rem)] font-extrabold leading-[1.06] tracking-tight text-white [text-wrap:balance] drop-shadow-[0_6px_26px_rgba(0,0,0,0.9)]">
                  {titleText}
                </h1>
              )}
            </div>
          </div>

          {/* Bottom Split: Left Action Column + Center-Right Narrative & Credits */}
          <div className="relative z-20 mx-auto mt-14 sm:mt-20 flex w-full max-w-[1600px] flex-col gap-10 px-5 sm:px-10 md:px-14 lg:flex-row lg:items-end lg:gap-12">
            {/* Left Action Stack (Prime Video structure in Kinoo crimson/obsidian) */}
            <div className="w-full lg:w-[320px] shrink-0">
              {/* Circular Icon Toolbar with Hover Tooltips Underneath */}
              <div className="flex items-center gap-2.5">
                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={() => onToggleMyList(item)}
                    aria-label={inList ? copy.addedToList : copy.addToList}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                      inList
                        ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                        : 'border-white/25 bg-black/65 text-white hover:border-white'
                    }`}
                  >
                    {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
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
                          ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                          : 'border-white/25 bg-black/65 text-white hover:border-white'
                      }`}
                    >
                      <Clapperboard className="h-4 w-4" />
                    </button>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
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
                        ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                        : 'border-white/25 bg-black/65 text-white hover:border-white'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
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
                        ? 'border-white bg-white/20 text-white'
                        : 'border-white/25 bg-black/65 text-white hover:border-white'
                    }`}
                  >
                    <ThumbsDown className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0"
                  >
                    {dp.dislikeTooltip}
                  </span>
                </div>

                <div className="relative group/btn">
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label={dp.shareTooltip}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition-[transform,border-color] duration-150 hover:scale-105 hover:border-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <span
                    role="tooltip"
                    className={`pointer-events-none absolute left-1/2 top-full mt-1.5 z-30 -translate-x-1/2 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight text-[#090203] shadow-[0_6px_18px_rgba(0,0,0,0.85)] whitespace-nowrap transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      copiedFeedback
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-0.5 group-hover/btn:opacity-100 group-hover/btn:translate-y-0 group-focus-within/btn:opacity-100 group-focus-within/btn:translate-y-0'
                    }`}
                  >
                    {copiedFeedback ? dp.copiedNotice : dp.shareTooltip}
                  </span>
                </div>
              </div>

              {/* Primary Play CTA */}
              <button
                type="button"
                onClick={() => onPlayTitle(item)}
                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#FF1F27] to-[#CC0710] px-5 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_0_32px_rgba(229,9,20,0.42)] transition-[transform,box-shadow] duration-200 hover:scale-[1.015] hover:shadow-[0_0_40px_rgba(229,9,20,0.65)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                <span>{primaryCtaLabel}</span>
              </button>

              {/* Secondary Text Action & Subscription Confirmation */}
              {trailerKey && (
                <button
                  type="button"
                  onClick={() => setShowInlineTrailer((prev) => !prev)}
                  className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-left text-xs sm:text-[13px] font-semibold text-white/90 transition-colors duration-150 hover:border-[#E50914]/70 hover:bg-white/[0.11] cursor-pointer whitespace-nowrap"
                >
                  <span>{showInlineTrailer ? dp.closeTrailerAction : dp.trailerAction}</span>
                  <Clapperboard className="h-4 w-4 text-white/65 shrink-0" />
                </button>
              )}

              <div className="mt-3.5 flex items-center gap-2 text-xs font-medium text-white/85">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E50914]" />
                <span>{dp.includedLabel}</span>
              </div>
            </div>

            {/* Right Synopsis + Unboxed Metadata + Credits Summary */}
            <div className="flex flex-1 min-w-0 flex-col justify-end gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                {taglineText && (
                  <p className="mb-2 text-xs sm:text-[13px] font-semibold text-[#ff6b72] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {taglineText}
                  </p>
                )}

                {synopsisText && (
                  <p className="text-sm sm:text-[15.5px] leading-relaxed text-white/88 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                    {synopsisText}
                  </p>
                )}

                {metadataParts.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-medium text-white/75 tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {metadataParts.map((part, idx) => {
                      const isRating = part === ratingText && Boolean(ratingText);
                      const isScore = part.startsWith('TMDB ');
                      return (
                        <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-white/35">
                              ·
                            </span>
                          )}
                          {isScore && (
                            <Star className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]" />
                          )}
                          <span className={isRating ? 'font-semibold text-[#ff6b72]' : ''}>
                            {part}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {(castList.length > 0 || directorsList.length > 0) && (
                <div className="shrink-0 space-y-2 text-xs sm:text-[13px] text-white/65 lg:max-w-[270px]">
                  {castList.length > 0 && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-white/90">{dp.castHeading}: </span>
                      <span>{castList.slice(0, 4).join(', ')}</span>
                    </p>
                  )}
                  {directorsList.length > 0 && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-white/90">
                        {isSeries ? dp.creatorHeading : dp.directorHeading}:{' '}
                      </span>
                      <span>{directorsList.slice(0, 2).join(', ')}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom Season Dropdown & Tabbed Content (Episodes · Related · Details) */}
        <section className="mx-auto max-w-[1600px] px-5 pt-4 pb-20 sm:px-10 md:px-14">
          {isSeries && seasons.length > 0 && (
            <div ref={seasonMenuRef} className="relative mb-5 inline-block">
              <button
                type="button"
                onClick={() => setSeasonMenuOpen((prev) => !prev)}
                aria-expanded={seasonMenuOpen}
                className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-[#0d0304] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:border-[#E50914]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
              >
                <span>
                  {activeSeasonMeta?.name || `${dp.seasonLabel} ${selectedSeason}`}
                </span>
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
                    className="absolute left-0 mt-2 z-30 min-w-[230px] max-h-72 overflow-y-auto rounded-2xl border border-[#7c1216]/75 bg-[#090203]/95 p-1.5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.92)]"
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
                              ? 'bg-[#E50914]/25 font-semibold text-white'
                              : 'text-white/80 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{season.name}</span>
                          {season.episodeCount > 0 && (
                            <span className="text-[11px] text-white/50 tabular-nums shrink-0">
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
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[#E50914]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content */}
          <div className="mt-8">
            {activeTab === 'episodes' && isSeries ? (
              episodesLoading ? (
                <div className="space-y-4">
                  {Array.from({length: 4}).map((_, idx) => (
                    <div
                      key={idx}
                      className="t-card-skeleton h-32 w-full rounded-xl border border-white/10"
                    />
                  ))}
                </div>
              ) : episodes.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#080203] px-6 py-14 text-center">
                  <Film className="mx-auto h-8 w-8 text-[#E50914]/80" />
                  <p className="mt-3 text-sm text-white/70">{dp.noEpisodes}</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {episodes.map((ep) => {
                    const epDuration = formatEpisodeDuration(ep.runtime, dp.minutesShort);
                    const epMeta = [epDuration, ep.airDate?.slice(0, 4) ?? ''].filter(Boolean);
                    return (
                      <button
                        key={ep.episodeNumber}
                        type="button"
                        onClick={() => onPlayTitle(item)}
                        className="group flex w-full flex-col gap-4 rounded-xl border border-white/10 bg-[#080203] p-3.5 text-left transition-colors duration-200 hover:border-[#E50914]/70 hover:bg-[#110305] sm:flex-row sm:items-center sm:gap-5 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
                      >
                        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[#140305] sm:w-56">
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
                            <div className="flex h-full w-full items-center justify-center bg-[#180205]">
                              <Film className="h-6 w-6 text-[#E50914]/75" />
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E50914] text-white shadow-lg">
                              <Play className="h-4 w-4 fill-current translate-x-0.5" />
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
                <div className="rounded-2xl border border-white/10 bg-[#080203] px-6 py-14 text-center">
                  <Film className="mx-auto h-8 w-8 text-[#E50914]/80" />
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
              <div className="grid grid-cols-1 gap-8 border-t border-white/10 pt-6 md:grid-cols-2">
                <div className="space-y-6">
                  {synopsisText && (
                    <div>
                      <h3 className="text-xs font-semibold tracking-wide text-white/55">
                        {dp.synopsisHeading}
                      </h3>
                      <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-white/85">
                        {synopsisText}
                      </p>
                    </div>
                  )}

                  {genreParts.length > 0 && (
                    <div className="border-t border-white/10 pt-5">
                      <h3 className="text-xs font-semibold tracking-wide text-white/55">
                        {dp.genresHeading}
                      </h3>
                      <p className="mt-2 text-sm text-white/85">{genreParts.join(' · ')}</p>
                    </div>
                  )}

                  {(yearText || durationText || ratingText) && (
                    <div className="grid grid-cols-2 gap-6 border-t border-white/10 pt-5 sm:grid-cols-3">
                      {yearText && (
                        <div>
                          <h3 className="text-xs font-semibold tracking-wide text-white/55">
                            {dp.releaseHeading}
                          </h3>
                          <p className="mt-1.5 text-sm font-medium text-white tabular-nums">
                            {yearText}
                          </p>
                        </div>
                      )}
                      {durationText && (
                        <div>
                          <h3 className="text-xs font-semibold tracking-wide text-white/55">
                            {dp.durationHeading}
                          </h3>
                          <p className="mt-1.5 text-sm font-medium text-white tabular-nums">
                            {durationText}
                          </p>
                        </div>
                      )}
                      {ratingText && (
                        <div>
                          <h3 className="text-xs font-semibold tracking-wide text-white/55">
                            {dp.ratingHeading}
                          </h3>
                          <p className="mt-1.5 text-sm font-semibold text-[#ff6b72] tabular-nums">
                            {ratingText}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  {castList.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold tracking-wide text-white/55">
                        {dp.castHeading}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-white/85">
                        {castList.join(', ')}
                      </p>
                    </div>
                  )}

                  {directorsList.length > 0 && (
                    <div className="border-t border-white/10 pt-5">
                      <h3 className="text-xs font-semibold tracking-wide text-white/55">
                        {isSeries ? dp.creatorHeading : dp.directorHeading}
                      </h3>
                      <p className="mt-2 text-sm text-white/85">{directorsList.join(', ')}</p>
                    </div>
                  )}

                  {studiosList.length > 0 && (
                    <div className="border-t border-white/10 pt-5">
                      <h3 className="text-xs font-semibold tracking-wide text-white/55">
                        {dp.studiosHeading}
                      </h3>
                      <p className="mt-2 text-sm text-white/85">{studiosList.join(', ')}</p>
                    </div>
                  )}

                  <div className="border-t border-white/10 pt-5">
                    <h3 className="text-xs font-semibold tracking-wide text-white/55">
                      {dp.audioSubtitlesHeading}
                    </h3>
                    <p className="mt-2 text-sm text-white/85">
                      {details?.originalLanguage
                        ? `${details.originalLanguage} · ${dp.audioSubtitlesValue}`
                        : dp.audioSubtitlesValue}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
