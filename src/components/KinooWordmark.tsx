import {motion, useReducedMotion} from 'motion/react';

const NETFLIX_RED = '#E50914';

const WORDMARK_PATHS = [
  // K
  'M 6 4 H 23 V 41 L 38 4 H 57 L 36 53.5 L 58 109.7 L 39 111.2 L 23 66 V 112.7 Q 14.5 113.5 6 114.4 Z',
  // I
  'M 72 4 H 89 V 107.6 L 72 108.7 Z',
  // N
  'M 104 4 H 122 L 144 64 V 4 H 161 V 104.8 L 143 105.2 L 121 49 V 106 L 104 106.8 Z',
  // E
  'M 176 4 H 221 V 19.5 H 193 V 46.5 H 216 V 61 H 193 V 89 H 221 V 104.7 Q 198.5 104.3 176 104.6 Z',
  // T
  'M 232 4 H 284 V 19.5 H 266.5 V 105.9 L 249.5 105.3 V 19.5 H 232 Z',
  // I
  'M 295 4 H 312 V 108.3 L 295 107.3 Z',
  // X
  'M 326 4 H 344 L 354.5 31.5 L 365 4 H 383 L 363.5 57.5 L 384 114.4 L 366 112.6 L 354.5 83.5 L 343 110.5 L 325 109.2 L 345.5 57.5 Z',
] as const;

export function KinooWordmark({className = ''}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 390 118"
      width={390}
      height={118}
      role="img"
      aria-label="KINETIX"
      shapeRendering="geometricPrecision"
      className={`block select-none ${className}`}
    >
      <g fill={NETFLIX_RED}>
        {WORDMARK_PATHS.map((d, idx) => (
          <path key={idx} d={d} />
        ))}
      </g>
    </svg>
  );
}

export function KinooMonogram({className = ''}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 60 112"
      width={60}
      height={112}
      role="img"
      aria-label="KINETIX"
      shapeRendering="geometricPrecision"
      className={`block select-none ${className}`}
    >
      <path
        fill={NETFLIX_RED}
        d="M 4 4 H 21.5 V 41 L 37.5 4 H 56 L 34.5 54 L 57 108 H 38 L 21.5 66 V 108 H 4 Z"
      />
    </svg>
  );
}

export function KinooScrollLogo({
  expanded: _expanded,
  heightClass = 'h-5 sm:h-[22px]',
}: {
  expanded?: boolean;
  heightClass?: string;
}) {
  return <KinooWordmark className={`${heightClass} w-auto shrink-0`} />;
}

export function KinooRefreshLoader({
  className = 'w-[190px] sm:w-[240px] md:w-[280px] h-auto',
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className="relative flex items-center justify-center select-none">
        <KinooWordmark className={className} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{opacity: 0, scale: 0.96}}
      animate={{opacity: 1, scale: 1}}
      transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
      className="relative flex items-center justify-center select-none"
    >
      <KinooWordmark className={className} />
    </motion.div>
  );
}

export function KinooCardMark({className = ''}: {className?: string}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 z-10 select-none ${className}`}
    >
      <KinooWordmark className="absolute right-2.5 top-2.5 h-[9px] sm:h-[10.5px] w-auto drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
    </div>
  );
}
