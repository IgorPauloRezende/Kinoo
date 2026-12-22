import {useId} from 'react';
import {motion, useReducedMotion} from 'motion/react';

import dragonKAsset from '../assets/kalifix_dragon_k_red_white.png';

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
  const rubyFillId = `kalifix-lg-ruby-${uid}`;
  const rimGradId = `kalifix-lg-rim-${uid}`;
  const topHighlightId = `kalifix-lg-top-${uid}`;
  const sheenGradId = `kalifix-lg-sheen-${uid}`;
  const causticId = `kalifix-lg-caustic-${uid}`;
  const dragonSheenMaskId = `kalifix-lg-dmask-${uid}`;
  const lettersClipId = `kalifix-lg-clip-${uid}`;
  const lettersFilterId = `kalifix-lg-lglass-${uid}`;
  const dragonFilterId = `kalifix-lg-dglass-${uid}`;
  const groupShadowId = `kalifix-lg-shadow-${uid}`;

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
        {/* Translucent poured ruby liquid-glass body gradient matching the app's Liquid Glass buttons */}
        <linearGradient id={rubyFillId} x1="0%" y1="0%" x2="8%" y2="100%">
          <stop offset="0%" stopColor="#FF9CA2" stopOpacity="0.92" />
          <stop offset="20%" stopColor="#FF3D47" stopOpacity="0.86" />
          <stop offset="48%" stopColor="#D60712" stopOpacity="0.82" />
          <stop offset="78%" stopColor="#8E030A" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#E51D28" stopOpacity="0.92" />
        </linearGradient>

        {/* Crisp glass meniscus rim light (bright white-rose top & bottom edges, sheer ruby sides) */}
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="16%" stopColor="#FFD1D4" stopOpacity="0.72" />
          <stop offset="50%" stopColor="#FF8A90" stopOpacity="0.24" />
          <stop offset="84%" stopColor="#FFB8BC" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
        </linearGradient>

        {/* Top wet-glass curved reflection */}
        <linearGradient id={topHighlightId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
          <stop offset="45%" stopColor="#FFE6E8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Diagonal crystal light streak sweeping across the glass */}
        <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="50%" stopColor="#FFEFF0" stopOpacity="0.18" />
          <stop offset="66%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Bottom internal ruby caustic bounce */}
        <radialGradient id={causticId} cx="54%" cy="100%" r="72%" fx="54%" fy="96%">
          <stop offset="0%" stopColor="#FFD4D8" stopOpacity="0.62" />
          <stop offset="38%" stopColor="#FF4F5A" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>

        {/* Letter silhouette clip path */}
        <clipPath id={lettersClipId}>
          {WORDMARK_LETTERS.map((letter, idx) => (
            <path
              key={idx}
              d={letter.d}
              clipRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
            />
          ))}
        </clipPath>

        {/* Mask strictly matching the Dragon-K alpha for a clean glossy reflection pass */}
        <mask id={dragonSheenMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="85" height="132">
          <image
            href={dragonKAsset}
            x="0"
            y="0"
            width="85"
            height="132"
            preserveAspectRatio="xMidYMid meet"
          />
        </mask>

        {/* 3D specular bevel lighting for sculpted Liquid Glass ALIFIX letters */}
        <filter id={lettersFilterId} x="-8%" y="-10%" width="116%" height="122%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.9" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="5.4"
            specularConstant="1.15"
            specularExponent="26"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="200" y="-42" z="155" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.72" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" result="litGlass" />
        </filter>

        {/* Sculpted icy-crystal dragon + ruby liquid-glass K lighting filter */}
        <filter id={dragonFilterId} x="-10%" y="-10%" width="120%" height="122%" colorInterpolationFilters="sRGB">
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1.05 0    0.02 0 0.01
                    0.01 1.04 0.04 0 0.01
                    0.02 0.03 1.09 0 0.02
                    0    0    0    0.96 0"
            result="pearlTint"
          />
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="4.5"
            specularConstant="1.05"
            specularExponent="24"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="36" y="-26" z="118" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.68" />
          </feComponentTransfer>
          <feBlend in="pearlTint" in2="specSoft" mode="screen" result="glassBody" />
        </filter>

        {/* Grounded cinema depth + luminous ruby liquid-glass caustic shadow */}
        <filter id={groupShadowId} x="-14%" y="-16%" width="128%" height="136%">
          <feDropShadow dx="0" dy="4" stdDeviation="6.5" floodColor="#E50914" floodOpacity="0.34" result="caustic" />
          <feDropShadow in="caustic" dx="0" dy="2" stdDeviation="2.6" floodColor="#000000" floodOpacity="0.78" />
        </filter>
      </defs>

      <g filter={`url(#${groupShadowId})`}>
        {/* Towering Crystal-Glass White Dragon coiled around the Ruby Liquid-Glass "K" */}
        <g filter={`url(#${dragonFilterId})`}>
          <image
            href={dragonKAsset}
            x="0"
            y="0"
            width="85"
            height="132"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        {/* Diagonal crystal reflection ribbon clipped cleanly to the Dragon-K silhouette */}
        <rect
          x="0"
          y="0"
          width="85"
          height="132"
          fill={`url(#${sheenGradId})`}
          mask={`url(#${dragonSheenMaskId})`}
          style={{mixBlendMode: 'screen'}}
          opacity="0.72"
        />

        {/* Sculpted Translucent Ruby Liquid-Glass ALIFIX Typography */}
        <g filter={`url(#${lettersFilterId})`}>
          {/* Main ruby glass body */}
          <g fill={`url(#${rubyFillId})`}>
            {WORDMARK_LETTERS.map((letter, idx) => (
              <path
                key={idx}
                d={letter.d}
                fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
              />
            ))}
          </g>

          {/* Clipped internal glass caustics, top meniscus, and diagonal crystal sheen */}
          <g clipPath={`url(#${lettersClipId})`}>
            <rect x="82" y="40" width="264" height="32" fill={`url(#${topHighlightId})`} />
            <rect x="82" y="76" width="264" height="54" fill={`url(#${causticId})`} />
            <rect x="82" y="38" width="264" height="90" fill={`url(#${sheenGradId})`} />
          </g>

          {/* Razor-sharp luminous white-rose glass rim stroke */}
          <g
            fill="none"
            stroke={`url(#${rimGradId})`}
            strokeWidth="1.45"
            strokeLinejoin="round"
            opacity="0.95"
          >
            {WORDMARK_LETTERS.map((letter, idx) => (
              <path key={idx} d={letter.d} />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}

export function KalifixMonogram({className = ''}: {className?: string}) {
  const uid = useId().replace(/:/g, '');
  const sheenGradId = `kalifix-mlg-sheen-${uid}`;
  const sheenMaskId = `kalifix-mlg-mask-${uid}`;
  const glassFilterId = `kalifix-mlg-filter-${uid}`;
  const shadowFilterId = `kalifix-mlg-shadow-${uid}`;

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
        <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.54" />
          <stop offset="50%" stopColor="#FFEFF0" stopOpacity="0.18" />
          <stop offset="66%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <mask id={sheenMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="85" height="132">
          <image
            href={dragonKAsset}
            x="0"
            y="0"
            width="85"
            height="132"
            preserveAspectRatio="xMidYMid meet"
          />
        </mask>

        <filter id={glassFilterId} x="-10%" y="-10%" width="120%" height="122%" colorInterpolationFilters="sRGB">
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1.05 0    0.02 0 0.01
                    0.01 1.04 0.04 0 0.01
                    0.02 0.03 1.09 0 0.02
                    0    0    0    0.96 0"
            result="pearlTint"
          />
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="4.4"
            specularConstant="1.05"
            specularExponent="24"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="36" y="-26" z="118" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.68" />
          </feComponentTransfer>
          <feBlend in="pearlTint" in2="specSoft" mode="screen" />
        </filter>

        <filter id={shadowFilterId} x="-18%" y="-18%" width="136%" height="136%">
          <feDropShadow dx="0" dy="3" stdDeviation="4.8" floodColor="#E50914" floodOpacity="0.34" result="caustic" />
          <feDropShadow in="caustic" dx="0" dy="2" stdDeviation="2.4" floodColor="#000000" floodOpacity="0.82" />
        </filter>
      </defs>

      <g filter={`url(#${shadowFilterId})`}>
        <g filter={`url(#${glassFilterId})`}>
          <image
            href={dragonKAsset}
            x="0"
            y="0"
            width="85"
            height="132"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
        <rect
          x="0"
          y="0"
          width="85"
          height="132"
          fill={`url(#${sheenGradId})`}
          mask={`url(#${sheenMaskId})`}
          style={{mixBlendMode: 'screen'}}
          opacity="0.72"
        />
      </g>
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
      className="relative flex items-center justify-center select-none drop-shadow-[0_14px_42px_rgba(229,9,20,0.42)]"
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
      <KalifixMonogram className="absolute left-2 top-2 h-[24px] sm:h-[28px] w-auto drop-shadow-[0_2px_6px_rgba(0,0,0,0.92)]" />
    </div>
  );
}

export const KalifixCardMark = KinooCardMark;
