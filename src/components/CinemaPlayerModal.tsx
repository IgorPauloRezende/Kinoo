import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  SkipForward,
  SlidersHorizontal,
  Subtitles,
  Tv,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {Language, Translations, TrendingItem} from '../i18n';
import {
  fetchTmdbDetails,
  fetchTmdbSeason,
  type TmdbCastProfile,
  type TmdbDetailsPayload,
  type TmdbEpisodeItem,
  type TmdbPersonRef,
} from '../lib/tmdbClient';
import {
  COMPLETION_THRESHOLD_PERCENT,
  inferDurationSeconds,
  type WatchHistoryEntry,
  type WatchProgressUpdate,
} from '../lib/watchHistory';
import {InSceneXRayDrawer, type InSceneXRayDrawerHandle} from './InSceneXRayDrawer';
import {TmdbImage} from './TmdbImage';

export type CinemaPlayerMode = 'watch' | 'trailer';

interface CinemaPlayerModalProps {
  item: TrendingItem | null;
  playbackMode?: CinemaPlayerMode;
  playSessionId?: number;
  isPip?: boolean;
  onPipChange?: (nextPip: boolean) => void;
  language: Language;
  copy: Translations['catalog']['player'];
  closeAria: string;
  watchEntry?: WatchHistoryEntry;
  onUpdateProgress?: (item: TrendingItem, update: WatchProgressUpdate) => void;
  onSelectTitle?: (item: TrendingItem) => void;
  onOpenPersonSearch?: (person: TmdbPersonRef) => void;
  onClose: () => void;
}

type SettingsView = 'main' | 'subtitles' | 'audio' | 'speed' | 'quality';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

const SUBTITLE_OPTIONS: ReadonlyArray<{id: string; label: string}> = [
  {id: 'off', label: ''},
  {id: 'pt-BR', label: 'Português (BR)'},
  {id: 'en', label: 'English'},
  {id: 'es', label: 'Español'},
];

const AUDIO_OPTIONS: ReadonlyArray<{id: string; label: string}> = [
  {id: 'pt-BR', label: 'Português (BR)'},
  {id: 'en', label: 'English'},
  {id: 'es', label: 'Español'},
];

const QUALITY_OPTIONS: ReadonlyArray<{id: string; yt: string; label: string}> = [
  {id: 'auto', yt: 'default', label: ''},
  {id: '1080p', yt: 'hd1080', label: '1080p Full HD'},
  {id: '720p', yt: 'hd720', label: '720p HD'},
  {id: '480p', yt: 'large', label: '480p'},
];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

function Rewind10Icon({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 5.5a8.5 8.5 0 1 1-7.45 4.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M6.2 4.3v5.1h5.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="14"
        y="17.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        10
      </text>
    </svg>
  );
}

function Forward10Icon({className = 'h-7 w-7'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 5.5a8.5 8.5 0 1 0 7.45 4.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M21.8 4.3v5.1h-5.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="14"
        y="17.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        10
      </text>
    </svg>
  );
}

export function CinemaPlayerModal({
  item,
  playbackMode = 'watch',
  playSessionId = 0,
  isPip: isPipProp,
  onPipChange,
  language,
  copy,
  closeAria,
  watchEntry,
  onUpdateProgress,
  onSelectTitle,
  onOpenPersonSearch,
  onClose,
}: CinemaPlayerModalProps) {
  const isTrailerMode = playbackMode === 'trailer';
  const [details, setDetails] = useState<TmdbDetailsPayload | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState<number>(85);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [subtitlesOn, setSubtitlesOn] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState<string>('off');
  const [audioLang, setAudioLang] = useState<string>(
    language === 'pt' ? 'pt-BR' : language === 'es' ? 'es' : 'en',
  );
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [videoQuality, setVideoQuality] = useState<string>('auto');
  const [internalPip, setInternalPip] = useState(false);
  const isPip = isPipProp ?? internalPip;
  const setPipState = useCallback(
    (next: boolean) => {
      setInternalPip(next);
      onPipChange?.(next);
    },
    [onPipChange],
  );
  const [pipPos, setPipPos] = useState<{x: number; y: number} | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView>('main');
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const [castDrawerOpen, setCastDrawerOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [ytFallbackHost, setYtFallbackHost] = useState(false);
  const [ytIsPlaying, setYtIsPlaying] = useState(false);
  const [ytReadyToShow, setYtReadyToShow] = useState(false);

  const [activeSeason, setActiveSeason] = useState<number>(watchEntry?.seasonNumber ?? 1);
  const [activeEpisode, setActiveEpisode] = useState<number>(watchEntry?.episodeNumber ?? 1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<TmdbEpisodeItem[]>([]);

  const initialDurationSec = isTrailerMode
    ? 150
    : watchEntry?.durationSec || (item ? inferDurationSeconds(item) : 7200);
  const initialTimeSec =
    !isTrailerMode && watchEntry && !watchEntry.completed && watchEntry.progress > 0
      ? Math.min(initialDurationSec, watchEntry.currentTimeSec)
      : 0;

  const [durationSec, setDurationSec] = useState<number>(initialDurationSec);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(initialTimeSec);
  const [completed, setCompleted] = useState<boolean>(
    !isTrailerMode && Boolean(watchEntry?.completed),
  );

  // Scrubber hover preview state
  const [hoverTimeSec, setHoverTimeSec] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const volumeRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{x: number; y: number} | null>(null);
  const lastInputTouchRef = useRef<boolean>(false);
  const lastStageTouchTapRef = useRef<number>(0);
  const pipDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
    width: number;
    height: number;
  } | null>(null);
  const listeningPingRef = useRef<number[]>([]);
  const infoReceivedRef = useRef<boolean>(false);
  const xrayHandleRef = useRef<InSceneXRayDrawerHandle | null>(null);

  const currentTimeRef = useRef<number>(initialTimeSec);
  const durationRef = useRef<number>(initialDurationSec);
  const completedRef = useRef<boolean>(completed);
  const activeSeasonRef = useRef<number>(activeSeason);
  const activeEpisodeRef = useRef<number>(activeEpisode);
  const ytIsPlayingRef = useRef<boolean>(ytIsPlaying);
  const isPausedRef = useRef<boolean>(isPaused);
  const subtitlesOnRef = useRef<boolean>(subtitlesOn);

  currentTimeRef.current = currentTimeSec;
  durationRef.current = durationSec;
  completedRef.current = completed;
  activeSeasonRef.current = activeSeason;
  activeEpisodeRef.current = activeEpisode;
  ytIsPlayingRef.current = ytIsPlaying;
  isPausedRef.current = isPaused;
  subtitlesOnRef.current = subtitlesOn;

  const persistSnapshot = useCallback(
    (override?: Partial<WatchProgressUpdate>) => {
      if (!item || !onUpdateProgress || isTrailerMode) return;
      onUpdateProgress(item, {
        currentTimeSec: override?.currentTimeSec ?? currentTimeRef.current,
        durationSec: override?.durationSec ?? durationRef.current,
        completed: override?.completed ?? completedRef.current,
        restart: override?.restart,
        seasonNumber: override?.seasonNumber ?? (item.mediaType === 'tv' ? activeSeasonRef.current : undefined),
        episodeNumber: override?.episodeNumber ?? (item.mediaType === 'tv' ? activeEpisodeRef.current : undefined),
      });
    },
    [item, onUpdateProgress, isTrailerMode],
  );

  const handleClosePlayer = useCallback(() => {
    persistSnapshot();
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setPipState(false);
    setPipPos(null);
    setSettingsOpen(false);
    setEpisodesOpen(false);
    setCastDrawerOpen(false);
    setYtIsPlaying(false);
    setYtReadyToShow(false);
    onClose();
  }, [persistSnapshot, setPipState, onClose]);

  const sendCommand = useCallback(
    (func: string, args: unknown[] = []) => {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({event: 'command', func, args}),
        '*',
      );
    },
    [],
  );

  const watchEntryRef = useRef(watchEntry);
  watchEntryRef.current = watchEntry;

  const prevSessionKeyRef = useRef<string | null>(
    item ? `${item.id}:${playbackMode}:${playSessionId}` : null,
  );

  // Sync state when opening a new item, restarting, switching episode, or toggling watch <-> trailer
  useEffect(() => {
    if (!item) {
      prevSessionKeyRef.current = null;
      return;
    }

    const sessionKey = `${item.id}:${playbackMode}:${playSessionId}`;
    if (prevSessionKeyRef.current !== sessionKey) {
      prevSessionKeyRef.current = sessionKey;
      const entry = watchEntryRef.current;
      const nextDur =
        playbackMode === 'trailer'
          ? 150
          : entry?.durationSec || inferDurationSeconds(item);
      const nextTime =
        playbackMode === 'watch' &&
        entry &&
        !entry.completed &&
        entry.progress > 0
          ? Math.min(nextDur, entry.currentTimeSec)
          : 0;

      setDurationSec(nextDur);
      setCurrentTimeSec(nextTime);
      setCompleted(playbackMode === 'watch' && Boolean(entry?.completed));
      setActiveSeason(entry?.seasonNumber ?? 1);
      setActiveEpisode(entry?.episodeNumber ?? 1);
      setIsPaused(false);
      setIsMuted(false);
      setVolume(85);
      setPlaybackSpeed(1);
      setVideoQuality('auto');
      setSubtitlesOn(false);
      setSubtitleLang('off');
      setPipState(false);
      setPipPos(null);
      setSettingsOpen(false);
      setSettingsView('main');
      setEpisodesOpen(false);
      setCastDrawerOpen(false);
      setYtFallbackHost(false);
      setYtIsPlaying(false);
      setYtReadyToShow(false);
      setDetails(null);
      setSeasonEpisodes([]);
      infoReceivedRef.current = false;
    }

    if (!item.tmdbId || !item.mediaType) return;

    let cancelled = false;
    const controller = new AbortController();

    fetchTmdbDetails(item.mediaType, item.tmdbId, language, controller.signal)
      .then((data) => {
        if (cancelled) return;
        if (data && data.configured !== false) {
          setDetails(data);
          if (
            playbackMode !== 'trailer' &&
            typeof data.runtimeMinutes === 'number' &&
            data.runtimeMinutes > 0
          ) {
            setDurationSec(Math.round(data.runtimeMinutes * 60));
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [item, playbackMode, playSessionId, language, setPipState]);

  // Load season episodes for series when watching
  useEffect(() => {
    if (!item || item.mediaType !== 'tv' || !item.tmdbId || isTrailerMode) {
      setSeasonEpisodes([]);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    fetchTmdbSeason(item.tmdbId, activeSeason, language, controller.signal)
      .then((payload) => {
        if (cancelled) return;
        const eps = payload?.episodes ?? [];
        setSeasonEpisodes(eps);
        const currentEp = eps.find((ep) => ep.episodeNumber === activeEpisode);
        if (currentEp?.runtime && currentEp.runtime > 0) {
          setDurationSec(Math.round(currentEp.runtime * 60));
        }
      })
      .catch(() => {
        if (!cancelled) setSeasonEpisodes([]);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [item, activeSeason, activeEpisode, language, isTrailerMode]);

  // Keep fullscreen state synchronized with browser
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Clamp draggable PiP position within viewport on resize/orientation change
  useEffect(() => {
    if (!isPip || !pipPos || typeof window === 'undefined') return;
    const onResize = () => {
      const el = containerRef.current;
      const w = el?.offsetWidth || 320;
      const h = el?.offsetHeight || 180;
      setPipPos((prev) =>
        prev
          ? {
              x: Math.max(12, Math.min(window.innerWidth - w - 12, prev.x)),
              y: Math.max(12, Math.min(window.innerHeight - h - 12, prev.y)),
            }
          : null,
      );
    };
    window.addEventListener('resize', onResize, {passive: true});
    return () => window.removeEventListener('resize', onResize);
  }, [isPip, pipPos]);

  // Playback progression ticker (fallback / watch mode tracking)
  useEffect(() => {
    if (!item || isPaused || completed) return;

    let ticksSinceSync = 0;
    const intervalMs = Math.max(250, Math.round(1000 / playbackSpeed));

    const timer = window.setInterval(() => {
      if (isTrailerMode && infoReceivedRef.current) {
        // Request live position when watching real YouTube trailer
        sendCommand('getCurrentTime');
        sendCommand('getDuration');
      }

      setCurrentTimeSec((prev) => {
        const dur = Math.max(15, durationRef.current);
        const next = Math.min(dur, prev + 1);
        const pct = Math.round((next / dur) * 100);
        const reachedCompletion = !isTrailerMode && pct >= COMPLETION_THRESHOLD_PERCENT;

        if (reachedCompletion) {
          setCompleted(true);
          setIsPaused(true);
          if (onUpdateProgress) {
            onUpdateProgress(item, {
              currentTimeSec: dur,
              durationSec: dur,
              completed: true,
              seasonNumber: item.mediaType === 'tv' ? activeSeasonRef.current : undefined,
              episodeNumber: item.mediaType === 'tv' ? activeEpisodeRef.current : undefined,
            });
          }
          return dur;
        }

        if (!isTrailerMode) {
          ticksSinceSync += 1;
          if (ticksSinceSync >= 5) {
            ticksSinceSync = 0;
            onUpdateProgress?.(item, {
              currentTimeSec: next,
              durationSec: dur,
              completed: false,
              seasonNumber: item.mediaType === 'tv' ? activeSeasonRef.current : undefined,
              episodeNumber: item.mediaType === 'tv' ? activeEpisodeRef.current : undefined,
            });
          }
        }

        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [item, isPaused, completed, playbackSpeed, isTrailerMode, onUpdateProgress, sendCommand]);

  // Auto-hide all HUD & cursor after 2.4s of cursor inactivity
  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setControlsVisible(true);
    if (!settingsOpen && !episodesOpen && !castDrawerOpen && !volumeOpen && !isScrubbing) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2400);
    }
  }, [settingsOpen, episodesOpen, castDrawerOpen, volumeOpen, isScrubbing]);

  useEffect(() => {
    if (!item || isPip) return;
    const onMouseMove = (e: MouseEvent) => {
      const prev = lastPointerRef.current;
      if (prev && Math.abs(e.clientX - prev.x) < 2 && Math.abs(e.clientY - prev.y) < 2) {
        return;
      }
      lastPointerRef.current = {x: e.clientX, y: e.clientY};
      scheduleHideControls();
    };
    const onTouch = () => scheduleHideControls();
    window.addEventListener('mousemove', onMouseMove, {passive: true});
    window.addEventListener('touchstart', onTouch, {passive: true});
    scheduleHideControls();
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouch);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [item, isPip, scheduleHideControls]);

  // Outside click closes popovers
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
        setSettingsView('main');
      }
      if (volumeOpen && volumeRef.current && !volumeRef.current.contains(target)) {
        setVolumeOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside, {passive: true});
    return () => window.removeEventListener('mousedown', onOutside);
  }, [settingsOpen, volumeOpen]);

  const togglePlay = useCallback(() => {
    if (isPaused) {
      if (completed) {
        setCompleted(false);
        setCurrentTimeSec(0);
        sendCommand('seekTo', [0, true]);
        persistSnapshot({currentTimeSec: 0, completed: false, restart: true});
      }
      sendCommand('playVideo');
      setIsPaused(false);
    } else {
      sendCommand('pauseVideo');
      setYtIsPlaying(false);
      setIsPaused(true);
      persistSnapshot();
    }
    scheduleHideControls();
  }, [isPaused, completed, sendCommand, persistSnapshot, scheduleHideControls]);

  const toggleMute = useCallback(() => {
    if (isMuted || volume === 0) {
      const restored = volume === 0 ? 75 : volume;
      setVolume(restored);
      setIsMuted(false);
      sendCommand('unMute');
      sendCommand('setVolume', [restored]);
    } else {
      setIsMuted(true);
      sendCommand('mute');
    }
    scheduleHideControls();
  }, [isMuted, volume, sendCommand, scheduleHideControls]);

  const handleVolumeChange = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
      setVolume(clamped);
      if (clamped === 0) {
        setIsMuted(true);
        sendCommand('mute');
      } else {
        setIsMuted(false);
        sendCommand('unMute');
        sendCommand('setVolume', [clamped]);
      }
      scheduleHideControls();
    },
    [sendCommand, scheduleHideControls],
  );

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      const dur = Math.max(15, durationRef.current);
      const bounded = Math.max(0, Math.min(dur, Math.round(nextSeconds)));
      const pct = Math.round((bounded / dur) * 100);
      const isNowCompleted = !isTrailerMode && pct >= COMPLETION_THRESHOLD_PERCENT;

      setCurrentTimeSec(isNowCompleted ? dur : bounded);
      setCompleted(isNowCompleted);
      sendCommand('seekTo', [bounded, true]);

      if (!isTrailerMode) {
        persistSnapshot({
          currentTimeSec: isNowCompleted ? dur : bounded,
          durationSec: dur,
          completed: isNowCompleted,
        });
      }
      scheduleHideControls();
    },
    [isTrailerMode, sendCommand, persistSnapshot, scheduleHideControls],
  );

  const handleSkipTime = useCallback(
    (deltaSec: number) => {
      handleSeek(currentTimeRef.current + deltaSec);
    },
    [handleSeek],
  );

  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      const target = containerRef.current ?? document.documentElement;
      target.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleSubtitles = useCallback(() => {
    setSubtitlesOn((prev) => {
      const next = !prev;
      if (next) {
        const nextLang = subtitleLang === 'off' ? (language === 'pt' ? 'pt-BR' : language) : subtitleLang;
        setSubtitleLang(nextLang);
        sendCommand('loadModule', ['captions']);
      } else {
        sendCommand('unloadModule', ['captions']);
      }
      return next;
    });
    scheduleHideControls();
  }, [subtitleLang, language, sendCommand, scheduleHideControls]);

  const handleSelectSpeed = useCallback(
    (rate: number) => {
      setPlaybackSpeed(rate);
      sendCommand('setPlaybackRate', [rate]);
      scheduleHideControls();
    },
    [sendCommand, scheduleHideControls],
  );

  const handleSelectQuality = useCallback(
    (qualityId: string, ytQuality: string) => {
      setVideoQuality(qualityId);
      sendCommand('setPlaybackQuality', [ytQuality]);
      scheduleHideControls();
    },
    [sendCommand, scheduleHideControls],
  );

  const handleSwitchEpisode = useCallback(
    (seasonNumber: number, episodeNumber: number, runtimeMinutes?: number) => {
      if (!item) return;
      const nextDur =
        runtimeMinutes && runtimeMinutes > 0
          ? Math.round(runtimeMinutes * 60)
          : inferDurationSeconds(item);
      setActiveSeason(seasonNumber);
      setActiveEpisode(episodeNumber);
      setDurationSec(nextDur);
      setCurrentTimeSec(0);
      setCompleted(false);
      setIsPaused(false);
      setEpisodesOpen(false);
      sendCommand('seekTo', [0, true]);
      sendCommand('playVideo');
      persistSnapshot({
        seasonNumber,
        episodeNumber,
        currentTimeSec: 0,
        durationSec: nextDur,
        completed: false,
        restart: true,
      });
      scheduleHideControls();
    },
    [item, sendCommand, persistSnapshot, scheduleHideControls],
  );

  // Keyboard shortcuts (active only when fullscreen player owns focus, not minimized PiP)
  useEffect(() => {
    if (!item || isPip) return;
    const handleKey = (e: KeyboardEvent) => {
      const code = e.keyCode || e.which;
      const isBack =
        e.key === 'Escape' ||
        e.key === 'GoBack' ||
        e.key === 'BrowserBack' ||
        e.key === 'Back' ||
        e.key === 'Backspace' ||
        code === 10009 ||
        code === 461;

      if (isBack) {
        e.preventDefault();
        if (settingsOpen) {
          setSettingsOpen(false);
          setSettingsView('main');
        } else if (episodesOpen) {
          setEpisodesOpen(false);
        } else if (castDrawerOpen) {
          if (xrayHandleRef.current?.handleBack()) {
            return;
          }
          setCastDrawerOpen(false);
        } else {
          handleClosePlayer();
        }
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'MediaStop') {
        e.preventDefault();
        handleClosePlayer();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        toggleSubtitles();
      } else if (e.key === 'ArrowLeft' || e.key === 'MediaRewind') {
        e.preventDefault();
        handleSkipTime(-10);
      } else if (e.key === 'ArrowRight' || e.key === 'MediaFastForward') {
        e.preventDefault();
        handleSkipTime(10);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        scheduleHideControls();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    item,
    isPip,
    settingsOpen,
    episodesOpen,
    castDrawerOpen,
    handleClosePlayer,
    togglePlay,
    toggleMute,
    toggleFullscreen,
    toggleSubtitles,
    handleSkipTime,
    scheduleHideControls,
  ]);

  // Listen to YouTube IFrame JS API state & live time/duration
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
          info?:
            | number
            | {
                playerState?: number;
                muted?: boolean;
                volume?: number;
                currentTime?: number;
                duration?: number;
              };
        };

        if (parsed.event === 'onError' && !ytFallbackHost) {
          setYtFallbackHost(true);
          return;
        }

        if (parsed.event === 'onStateChange' && typeof parsed.info === 'number') {
          infoReceivedRef.current = true;
          if (parsed.info === 1) {
            setYtIsPlaying(true);
            setIsPaused(false);
          } else if (parsed.info === 2) {
            setYtIsPlaying(false);
            setIsPaused(true);
          } else if (parsed.info === 0) {
            setYtIsPlaying(false);
            setYtReadyToShow(false);
            if (isTrailerMode) {
              setIsPaused(true);
              setCurrentTimeSec(durationRef.current);
            } else {
              sendCommand('seekTo', [0, true]);
              sendCommand('playVideo');
            }
          }
          return;
        }

        if (
          (parsed.event === 'infoDelivery' || parsed.event === 'initialDelivery') &&
          parsed.info &&
          typeof parsed.info === 'object'
        ) {
          const info = parsed.info;
          infoReceivedRef.current = true;
          if (typeof info.playerState === 'number') {
            if (info.playerState === 1) {
              setYtIsPlaying(true);
              setIsPaused(false);
            } else if (info.playerState === 2) {
              setYtIsPlaying(false);
              setIsPaused(true);
            } else if (info.playerState === 0) {
              setYtIsPlaying(false);
              setYtReadyToShow(false);
              if (isTrailerMode) {
                setIsPaused(true);
                setCurrentTimeSec(durationRef.current);
              } else {
                sendCommand('seekTo', [0, true]);
                sendCommand('playVideo');
              }
            }
          }
          if (typeof info.muted === 'boolean') {
            setIsMuted(info.muted);
          }
          if (typeof info.volume === 'number' && Number.isFinite(info.volume)) {
            setVolume(Math.round(info.volume));
          }
          if (
            isTrailerMode &&
            typeof info.duration === 'number' &&
            info.duration > 5
          ) {
            setDurationSec(Math.round(info.duration));
          }
          if (
            isTrailerMode &&
            !isScrubbing &&
            typeof info.currentTime === 'number' &&
            Number.isFinite(info.currentTime)
          ) {
            setCurrentTimeSec(Math.max(0, Math.round(info.currentTime)));
          }
        }
      } catch {
        // Ignore non-JSON iframe messages
      }
    };

    window.addEventListener('message', handlePlayerMessage);
    return () => {
      window.removeEventListener('message', handlePlayerMessage);
      listeningPingRef.current.forEach((id) => window.clearTimeout(id));
      listeningPingRef.current = [];
    };
  }, [item, isTrailerMode, isScrubbing, ytFallbackHost, sendCommand]);

  const title = details?.title ?? item?.title ?? '';
  const trailerKey = details?.trailerKey;
  const isSeries = item?.mediaType === 'tv';

  // Reset iframe readiness when switching trailerKey (e.g. changing language)
  useEffect(() => {
    setYtIsPlaying(false);
    setYtReadyToShow(false);
    infoReceivedRef.current = false;
  }, [trailerKey]);

  // Delay revealing the iframe slightly after playback starts so YouTube's
  // transient startup icons never flash. Keep it latched visible once revealed
  // so pausing freezes on the exact video scene instead of fading to the cover.
  useEffect(() => {
    if (!ytIsPlaying || ytReadyToShow) return;
    const timer = window.setTimeout(() => {
      setYtReadyToShow(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [ytIsPlaying, ytReadyToShow]);

  const currentEpisodeMeta = useMemo(
    () => seasonEpisodes.find((ep) => ep.episodeNumber === activeEpisode),
    [seasonEpisodes, activeEpisode],
  );

  const nextEpisodeMeta = useMemo(() => {
    if (!isSeries || isTrailerMode || seasonEpisodes.length === 0) return null;
    const idx = seasonEpisodes.findIndex((ep) => ep.episodeNumber === activeEpisode);
    if (idx >= 0 && idx + 1 < seasonEpisodes.length) {
      return {
        seasonNumber: activeSeason,
        episode: seasonEpisodes[idx + 1],
      };
    }
    return null;
  }, [isSeries, isTrailerMode, seasonEpisodes, activeEpisode, activeSeason]);

  const headerSubtitle = useMemo(() => {
    if (isTrailerMode) return copy.trailerBadge;
    if (isSeries) {
      const epCode = `T${activeSeason} Ep.${activeEpisode}`;
      return currentEpisodeMeta?.name ? `${epCode} ${currentEpisodeMeta.name}` : epCode;
    }
    if (completed) return copy.completedStatus;
    return '';
  }, [
    isTrailerMode,
    isSeries,
    activeSeason,
    activeEpisode,
    currentEpisodeMeta?.name,
    completed,
    copy.trailerBadge,
    copy.completedStatus,
  ]);

  const castProfiles: TmdbCastProfile[] = useMemo(() => {
    if (details?.castProfiles && details.castProfiles.length > 0) {
      return details.castProfiles;
    }
    if (details?.cast && details.cast.length > 0) {
      return details.cast.map((name) => ({name}));
    }
    return [];
  }, [details?.castProfiles, details?.cast]);

  const crewProfiles: Array<TmdbPersonRef & {roleLabel?: string}> = useMemo(() => {
    const dirLabel =
      language === 'pt' ? 'Direção' : language === 'es' ? 'Dirección' : 'Direction';
    const prodLabel =
      language === 'pt' ? 'Produção' : language === 'es' ? 'Producción' : 'Production';
    const result: Array<TmdbPersonRef & {roleLabel?: string}> = [];
    const seen = new Set<string>();

    const pushPerson = (person: TmdbPersonRef, roleLabel: string) => {
      const key = person.id ? `id:${person.id}` : `name:${person.name.trim().toLowerCase()}`;
      if (!person.name.trim() || seen.has(key)) return;
      seen.add(key);
      result.push({...person, roleLabel});
    };

    const directors =
      details?.directorProfiles && details.directorProfiles.length > 0
        ? details.directorProfiles
        : (details?.directors ?? []).map((name) => ({name}));
    const producers =
      details?.producerProfiles && details.producerProfiles.length > 0
        ? details.producerProfiles
        : (details?.producers ?? []).map((name) => ({name}));

    for (const d of directors) pushPerson(d, dirLabel);
    for (const p of producers) pushPerson(p, prodLabel);
    return result;
  }, [
    details?.directorProfiles,
    details?.directors,
    details?.producerProfiles,
    details?.producers,
    language,
  ]);

  const heroImage =
    (!isTrailerMode && (currentEpisodeMeta?.stillUrl || currentEpisodeMeta?.stillThumbUrl)) ||
    details?.backdrop ||
    item?.backdrop ||
    details?.posterOriginal ||
    details?.poster ||
    item?.poster ||
    '';

  const previewThumbnail =
    (isTrailerMode && trailerKey
      ? `https://i.ytimg.com/vi/${trailerKey}/hqdefault.jpg`
      : currentEpisodeMeta?.stillUrl ||
        currentEpisodeMeta?.stillThumbUrl ||
        details?.backdropCard ||
        item?.backdropCard ||
        heroImage) || '';

  const isTopFrame = typeof window !== 'undefined' && window.self === window.top;
  const originParam = isTopFrame
    ? `&origin=${encodeURIComponent(window.location.origin)}`
    : '';
  const ytHost = ytFallbackHost ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com';
  const ytLang = language === 'pt' ? 'pt-BR' : language;
  // Omit &loop=1&playlist=... so YouTube never enters playlist mode and shows
  // its 3 center buttons (prev | pause | next). Looping is handled cleanly via seekTo(0).
  const trailerSrc = trailerKey
    ? `${ytHost}/embed/${trailerKey}?autoplay=1&controls=0&rel=0&iv_load_policy=3&modestbranding=1&playsinline=1&disablekb=1&fs=0&cc_load_policy=0&hl=${language}&cc_lang_pref=${ytLang}&enablejsapi=1${originParam}`
    : '';

  const safeDuration = Math.max(15, durationSec);
  const progressPct = Math.max(0, Math.min(100, (currentTimeSec / safeDuration) * 100));

  const computeScrubAtClientX = (clientX: number) => {
    const el = scrubberRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return {
      ratio,
      percent: ratio * 100,
      sec: Math.round(ratio * safeDuration),
    };
  };

  const activeSubtitleLabel =
    subtitleLang === 'off' || !subtitlesOn
      ? copy.subtitlesOff
      : SUBTITLE_OPTIONS.find((opt) => opt.id === subtitleLang)?.label ?? 'Português (BR)';

  const activeAudioLabel =
    AUDIO_OPTIONS.find((opt) => opt.id === audioLang)?.label ?? 'Original';

  const activeQualityLabel =
    videoQuality === 'auto'
      ? copy.qualityAuto
      : QUALITY_OPTIONS.find((opt) => opt.id === videoQuality)?.label ?? copy.qualityAuto;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          ref={containerRef}
          role="dialog"
          aria-modal={!isPip}
          aria-label={title}
          data-cinema-player-active={!isPip ? 'true' : undefined}
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
          style={
            isPip && pipPos
              ? {left: pipPos.x, top: pipPos.y, right: 'auto', bottom: 'auto'}
              : undefined
          }
          onMouseMove={!isPip ? (e) => {
            const prev = lastPointerRef.current;
            if (prev && Math.abs(e.clientX - prev.x) < 2 && Math.abs(e.clientY - prev.y) < 2) {
              return;
            }
            lastPointerRef.current = {x: e.clientX, y: e.clientY};
            scheduleHideControls();
          } : undefined}
          onMouseLeave={!isPip ? () => {
            if (!settingsOpen && !episodesOpen && !castDrawerOpen && !volumeOpen && !isScrubbing) {
              if (hideTimerRef.current !== null) {
                window.clearTimeout(hideTimerRef.current);
              }
              hideTimerRef.current = window.setTimeout(() => {
                setControlsVisible(false);
              }, 500);
            }
          } : undefined}
          onPointerDown={isPip ? (e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            const el = containerRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            e.currentTarget.setPointerCapture(e.pointerId);
            pipDragRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              originLeft: rect.left,
              originTop: rect.top,
              width: rect.width,
              height: rect.height,
            };
          } : undefined}
          onPointerMove={isPip ? (e) => {
            const drag = pipDragRef.current;
            if (!drag || drag.pointerId !== e.pointerId) return;
            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            const maxX = Math.max(12, window.innerWidth - drag.width - 12);
            const maxY = Math.max(12, window.innerHeight - drag.height - 12);
            setPipPos({
              x: Math.max(12, Math.min(maxX, Math.round(drag.originLeft + dx))),
              y: Math.max(12, Math.min(maxY, Math.round(drag.originTop + dy))),
            });
          } : undefined}
          onPointerUp={isPip ? (e) => {
            if (pipDragRef.current?.pointerId === e.pointerId) {
              pipDragRef.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }
          } : undefined}
          onPointerCancel={isPip ? (e) => {
            if (pipDragRef.current?.pointerId === e.pointerId) {
              pipDragRef.current = null;
            }
          } : undefined}
          className={
            isPip
              ? 'fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100] w-[250px] sm:w-[360px] aspect-video overflow-hidden rounded-2xl border border-white/[0.14] bg-[#141416] text-white shadow-[0_24px_65px_rgba(0,0,0,0.92)] select-none touch-none cursor-grab active:cursor-grabbing'
              : `fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-black text-white select-none ${
                  controlsVisible ? '' : 'cursor-none'
                }`
          }
        >
          {/* Fullscreen Video / Artwork Stage */}
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-black">
            <div
              className={
                isPip
                  ? 'relative h-full w-full overflow-hidden bg-black'
                  : 'relative overflow-hidden bg-black portrait:w-full portrait:aspect-video portrait:max-h-full landscape:h-[56.25vw] landscape:min-h-full landscape:w-[177.78vh] landscape:min-w-full landscape:shrink-0'
              }
            >
              {/* Crisp base backdrop/still: visible while loading or after ending; stays behind the live frozen frame when paused */}
              <TmdbImage
                priority
                src={heroImage}
                fallbackSrcs={[details?.backdropCard, item.backdropCard, details?.poster, item.poster]}
                category={details?.backdrop || item.backdrop ? 'backdrop' : 'poster'}
                includeOriginalInSrcSet
                sizes={isPip ? '360px' : '100vw'}
                alt={title}
                wrapperClassName="relative h-full w-full overflow-hidden"
                className="h-full w-full object-cover object-center opacity-95"
              />

              {trailerKey && (
                <iframe
                  ref={iframeRef}
                  key={`${trailerKey}-${ytHost}`}
                  src={trailerSrc}
                  title={title}
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={() => {
                    listeningPingRef.current.forEach((id) => window.clearTimeout(id));
                    const ping = () => {
                      iframeRef.current?.contentWindow?.postMessage(
                        JSON.stringify({event: 'listening'}),
                        '*',
                      );
                    };
                    ping();
                    listeningPingRef.current = [
                      window.setTimeout(ping, 200),
                      window.setTimeout(() => {
                        ping();
                        if (!isPausedRef.current) {
                          sendCommand('playVideo');
                        }
                        if (!subtitlesOnRef.current) {
                          sendCommand('unloadModule', ['captions']);
                        }
                      }, 450),
                      window.setTimeout(() => {
                        ping();
                        sendCommand('setVolume', [volume]);
                        if (playbackSpeed !== 1) sendCommand('setPlaybackRate', [playbackSpeed]);
                      }, 750),
                      window.setTimeout(() => {
                        if (!ytIsPlayingRef.current && !isPausedRef.current) {
                          sendCommand('mute');
                          sendCommand('playVideo');
                          setIsMuted(true);
                        }
                      }, 1150),
                    ];
                  }}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 border-0 transition-opacity duration-300 ${
                    isPip
                      ? '-top-[72px] h-[calc(100%+144px)] w-full'
                      : '-top-[104px] h-[calc(100%+208px)] w-full'
                  } ${ytReadyToShow ? 'opacity-100' : 'opacity-0'}`}
                />
              )}
            </div>

            {/* Top & bottom Netflix-style scrim gradients for crisp legibility */}
            {!isPip && (
              <>
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-black/75 via-black/25 to-transparent transition-opacity duration-300 ${
                    controlsVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 bg-gradient-to-t from-black/95 via-black/55 to-transparent transition-opacity duration-300 ${
                    controlsVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            )}
          </div>

          {/* Clickable stage: desktop 1-click toggles play/pause; touch 1st tap wakes HUD without pausing, double-tap (2x) toggles play/pause */}
          {!isPip && (
            <button
              type="button"
              onPointerDown={(e) => {
                lastInputTouchRef.current = e.pointerType === 'touch';
              }}
              onClick={() => {
                if (settingsOpen) {
                  setSettingsOpen(false);
                  setSettingsView('main');
                  return;
                }
                if (volumeOpen) {
                  setVolumeOpen(false);
                  return;
                }
                const isCoarseTouch =
                  lastInputTouchRef.current ||
                  (typeof window !== 'undefined' &&
                    window.matchMedia('(pointer: coarse)').matches);

                if (isCoarseTouch) {
                  const now = Date.now();
                  const isDoubleTap = now - lastStageTouchTapRef.current <= 360;
                  if (isDoubleTap) {
                    lastStageTouchTapRef.current = 0;
                    togglePlay();
                  } else {
                    lastStageTouchTapRef.current = now;
                    scheduleHideControls();
                  }
                  return;
                }

                togglePlay();
              }}
              aria-label={isPaused ? copy.play : copy.pause}
              className={`absolute inset-0 z-15 bg-transparent focus-visible:outline-none ${
                controlsVisible ? 'cursor-pointer' : 'cursor-none'
              }`}
            />
          )}

          {/* Compact Draggable Picture-in-Picture Floating Controls */}
          {isPip ? (
            <div className="group/pip absolute inset-0 z-30 flex flex-col justify-between bg-gradient-to-t from-black/85 via-transparent to-black/75 p-2.5 sm:p-3 opacity-100 sm:opacity-0 sm:hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-200">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-white drop-shadow pointer-events-none">
                  {title}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPipState(false);
                      setPipPos(null);
                    }}
                    aria-label={copy.exitPipTooltip}
                    title={copy.exitPipTooltip}
                    className="liquid-glass-nav flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    aria-label={closeAria}
                    className="liquid-glass-nav flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPaused ? copy.play : copy.pause}
                  className="liquid-glass-btn-primary flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                  ) : (
                    <Pause className="h-4 w-4 fill-current" />
                  )}
                </button>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20 backdrop-blur-sm ring-1 ring-inset ring-white/15 pointer-events-none">
                  <div
                    className="h-full bg-[#E50914]"
                    style={{width: `${progressPct}%`}}
                  />
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? copy.unmute : copy.mute}
                  className="liquid-glass-nav flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* NETFLIX TOP BAR: Minimal Back Arrow on Top-Left (title sits centered in bottom transport bar on desktop) */}
              <div
                className={`relative z-30 flex items-center justify-between gap-4 pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] pt-[calc(0.85rem+env(safe-area-inset-top,0px))] pb-2 sm:pl-[max(1.75rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.75rem,env(safe-area-inset-right,0px))] sm:pt-6 transition-opacity duration-300 ${
                  controlsVisible
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative group/ctrl">
                    <button
                      type="button"
                      onClick={handleClosePlayer}
                      aria-label={closeAria}
                      className="liquid-glass-nav flex h-11 w-11 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-200 hover:scale-105 hover:border-white/45 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                    >
                      <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
                    </button>
                    <span
                      role="tooltip"
                      className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-0 top-full mt-2 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-0.5 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                    >
                      {closeAria}
                    </span>
                  </div>

                  {/* Mobile compact title (hidden on md+ where Netflix places title in bottom-center) */}
                  <div className="liquid-glass-nav min-w-0 rounded-full px-3.5 py-1.5 md:hidden">
                    <h1 className="font-display truncate text-sm font-bold tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                      {title}
                    </h1>
                    {headerSubtitle && (
                      <p className="truncate text-[10px] font-medium text-white/75 leading-tight">
                        {headerSubtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* BOTTOM HUD (Floating Liquid Glass Controls + Expandable Episodes Strip) */}
              <div
                className={`relative z-30 flex flex-col gap-2.5 sm:gap-3 pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pl-[max(1.75rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.75rem,env(safe-area-inset-right,0px))] sm:pb-6 transition-opacity duration-300 ${
                  controlsVisible
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                {/* Red Seekbar + Hover Thumbnail Preview + Remaining Countdown */}
                <div className="relative z-10 flex items-center gap-3 sm:gap-4">
                  <div
                    ref={scrubberRef}
                    role="slider"
                    tabIndex={0}
                    aria-label={copy.seekAria}
                    aria-valuemin={0}
                    aria-valuemax={safeDuration}
                    aria-valuenow={currentTimeSec}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        handleSkipTime(-10);
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        handleSkipTime(10);
                      }
                    }}
                    onPointerMove={(e) => {
                      const info = computeScrubAtClientX(e.clientX);
                      if (!info) return;
                      setHoverPercent(info.percent);
                      setHoverTimeSec(info.sec);
                      if (isScrubbing) {
                        setCurrentTimeSec(info.sec);
                      }
                    }}
                    onPointerLeave={() => {
                      if (!isScrubbing) setHoverTimeSec(null);
                    }}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setIsScrubbing(true);
                      const info = computeScrubAtClientX(e.clientX);
                      if (info) {
                        setHoverPercent(info.percent);
                        setHoverTimeSec(info.sec);
                        setCurrentTimeSec(info.sec);
                      }
                    }}
                    onPointerUp={(e) => {
                      if (isScrubbing) {
                        setIsScrubbing(false);
                        const info = computeScrubAtClientX(e.clientX);
                        if (info) handleSeek(info.sec);
                      }
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    }}
                    className="group/scrub relative flex h-7 flex-1 cursor-pointer items-center touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-sm"
                  >
                    {/* Floating Frame Preview Card */}
                    {hoverTimeSec !== null && previewThumbnail && (
                      <div
                        className="liquid-glass-panel pointer-events-none absolute bottom-9 z-40 -translate-x-1/2 overflow-hidden rounded-2xl p-1"
                        style={{
                          left: `${Math.max(8, Math.min(92, hoverPercent))}%`,
                        }}
                      >
                        <div className="relative h-[82px] w-[146px] sm:h-[96px] sm:w-[172px] overflow-hidden rounded-xl bg-[#141416]">
                          <img
                            src={previewThumbnail}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/85 to-transparent" />
                          <span className="liquid-glass-nav absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                            {formatClock(hoverTimeSec)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Liquid Glass Crimson Seek Track */}
                    <div className="relative h-[5px] w-full rounded-full bg-white/20 ring-1 ring-inset ring-white/15 transition-[height] duration-150 group-hover/scrub:h-[8px]">
                      {hoverTimeSec !== null && (
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-white/35"
                          style={{width: `${hoverPercent}%`}}
                        />
                      )}
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-[#E50914] shadow-[0_0_12px_rgba(229,9,20,0.65)]"
                        style={{width: `${progressPct}%`}}
                      />
                      <span
                        className="liquid-glass-btn-primary absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 scale-95 rounded-full transition-transform duration-150 group-hover/scrub:scale-120"
                        style={{left: `${progressPct}%`}}
                      />
                    </div>
                  </div>

                  {/* Classic Remaining Time Countdown in Liquid Glass capsule */}
                  <span className="liquid-glass-nav inline-flex h-7 min-w-[54px] sm:min-w-[64px] items-center justify-center rounded-full px-2.5 text-center text-[11px] sm:text-xs font-semibold text-white/95 tabular-nums">
                    {safeDuration > 0 ? `-${formatClock(Math.max(0, safeDuration - currentTimeSec))}` : formatClock(currentTimeSec)}
                  </span>
                </div>

                {/* 3-Zone Liquid Glass Transport Row */}
                <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                  {/* Bottom-Left Controls */}
                  <div className="flex items-center justify-start gap-1.5 sm:gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPaused ? copy.play : copy.pause}
                      className="liquid-glass-btn-primary flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white transition-transform duration-150 hover:scale-108 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                    >
                      {isPaused ? (
                        <Play className="h-4.5 w-4.5 sm:h-5 sm:w-5 fill-current translate-x-[1px]" />
                      ) : (
                        <Pause className="h-4.5 w-4.5 sm:h-5 sm:w-5 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSkipTime(-10)}
                      aria-label={copy.rewind10Aria}
                      className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                    >
                      <Rewind10Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSkipTime(10)}
                      aria-label={copy.forward10Aria}
                      className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                    >
                      <Forward10Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </button>

                    {/* Volume Speaker + Inline Expanding Slider */}
                    <div
                      ref={volumeRef}
                      className="relative flex items-center"
                      onMouseEnter={() => setVolumeOpen(true)}
                      onMouseLeave={() => setVolumeOpen(false)}
                    >
                      <button
                        type="button"
                        onClick={toggleMute}
                        onFocus={() => setVolumeOpen(true)}
                        aria-label={isMuted || volume === 0 ? copy.unmute : copy.mute}
                        className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 cursor-pointer"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        ) : volume < 45 ? (
                          <Volume1 className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        ) : (
                          <Volume2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        )}
                      </button>

                      <div
                        className={`hidden sm:flex items-center overflow-hidden transition-[width,opacity,margin] duration-200 ease-out ${
                          volumeOpen ? 'ml-1.5 w-24 opacity-100' : 'w-0 opacity-0 pointer-events-none'
                        }`}
                      >
                        <div className="relative flex h-6 w-24 items-center">
                          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/30">
                            <div
                              className="absolute inset-y-0 left-0 rounded-full bg-[#E50914]"
                              style={{width: `${isMuted ? 0 : volume}%`}}
                            />
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={isMuted ? 0 : volume}
                            aria-label={copy.mute}
                            onChange={(e) => handleVolumeChange(Number(e.target.value))}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E50914] shadow"
                            style={{left: `${isMuted ? 0 : volume}%`}}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Center Signature Netflix Title & Episode */}
                  <div className="hidden md:flex items-center justify-center gap-2 min-w-0 max-w-[38vw] px-2 select-none pointer-events-none">
                    <span className="font-display truncate text-[15px] font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                      {title}
                    </span>
                    {headerSubtitle && (
                      <span className="truncate text-sm font-medium text-white/65">
                        {headerSubtitle}
                      </span>
                    )}
                  </div>

                  {/* Bottom-Right Liquid Glass Feature Cluster */}
                  <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
                    {/* Next Episode */}
                    {nextEpisodeMeta && (
                      <div className="relative group/ctrl">
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchEpisode(
                              nextEpisodeMeta.seasonNumber,
                              nextEpisodeMeta.episode.episodeNumber,
                              nextEpisodeMeta.episode.runtime,
                            )
                          }
                          aria-label={copy.nextEpisodeLabel}
                          className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 cursor-pointer"
                        >
                          <SkipForward className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        </button>
                        <span
                          role="tooltip"
                          className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                        >
                          {copy.nextEpisodeLabel}
                        </span>
                      </div>
                    )}

                    {/* Episodes Drawer Trigger */}
                    {isSeries && !isTrailerMode && (
                      <div className="relative group/ctrl">
                        <button
                          type="button"
                          onClick={() => {
                            setEpisodesOpen((prev) => !prev);
                            scheduleHideControls();
                          }}
                          aria-label={copy.episodesLabel}
                          aria-expanded={episodesOpen}
                          className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-[transform,color,border-color] duration-150 hover:scale-108 active:scale-95 cursor-pointer ${
                            episodesOpen
                              ? 'liquid-glass-btn-primary text-white'
                              : 'liquid-glass-nav text-white/95 hover:border-white/45 hover:text-white'
                          }`}
                        >
                          <Layers className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        </button>
                        <span
                          role="tooltip"
                          className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                        >
                          {copy.episodesLabel}
                        </span>
                      </div>
                    )}

                    {/* Cast Drawer Trigger */}
                    {castProfiles.length > 0 && (
                      <div className="relative group/ctrl hidden sm:block">
                        <button
                          type="button"
                          onClick={() => {
                            setCastDrawerOpen((prev) => !prev);
                            scheduleHideControls();
                          }}
                          aria-label={copy.inSceneLabel}
                          aria-expanded={castDrawerOpen}
                          className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-[transform,color,border-color] duration-150 hover:scale-108 active:scale-95 cursor-pointer ${
                            castDrawerOpen
                              ? 'liquid-glass-btn-primary text-white'
                              : 'liquid-glass-nav text-white/95 hover:border-white/45 hover:text-white'
                          }`}
                        >
                          <Users className="h-4.5 w-4.5" strokeWidth={2} />
                        </button>
                        <span
                          role="tooltip"
                          className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                        >
                          {copy.inSceneLabel}
                        </span>
                      </div>
                    )}

                    {/* Subtitles Toggle */}
                    <div className="relative group/ctrl">
                      <button
                        type="button"
                        onClick={toggleSubtitles}
                        aria-label={subtitlesOn ? copy.subtitlesOffTooltip : copy.subtitlesOnTooltip}
                        aria-pressed={subtitlesOn}
                        className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-[transform,color,border-color] duration-150 hover:scale-108 active:scale-95 cursor-pointer ${
                          subtitlesOn
                            ? 'liquid-glass-btn-primary text-white'
                            : 'liquid-glass-nav text-white/95 hover:border-white/45 hover:text-white'
                        }`}
                      >
                        <Subtitles className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                      </button>
                      <span
                        role="tooltip"
                        className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                      >
                        {subtitlesOn ? copy.subtitlesOffTooltip : copy.subtitlesOnTooltip}
                      </span>
                    </div>

                    {/* Settings & Speed Upward Popover Trigger */}
                    <div ref={settingsRef} className="relative group/ctrl">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen((prev) => {
                            const next = !prev;
                            if (next) setSettingsView('main');
                            return next;
                          });
                          scheduleHideControls();
                        }}
                        aria-label={copy.settingsTooltip}
                        aria-expanded={settingsOpen}
                        className={`flex h-9 min-w-[36px] sm:h-10 sm:min-w-[40px] items-center justify-center gap-1 rounded-full px-2 transition-[transform,color,border-color] duration-150 hover:scale-108 active:scale-95 cursor-pointer ${
                          settingsOpen
                            ? 'liquid-glass-btn-primary text-white'
                            : 'liquid-glass-nav text-white/95 hover:border-white/45 hover:text-white'
                        }`}
                      >
                        <SlidersHorizontal className="h-4.5 w-4.5" strokeWidth={2} />
                        {playbackSpeed !== 1 && (
                          <span className="text-[11px] font-bold tabular-nums">
                            {playbackSpeed}x
                          </span>
                        )}
                      </button>

                      {!settingsOpen && (
                        <span
                          role="tooltip"
                          className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                        >
                          {copy.settingsTooltip}
                        </span>
                      )}

                      <AnimatePresence>
                        {settingsOpen && (
                          <motion.div
                            initial={{opacity: 0, y: 8, scale: 0.97}}
                            animate={{opacity: 1, y: 0, scale: 1}}
                            exit={{opacity: 0, y: 6, scale: 0.97}}
                            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                            className="liquid-glass-panel absolute right-0 bottom-full mb-4 z-50 w-72 overflow-hidden rounded-[22px] p-2 text-sm text-white"
                          >
                            {settingsView === 'main' ? (
                              <div>
                                <p className="px-3 py-2 text-center text-[13px] font-bold tracking-tight text-white">
                                  {copy.settingsTitle}
                                </p>

                                <div className="mt-1 space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setSettingsView('subtitles')}
                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-3 font-semibold text-white">
                                      <Subtitles className="h-4 w-4 text-white/80" />
                                      <span>{copy.subtitlesLabel}</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-white/60">
                                      <span>{activeSubtitleLabel}</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setSettingsView('audio')}
                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-3 font-semibold text-white">
                                      <Volume2 className="h-4 w-4 text-white/80" />
                                      <span>{copy.audioLabel}</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-white/60">
                                      <span>{activeAudioLabel}</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </span>
                                  </button>
                                </div>

                                <div className="my-2 border-t border-white/10" />

                                <div className="space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setSettingsView('speed')}
                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-3 font-semibold text-white">
                                      <SlidersHorizontal className="h-4 w-4 text-white/80" />
                                      <span>{copy.speedLabel}</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-white/60 tabular-nums">
                                      <span>{playbackSpeed}x</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setSettingsView('quality')}
                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-3 font-semibold text-white">
                                      <Tv className="h-4 w-4 text-white/80" />
                                      <span>{copy.qualityLabel}</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-white/60">
                                      <span>{activeQualityLabel}</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSettingsView('main')}
                                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-white/85 hover:bg-white/10 cursor-pointer"
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                  <span>
                                    {settingsView === 'subtitles'
                                      ? copy.subtitlesLabel
                                      : settingsView === 'audio'
                                        ? copy.audioLabel
                                        : settingsView === 'speed'
                                          ? copy.speedLabel
                                          : copy.qualityLabel}
                                  </span>
                                </button>

                                <div className="my-1.5 border-t border-white/10" />

                                {settingsView === 'subtitles' && (
                                  <div className="space-y-0.5">
                                    {SUBTITLE_OPTIONS.map((opt) => {
                                      const active =
                                        opt.id === 'off'
                                          ? !subtitlesOn || subtitleLang === 'off'
                                          : subtitlesOn && subtitleLang === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            if (opt.id === 'off') {
                                              setSubtitlesOn(false);
                                              setSubtitleLang('off');
                                              sendCommand('unloadModule', ['captions']);
                                            } else {
                                              setSubtitlesOn(true);
                                              setSubtitleLang(opt.id);
                                              sendCommand('loadModule', ['captions']);
                                            }
                                            setSettingsView('main');
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
                                        >
                                          <span>{opt.id === 'off' ? copy.subtitlesOff : opt.label}</span>
                                          {active && <Check className="h-3.5 w-3.5 text-[#E50914]" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {settingsView === 'audio' && (
                                  <div className="space-y-0.5">
                                    {AUDIO_OPTIONS.map((opt) => {
                                      const active = audioLang === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            setAudioLang(opt.id);
                                            setSettingsView('main');
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
                                        >
                                          <span>{opt.label}</span>
                                          {active && <Check className="h-3.5 w-3.5 text-[#E50914]" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {settingsView === 'speed' && (
                                  <div className="space-y-0.5">
                                    {SPEED_OPTIONS.map((rate) => {
                                      const active = playbackSpeed === rate;
                                      return (
                                        <button
                                          key={rate}
                                          type="button"
                                          onClick={() => {
                                            handleSelectSpeed(rate);
                                            setSettingsView('main');
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 tabular-nums cursor-pointer"
                                        >
                                          <span>{rate}x</span>
                                          {active && <Check className="h-3.5 w-3.5 text-[#E50914]" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {settingsView === 'quality' && (
                                  <div className="space-y-0.5">
                                    {QUALITY_OPTIONS.map((opt) => {
                                      const active = videoQuality === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            handleSelectQuality(opt.id, opt.yt);
                                            setSettingsView('main');
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
                                        >
                                          <span>{opt.id === 'auto' ? copy.qualityAuto : opt.label}</span>
                                          {active && <Check className="h-3.5 w-3.5 text-[#E50914]" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Picture-in-Picture */}
                    <div className="relative group/ctrl">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          setEpisodesOpen(false);
                          setCastDrawerOpen(false);
                          setPipPos(null);
                          setPipState(true);
                        }}
                        aria-label={copy.enterPipTooltip}
                        className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 cursor-pointer"
                      >
                        <PictureInPicture2 className="h-4.5 w-4.5" strokeWidth={2} />
                      </button>
                      <span
                        role="tooltip"
                        className="liquid-glass-panel hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                      >
                        {copy.enterPipTooltip}
                      </span>
                    </div>

                    {/* Fullscreen Toggle */}
                    <div className="relative group/ctrl">
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? copy.exitFullscreenTooltip : copy.fullscreenTooltip}
                        className="liquid-glass-nav flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/95 transition-[transform,color,border-color] duration-150 hover:scale-108 hover:border-white/45 hover:text-white active:scale-95 cursor-pointer"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        ) : (
                          <Maximize2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />
                        )}
                      </button>
                      <span
                        role="tooltip"
                        className="liquid-glass-panel hidden sm:block pointer-events-none absolute right-0 bottom-full mb-3 z-40 rounded-full px-3 py-1 text-[11px] font-semibold leading-none tracking-tight text-white whitespace-nowrap opacity-0 translate-y-1 transition-[opacity,transform] duration-150 group-hover/ctrl:opacity-100 group-hover/ctrl:translate-y-0"
                      >
                        {isFullscreen ? copy.exitFullscreenTooltip : copy.fullscreenTooltip}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expandable Episodes Strip */}
                <AnimatePresence>
                  {episodesOpen && isSeries && !isTrailerMode && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                      className="overflow-hidden pt-2"
                    >
                      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                        {seasonEpisodes.map((ep) => {
                          const isCurrent = ep.episodeNumber === activeEpisode;
                          return (
                            <button
                              key={ep.episodeNumber}
                              type="button"
                              onClick={() =>
                                handleSwitchEpisode(activeSeason, ep.episodeNumber, ep.runtime)
                              }
                              className={`liquid-glass-panel group/ep relative w-52 sm:w-60 shrink-0 overflow-hidden rounded-2xl p-1 text-left transition-all cursor-pointer ${
                                isCurrent
                                  ? 'ring-2 ring-[#FF5C63]/85 shadow-[0_0_26px_rgba(229,9,20,0.34)]'
                                  : 'hover:ring-1 hover:ring-white/40'
                              }`}
                            >
                              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#141416]">
                                <TmdbImage
                                  src={ep.stillUrl || ep.stillThumbUrl || heroImage}
                                  fallbackSrcs={[ep.stillThumbUrl, heroImage]}
                                  category={ep.stillUrl || ep.stillThumbUrl ? 'still' : 'backdrop'}
                                  sizes="240px"
                                  alt={ep.name}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover/ep:scale-105"
                                  fallback={
                                    <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                                      <Film className="h-5 w-5 text-white/45" />
                                    </div>
                                  }
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
                                  <span className="liquid-glass-nav rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white/95 truncate">
                                    Ep.{ep.episodeNumber} · {ep.name}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <InSceneXRayDrawer
                open={castDrawerOpen && !episodesOpen}
                language={language}
                castProfiles={castProfiles}
                crewProfiles={crewProfiles}
                onClose={() => setCastDrawerOpen(false)}
                handleRef={xrayHandleRef}
                onSelectTitle={
                  onSelectTitle
                    ? (selected) => {
                        handleClosePlayer();
                        onSelectTitle(selected);
                      }
                    : undefined
                }
                onOpenPersonSearch={
                  onOpenPersonSearch
                    ? (person) => {
                        handleClosePlayer();
                        onOpenPersonSearch(person);
                      }
                    : undefined
                }
              />
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
