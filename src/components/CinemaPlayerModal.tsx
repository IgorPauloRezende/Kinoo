import {ArrowLeft, Film, Pause, Play, Star, Volume2, VolumeX} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import type {Language, Translations, TrendingItem} from '../i18n';
import {fetchTmdbDetails, type TmdbDetailsPayload} from '../lib/tmdbClient';
import {KinooWordmark} from './KinooWordmark';

interface CinemaPlayerModalProps {
  item: TrendingItem | null;
  language: Language;
  copy: Translations['catalog']['player'];
  closeAria: string;
  onClose: () => void;
}

export function CinemaPlayerModal({
  item,
  language,
  copy,
  closeAria,
  onClose,
}: CinemaPlayerModalProps) {
  const [details, setDetails] = useState<TmdbDetailsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [backdropError, setBackdropError] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setDetails(null);
    setIsPaused(false);
    setIsMuted(false);
    setLogoError(false);
    setBackdropError(false);

    if (!item?.tmdbId || !item.mediaType) {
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

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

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
      sendCommand('playVideo');
      setIsPaused(false);
    } else {
      sendCommand('pauseVideo');
      setIsPaused(true);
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

  const title = details?.title ?? item?.title ?? '';
  const year = details?.year ?? item?.year ?? '';
  const rating = details?.rating ?? item?.rating ?? '';
  const duration = details?.duration ?? item?.duration ?? '';
  const genre = details?.genre ?? item?.genre ?? '';
  const synopsis = details?.synopsis ?? item?.synopsis ?? '';
  const voteAverage = details?.voteAverage ?? item?.voteAverage;
  const trailerKey = details?.trailerKey;
  const heroImage = details?.backdrop ?? item?.backdrop ?? details?.poster ?? item?.poster ?? '';
  const logoUrl = !logoError ? (details?.titleLogo ?? item?.titleLogo ?? '') : '';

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
          <div className="absolute inset-0 overflow-hidden bg-black">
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
                  className="pointer-events-none absolute inset-x-0 -top-[90px] h-[calc(100%+180px)] w-full border-0"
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
                        className="flex h-20 w-20 items-center justify-center rounded-full border border-[#E50914]/75 bg-black/75 text-white shadow-[0_0_40px_rgba(229,9,20,0.45)] backdrop-blur-md"
                      >
                        <Play className="h-8 w-8 fill-current translate-x-0.5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </>
            ) : !backdropError && heroImage ? (
              <motion.img
                key={heroImage}
                src={heroImage}
                alt={title}
                referrerPolicy="no-referrer"
                onError={() => setBackdropError(true)}
                initial={{scale: 1.06, opacity: 0.7}}
                animate={{scale: 1, opacity: 0.9}}
                transition={{duration: 0.9, ease: [0.16, 1, 0.3, 1]}}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#1e0205] to-black">
                <Film className="h-14 w-14 text-[#E50914]/80" />
              </div>
            )}

            {/* Contrast scrims */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-64 bg-gradient-to-t from-black via-black/75 to-transparent"
            />
          </div>

          {/* Top bar */}
          <div className="relative z-20 flex items-center justify-between gap-4 px-5 py-5 sm:px-10 sm:py-7">
            <button
              type="button"
              onClick={onClose}
              aria-label={closeAria}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-[#E50914] hover:bg-black/85 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
              <span>{copy.backToCatalog}</span>
            </button>

            <KinooWordmark className="h-6 w-auto opacity-85 sm:h-7" />
          </div>

          {/* Bottom title & controls */}
          <div className="relative z-20 flex flex-col gap-5 px-5 pb-8 sm:px-10 sm:pb-10 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#ff4d55]">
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
                        {isVote && <Star className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]" />}
                        <span className={part === rating ? 'font-semibold text-[#ff6b72]' : ''}>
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

            {trailerKey && (
              <div className="flex items-center gap-3 self-start md:self-end shrink-0">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPaused ? copy.play : copy.pause}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-5 text-sm font-semibold text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-[#E50914] hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer whitespace-nowrap"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 fill-current" />
                  ) : (
                    <Pause className="h-4 w-4 fill-current" />
                  )}
                  <span>{isPaused ? copy.play : copy.pause}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? copy.unmute : copy.mute}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-[#E50914] hover:bg-black/95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
