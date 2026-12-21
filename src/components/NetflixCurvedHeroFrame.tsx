import {type ReactNode, useId, useLayoutEffect, useRef, useState} from 'react';

interface NetflixCurvedHeroFrameProps {
  children: ReactNode;
  className?: string;
  outerClassName?: string;
  showBorder?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onTouchStart?: React.TouchEventHandler<HTMLElement>;
  onTouchEnd?: React.TouchEventHandler<HTMLElement>;
  as?: 'div' | 'section';
}

function buildNetflixCurvedPath(
  width: number,
  height: number,
  inset: number,
): string {
  const x0 = inset;
  const x1 = Math.max(inset + 2, width - inset);
  const w = x1 - x0;
  const h = Math.max(40, height);

  const radius = Math.min(
    w * 0.06,
    h * 0.08,
    width < 640 ? 18 : width < 1024 ? 22 : 24,
  );
  const bottomArch = Math.round(Math.min(34, Math.max(14, h * 0.045)));

  const yTop = inset;
  const yBotCorner = h - inset;
  const midX = (x0 + x1) / 2;

  return [
    `M ${x0.toFixed(2)} ${(yTop + radius).toFixed(2)}`,
    `C ${x0.toFixed(2)} ${(yTop + radius * 0.448).toFixed(2)} ${(x0 + radius * 0.448).toFixed(2)} ${yTop.toFixed(2)} ${(x0 + radius).toFixed(2)} ${yTop.toFixed(2)}`,
    `L ${(x1 - radius).toFixed(2)} ${yTop.toFixed(2)}`,
    `C ${(x1 - radius * 0.448).toFixed(2)} ${yTop.toFixed(2)} ${x1.toFixed(2)} ${(yTop + radius * 0.448).toFixed(2)} ${x1.toFixed(2)} ${(yTop + radius).toFixed(2)}`,
    `L ${x1.toFixed(2)} ${(yBotCorner - radius).toFixed(2)}`,
    `C ${x1.toFixed(2)} ${(yBotCorner - radius * 0.448).toFixed(2)} ${(x1 - radius * 0.448).toFixed(2)} ${yBotCorner.toFixed(2)} ${(x1 - radius).toFixed(2)} ${yBotCorner.toFixed(2)}`,
    `Q ${midX.toFixed(2)} ${(yBotCorner - 2 * bottomArch).toFixed(2)} ${(x0 + radius).toFixed(2)} ${yBotCorner.toFixed(2)}`,
    `C ${(x0 + radius * 0.448).toFixed(2)} ${yBotCorner.toFixed(2)} ${x0.toFixed(2)} ${(yBotCorner - radius * 0.448).toFixed(2)} ${x0.toFixed(2)} ${(yBotCorner - radius).toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function NetflixCurvedHeroFrame({
  children,
  className = '',
  outerClassName = '',
  showBorder = true,
  onMouseEnter,
  onMouseLeave,
  onTouchStart,
  onTouchEnd,
  as = 'div',
}: NetflixCurvedHeroFrameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{width: number; height: number}>({width: 0, height: 0});
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `netflix-hero-clip-${rawId}`;
  const strokeGradId = `netflix-hero-rim-${rawId}`;

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH ? prev : {width: nextW, height: nextH},
      );
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure, {passive: true});
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hasMeasured = size.width > 40 && size.height > 40;
  const isCurved = hasMeasured && size.width >= 640;
  const clipPathD = isCurved ? buildNetflixCurvedPath(size.width, size.height, 0) : '';
  const strokePathD = isCurved ? buildNetflixCurvedPath(size.width, size.height, 0.75) : '';

  const Tag = as;

  return (
    <Tag
      ref={containerRef as React.RefObject<HTMLDivElement & HTMLElement>}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`relative w-full drop-shadow-[0_26px_54px_rgba(0,0,0,0.88)] ${outerClassName}`}
    >
      {isCurved && (
        <svg
          aria-hidden="true"
          width={0}
          height={0}
          className="pointer-events-none absolute overflow-hidden"
        >
          <defs>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <path d={clipPathD} />
            </clipPath>
          </defs>
        </svg>
      )}

      <div
        style={isCurved ? {clipPath: `url(#${clipId})`} : undefined}
        className={`relative w-full overflow-hidden ${
          isCurved
            ? ''
            : `rounded-[20px] sm:rounded-[30px] ${showBorder ? 'border border-white/[0.14]' : ''}`
        } ${className}`}
      >
        {children}
      </div>

      {isCurved && showBorder && (
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${size.width} ${size.height}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={strokeGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
              <stop offset="68%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.38)" />
            </linearGradient>
          </defs>
          <path
            d={strokePathD}
            fill="none"
            stroke={`url(#${strokeGradId})`}
            strokeWidth={1.5}
          />
        </svg>
      )}
    </Tag>
  );
}
