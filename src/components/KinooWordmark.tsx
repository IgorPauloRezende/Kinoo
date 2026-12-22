import {useId} from 'react';
import {motion, useReducedMotion} from 'motion/react';

const DRAGON_K_ASSET = '/assets/aistudio/kalifix_dragon_k_red_white.png';

// Letters: A - L - I - F - I - X (Netflix CinemaScope curved bottom arch)
// Locked to exact red "K" vertical span: flat top y=41.5, bottom arch y=124.5 (outer) -> y=109.5 (center)
const WORDMARK_LETTERS = [
  // A (fillRule evenodd for crisp inner triangular cutout)
  {
    d: 'M 105.5 41.5 H 118.5 L 137 115.01 Q 128.75 116.20 120.5 117.63 L 116.5 100 H 107.5 L 103.5 120.86 Q 95.25 122.55 87 124.5 L 105.5 41.5 Z M 112 60 L 108.2 87 H 115.8 Z',
    evenOdd: true,
  },
  // L
  {
    d: 'M 146 41.5 H 162.5 V 97.47 H 183 V 110.39 Q 164.50 111.46 146 113.8 Z',
    evenOdd: false,
  },
  // I
  {
    d: 'M 192 41.5 H 208.5 V 109.53 Q 200.25 109.61 192 109.95 Z',
    evenOdd: false,
  },
  // F
  {
    d: 'M 218 41.5 H 256 V 56.5 H 234.5 V 74 H 252 V 89 H 234.5 V 109.89 Q 226.25 109.58 218 109.51 Z',
    evenOdd: false,
  },
  // I
  {
    d: 'M 265 41.5 H 281.5 V 113.74 Q 273.25 112.70 265 111.92 Z',
    evenOdd: false,
  },
  // X
  {
    d: 'M 290.5 41.5 H 308 L 316 67 L 324 41.5 H 341 L 325 81 L 341.5 124.62 Q 332.75 122.54 324 120.75 L 316 95.5 L 308 117.72 Q 299.25 116.19 290.5 114.94 L 307 81 Z',
    evenOdd: false,
  },
] as const;

export function KalifixWordmark({className = ''}: {className?: string}) {
  const uid = useId().replace(/:/g, '');
  const redGradId = `kalifix-red-${uid}`;
  const redRimId = `kalifix-rim-${uid}`;
  const shadowId = `kalifix-shadow-${uid}`;

  return (
    <svg
      viewBox="0 0 348 132"
      width={348}
      height={132}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block overflow-visible select-none ${className}`}
    >
      <defs>
        {/* Forged metallic Netflix crimson red gradient matching the crimson "K" */}
        <linearGradient id={redGradId} x1="0%" y1="0%" x2="10%" y2="100%">
          <stop offset="0%" stopColor="#FF5C63" />
          <stop offset="28%" stopColor="#E50914" />
          <stop offset="56%" stopColor="#B80610" />
          <stop offset="84%" stopColor="#8A040B" />
          <stop offset="100%" stopColor="#C90812" />
        </linearGradient>

        {/* Crisp bevel highlight stroke so red letters stay razor sharp over dark or bright posters */}
        <linearGradient id={redRimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD6D8" stopOpacity="0.62" />
          <stop offset="50%" stopColor="#7A0208" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#4F0105" stopOpacity="0.7" />
        </linearGradient>

        {/* Grounded crisp cinema shadow behind both the solid white dragon and crimson letters */}
        <filter id={shadowId} x="-12%" y="-12%" width="124%" height="128%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.4" floodColor="#000000" floodOpacity="0.82" />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Towering Solid White Chinese Dragon coiled around the metallic crimson red "K" */}
        <image
          href={DRAGON_K_ASSET}
          x="0"
          y="0"
          width="85"
          height="132"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Metallic Crimson Red ALIFIX Typography aligned with the top & base of the crimson K */}
        <g
          fill={`url(#${redGradId})`}
          stroke={`url(#${redRimId})`}
          strokeWidth="0.7"
          strokeLinejoin="round"
        >
          {WORDMARK_LETTERS.map((letter, idx) => (
            <path
              key={idx}
              d={letter.d}
              fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function KalifixMonogram({className = ''}: {className?: string}) {
  const uid = useId().replace(/:/g, '');
  const shadowId = `kalifix-mono-shadow-${uid}`;

  return (
    <svg
      viewBox="0 0 85 132"
      width={85}
      height={132}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block overflow-visible select-none ${className}`}
    >
      <defs>
        <filter id={shadowId} x="-16%" y="-16%" width="132%" height="132%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.8" floodColor="#000000" floodOpacity="0.88" />
        </filter>
      </defs>
      {/* Standalone Solid White Dragon + Crimson Red "K" Monogram */}
      <image
        href={DRAGON_K_ASSET}
        x="0"
        y="0"
        width="85"
        height="132"
        preserveAspectRatio="xMidYMid meet"
        filter={`url(#${shadowId})`}
      />
    </svg>
  );
}

// Backward-compatibility aliases for existing project imports
export const KinooWordmark = KalifixWordmark;
export const KinooMonogram = KalifixMonogram;

export function KinooScrollLogo({
  expanded: _expanded,
  heightClass = 'h-[52px] sm:h-[60px] md:h-[68px]',
}: {
  expanded?: boolean;
  heightClass?: string;
}) {
  return <KalifixWordmark className={`${heightClass} w-auto shrink-0`} />;
}

export const KalifixScrollLogo = KinooScrollLogo;

export function KinooRefreshLoader({
  className = 'w-[300px] sm:w-[390px] md:w-[480px] h-auto',
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className="relative flex items-center justify-center select-none">
        <KalifixWordmark className={className} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{opacity: 0, scale: 0.94}}
      animate={{opacity: 1, scale: 1}}
      transition={{duration: 0.5, ease: [0.16, 1, 0.3, 1]}}
      className="relative flex items-center justify-center select-none drop-shadow-[0_10px_36px_rgba(229,9,20,0.36)]"
    >
      <KalifixWordmark className={className} />
    </motion.div>
  );
}

export const KalifixRefreshLoader = KinooRefreshLoader;

export function KinooCardMark({className = ''}: {className?: string}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 z-10 select-none ${className}`}
    >
      <KalifixWordmark className="absolute right-2 top-2 h-[18px] sm:h-[22px] w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
    </div>
  );
}

export const KalifixCardMark = KinooCardMark;
