import {motion, useReducedMotion} from 'motion/react';

const NETFLIX_RED = '#E50914';

// Letters: A - L - I - F - I - X (Netflix curved baseline typography)
// Designed to accompany the towering Kalifix Dragon "K" emblem
const WORDMARK_LETTERS = [
  // A (fillRule evenodd for triangular inner cutout)
  {
    d: 'M 100 18 H 106 L 128 107.5 L 112 107 L 108 84 H 98 L 94 108.5 L 78 109 L 100 18 Z M 103 40 L 108 72 H 98 Z',
    evenOdd: true,
  },
  // L
  {
    d: 'M 136 18 H 153 V 91 H 176 V 105.8 Q 156 106.3 136 106.8 Z',
    evenOdd: false,
  },
  // I
  {
    d: 'M 184 18 H 201 V 105.2 H 184 Z',
    evenOdd: false,
  },
  // F
  {
    d: 'M 210 18 H 252 V 33 H 227 V 56 H 248 V 70 H 227 V 105.8 H 210 Z',
    evenOdd: false,
  },
  // I
  {
    d: 'M 260 18 H 277 V 107.2 H 260 Z',
    evenOdd: false,
  },
  // X
  {
    d: 'M 285 18 H 303 L 313.5 44 L 324 18 H 342 L 323 66.5 L 343 113.5 L 325.5 112 L 313.5 88.5 L 302 110.2 L 284 109 L 304 66.5 Z',
    evenOdd: false,
  },
] as const;

export function KalifixWordmark({className = ''}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 354 118"
      width={354}
      height={118}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block select-none ${className}`}
    >
      <defs>
        <filter id="kalifix-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#E50914" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Enhanced Kali Dragon "K" Emblem (Roaring dragon head, horns, glowing eyes, S-curved body, and katana blade) */}
      <image
        href="/assets/aistudio/kalifix_dragon_enhanced.png"
        x="0"
        y="0"
        width="76"
        height="118"
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Letters ALIFIX in authentic Netflix curved baseline typography */}
      <g fill={NETFLIX_RED}>
        {WORDMARK_LETTERS.map((letter, idx) => (
          <path
            key={idx}
            d={letter.d}
            fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
          />
        ))}
      </g>
    </svg>
  );
}

export function KalifixMonogram({className = ''}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 74 118"
      width={74}
      height={118}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block select-none ${className}`}
    >
      {/* Standalone Kali Dragon "K" Monogram */}
      <image
        href="/assets/aistudio/kalifix_dragon_enhanced.png"
        x="0"
        y="0"
        width="74"
        height="118"
        preserveAspectRatio="xMidYMid meet"
      />
    </svg>
  );
}

// Backward-compatibility aliases for existing project imports
export const KinooWordmark = KalifixWordmark;
export const KinooMonogram = KalifixMonogram;

export function KinooScrollLogo({
  expanded: _expanded,
  heightClass = 'h-8 sm:h-9 md:h-10',
}: {
  expanded?: boolean;
  heightClass?: string;
}) {
  return <KalifixWordmark className={`${heightClass} w-auto shrink-0`} />;
}

export const KalifixScrollLogo = KinooScrollLogo;

export function KinooRefreshLoader({
  className = 'w-[280px] sm:w-[350px] md:w-[420px] h-auto',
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
      className="relative flex items-center justify-center select-none drop-shadow-[0_8px_32px_rgba(229,9,20,0.4)]"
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
      <KalifixWordmark className="absolute right-2.5 top-2.5 h-[13px] sm:h-[15px] w-auto drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
    </div>
  );
}

export const KalifixCardMark = KinooCardMark;
