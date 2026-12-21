import {AnimatePresence, motion} from 'motion/react';
import {type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';

interface MobileBottomSheetProps {
  open: boolean;
  onClose: () => void;
  role?: 'dialog' | 'menu';
  ariaLabel?: string;
  sheetRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

interface DragTracker {
  active: boolean;
  fromHandle: boolean;
  pointerId: number;
  startX: number;
  startY: number;
  lastY: number;
  lastTime: number;
  velocityY: number;
}

const INITIAL_TRACKER: DragTracker = {
  active: false,
  fromHandle: false,
  pointerId: -1,
  startX: 0,
  startY: 0,
  lastY: 0,
  lastTime: 0,
  velocityY: 0,
};

export function MobileBottomSheet({
  open,
  onClose,
  role = 'dialog',
  ariaLabel,
  sheetRef,
  children,
}: MobileBottomSheetProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const trackerRef = useRef<DragTracker>(INITIAL_TRACKER);
  const dragOffsetRef = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const resetDrag = useCallback(() => {
    trackerRef.current = INITIAL_TRACKER;
    dragOffsetRef.current = 0;
    setIsDragging(false);
    setDragOffset(0);
  }, []);

  useEffect(() => {
    if (!open) {
      resetDrag();
    }
  }, [open, resetDrag]);

  useEffect(() => {
    if (!open) return;

    const handlePointerMove = (e: globalThis.PointerEvent) => {
      const tracker = trackerRef.current;
      if (tracker.pointerId === -1 || e.pointerId !== tracker.pointerId) return;

      const deltaY = e.clientY - tracker.startY;
      const deltaX = e.clientX - tracker.startX;

      if (!tracker.active) {
        if (tracker.fromHandle) {
          if (Math.abs(deltaY) < 2 && Math.abs(deltaX) < 2) return;
          tracker.active = true;
          setIsDragging(true);
        } else {
          const scrollTop = scrollContainerRef.current?.scrollTop ?? 0;
          if (scrollTop > 2) {
            trackerRef.current = INITIAL_TRACKER;
            return;
          }
          if (Math.abs(deltaX) > Math.abs(deltaY) + 4) {
            trackerRef.current = INITIAL_TRACKER;
            return;
          }
          if (deltaY < -6) {
            // User is scrolling downward through sheet content
            trackerRef.current = INITIAL_TRACKER;
            return;
          }
          if (deltaY >= 6) {
            tracker.active = true;
            tracker.startY = e.clientY;
            tracker.lastY = e.clientY;
            tracker.lastTime = performance.now();
            setIsDragging(true);
            return;
          }
          return;
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - tracker.lastTime);
      const instantVy = (e.clientY - tracker.lastY) / dt;
      tracker.velocityY = tracker.velocityY * 0.45 + instantVy * 0.55;
      tracker.lastY = e.clientY;
      tracker.lastTime = now;

      // Subtle resistance above 0, 1:1 follow downward
      const nextOffset = deltaY >= 0 ? deltaY : Math.max(-18, deltaY * 0.22);
      dragOffsetRef.current = nextOffset;
      setDragOffset(nextOffset);
    };

    const finishDrag = (e: globalThis.PointerEvent) => {
      const tracker = trackerRef.current;
      if (tracker.pointerId === -1 || e.pointerId !== tracker.pointerId) return;

      const wasActive = tracker.active;
      const finalOffset = dragOffsetRef.current;
      const finalVelocity = tracker.velocityY;
      trackerRef.current = INITIAL_TRACKER;

      if (!wasActive) return;

      setIsDragging(false);

      if (finalOffset > 88 || (finalOffset > 28 && finalVelocity > 0.42)) {
        onCloseRef.current();
      } else {
        dragOffsetRef.current = 0;
        setDragOffset(0);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, {passive: false});
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [open]);

  const startTracking = (e: ReactPointerEvent<HTMLElement>, fromHandle: boolean) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!fromHandle && (scrollContainerRef.current?.scrollTop ?? 0) > 2) return;
    trackerRef.current = {
      active: false,
      fromHandle,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
    };
  };

  if (typeof document === 'undefined') return null;

  const backdropFactor = Math.max(0.12, 1 - Math.max(0, dragOffset) / 280);

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{opacity: 0}}
            animate={{opacity: backdropFactor}}
            exit={{opacity: 0}}
            transition={isDragging ? {duration: 0} : {duration: 0.18}}
            onClick={onClose}
            className="fixed inset-0 z-[69] bg-black/45 backdrop-blur-[3px] touch-none sm:hidden"
          />
          <div ref={sheetRef} className="fixed inset-x-2.5 bottom-[calc(0.6rem+env(safe-area-inset-bottom,0px))] z-[70] sm:hidden">
            <motion.div
              ref={scrollContainerRef}
              role={role}
              aria-modal="true"
              aria-label={ariaLabel}
              initial={{opacity: 0, y: '100%', scale: 0.98}}
              animate={{opacity: 1, y: dragOffset, scale: 1}}
              exit={{opacity: 0, y: '100%', scale: 0.98}}
              transition={
                isDragging
                  ? {duration: 0}
                  : {type: 'spring', stiffness: 420, damping: 38, mass: 0.85}
              }
              onPointerDown={(e) => startTracking(e, false)}
              className="max-h-[82dvh] w-full overflow-y-auto overscroll-contain rounded-[28px] border border-white/[0.16] bg-[linear-gradient(135deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0.035)_52%,rgba(255,255,255,0.02)_100%),linear-gradient(180deg,rgba(14,14,18,0.52)_0%,rgba(12,12,16,0.70)_100%)] px-4 pt-0 pb-5 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_-18px_56px_rgba(0,0,0,0.52),0_16px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] will-change-transform"
            >
              {/* Generous touch-none handle bar for dragging the sheet down to dismiss */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  startTracking(e, true);
                }}
                className="sticky top-0 z-10 -mx-4 flex cursor-grab items-center justify-center bg-transparent px-4 pt-3 pb-3.5 touch-none select-none active:cursor-grabbing"
              >
                <div
                  aria-hidden="true"
                  className={`h-1.5 w-11 rounded-full transition-colors duration-150 ${
                    isDragging ? 'bg-white/60' : 'bg-white/30'
                  }`}
                />
              </div>
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
