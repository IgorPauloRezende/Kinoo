import {useId} from 'react';
import {motion, useReducedMotion} from 'motion/react';

import mascotAsset from '../assets/kalifix_mascot_grafite.png';

// Bold Brazilian Street Graffiti Throw-up style K-A-L-I-F-I-X paths with subtle chunky street attitude
// Top around y=24, bottom baseline around y=96 with playful graffiti bounce & paint drips
const GRAFFITI_LETTERS = [
  // K (punchy flared street K with kicked leg)
  {
    d: 'M 118 24 C 124 22 131 23 135 25 L 134 48 L 151 24 C 157 22 165 24 168 29 L 148 56 L 170 86 C 165 92 156 94 150 90 L 135 68 L 134 90 C 128 93 121 92 117 88 Z',
    evenOdd: false,
  },
  // A (chunky rounded throw-up A)
  {
    d: 'M 183 25 C 190 22 201 23 205 28 L 222 86 C 217 91 208 92 203 88 L 199 75 H 184 L 180 89 C 174 92 166 90 164 84 L 183 25 Z M 192 43 L 187 62 H 197 Z',
    evenOdd: true,
  },
  // L (heavy flared street foot)
  {
    d: 'M 224 25 C 231 23 238 24 242 27 L 241 72 L 260 71 C 264 76 263 85 258 89 C 245 91 231 91 223 87 Z',
    evenOdd: false,
  },
  // I (bold capsule bar with tilted street cap)
  {
    d: 'M 267 25 C 274 23 282 24 285 27 L 284 87 C 278 90 270 90 266 86 Z',
    evenOdd: false,
  },
  // F (dynamic street F)
  {
    d: 'M 292 25 C 306 23 322 24 331 27 C 334 32 332 40 327 42 L 309 42 L 309 53 L 325 53 C 328 58 327 65 322 68 L 309 68 L 309 87 C 303 90 295 90 291 86 Z',
    evenOdd: false,
  },
  // I
  {
    d: 'M 335 25 C 342 23 350 24 353 27 L 352 87 C 346 90 338 90 334 86 Z',
    evenOdd: false,
  },
  // X (bold crossed street X)
  {
    d: 'M 358 26 C 365 23 373 24 377 28 L 385 45 L 393 28 C 398 24 406 24 411 29 L 396 56 L 413 87 C 408 92 399 92 394 88 L 385 69 L 376 88 C 370 92 361 90 357 85 L 374 56 Z',
    evenOdd: false,
  },
] as const;

// Paint drips & spray sparkles accenting the street graffiti lettering
const GRAFFITI_DRIPS = [
  'M 124 89 C 122 97 123 105 126 107 C 129 107 130 98 129 89 Z',
  'M 250 88 C 248 94 249 101 252 102 C 255 102 255 95 254 88 Z',
  'M 398 88 C 397 96 398 104 401 105 C 404 105 405 97 403 88 Z',
] as const;

export function KalifixWordmark({className = ''}: {className?: string}) {
  const uid = useId().replace(/:/g, '');
  const rubyFillId = `kalifix-br-ruby-${uid}`;
  const brasilAccentId = `kalifix-br-accent-${uid}`;
  const rimGradId = `kalifix-br-rim-${uid}`;
  const topSheenId = `kalifix-br-top-${uid}`;
  const diagSheenId = `kalifix-br-diag-${uid}`;
  const lettersClipId = `kalifix-br-clip-${uid}`;
  const mascotMaskId = `kalifix-br-mmask-${uid}`;
  const mascotGlassId = `kalifix-br-mglass-${uid}`;
  const lettersGlassId = `kalifix-br-lglass-${uid}`;
  const groupShadowId = `kalifix-br-shadow-${uid}`;

  return (
    <svg
      viewBox="0 0 426 118"
      width={426}
      height={118}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block overflow-visible select-none ${className}`}
    >
      <defs>
        {/* Sculpted translucent Ruby + Brazil street warmth Liquid Glass gradient */}
        <linearGradient id={rubyFillId} x1="0%" y1="0%" x2="12%" y2="100%">
          <stop offset="0%" stopColor="#FFA2A8" stopOpacity="0.96" />
          <stop offset="22%" stopColor="#FF3642" stopOpacity="0.90" />
          <stop offset="58%" stopColor="#D60712" stopOpacity="0.88" />
          <stop offset="86%" stopColor="#86030A" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#EE202C" stopOpacity="0.95" />
        </linearGradient>

        {/* Subtle Brazilian street emerald-to-gold energy rim behind the 3D graffiti block */}
        <linearGradient id={brasilAccentId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00D96F" stopOpacity="0.92" />
          <stop offset="52%" stopColor="#FFD21F" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0.92" />
        </linearGradient>

        {/* Crisp white-pearl glass edge meniscus */}
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="24%" stopColor="#FFD8DB" stopOpacity="0.72" />
          <stop offset="65%" stopColor="#FF969D" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
        </linearGradient>

        <linearGradient id={topSheenId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
          <stop offset="48%" stopColor="#FFE8EA" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={diagSheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#FFEFF0" stopOpacity="0.16" />
          <stop offset="66%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <clipPath id={lettersClipId}>
          {GRAFFITI_LETTERS.map((letter, idx) => (
            <path
              key={idx}
              d={letter.d}
              clipRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
            />
          ))}
        </clipPath>

        {/* Alpha mask strictly matching the Vira-lata Caramelo mascot for a crystal Liquid Glass pass */}
        <mask id={mascotMaskId} maskUnits="userSpaceOnUse" x="2" y="4" width="90" height="114">
          <image
            href={mascotAsset}
            x="2"
            y="4"
            width="90"
            height="114"
            preserveAspectRatio="xMidYMid meet"
          />
        </mask>

        {/* Tactile 3D Liquid Glass lighting for the mascot */}
        <filter id={mascotGlassId} x="-10%" y="-10%" width="120%" height="122%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="4.2"
            specularConstant="0.95"
            specularExponent="26"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="42" y="-22" z="118" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.54" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" />
        </filter>

        {/* 3D Liquid Glass lighting for the street graffiti typography */}
        <filter id={lettersGlassId} x="-8%" y="-10%" width="116%" height="126%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="5.2"
            specularConstant="1.12"
            specularExponent="26"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="260" y="-42" z="155" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.68" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" />
        </filter>

        {/* Street glow + cinema drop shadow */}
        <filter id={groupShadowId} x="-12%" y="-14%" width="124%" height="132%">
          <feDropShadow dx="0" dy="3" stdDeviation="5.5" floodColor="#E50914" floodOpacity="0.28" result="caustic" />
          <feDropShadow in="caustic" dx="0" dy="2" stdDeviation="2.6" floodColor="#000000" floodOpacity="0.86" />
        </filter>
      </defs>

      <g filter={`url(#${groupShadowId})`}>
        {/* Charismatic Vira-lata Caramelo Brasil Mascot in Liquid Glass */}
        <g filter={`url(#${mascotGlassId})`}>
          <image
            href={mascotAsset}
            x="2"
            y="4"
            width="90"
            height="114"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        {/* Glossy diagonal Liquid Glass reflection ribbon clipped to the mascot */}
        <rect
          x="2"
          y="4"
          width="90"
          height="114"
          fill={`url(#${diagSheenId})`}
          mask={`url(#${mascotMaskId})`}
          style={{mixBlendMode: 'screen'}}
          opacity="0.58"
        />

        {/* Street Graffiti KALIFIX Typography with Brazil accent 3D block & Liquid Glass gloss */}
        <g transform="translate(0, 2) skewX(-5)">
          {/* 3D graffiti street offset block (green -> gold -> crimson) */}
          <g transform="translate(4.5, 4.5)" fill={`url(#${brasilAccentId})`} opacity="0.85">
            {GRAFFITI_LETTERS.map((letter, idx) => (
              <path
                key={idx}
                d={letter.d}
                fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
                stroke="#070507"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Heavy black street-ink outer outline */}
          <g fill="#080608" stroke="#080608" strokeWidth="4.6" strokeLinejoin="round">
            {GRAFFITI_LETTERS.map((letter, idx) => (
              <path
                key={idx}
                d={letter.d}
                fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
              />
            ))}
            {GRAFFITI_DRIPS.map((drip, idx) => (
              <path key={`drip-bg-${idx}`} d={drip} />
            ))}
          </g>

          {/* Main Sculpted Liquid Glass Ruby Throw-up Fill + Paint Drips */}
          <g filter={`url(#${lettersGlassId})`}>
            <g fill={`url(#${rubyFillId})`}>
              {GRAFFITI_LETTERS.map((letter, idx) => (
                <path
                  key={idx}
                  d={letter.d}
                  fillRule={letter.evenOdd ? 'evenodd' : 'nonzero'}
                />
              ))}
              {GRAFFITI_DRIPS.map((drip, idx) => (
                <path key={`drip-fg-${idx}`} d={drip} />
              ))}
            </g>

            {/* Clipped glossy top highlight & crystal reflection */}
            <g clipPath={`url(#${lettersClipId})`}>
              <rect x="112" y="20" width="308" height="28" fill={`url(#${topSheenId})`} />
              <rect x="112" y="20" width="308" height="76" fill={`url(#${diagSheenId})`} />
            </g>

            {/* Crisp white-rose glass meniscus highlight outline */}
            <g
              fill="none"
              stroke={`url(#${rimGradId})`}
              strokeWidth="1.25"
              strokeLinejoin="round"
              opacity="0.94"
            >
              {GRAFFITI_LETTERS.map((letter, idx) => (
                <path key={idx} d={letter.d} />
              ))}
            </g>
          </g>

          {/* Playful street graffiti spray dots & spark */}
          <circle cx="170" cy="20" r="2.6" fill="#FFD21F" />
          <circle cx="329" cy="20" r="2.2" fill="#00D96F" />
          <circle cx="415" cy="36" r="2.5" fill="#FF3D47" />
        </g>
      </g>
    </svg>
  );
}

export function KalifixMonogram({className = ''}: {className?: string}) {
  const uid = useId().replace(/:/g, '');
  const mascotMaskId = `kalifix-m-mask-${uid}`;
  const mascotGlassId = `kalifix-m-glass-${uid}`;
  const diagSheenId = `kalifix-m-diag-${uid}`;
  const shadowId = `kalifix-m-shadow-${uid}`;

  return (
    <svg
      viewBox="0 0 92 116"
      width={92}
      height={116}
      role="img"
      aria-label="KALIFIX"
      shapeRendering="geometricPrecision"
      className={`block overflow-visible select-none ${className}`}
    >
      <defs>
        <linearGradient id={diagSheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#FFEFF0" stopOpacity="0.16" />
          <stop offset="66%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <mask id={mascotMaskId} maskUnits="userSpaceOnUse" x="1" y="1" width="90" height="114">
          <image
            href={mascotAsset}
            x="1"
            y="1"
            width="90"
            height="114"
            preserveAspectRatio="xMidYMid meet"
          />
        </mask>

        <filter id={mascotGlassId} x="-10%" y="-10%" width="120%" height="122%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="4.0"
            specularConstant="0.92"
            specularExponent="26"
            lightingColor="#FFFFFF"
            result="spec"
          >
            <fePointLight x="42" y="-22" z="118" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
          <feComponentTransfer in="specClip" result="specSoft">
            <feFuncA type="linear" slope="0.52" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" />
        </filter>

        <filter id={shadowId} x="-16%" y="-16%" width="132%" height="134%">
          <feDropShadow dx="0" dy="3" stdDeviation="4.8" floodColor="#E50914" floodOpacity="0.30" result="caustic" />
          <feDropShadow in="caustic" dx="0" dy="2" stdDeviation="2.4" floodColor="#000000" floodOpacity="0.86" />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        <g filter={`url(#${mascotGlassId})`}>
          <image
            href={mascotAsset}
            x="1"
            y="1"
            width="90"
            height="114"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
        <rect
          x="1"
          y="1"
          width="90"
          height="114"
          fill={`url(#${diagSheenId})`}
          mask={`url(#${mascotMaskId})`}
          style={{mixBlendMode: 'screen'}}
          opacity="0.58"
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
      className="relative flex items-center justify-center select-none drop-shadow-[0_14px_42px_rgba(229,9,20,0.40)]"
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
      <KalifixMonogram className="absolute left-2 top-2 h-[26px] sm:h-[30px] w-auto drop-shadow-[0_2px_6px_rgba(0,0,0,0.92)]" />
    </div>
  );
}

export const KalifixCardMark = KinooCardMark;
