import {
  ArrowLeft,
  CheckCircle2,
  Film,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {Language, Translations, TrendingItem} from '../i18n';
import {fetchTmdbDetails, type TmdbDetailsPayload} from '../lib/tmdbClient';
import {
  COMPLETION_THRESHOLD_PERCENT,
  formatRemainingTime,
  inferDurationSeconds,
  type WatchHistoryEntry,
  type WatchProgressUpdate,
} from '../lib/watchHistory';
import {KinooWordmark} from './KinooWordmark';
import {TmdbImage} from './TmdbImage';

interface CinemaPlayerModalProps {
  item: TrendingItem | null;
  language: Language;
  copy: Translations['catalog']['player'];
  closeAria: string;
  watchEntry?: WatchHistoryEntry;
  onUpdateProgress?: (item: TrendingItem, update: WatchProgressUpdate) => void;
  onClose: () => void;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

export function CinemaPlayerModal({
  item,
  language,
  copy,
  closeAria,
  watchEntry,
  onUpdateProgress,
  onClose,
}: CinemaPlayerModalProps) {
  const [details, setDetails] = useState<TmdbDetailsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const initialDurationSec = watchEntry?.durationSec || (item ? inferDurationSeconds(item) : 5400);
  const initialTimeSec =
    watchEntry && !watchEntry.completed && watchEntry.progress > 0
      ? Math.min(initialDurationSec, watchEntry.currentTimeSec)
      : 0;

  const [durationSec, setDurationSec] = useState<number>(initialDurationSec);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(initialTimeSec);
  const [completed, setCompleted] = useState<boolean>(Boolean(watchEntry?.completed));

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const currentTimeRef = useRef<number>(initialTimeSec);
  const durationRef = useRef<number>(initialDurationSec);
  const completedRef = useRef<boolean>(Boolean(watchEntry?.completed));

  currentTimeRef.current = currentTimeSec;
  durationRef.current = durationSec;
  completedRef.current = completed;

  const persistSnapshot = useCallback(
    (override?: Partial<WatchProgressUpdate>) => {
      if (!item || !onUpdateProgress) return;
      onUpdateProgress(item, {
        currentTimeSec: override?.currentTimeSec ?? currentTimeRef.current,
        durationSec: override?.durationSec ?? durationRef.current,
        completed: override?.completed ?? completedRef.current,
        restart: override?.restart,
        seasonNumber: watchEntry?.seasonNumber,
        episodeNumber: watchEntry?.episodeNumber,
      });
    },
    [item, onUpdateProgress, watchEntry?.seasonNumber, watchEntry?.episodeNumber],
  );

  const handleClosePlayer = useCallback(() => {
    persistSnapshot();
    onClose();
  }, [persistSnapshot, onClose]);

  useEffect(() => {
    setDetails(null);
    setIsPaused(false);
    setIsMuted(false);
    setLogoError(false);

    if (!item) return;

    const nextDuration = watchEntry?.durationSec || inferDurationSeconds(item);
    const nextTime =
      watchEntry && !watchEntry.completed && watchEntry.progress > 0
        ? Math.min(nextDuration, watchEntry.currentTimeSec)
        : Math.max(30, Math.round(nextDuration * 0.03));
    setDurationSec(nextDuration);
    setCurrentTimeSec(nextTime);
    setCompleted(Boolean(watchEntry?.completed));

    if (!item.tmdbId || !item.mediaType) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setIsLoading(true);

    fetchTmdbDetails(item.mediaType, item.tmdbId, language, controller.signal)
      .then((data) => {
        if (cancelled) return;
        if (data && data.configured !== false) {
          setDetails(data);
          if (typeof data.runtimeMinutes === 'number' && data.runtimeMinutes > 0) {
            const realDuration = Math.round(data.runtimeMinutes * 60);
            setDurationSec(realDuration);
            setCurrentTimeSec((prev) => Math.min(realDuration, prev));
          }
        }
      })
      .catch(() => {
        // Fallback smoothly to summary item fields
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [item?.id, item?.tmdbId, item?.mediaType, language]);

  // Real playback progression ticker & periodic persistence
  useEffect(() => {
    if (!item || isPaused || completed) return;

    let ticksSinceSync = 0;
    const timer = window.setInterval(() => {
      setCurrentTimeSec((prev) => {
        const dur = Math.max(60, durationRef.current);
        const next = Math.min(dur, prev + 1);
        const pct = Math.round((next / dur) * 100);
        const reachedCompletion = pct >= COMPLETION_THRESHOLD_PERCENT;
        if (reachedCompletion) {
          setCompleted(true);
          setIsPaused(true);
          onUpdateProgress?.(item, {
            currentTimeSec: dur,
            durationSec: dur,
            completed: true,
            seasonNumber: watchEntry?.seasonNumber,
            episodeNumber: watchEntry?.episodeNumber,
          });
          return dur;
        }
        ticksSinceSync += 1;
        if (ticksSinceSync >= 5) {
          ticksSinceSync = 0;
          onUpdateProgress?.(item, {
            currentTimeSec: next,
            durationSec: dur,
            completed: false,
            seasonNumber: watchEntry?.seasonNumber,
            episodeNumber: watchEntry?.episodeNumber,
          });
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    item,
    isPaused,
    completed,
    onUpdateProgress,
    watchEntry?.seasonNumber,
    watchEntry?.episodeNumber,
  ]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClosePlayer();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, handleClosePlayer]);

  useEffect(() => {
    if (!item) return;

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
            if (parsed.info.playerState === 1) setIsPaused(false);
            else if (parsed.info.playerState === 2 || parsed.info.playerState === 0) {
              setIsPaused(true);
            }
          }
          if (typeof parsed.info.muted === 'boolean') {
            setIsMuted(parsed.info.muted);
          }
        }
      } catch {
        // Ignore non-JSON player messages
      }
    };

    window.addEventListener('message', handlePlayerMessage);
    return () => window.removeEventListener('message', handlePlayerMessage);
  }, [item]);

  const sendCommand = (func: 'playVideo' | 'pauseVideo' | 'mute' | 'unMute') => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({event: 'command', func, args: []}),
      '*',
    );
  };

  const togglePlay = () => {
    if (isPaused) {
      if (completed) {
        setCompleted(false);
        const startSec = Math.max(15, Math.round(durationSec * 0.02));
        setCurrentTimeSec(startSec);
        persistSnapshot({currentTimeSec: startSec, completed: false, restart: true});
      }
      sendCommand('playVideo');
      setIsPaused(false);
    } else {
      sendCommand('pauseVideo');
      setIsPaused(true);
      persistSnapshot();
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      sendCommand('unMute');
      setIsMuted(false);
    } else {
      sendCommand('mute');
      setIsMuted(true);
    }
  };

  const handleSeek = (nextSeconds: number) => {
    const bounded = Math.max(0, Math.min(durationSec, Math.round(nextSeconds)));
    const pct = Math.round((bounded / Math.max(60, durationSec)) * 100);
    const isNowCompleted = pct >= COMPLETION_THRESHOLD_PERCENT;
    setCurrentTimeSec(isNowCompleted ? durationSec : bounded);
    setCompleted(isNowCompleted);
    persistSnapshot({
      currentTimeSec: isNowCompleted ? durationSec : bounded,
      durationSec,
      completed: isNowCompleted,
    });
  };

  const handleMarkCompleted = () => {
    setCompleted(true);
    setCurrentTimeSec(durationSec);
    setIsPaused(true);
    sendCommand('pauseVideo');
    persistSnapshot({currentTimeSec: durationSec, durationSec, completed: true});
  };

  const handleRestart = () => {
    const startSec = Math.max(15, Math.round(durationSec * 0.02));
    setCompleted(false);
    setCurrentTimeSec(startSec);
    setIsPaused(false);
    sendCommand('playVideo');
    persistSnapshot({currentTimeSec: startSec, durationSec, completed: false, restart: true});
  };

  const title = details?.title ?? item?.title ?? '';
  const year = details?.year ?? item?.year ?? '';
  const rating = details?.rating ?? item?.rating ?? '';
  const duration = details?.duration ?? item?.duration ?? '';
  const genre = details?.genre ?? item?.genre ?? '';
  const synopsis = details?.synopsis ?? item?.synopsis ?? '';
  const voteAverage = details?.voteAverage ?? item?.voteAverage;
  const trailerKey = details?.trailerKey;
  const heroImage =
    details?.backdrop ??
    item?.backdrop ??
    details?.posterOriginal ??
    details?.poster ??
    item?.poster ??
    '';
  const logoUrl = !logoError
    ? (details?.titleLogo ?? item?.titleLogoHigh ?? item?.titleLogo ?? '')
    : '';

  const originParam =
    typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const trailerSrc = trailerKey
    ? `https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&controls=0&rel=0&iv_load_policy=3&modestbranding=1&playsinline=1&disablekb=1&enablejsapi=1${originParam}`
    : '';

  const metadataParts = [
    year,
    rating,
    duration,
    typeof voteAverage === 'number' && voteAverage > 0 ? voteAverage.toFixed(1) : '',
    genre.split('·')[0]?.trim() ?? '',
  ].filter(Boolean);

  const progressPercent =
    durationSec > 0 ? Math.min(100, Math.round((currentTimeSec / durationSec) * 100)) : 0;

  const remainingText = item
    ? formatRemainingTime(
        {
          item,
          progress: progressPercent,
          currentTimeSec,
          durationSec,
          completed,
          startedAt: watchEntry?.startedAt ?? Date.now(),
          updatedAt: Date.now(),
        },
        language,
      )
    : '';

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-black text-white"
        >
          {/* Fullscreen cinema stage */}
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-black">
            {trailerKey ? (
              <>
                <iframe
                  ref={iframeRef}
                  src={trailerSrc}
                  title={title}
                  onLoad={() => {
                    iframeRef.current?.contentWindow?.postMessage(
                      JSON.stringify({event: 'listening'}),
                      '*',
                    );
                  }}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="pointer-events-none aspect-video w-full sm:aspect-auto sm:absolute sm:inset-x-0 sm:-top-[90px] sm:h-[calc(100%+180px)] border-0"
                />
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPaused ? copy.play : copy.pause}
                  className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer focus-visible:outline-none"
                >
                  <AnimatePresence>
                    {isPaused && (
                      <motion.span
                        initial={{opacity: 0, scale: 0.85}}
                        animate={{opacity: 1, scale: 1}}
                        exit={{opacity: 0, scale: 0.9}}
                        transition={{duration: 0.2}}
                        className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-black/75 text-white shadow-[0_0_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
                      >
                        <Play className="h-8 w-8 fill-current translate-x-0.5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </>
            ) : (
              <TmdbImage
                priority
                src={heroImage}
                fallbackSrcs={[details?.backdropCard, item?.backdropCard, details?.poster, item?.poster]}
                category={details?.backdrop || item?.backdrop ? 'backdrop' : 'poster'}
                includeOriginalInSrcSet
                sizes="100vw"
                alt={title}
                wrapperClassName="relative h-full w-full overflow-hidden"
                className="h-full w-full object-cover object-center opacity-90"
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#161618] to-black">
                    <Film className="h-14 w-14 text-white/60" />
                  </div>
                }
              />
            )}

            {/* Contrast scrims */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-72 bg-gradient-to-t from-black via-black/80 to-transparent"
            />
          </div>

          {/* Top bar */}
          <div className="relative z-20 flex items-center justify-between gap-3 px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3 sm:px-10 sm:py-7">
            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label={closeAria}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-black/65 px-4 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/50 hover:bg-black/85 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
              <span>{copy.backToCatalog}</span>
            </button>

            <KinooWordmark className="h-5 w-auto opacity-85 sm:h-7" />
          </div>

          {/* Bottom title, playback timeline & controls */}
          <div className="relative z-20 flex flex-col gap-4 sm:gap-5 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-10 sm:pb-9">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/75">
                  {trailerKey || isLoading ? copy.nowPlaying : copy.trailerFallbackNotice}
                </p>

                <h2 className="sr-only">{title}</h2>
                {logoUrl ? (
                  <div className="mt-2.5">
                    <img
                      src={logoUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="max-h-20 sm:max-h-24 max-w-[300px] sm:max-w-[380px] w-auto object-contain object-left drop-shadow-[0_6px_26px_rgba(0,0,0,0.95)]"
                    />
                  </div>
                ) : isLoading ? (
                  <div className="t-card-skeleton mt-2.5 h-16 sm:h-20 w-56 sm:w-72 rounded-xl border border-white/10" />
                ) : null}

                {metadataParts.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-white/80 tabular-nums">
                    {metadataParts.map((part, idx) => {
                      const isVote =
                        typeof voteAverage === 'number' &&
                        voteAverage > 0 &&
                        part === voteAverage.toFixed(1);
                      return (
                        <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-white/35">
                              ·
                            </span>
                          )}
                          {isVote && <Star className="h-3.5 w-3.5 fill-white text-white" />}
                          <span className={part === rating ? 'font-semibold text-white' : ''}>
                            {part}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {synopsis && (
                  <p className="mt-2.5 line-clamp-2 max-w-xl text-sm text-white/75 leading-relaxed">
                    {synopsis}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start md:self-end shrink-0">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPaused ? copy.play : copy.pause}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-5 text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/55 hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer whitespace-nowrap"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 fill-current" />
                  ) : (
                    <Pause className="h-4 w-4 fill-current" />
                  )}
                  <span>{isPaused ? copy.play : copy.pause}</span>
                </button>

                {completed ? (
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/55 hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{copy.restart}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleMarkCompleted}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/55 hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-4 w-4 text-white/85" />
                    <span>{copy.markCompleted}</span>
                  </button>
                )}

                {trailerKey && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? copy.unmute : copy.mute}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-white/55 hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Scrubbing Timeline & Real Remaining Time */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-xs font-medium text-white/75 tabular-nums">
                <span>
                  {formatClock(currentTimeSec)} / {formatClock(durationSec)}
                </span>
                <span>{completed ? copy.completedStatus : remainingText}</span>
              </div>
              <div className="flex items-center py-2">
                <input
                  type="range"
                  min={0}
                  max={durationSec}
                  value={currentTimeSec}
                  aria-label={copy.seekAria}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/25 accent-[#E50914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
