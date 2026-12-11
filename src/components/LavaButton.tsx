import {type ReactNode, useEffect, useRef} from 'react';

interface LavaButtonProps {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}

export function LavaButton({children, onClick, className = ''}: LavaButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const rectRef = useRef<{left: number; top: number; width: number; height: number} | null>(null);
  const stateRef = useRef({
    hovered: false,
    pressed: false,
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    currentTiltX: 0,
    currentTiltY: 0,
    // Damped spring state for fluid X/Y scale expansion
    scaleX: 1,
    scaleY: 1,
    velScaleX: 0,
    velScaleY: 0,
  });

  const animCtrlRef = useRef<{start: () => void} | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let running = false;
    let last = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.04);
      last = now;
      elapsed += dt;

      const s = stateRef.current;
      const el = buttonRef.current;

      if (el) {
        const breatheX = s.hovered ? Math.sin(elapsed * 2.2) * 0.015 : 0;
        const breatheY = s.hovered ? Math.cos(elapsed * 1.8) * 0.015 : 0;

        const targetScaleX = s.pressed ? 0.96 : s.hovered ? 1.13 + breatheX : 1.0;
        const targetScaleY = s.pressed ? 0.96 : s.hovered ? 1.11 + breatheY : 1.0;

        const stiffness = s.hovered ? 130 : 110;
        const damping = s.hovered ? 13 : 14;

        const forceX = (targetScaleX - s.scaleX) * stiffness;
        const forceY = (targetScaleY - s.scaleY) * stiffness;

        s.velScaleX = (s.velScaleX + forceX * dt) * Math.exp(-damping * dt);
        s.velScaleY = (s.velScaleY + forceY * dt) * Math.exp(-damping * dt);

        s.scaleX += s.velScaleX * dt;
        s.scaleY += s.velScaleY * dt;

        const floatX = s.hovered ? Math.sin(elapsed * 2.1) * 2.0 : 0;
        const floatY = s.hovered ? Math.cos(elapsed * 1.7) * 2.0 : 0;
        const lerpPos = Math.min(1, dt * 8.0);

        s.currentX += (s.targetX + floatX - s.currentX) * lerpPos;
        s.currentY += (s.targetY + floatY - s.currentY) * lerpPos;
        s.currentTiltX += (s.targetTiltX - s.currentTiltX) * lerpPos;
        s.currentTiltY += (s.targetTiltY - s.currentTiltY) * lerpPos;

        const atRest =
          !s.hovered &&
          !s.pressed &&
          Math.abs(1 - s.scaleX) < 0.0004 &&
          Math.abs(1 - s.scaleY) < 0.0004 &&
          Math.abs(s.velScaleX) < 0.001 &&
          Math.abs(s.velScaleY) < 0.001 &&
          Math.abs(s.currentX) < 0.05 &&
          Math.abs(s.currentY) < 0.05 &&
          Math.abs(s.currentTiltX) < 0.05 &&
          Math.abs(s.currentTiltY) < 0.05;

        if (atRest) {
          s.scaleX = 1;
          s.scaleY = 1;
          s.velScaleX = 0;
          s.velScaleY = 0;
          s.currentX = 0;
          s.currentY = 0;
          s.currentTiltX = 0;
          s.currentTiltY = 0;
          el.style.transform = '';
          running = false;
          rafId = 0;
          return;
        }

        el.style.transform = `perspective(700px) translate3d(${s.currentX.toFixed(2)}px, ${s.currentY.toFixed(2)}px, 0) rotateX(${s.currentTiltX.toFixed(2)}deg) rotateY(${s.currentTiltY.toFixed(2)}deg) scale3d(${s.scaleX.toFixed(4)}, ${s.scaleY.toFixed(4)}, 1)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    animCtrlRef.current = {
      start: () => {
        if (!running) {
          running = true;
          last = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      },
    };

    return () => {
      running = false;
      animCtrlRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const refreshRect = () => {
    const el = buttonRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    rectRef.current = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    return rectRef.current;
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    const rect = rectRef.current ?? refreshRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

    const s = stateRef.current;
    s.targetX = nx * 10;
    s.targetY = ny * 6;
    s.targetTiltY = nx * 5;
    s.targetTiltX = -ny * 4;
    animCtrlRef.current?.start();
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      onMouseEnter={(e) => {
        refreshRect();
        stateRef.current.hovered = true;
        handlePointerMove(e.clientX, e.clientY);
        animCtrlRef.current?.start();
      }}
      onMouseMove={(e) => {
        handlePointerMove(e.clientX, e.clientY);
      }}
      onMouseLeave={() => {
        rectRef.current = null;
        const s = stateRef.current;
        s.hovered = false;
        s.pressed = false;
        s.targetX = 0;
        s.targetY = 0;
        s.targetTiltX = 0;
        s.targetTiltY = 0;
        animCtrlRef.current?.start();
      }}
      onMouseDown={() => {
        stateRef.current.pressed = true;
        animCtrlRef.current?.start();
      }}
      onMouseUp={() => {
        stateRef.current.pressed = false;
        animCtrlRef.current?.start();
      }}
      onFocus={() => {
        stateRef.current.hovered = true;
        animCtrlRef.current?.start();
      }}
      onBlur={() => {
        rectRef.current = null;
        stateRef.current.hovered = false;
        stateRef.current.pressed = false;
        animCtrlRef.current?.start();
      }}
      className={`inline-flex h-[54px] min-w-[230px] sm:h-[62px] sm:min-w-[276px] items-center justify-center rounded-full border border-[#7c1216]/85 bg-[#090102]/75 px-10 text-[13px] sm:text-[14px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-[background-color,border-color,box-shadow] duration-500 ease-out hover:border-[#E50914] hover:bg-[#190305]/85 hover:tracking-[0.18em] hover:shadow-[0_0_40px_rgba(229,9,20,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-black whitespace-nowrap shrink-0 cursor-pointer will-change-transform ${className}`}
    >
      {children}
    </button>
  );
}
