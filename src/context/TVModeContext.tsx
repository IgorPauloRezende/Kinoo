import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

const TV_MODE_STORAGE_KEY = 'kinoo:tv-mode:v1';

const TV_UA_PATTERN =
  /smart-?tv|smarttv|googletv|android tv|appletv|hbbtv|tizen|web0s|webos|netcast|viera|bravia|aft[a-z0-9]+|roku|crkey|xbox|playstation|nintendoswitch|opera tv|philipstv|sonydtv|hisense|vidaa/i;

function detectSmartTV(): boolean {
  if (typeof navigator === 'undefined') return false;
  return TV_UA_PATTERN.test(navigator.userAgent || '');
}

function readInitialTVMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(TV_MODE_STORAGE_KEY);
    if (saved === '1' || saved === 'true') return true;
    if (saved === '0' || saved === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return detectSmartTV();
}

type Direction = 'up' | 'down' | 'left' | 'right';
type BackHandler = () => boolean;

interface TVModeContextValue {
  tvModeEnabled: boolean;
  isSmartTVDetected: boolean;
  setTVModeEnabled: (enabled: boolean) => void;
  toggleTVMode: () => void;
  registerBackHandler: (handler: BackHandler) => () => void;
}

const TVModeContext = createContext<TVModeContextValue | null>(null);

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([tabindex="-1"])',
  'a[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[role="button"]:not([aria-disabled="true"]):not([tabindex="-1"])',
  '[role="tab"]:not([aria-disabled="true"]):not([tabindex="-1"])',
  '[role="menuitem"]:not([aria-disabled="true"]):not([tabindex="-1"])',
  '[role="slider"]:not([tabindex="-1"])',
  '[tabindex="0"]',
].join(',');

function isTextEditable(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type?.toLowerCase() ?? 'text';
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range'].includes(type);
  }
  return false;
}

function isTVBackKey(e: KeyboardEvent): boolean {
  if (
    e.key === 'Escape' ||
    e.key === 'GoBack' ||
    e.key === 'BrowserBack' ||
    e.key === 'Back'
  ) {
    return true;
  }
  // Samsung Tizen (10009) and LG webOS (461) hardware remote Return keys
  const code = e.keyCode || e.which;
  if (code === 10009 || code === 461) {
    return true;
  }
  if (e.key === 'Backspace' && !isTextEditable(document.activeElement)) {
    return true;
  }
  return false;
}

function getActiveScope(): HTMLElement {
  const modalCandidates = Array.from(
    document.querySelectorAll<HTMLElement>('[aria-modal="true"], [role="dialog"][aria-modal="true"]'),
  ).filter((el) => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  if (modalCandidates.length > 0) {
    return modalCandidates[modalCandidates.length - 1];
  }
  return document.body;
}

function getFocusableElements(scope: HTMLElement): HTMLElement[] {
  const raw = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  return raw.filter((el) => {
    if (el.closest('[inert], [aria-hidden="true"], [data-tv-skip="true"]')) return false;
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.pointerEvents === 'none' ||
      Number.parseFloat(style.opacity || '1') < 0.05
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) return false;
    // Allow elements inside horizontal scroll rails even if currently scrolled horizontally offscreen
    const inHorizontalRail = Boolean(el.closest('.overflow-x-auto, .mobile-snap-rail'));
    if (!inHorizontalRail && (rect.right < -vw || rect.left > vw * 2)) return false;
    // Skip elements impossibly far outside the document vertically
    if (rect.top < -vh * 6 && rect.bottom < -vh * 6) return false;
    return true;
  });
}

function findSpatialCandidate(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: Direction,
): HTMLElement | null {
  const cRect = current.getBoundingClientRect();
  const cx = cRect.left + cRect.width / 2;
  const cy = cRect.top + cRect.height / 2;

  const isHorizontal = direction === 'left' || direction === 'right';
  const currentScrollRail = current.closest('.overflow-x-auto, .mobile-snap-rail');

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const ex = rect.left + rect.width / 2;
    const ey = rect.top + rect.height / 2;

    const dx = ex - cx;
    const dy = ey - cy;

    let primaryDist = 0;
    let secondaryDist = 0;

    if (direction === 'right') {
      if (dx <= 6) continue;
      primaryDist = dx;
      secondaryDist = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -6) continue;
      primaryDist = -dx;
      secondaryDist = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 6) continue;
      primaryDist = dy;
      secondaryDist = Math.abs(dx);
    } else {
      if (dy >= -6) continue;
      primaryDist = -dy;
      secondaryDist = Math.abs(dx);
    }

    // Strongly keep left/right navigation locked to the same horizontal shelf when possible
    let railBonus = 1;
    const elScrollRail = el.closest('.overflow-x-auto, .mobile-snap-rail');
    if (isHorizontal) {
      if (currentScrollRail && elScrollRail === currentScrollRail) {
        railBonus = 0.25;
      } else if (secondaryDist > Math.max(cRect.height, rect.height) * 0.85) {
        // Avoid accidentally jumping vertically when stepping along a row
        secondaryDist *= 4.5;
      }
    } else if (currentScrollRail && elScrollRail === currentScrollRail) {
      // Pressing Up/Down should exit the current horizontal shelf instead of sliding sideways
      continue;
    }

    // Reward true perpendicular overlap so grids and shelves feel crisp and predictable
    const overlaps = isHorizontal
      ? rect.bottom > cRect.top + 4 && rect.top < cRect.bottom - 4
      : rect.right > cRect.left + 4 && rect.left < cRect.right - 4;

    const perpWeight = isHorizontal ? 3.2 : overlaps ? 0.55 : 2.1;
    const score = (primaryDist + secondaryDist * perpWeight) * railBonus;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

function scrollElementIntoTVView(el: HTMLElement) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

  // Center horizontally inside carousels/rails without hijacking vertical scroll abruptly
  const rail = el.closest<HTMLElement>('.overflow-x-auto, .mobile-snap-rail');
  if (rail && rail.scrollWidth > rail.clientWidth) {
    const railRect = rail.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const delta = elRect.left + elRect.width / 2 - (railRect.left + railRect.width / 2);
    if (Math.abs(delta) > 24) {
      rail.scrollBy({left: delta, behavior});
    }
  }

  // Keep focused target cleanly inside vertical overscan-safe area (below fixed header)
  const rect = el.getBoundingClientRect();
  const topSafe = el.closest('[aria-modal="true"]') ? 28 : 96;
  const bottomSafe = window.innerHeight - 64;

  if (rect.top < topSafe || rect.bottom > bottomSafe) {
    el.scrollIntoView({block: 'center', inline: 'nearest', behavior});
  }
}

export function TVModeProvider({children}: {children: ReactNode}) {
  const [isSmartTVDetected] = useState<boolean>(() => detectSmartTV());
  const [tvModeEnabled, setTVModeEnabledState] = useState<boolean>(() => readInitialTVMode());
  const backStackRef = useRef<Array<{id: number; handler: BackHandler}>>([]);
  const nextHandlerIdRef = useRef(1);

  const setTVModeEnabled = useCallback((enabled: boolean) => {
    setTVModeEnabledState(enabled);
    try {
      window.localStorage.setItem(TV_MODE_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTVMode = useCallback(() => {
    setTVModeEnabled(!tvModeEnabled);
  }, [setTVModeEnabled, tvModeEnabled]);

  const registerBackHandler = useCallback((handler: BackHandler) => {
    const id = nextHandlerIdRef.current++;
    backStackRef.current.push({id, handler});
    return () => {
      backStackRef.current = backStackRef.current.filter((entry) => entry.id !== id);
    };
  }, []);

  // Mirror TV mode state onto <html> for crisp global CSS 10-foot focus styles
  useEffect(() => {
    const root = document.documentElement;
    if (tvModeEnabled) {
      root.dataset.tvMode = 'true';
      if (!root.dataset.tvInput) {
        root.dataset.tvInput = 'remote';
      }
    } else {
      delete root.dataset.tvMode;
      delete root.dataset.tvInput;
    }
  }, [tvModeEnabled]);

  // Coexist gracefully with mouse/touch while immediately restoring TV focus on arrow keys
  useEffect(() => {
    if (!tvModeEnabled) return;

    const handlePointer = () => {
      document.documentElement.dataset.tvInput = 'pointer';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Handle Smart TV Back / Return keys cleanly through LIFO stack
      if (isTVBackKey(e)) {
        const playerActive = document.querySelector('[data-cinema-player-active="true"]');
        // Let the fullscreen player manage all Back/Escape keys (drawers first, then close player)
        if (playerActive) {
          return;
        }
        const stack = backStackRef.current;
        for (let i = stack.length - 1; i >= 0; i -= 1) {
          if (stack[i].handler()) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
        }
        return;
      }

      const directionMap: Record<string, Direction | undefined> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };
      const direction = directionMap[e.key];
      if (!direction) return;

      // Let fullscreen cinema player handle ArrowLeft/ArrowRight seeking & its own keys
      const playerActive = document.querySelector<HTMLElement>('[data-cinema-player-active="true"]');
      if (playerActive) {
        const hasOpenPlayerDrawer = Boolean(
          playerActive.querySelector('[data-player-drawer="true"]'),
        );
        if (!hasOpenPlayerDrawer && (direction === 'left' || direction === 'right')) {
          return;
        }
      }

      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;

      // Never break text cursor movement inside inputs on Left/Right
      if (isTextEditable(active) && (direction === 'left' || direction === 'right')) {
        return;
      }

      const scope = getActiveScope();
      const focusables = getFocusableElements(scope);
      if (focusables.length === 0) return;

      document.documentElement.dataset.tvInput = 'remote';

      if (!active || active === document.body || !scope.contains(active)) {
        e.preventDefault();
        const first = focusables[0];
        first.focus({preventScroll: true});
        scrollElementIntoTVView(first);
        return;
      }

      const next = findSpatialCandidate(active, focusables, direction);
      if (next) {
        e.preventDefault();
        next.focus({preventScroll: true});
        scrollElementIntoTVView(next);
      } else if (direction === 'down' || direction === 'up') {
        // Gentle fallback vertical scroll if reaching end of loaded viewport
        e.preventDefault();
        window.scrollBy({
          top: direction === 'down' ? 280 : -280,
          behavior: 'smooth',
        });
      }
    };

    window.addEventListener('pointerdown', handlePointer, {passive: true});
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tvModeEnabled]);

  const value = useMemo<TVModeContextValue>(
    () => ({
      tvModeEnabled,
      isSmartTVDetected,
      setTVModeEnabled,
      toggleTVMode,
      registerBackHandler,
    }),
    [tvModeEnabled, isSmartTVDetected, setTVModeEnabled, toggleTVMode, registerBackHandler],
  );

  return <TVModeContext.Provider value={value}>{children}</TVModeContext.Provider>;
}

export function useTVMode() {
  const ctx = useContext(TVModeContext);
  if (!ctx) {
    throw new Error('useTVMode must be used within TVModeProvider');
  }
  return ctx;
}
