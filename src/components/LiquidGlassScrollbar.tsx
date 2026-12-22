import {useCallback, useEffect, useRef, useState} from 'react';

const TRACK_VERTICAL_PADDING = 10;
const MIN_THUMB_HEIGHT = 46;

export function LiquidGlassScrollbar() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{startY: number; startScrollTop: number} | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const [metrics, setMetrics] = useState<{
    visible: boolean;
    thumbHeight: number;
    thumbTop: number;
  }>({
    visible: false,
    thumbHeight: MIN_THUMB_HEIGHT,
    thumbTop: 0,
  });

  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [scrolling, setScrolling] = useState(false);

  const computeMetrics = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const doc = document.documentElement;
    const body = document.body;
    const docOverflow = window.getComputedStyle(doc).overflowY;
    const bodyOverflow = body ? window.getComputedStyle(body).overflowY : 'visible';

    if (docOverflow === 'hidden' || bodyOverflow === 'hidden') {
      setMetrics((prev) => (prev.visible ? {...prev, visible: false} : prev));
      return;
    }

    const viewportH = window.innerHeight;
    const scrollH = Math.max(doc.scrollHeight, body?.scrollHeight ?? 0);
    const maxScroll = scrollH - viewportH;

    if (maxScroll <= 12) {
      setMetrics((prev) => (prev.visible ? {...prev, visible: false} : prev));
      return;
    }

    const trackH = Math.max(80, viewportH - TRACK_VERTICAL_PADDING * 2);
    const rawThumbH = (viewportH / scrollH) * trackH;
    const thumbHeight = Math.round(Math.min(trackH * 0.65, Math.max(MIN_THUMB_HEIGHT, rawThumbH)));
    const travel = Math.max(1, trackH - thumbHeight);
    const scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const thumbTop = Math.round(scrollRatio * travel);

    setMetrics((prev) =>
      prev.visible &&
      prev.thumbHeight === thumbHeight &&
      prev.thumbTop === thumbTop
        ? prev
        : {visible: true, thumbHeight, thumbTop},
    );
  }, []);

  useEffect(() => {
    let rafId = 0;

    const scheduleUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(computeMetrics);
    };

    const handleScroll = () => {
      scheduleUpdate();
      setScrolling(true);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setScrolling(false);
      }, 950);
    };

    computeMetrics();

    window.addEventListener('scroll', handleScroll, {passive: true});
    window.addEventListener('resize', scheduleUpdate, {passive: true});

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      ro = new ResizeObserver(scheduleUpdate);
      ro.observe(document.body);
      ro.observe(document.documentElement);
    }

    const interval = window.setInterval(computeMetrics, 900);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleUpdate);
      ro?.disconnect();
      window.clearInterval(interval);
    };
  }, [computeMetrics]);

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state) return;
      const doc = document.documentElement;
      const viewportH = window.innerHeight;
      const scrollH = Math.max(doc.scrollHeight, document.body?.scrollHeight ?? 0);
      const maxScroll = Math.max(0, scrollH - viewportH);
      const trackH = Math.max(80, viewportH - TRACK_VERTICAL_PADDING * 2);
      const travel = Math.max(1, trackH - metrics.thumbHeight);
      const deltaY = e.clientY - state.startY;
      const nextScroll = Math.min(
        maxScroll,
        Math.max(0, state.startScrollTop + (deltaY / travel) * maxScroll),
      );
      window.scrollTo({top: nextScroll, behavior: 'instant'});
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      setDragging(false);
      document.body.style.userSelect = '';
    };

    window.addEventListener('pointermove', handlePointerMove, {passive: true});
    window.addEventListener('pointerup', handlePointerUp, {passive: true});
    window.addEventListener('pointercancel', handlePointerUp, {passive: true});

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.body.style.userSelect = '';
    };
  }, [dragging, metrics.thumbHeight]);

  if (!metrics.visible) {
    return null;
  }

  const active = hovered || dragging || scrolling;

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={(e) => {
        // Clicking the track jumps smoothly to that position
        if (e.target !== trackRef.current) return;
        const rect = trackRef.current.getBoundingClientRect();
        const clickY = e.clientY - rect.top - metrics.thumbHeight / 2;
        const travel = Math.max(1, rect.height - metrics.thumbHeight);
        const ratio = Math.min(1, Math.max(0, clickY / travel));
        const doc = document.documentElement;
        const maxScroll = Math.max(
          0,
          Math.max(doc.scrollHeight, document.body?.scrollHeight ?? 0) - window.innerHeight,
        );
        window.scrollTo({top: ratio * maxScroll, behavior: 'smooth'});
      }}
      className="fixed right-1 sm:right-1.5 z-[85] hidden sm:flex justify-center select-none"
      style={{
        top: TRACK_VERTICAL_PADDING,
        bottom: TRACK_VERTICAL_PADDING,
        width: active ? 18 : 14,
        transition: 'width 180ms ease',
      }}
    >
      {/* Subtle frosted track guide emerging gently on hover/drag */}
      <div
        className={`pointer-events-none absolute inset-y-0 w-[8px] rounded-full transition-opacity duration-200 ${
          hovered || dragging ? 'opacity-100' : 'opacity-0'
        } liquid-glass-scroll-track`}
      />

      {/* Interactive true backdrop-filter Liquid Glass Capsule Thumb */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          dragStateRef.current = {
            startY: e.clientY,
            startScrollTop: window.scrollY,
          };
          document.body.style.userSelect = 'none';
          setDragging(true);
        }}
        className={`liquid-glass-scroll-thumb relative cursor-grab active:cursor-grabbing rounded-full transition-[width,box-shadow,filter] duration-200 ${
          dragging
            ? 'w-[12px] brightness-110'
            : hovered
              ? 'w-[11px]'
              : scrolling
                ? 'w-[10px]'
                : 'w-[8px] opacity-85 hover:opacity-100'
        }`}
        style={{
          height: metrics.thumbHeight,
          transform: `translate3d(0, ${metrics.thumbTop}px, 0)`,
          willChange: 'transform',
        }}
      />
    </div>
  );
}
