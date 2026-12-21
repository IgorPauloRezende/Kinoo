import {ChevronRight, Film, Pause, Play, Star, Volume2, VolumeX, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {Language, TrendingItem} from '../i18n';
import {fetchTmdbDetails, type TmdbDetailsPayload} from '../lib/tmdbClient';
import {
  buildTmdbFallbackCandidates,
  buildTmdbSrcSet,
  preloadImageUrl,
} from '../lib/tmdbImages';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

interface TitlePreviewModalProps {
  item: TrendingItem | null;
  language: Language;
  onClose: () => void;
  onWatch: () => void;
  onWatchTrailer?: () => void;
  watchCta: string;
  trailerCta: string;
  closeTrailerCta: string;
  castLabel: string;
  closeAria: string;
}

const TRAILER_CONTROL_LABELS: Record<
  Language,
  {play: string; pause: string; mute: string; unmute: string}
> = {
  pt: {
    play: 'Reproduzir trailer',
    pause: 'Pausar trailer',
    mute: 'Silenciar trailer',
    unmute: 'Ativar som do trailer',
  },
  en: {
    play: 'Play trailer',
    pause: 'Pause trailer',
    mute: 'Mute trailer',
    unmute: 'Unmute trailer',
  },
  es: {
    play: 'Reproducir tráiler',
    pause: 'Pausar tráiler',
    mute: 'Silenciar tráiler',
    unmute: 'Activar sonido del tráiler',
  },
};

export function TitlePreviewModal({
  item,
  language,
  onClose,
  onWatch,
  onWatchTrailer,
  watchCta,
  trailerCta,
  closeTrailerCta,
  castLabel,
  closeAria,
}: TitlePreviewModalProps) {
  const [heroImageIdx, setHeroImageIdx] = useState(0);
  const [logoError, setLogoError] = useState(false);
  const [details, setDetails] = useState<TmdbDetailsPayload | null>(null);
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [isTrailerPaused, setIsTrailerPaused] = useState(false);
  const [isTrailerMuted, setIsTrailerMuted] = useState(false);
  const trailerIframeRef = useRef<HTMLIFrameElement | null>(null);

  const requestKey =
    item?.tmdbId && item.mediaType ? `${item.mediaType}-${item.tmdbId}-${language}` : null;
  const isLoadingContent = Boolean(requestKey && resolvedKey !== requestKey);

  useEffect(() => {
    setHeroImageIdx(0);
    setLogoError(false);
    setDetails(null);
    setShowTrailer(false);
    setIsTrailerPaused(false);
    setIsTrailerMuted(false);

    if (!requestKey || !item?.tmdbId || !item.mediaType) {
      setResolvedKey(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    fetchTmdbDetails(item.mediaType, item.tmdbId, language, controller.signal)
      .then(async (data) => {
        if (cancelled) return;
        if (!data || data.configured === false) {
          setResolvedKey(requestKey);
          return;
        }

        if (data.backdrop) {
          void preloadImageUrl(data.backdrop);
        }
        if (data.titleLogo) {
          const loaded = await preloadImageUrl(data.titleLogo);
          if (cancelled) return;
          if (!loaded) {
            setLogoError(true);
          }
        }

        setDetails(data);
        setResolvedKey(requestKey);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [requestKey, item?.tmdbId, item?.mediaType, language]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  useEffect(() => {
    if (!showTrailer) return;

    const handlePlayerMessage = (event: MessageEvent) => {
      if (
        event.origin !== 'https://www.youtube-nocookie.com' &&
        event.origin !== 'https://www.youtube.com'
      ) {
        return;
      }
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data) as {
          event?: string;
          info?: {playerState?: number; muted?: boolean};
        };
        if (parsed.event === 'infoDelivery' && parsed.info) {
          if (typeof parsed.info.playerState === 'number') {
            if (parsed.info.playerState === 1) setIsTrailerPaused(false);
            else if (parsed.info.playerState === 2 || parsed.info.playerState === 0) {
              setIsTrailerPaused(true);
            }
          }
          if (typeof parsed.info.muted === 'boolean') {
            setIsTrailerMuted(parsed.info.muted);
          }
        }
      } catch {
        // Ignore non-JSON iframe messages
      }
    };

    window.addEventListener('message', handlePlayerMessage);
    return () => window.removeEventListener('message', handlePlayerMessage);
  }, [showTrailer]);

  const sendPlayerCommand = (func: 'playVideo' | 'pauseVideo' | 'mute' | 'unMute') => {
    trailerIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({event: 'command', func, args: []}),
      '*',
    );
  };

  const toggleTrailerPlay = () => {
    if (isTrailerPaused) {
      sendPlayerCommand('playVideo');
      setIsTrailerPaused(false);
    } else {
      sendPlayerCommand('pauseVideo');
      setIsTrailerPaused(true);
    }
  };

  const toggleTrailerMute = () => {
    if (isTrailerMuted) {
      sendPlayerCommand('unMute');
      setIsTrailerMuted(false);
    } else {
      sendPlayerCommand('mute');
      setIsTrailerMuted(true);
    }
  };

  const title = details?.title ?? item?.title ?? '';
  const year = details?.year ?? item?.year ?? '';
  const rating = details?.rating ?? item?.rating ?? '';
  const duration = details?.duration ?? item?.duration ?? '';
  const genreString = details?.genre ?? item?.genre ?? '';
  const synopsis = details?.synopsis ?? item?.synopsis ?? '';
  const voteAverage = details?.voteAverage ?? item?.voteAverage;
  const heroPrimary =
    details?.backdrop ??
    item?.backdrop ??
    details?.posterOriginal ??
    details?.poster ??
    item?.poster ??
    '';
  const heroCategory = details?.backdrop || item?.backdrop ? 'backdrop' : 'poster';
  const heroCandidates = useMemo(
    () =>
      buildTmdbFallbackCandidates(heroPrimary, heroCategory, [
        details?.backdropCard,
        item?.backdropCard,
        details?.poster,
        item?.poster,
      ]),
    [
      heroPrimary,
      heroCategory,
      details?.backdropCard,
      item?.backdropCard,
      details?.poster,
      item?.poster,
    ],
  );
  const heroImage = heroCandidates[heroImageIdx] ?? '';
  const heroSrcSet = useMemo(
    () =>
      heroImage && heroImageIdx === 0
        ? buildTmdbSrcSet(heroImage, heroCategory, {includeOriginal: true})
        : undefined,
    [heroImage, heroImageIdx, heroCategory],
  );
  const trailerKey = details?.trailerKey;
  const cast = details?.cast ?? [];
  const logoUrl = !logoError
    ? (details?.titleLogo ?? item?.titleLogoHigh ?? item?.titleLogo ?? '')
    : '';
  const controlLabels = TRAILER_CONTROL_LABELS[language];

  const originParam =
    typeof window !== 'undefined'
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  const ytLang = language === 'pt' ? 'pt-BR' : language;
  const trailerSrc = trailerKey
    ? `https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&controls=0&rel=0&iv_load_policy=3&modestbranding=1&playsinline=1&disablekb=1&cc_load_policy=0&hl=${language}&cc_lang_pref=${ytLang}&enablejsapi=1${originParam}`
    : '';

  const genreTags = genreString
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="title-preview-heading"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/84 p-0 sm:items-center sm:px-4 sm:py-6 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.96, y: 28}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.97, y: 18}}
            transition={{type: 'spring', stiffness: 300, damping: 26, mass: 0.85}}
            className="relative max-h-[92dvh] w-full max-w-[680px] overflow-y-auto rounded-t-3xl border border-white/[0.12] bg-[#0b0b0c] shadow-[0_28px_90px_rgba(0,0,0,0.9)] sm:max-h-[90dvh] sm:rounded-3xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={closeAria}
              className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-30 flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white/90 backdrop-blur-md transition-[transform,border-color,background-color,color] duration-200 hover:border-white/50 hover:bg-black/85 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
            >
              <X className="h-4.5 w-4.5 sm:h-4 sm:w-4" />
            </button>

            {/* Full-bleed atmospheric backdrop or chrome-free cinema trailer */}
            <div className="relative h-[220px] sm:h-[340px] w-full overflow-hidden bg-[#0e0e10]">
              {showTrailer && trailerKey ? (
                <div className="relative h-full w-full overflow-hidden bg-black">
                  <iframe
                    ref={trailerIframeRef}
                    src={trailerSrc}
                    title={title}
                    onLoad={() => {
                      trailerIframeRef.current?.contentWindow?.postMessage(
                        JSON.stringify({event: 'listening'}),
                        '*',
                      );
                    }}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="pointer-events-none absolute inset-x-0 -top-[84px] h-[calc(100%+168px)] w-full border-0"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/55 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/45 to-transparent"
                  />

                  <button
                    type="button"
                    onClick={toggleTrailerPlay}
                    aria-label={isTrailerPaused ? controlLabels.play : controlLabels.pause}
                    className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer focus-visible:outline-none"
                  >
                    <AnimatePresence>
                      {isTrailerPaused && (
                        <motion.span
                          initial={{opacity: 0, scale: 0.85}}
                          animate={{opacity: 1, scale: 1}}
                          exit={{opacity: 0, scale: 0.9}}
                          transition={{duration: 0.2}}
                          className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-black/75 text-white shadow-[0_0_30px_rgba(0,0,0,0.75)] backdrop-blur-md"
                        >
                          <Play className="h-6 w-6 fill-current translate-x-0.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>

                  <div className="absolute bottom-3 left-3.5 sm:bottom-3.5 sm:left-4 z-20 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTrailerPlay();
                      }}
                      aria-label={isTrailerPaused ? controlLabels.play : controlLabels.pause}
                      className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white/90 backdrop-blur-md transition-all duration-200 hover:border-white/50 hover:bg-black/90 hover:text-white active:scale-90 cursor-pointer"
                    >
                      {isTrailerPaused ? (
                        <Play className="h-4 w-4 fill-current translate-x-0.5" />
                      ) : (
                        <Pause className="h-4 w-4 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTrailerMute();
                      }}
                      aria-label={isTrailerMuted ? controlLabels.unmute : controlLabels.mute}
                      className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white/90 backdrop-blur-md transition-all duration-200 hover:border-white/50 hover:bg-black/90 hover:text-white active:scale-90 cursor-pointer"
                    >
                      {isTrailerMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              ) : !heroImage ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#161618] to-[#0b0b0c] p-6 text-center">
                  <Film className="h-9 w-9 text-white/60" />
                  {!isLoadingContent && (
                    <span className="font-display text-base font-bold text-white">{title}</span>
                  )}
                </div>
              ) : (
                <motion.img
                  key={`${item.id}-${heroImage}`}
                  src={heroImage}
                  srcSet={heroSrcSet}
                  sizes={heroSrcSet ? '(max-width: 680px) 100vw, 680px' : undefined}
                  alt={title}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageIdx((prev) => prev + 1)}
                  initial={{scale: 1.07, opacity: 0.85}}
                  animate={{scale: 1.01, opacity: 1}}
                  transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
                  className="h-full w-full object-cover object-[50%_26%]"
                />
              )}

              {!showTrailer && (
                <>
                  {/* Deep obsidian fade melting poster/backdrop seamlessly into the content zone */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/45 via-45% to-black/20"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_18%_96%,rgba(11,11,12,0.92)_0%,rgba(11,11,12,0.45)_50%,transparent_80%)]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_94%_8%,rgba(0,0,0,0.65)_0%,transparent_26%)]"
                  />
                </>
              )}
            </div>

            {/* Overlapping content zone; starts directly in CardResize skeleton on Frame 0 until logo artwork is ready */}
            <div
              className={`relative z-20 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-9 sm:pb-9 ${
                showTrailer ? 'pt-4 sm:pt-5' : '-mt-20 sm:-mt-28'
              }`}
            >
              <CardResizeShell>
                <AnimatePresence mode="wait">
                  {isLoadingContent ? (
                    <motion.div
                      key={`modal-loading-${item.id}`}
                      variants={CARD_RESIZE_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      aria-busy="true"
                    >
                      <h2 id="title-preview-heading" className="sr-only">
                        {item.title}
                      </h2>

                      <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-white/75 tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                        Top {item.rank} Kalifix
                      </p>

                      <div className="t-card-skeleton mt-2.5 h-16 sm:h-[88px] w-56 sm:w-80 rounded-2xl border border-white/10" />

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="t-card-skeleton h-6 w-14 rounded-md border border-white/10" />
                        <span className="t-card-skeleton h-6 w-12 rounded-md border border-white/15" />
                        <span className="t-card-skeleton h-6 w-20 rounded-md border border-white/10" />
                        <span className="t-card-skeleton h-6 w-24 rounded-md border border-white/10" />
                      </div>

                      <div className="mt-4 space-y-2 max-w-xl">
                        <div className="t-card-skeleton h-4 w-full rounded-md" />
                        <div className="t-card-skeleton h-4 w-11/12 rounded-md" />
                        <div className="t-card-skeleton h-4 w-3/4 rounded-md" />
                      </div>

                      <div className="mt-3 t-card-skeleton h-3.5 w-60 rounded-md" />

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <div className="t-card-skeleton h-12 w-full sm:w-44 rounded-full border border-white/15" />
                        <div className="t-card-skeleton h-12 w-full sm:w-36 rounded-full border border-white/10" />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`modal-ready-${item.id}`}
                      variants={CARD_RESIZE_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                    >
                      <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-white/75 tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                        Top {item.rank} Kalifix
                      </p>

                      <h2 id="title-preview-heading" className="sr-only">
                        {title}
                      </h2>

                      {logoUrl && (
                        <div className="mt-2">
                          <img
                            src={logoUrl}
                            alt={title}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setLogoError(true)}
                            className="max-h-[78px] sm:max-h-[104px] max-w-[290px] sm:max-w-[390px] w-auto object-contain object-left select-none drop-shadow-[0_6px_26px_rgba(0,0,0,0.95)] drop-shadow-[0_0_24px_rgba(255,255,255,0.12)]"
                          />
                        </div>
                      )}

                      {(year || rating || duration || (typeof voteAverage === 'number' && voteAverage > 0) || genreTags.length > 0) && (
                        <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-medium text-white/80 tabular-nums">
                          {[
                            year,
                            rating,
                            duration,
                            typeof voteAverage === 'number' && voteAverage > 0
                              ? voteAverage.toFixed(1)
                              : '',
                            ...genreTags,
                          ]
                            .filter(Boolean)
                            .map((part, idx) => {
                              const isVote =
                                typeof voteAverage === 'number' &&
                                voteAverage > 0 &&
                                part === voteAverage.toFixed(1);
                              const isRating = part === rating && Boolean(rating);
                              return (
                                <span
                                  key={`${part}-${idx}`}
                                  className="inline-flex items-center gap-1.5"
                                >
                                  {idx > 0 && (
                                    <span aria-hidden="true" className="text-white/35">
                                      ·
                                    </span>
                                  )}
                                  {isVote && (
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

                      <p className="mt-4 max-w-xl text-sm sm:text-[15px] leading-relaxed text-white/80">
                        {synopsis}
                      </p>

                      {cast.length > 0 && (
                        <p className="mt-2.5 text-xs text-white/55">
                          <span className="font-medium text-white/75">{castLabel}:</span> {cast.join(', ')}
                        </p>
                      )}

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            window.setTimeout(() => onWatch(), 180);
                          }}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold tracking-wide text-black shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-[1.03] hover:bg-white/90 active:scale-[0.98] cursor-pointer"
                        >
                          <span>{watchCta}</span>
                          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                        </button>

                        {trailerKey && (
                          <button
                            type="button"
                            onClick={() => {
                              if (onWatchTrailer) {
                                onClose();
                                window.setTimeout(() => onWatchTrailer(), 180);
                                return;
                              }
                              setShowTrailer((prev) => {
                                const next = !prev;
                                if (next) {
                                  setIsTrailerPaused(false);
                                  setIsTrailerMuted(false);
                                }
                                return next;
                              });
                            }}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-6 py-3.5 text-sm font-semibold tracking-wide text-white/95 transition-all duration-200 hover:border-white/45 hover:bg-white/[0.15] hover:text-white active:scale-[0.98] cursor-pointer"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>{showTrailer ? closeTrailerCta : trailerCta}</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardResizeShell>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
