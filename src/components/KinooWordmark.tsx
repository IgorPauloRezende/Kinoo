import {motion, useReducedMotion} from 'motion/react';
import {useId} from 'react';

const WORDMARK_PATH =
  'M340.657 0v100.203q18.54.861 36.98 2.09v21.245a1822 1822 0 0 0-58.542-2.959V0zM512 .012l-28.077 65.094l28.07 72.438l-.031.013a1789 1789 0 0 0-24.576-3.323l-15.763-40.656l-15.913 36.882a1816 1816 0 0 0-22.662-2.36l27.371-63.43L435.352.013h23.325l14.035 36.184L488.318.012zM245.093 119.526V.011h60.19v21.436h-38.628v27.78h29.227v21.245h-29.227v49.05zM164.58 21.448V.01h66.69v21.437h-22.565v98.66c-7.197.19-14.386.412-21.56.683V21.448zM90.868 126.966V.014h59.89v21.435h-38.331v29.036c8.806-.113 21.327-.24 29.117-.222V71.51c-9.751-.12-20.758.134-29.117.217v32.164a1848 1848 0 0 1 38.331-2.62v21.247a1816 1816 0 0 0-59.89 4.45M48.571 77.854L48.57.01h21.562v128.96q-11.823 1.216-23.603 2.584L21.56 59.824v74.802q-10.8 1.406-21.56 2.936V.012h20.491zm346.854 46.965V.012h21.563V126.6c-7.179-.64-14.364-1.23-21.563-1.78';

const MONOGRAM_LEFT_PATH =
  'M-1.152-1.152 2.305 1002.67c73.273-14.111 130.892-12.569 195.924-18.44V0Z';
const MONOGRAM_RIGHT_PATH = 'M353.816 0h199.381l2.305 1000.365-202.839-33.422z';
const MONOGRAM_DIAG_PATH =
  'M1.152 0c4.61 11.525 345.749 981.925 345.749 981.925 56.056-.4 131.219 8.754 205.144 17.288L197.077 0Z';

function BrandSymbolSvg({className = 'h-8 w-auto'}: {className?: string}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const pillarGradId = `lg-pillar-${uid}`;
  const diagBodyGradId = `lg-diag-body-${uid}`;
  const diagSheenGradId = `lg-diag-sheen-${uid}`;
  const rimGradId = `lg-mono-rim-${uid}`;
  const clipId = `lg-mono-clip-${uid}`;
  const glassFilterId = `lg-mono-filter-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 551.111 1000"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* Smoked glass pillars (depth layer behind diagonal) */}
        <linearGradient
          id={pillarGradId}
          x1="0"
          y1="0"
          x2="0"
          y2="1000"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="28%" stopColor="#D4DFEE" stopOpacity="0.14" />
          <stop offset="60%" stopColor="#141822" stopOpacity="0.48" />
          <stop offset="85%" stopColor="#0E121A" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.26" />
        </linearGradient>

        {/* Luminous liquid glass diagonal bar */}
        <linearGradient
          id={diagBodyGradId}
          x1="120"
          y1="0"
          x2="430"
          y2="1000"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="26%" stopColor="#E0EAF6" stopOpacity="0.22" />
          <stop offset="56%" stopColor="#161B26" stopOpacity="0.38" />
          <stop offset="82%" stopColor="#10141C" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.36" />
        </linearGradient>

        {/* Specular diagonal sheen reflection */}
        <linearGradient
          id={diagSheenGradId}
          x1="0"
          y1="0"
          x2="551"
          y2="1000"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.54" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="64%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.28" />
        </linearGradient>

        {/* Silver-white liquid glass refractive rim stroke matching search button */}
        <linearGradient
          id={rimGradId}
          x1="0"
          y1="0"
          x2="0"
          y2="1000"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="32%" stopColor="#E4EDFA" stopOpacity="0.56" />
          <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d={MONOGRAM_LEFT_PATH} />
          <path d={MONOGRAM_RIGHT_PATH} />
          <path d={MONOGRAM_DIAG_PATH} />
        </clipPath>

        {/* Real 3D liquid glass specular lighting filter */}
        <filter
          id={glassFilterId}
          filterUnits="userSpaceOnUse"
          x="-12"
          y="-12"
          width="576"
          height="1024"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="bevelBlur" />
          <feSpecularLighting
            in="bevelBlur"
            surfaceScale="7"
            specularConstant="1.2"
            specularExponent="28"
            lightingColor="#ffffff"
            result="specRaw"
          >
            <fePointLight x="180" y="-100" z="260" />
          </feSpecularLighting>
          <feComposite in="specRaw" in2="SourceAlpha" operator="in" result="specClipped" />
          <feComponentTransfer in="specClipped" result="specSoft">
            <feFuncA type="linear" slope="0.62" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" />
        </filter>
      </defs>

      <g filter={`url(#${glassFilterId})`} clipPath={`url(#${clipId})`}>
        {/* Left & Right vertical glass pillars */}
        <path d={MONOGRAM_LEFT_PATH} fill={`url(#${pillarGradId})`} />
        <path d={MONOGRAM_RIGHT_PATH} fill={`url(#${pillarGradId})`} />

        {/* Front overlapping diagonal liquid glass bar */}
        <path d={MONOGRAM_DIAG_PATH} fill={`url(#${diagBodyGradId})`} />
        <path d={MONOGRAM_DIAG_PATH} fill={`url(#${diagSheenGradId})`} />

        {/* Crisp silver-white liquid glass perimeter rims */}
        <path
          d={MONOGRAM_LEFT_PATH}
          fill="none"
          stroke={`url(#${rimGradId})`}
          strokeWidth="18"
          strokeLinejoin="round"
        />
        <path
          d={MONOGRAM_RIGHT_PATH}
          fill="none"
          stroke={`url(#${rimGradId})`}
          strokeWidth="18"
          strokeLinejoin="round"
        />
        <path
          d={MONOGRAM_DIAG_PATH}
          fill="none"
          stroke={`url(#${rimGradId})`}
          strokeWidth="20"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function KalifixWordmark({className = 'h-7 sm:h-8 md:h-9 w-auto'}: {className?: string}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const fillGradId = `lg-word-fill-${uid}`;
  const glossGradId = `lg-word-gloss-${uid}`;
  const rimGradId = `lg-word-rim-${uid}`;
  const clipId = `lg-word-clip-${uid}`;
  const glassFilterId = `lg-word-filter-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 138"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* Smoked translucent liquid glass body matching search button */}
        <linearGradient
          id={fillGradId}
          x1="0"
          y1="0"
          x2="0"
          y2="138"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="28%" stopColor="#D8E4F4" stopOpacity="0.18" />
          <stop offset="58%" stopColor="#141822" stopOpacity="0.40" />
          <stop offset="84%" stopColor="#0E121A" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.32" />
        </linearGradient>

        {/* Diagonal specular surface sheen */}
        <linearGradient
          id={glossGradId}
          x1="0"
          y1="0"
          x2="512"
          y2="138"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.50" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="64%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.24" />
        </linearGradient>

        {/* Silver-white liquid glass rim stroke */}
        <linearGradient
          id={rimGradId}
          x1="0"
          y1="0"
          x2="0"
          y2="138"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="34%" stopColor="#E2EAF8" stopOpacity="0.52" />
          <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.90" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d={WORDMARK_PATH} />
        </clipPath>

        {/* Real 3D liquid glass specular lighting filter */}
        <filter
          id={glassFilterId}
          filterUnits="userSpaceOnUse"
          x="-4"
          y="-4"
          width="520"
          height="146"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="bevelBlur" />
          <feSpecularLighting
            in="bevelBlur"
            surfaceScale="5"
            specularConstant="1.2"
            specularExponent="26"
            lightingColor="#ffffff"
            result="specRaw"
          >
            <fePointLight x="180" y="-40" z="140" />
          </feSpecularLighting>
          <feComposite in="specRaw" in2="SourceAlpha" operator="in" result="specClipped" />
          <feComponentTransfer in="specClipped" result="specSoft">
            <feFuncA type="linear" slope="0.58" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="specSoft" mode="screen" />
        </filter>
      </defs>

      <g filter={`url(#${glassFilterId})`} clipPath={`url(#${clipId})`}>
        <path d={WORDMARK_PATH} fill={`url(#${fillGradId})`} />
        <path d={WORDMARK_PATH} fill={`url(#${glossGradId})`} />
        <path
          d={WORDMARK_PATH}
          fill="none"
          stroke={`url(#${rimGradId})`}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function KalifixMonogram({className = 'h-7 sm:h-8 w-auto'}: {className?: string}) {
  return <BrandSymbolSvg className={className} />;
}

export const KinooWordmark = KalifixWordmark;
export const KinooMonogram = KalifixMonogram;

export function KinooScrollLogo({
  heightClass = 'h-8 sm:h-9',
}: {
  expanded?: boolean;
  heightClass?: string;
}) {
  return <BrandSymbolSvg className={`${heightClass} w-auto`} />;
}

export const KalifixScrollLogo = KinooScrollLogo;

export function KinooRefreshLoader({
  className = '',
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div aria-hidden="true" className={`flex items-center justify-center ${className}`}>
        <BrandSymbolSvg className="h-14 sm:h-16 w-auto" />
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{opacity: 0, scale: 0.9}}
      animate={{opacity: [0.72, 1, 0.72], scale: [0.96, 1.05, 0.96]}}
      transition={{duration: 1.4, repeat: Infinity, ease: 'easeInOut'}}
      className={`flex items-center justify-center ${className}`}
    >
      <BrandSymbolSvg className="h-14 sm:h-16 w-auto" />
    </motion.div>
  );
}

export const KalifixRefreshLoader = KinooRefreshLoader;

export function KinooCardMark({className = ''}: {className?: string}) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-3 top-2.5 z-10 inline-flex ${className}`}
    >
      <BrandSymbolSvg className="h-5 w-auto" />
    </span>
  );
}

export const KalifixCardMark = KinooCardMark;
