import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {useId} from 'react';

export function KinooWordmark({className = ''}: {className?: string}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyGradId = `kinoo-body-${uid}`;
  const coreGlowId = `kinoo-core-${uid}`;

  return (
    <svg
      viewBox="0 0 198 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Kinoo"
      className={className}
    >
      <defs>
        {/* Uniform vertical studio crimson gradient so every letter carries balanced weight */}
        <linearGradient
          id={bodyGradId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="8"
          x2="0"
          y2="54"
        >
          <stop offset="0%" stopColor="#FF2830" />
          <stop offset="52%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#BA050E" />
        </linearGradient>

        {/* Subtle obsidian core depth inside the preserved 'oo' infinity lobes */}
        <radialGradient id={coreGlowId} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#080001" stopOpacity="0.9" />
          <stop offset="68%" stopColor="#2B0003" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g>
        {/* K — balanced rounded display proportions with clean branching leg */}
        <rect
          x="6"
          y="9.5"
          width="12"
          height="44.5"
          rx="6"
          fill={`url(#${bodyGradId})`}
        />
        <path
          d="M 40.5 15.5 L 15.5 36.5"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
        />
        <path
          d="M 25.5 28.5 L 41.5 48.2"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
        />

        {/* i — friendly chubby rounded stem and balanced dot */}
        <rect
          x="53"
          y="20.5"
          width="12"
          height="33.5"
          rx="6"
          fill={`url(#${bodyGradId})`}
        />
        <circle cx="59" cy="11.5" r="6.1" fill={`url(#${bodyGradId})`} />

        {/* n — compact, warm rounded arch matching the 'oo' x-height */}
        <path
          d="M 79.5 26 V 48.2"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 79.5 34.5 C 79.5 23.8, 103.5 23.5, 103.5 35.2 V 48.2"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* oo — preserved fused metaball infinity symbol */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 148.4 26.5 A 17 17 0 1 0 148.4 47.5 C 152.5 43.3, 157.5 43.3, 161.6 47.5 A 17 17 0 1 0 161.6 26.5 C 157.5 30.7, 152.5 30.7, 148.4 26.5 Z M 135 29.6 A 7.4 7.4 0 1 0 135 44.4 A 7.4 7.4 0 1 0 135 29.6 Z M 175 29.6 A 7.4 7.4 0 1 0 175 44.4 A 7.4 7.4 0 1 0 175 29.6 Z"
          fill={`url(#${bodyGradId})`}
        />

        <circle cx="135" cy="37" r="7.4" fill={`url(#${coreGlowId})`} />
        <circle cx="175" cy="37" r="7.4" fill={`url(#${coreGlowId})`} />
      </g>
    </svg>
  );
}

export function KinooMonogram({className = ''}: {className?: string}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyGradId = `kinoo-k-body-${uid}`;

  return (
    <svg
      viewBox="0 0 48 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Kinoo"
      className={className}
    >
      <defs>
        <linearGradient
          id={bodyGradId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="8"
          x2="0"
          y2="54"
        >
          <stop offset="0%" stopColor="#FF2830" />
          <stop offset="52%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#BA050E" />
        </linearGradient>
      </defs>

      <g>
        <rect
          x="6"
          y="9.5"
          width="12"
          height="44.5"
          rx="6"
          fill={`url(#${bodyGradId})`}
        />
        <path
          d="M 40.5 15.5 L 15.5 36.5"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
        />
        <path
          d="M 25.5 28.5 L 41.5 48.2"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function KinooScrollLogo({
  expanded,
  heightClass = 'h-6 sm:h-7',
}: {
  expanded: boolean;
  heightClass?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyGradId = `kinoo-scroll-body-${uid}`;
  const coreGlowId = `kinoo-scroll-core-${uid}`;

  return (
    <span
      role="img"
      aria-label="Kinoo"
      className="inline-flex items-center select-none"
    >
      {/* Signature K — always present */}
      <svg
        viewBox="0 0 48 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${heightClass} w-auto shrink-0`}
      >
        <defs>
          <linearGradient
            id={`${bodyGradId}-k`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="8"
            x2="0"
            y2="54"
          >
            <stop offset="0%" stopColor="#FF2830" />
            <stop offset="52%" stopColor="#E50914" />
            <stop offset="100%" stopColor="#BA050E" />
          </linearGradient>
        </defs>
        <g>
          <rect
            x="6"
            y="9.5"
            width="12"
            height="44.5"
            rx="6"
            fill={`url(#${bodyGradId}-k)`}
          />
          <path
            d="M 40.5 15.5 L 15.5 36.5"
            stroke={`url(#${bodyGradId}-k)`}
            strokeWidth="11.5"
            strokeLinecap="round"
          />
          <path
            d="M 25.5 28.5 L 41.5 48.2"
            stroke={`url(#${bodyGradId}-k)`}
            strokeWidth="11.5"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {/* Emerging "inoo" suffix revealed smoothly on scroll */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.span
            key="kinoo-suffix"
            initial={{width: 0, opacity: 0}}
            animate={{width: 'auto', opacity: 1}}
            exit={{width: 0, opacity: 0}}
            transition={{
              width: {duration: 1.05, ease: [0.16, 1, 0.3, 1]},
              opacity: {duration: 0.75, ease: [0.16, 1, 0.3, 1]},
            }}
            className="inline-flex items-center overflow-hidden"
          >
            <svg
              viewBox="48 0 150 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className={`${heightClass} w-auto shrink-0`}
            >
              <defs>
                <linearGradient
                  id={bodyGradId}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1="8"
                  x2="0"
                  y2="54"
                >
                  <stop offset="0%" stopColor="#FF2830" />
                  <stop offset="52%" stopColor="#E50914" />
                  <stop offset="100%" stopColor="#BA050E" />
                </linearGradient>

                <radialGradient id={coreGlowId} cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#080001" stopOpacity="0.9" />
                  <stop offset="68%" stopColor="#2B0003" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* i */}
              <motion.g
                initial={{opacity: 0, x: -12, filter: 'blur(3px)'}}
                animate={{opacity: 1, x: 0, filter: 'blur(0px)'}}
                exit={{opacity: 0, x: -10, filter: 'blur(2px)'}}
                transition={{duration: 0.72, delay: 0.12, ease: [0.16, 1, 0.3, 1]}}
              >
                <rect
                  x="53"
                  y="20.5"
                  width="12"
                  height="33.5"
                  rx="6"
                  fill={`url(#${bodyGradId})`}
                />
                <circle cx="59" cy="11.5" r="6.1" fill={`url(#${bodyGradId})`} />
              </motion.g>

              {/* n */}
              <motion.g
                initial={{opacity: 0, x: -16, filter: 'blur(4px)'}}
                animate={{opacity: 1, x: 0, filter: 'blur(0px)'}}
                exit={{opacity: 0, x: -12, filter: 'blur(2px)'}}
                transition={{duration: 0.82, delay: 0.24, ease: [0.16, 1, 0.3, 1]}}
              >
                <path
                  d="M 79.5 26 V 48.2"
                  stroke={`url(#${bodyGradId})`}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 79.5 34.5 C 79.5 23.8, 103.5 23.5, 103.5 35.2 V 48.2"
                  stroke={`url(#${bodyGradId})`}
                  strokeWidth="11.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.g>

              {/* oo */}
              <motion.g
                initial={{opacity: 0, x: -20, filter: 'blur(5px)'}}
                animate={{opacity: 1, x: 0, filter: 'blur(0px)'}}
                exit={{opacity: 0, x: -14, filter: 'blur(2px)'}}
                transition={{duration: 0.92, delay: 0.38, ease: [0.16, 1, 0.3, 1]}}
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M 148.4 26.5 A 17 17 0 1 0 148.4 47.5 C 152.5 43.3, 157.5 43.3, 161.6 47.5 A 17 17 0 1 0 161.6 26.5 C 157.5 30.7, 152.5 30.7, 148.4 26.5 Z M 135 29.6 A 7.4 7.4 0 1 0 135 44.4 A 7.4 7.4 0 1 0 135 29.6 Z M 175 29.6 A 7.4 7.4 0 1 0 175 44.4 A 7.4 7.4 0 1 0 175 29.6 Z"
                  fill={`url(#${bodyGradId})`}
                />
                <circle cx="135" cy="37" r="7.4" fill={`url(#${coreGlowId})`} />
                <circle cx="175" cy="37" r="7.4" fill={`url(#${coreGlowId})`} />
              </motion.g>
            </svg>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function KinooRefreshLoader({
  className = 'w-[240px] sm:w-[320px] md:w-[380px] h-auto',
}: {
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const prefersReducedMotion = useReducedMotion();
  const bodyGradId = `kinoo-intro-body-${uid}`;
  const stemGradId = `kinoo-intro-stem-${uid}`;
  const sheenGradId = `kinoo-intro-sheen-${uid}`;
  const auraGradId = `kinoo-intro-aura-${uid}`;
  const flareGradId = `kinoo-intro-flare-${uid}`;
  const coreGlowId = `kinoo-intro-core-${uid}`;
  const softGlowId = `kinoo-intro-glow-${uid}`;
  const inooClipId = `kinoo-intro-clip-${uid}`;
  const wordmarkMaskId = `kinoo-intro-mask-${uid}`;
  const kMaskId = `kinoo-intro-k-mask-${uid}`;

  if (prefersReducedMotion) {
    return (
      <div className="relative flex flex-col items-center justify-center select-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-40 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.22)_0%,transparent_72%)] blur-xl"
        />
        <KinooWordmark className={`relative z-10 ${className}`} />
      </div>
    );
  }

  // Exact SVG letterform geometry matching KinooWordmark (viewBox 0 0 198 64)
  // Standalone K center is x≈26.6; full wordmark center is x=99 -> initial shift +72.4
  const ooPath =
    'M 148.4 26.5 A 17 17 0 1 0 148.4 47.5 C 152.5 43.3, 157.5 43.3, 161.6 47.5 A 17 17 0 1 0 161.6 26.5 C 157.5 30.7, 152.5 30.7, 148.4 26.5 Z M 135 29.6 A 7.4 7.4 0 1 0 135 44.4 A 7.4 7.4 0 1 0 135 29.6 Z M 175 29.6 A 7.4 7.4 0 1 0 175 44.4 A 7.4 7.4 0 1 0 175 29.6 Z';

  return (
    <div
      role="img"
      aria-label="Kinoo"
      className="relative flex flex-col items-center justify-center select-none"
    >
      {/* Atmospheric theater radial bloom behind center stage */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scale: 0.45}}
        animate={{
          opacity: [0, 0.95, 0.55, 0.72],
          scale: [0.45, 1.05, 1.18, 1.1],
        }}
        transition={{
          duration: 2.0,
          times: [0, 0.28, 0.72, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        className="pointer-events-none absolute -inset-x-28 -inset-y-24 bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.34)_0%,rgba(160,4,12,0.12)_38%,transparent_72%)] blur-2xl"
      />

      {/* Horizontal anamorphic cinema lens flash at the moment K ignites */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scaleX: 0.08}}
        animate={{
          opacity: [0, 0.85, 0.22, 0],
          scaleX: [0.08, 1.25, 1.55, 1.75],
        }}
        transition={{
          duration: 0.92,
          delay: 0.16,
          times: [0, 0.28, 0.65, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[2px] w-[420px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(90deg,transparent_0%,rgba(229,9,20,0.65)_22%,rgba(255,215,218,0.95)_50%,rgba(229,9,20,0.65)_78%,transparent_100%)] blur-[1px]"
      />

      {/* Breathing secondary projector halo for slow networks */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0}}
        animate={{opacity: [0, 0.42, 0.18, 0.42]}}
        transition={{
          delay: 1.55,
          duration: 3.0,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute h-32 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,46,54,0.22)_0%,transparent_70%)] blur-2xl"
      />

      <svg
        viewBox="-14 -12 226 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`relative z-10 overflow-visible ${className}`}
      >
        <defs>
          <linearGradient
            id={bodyGradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="8"
            x2="0"
            y2="54"
          >
            <stop offset="0%" stopColor="#FF333B" />
            <stop offset="48%" stopColor="#E50914" />
            <stop offset="100%" stopColor="#AD040C" />
          </linearGradient>

          <linearGradient
            id={stemGradId}
            gradientUnits="userSpaceOnUse"
            x1="6"
            y1="8"
            x2="42"
            y2="54"
          >
            <stop offset="0%" stopColor="#FF5258" />
            <stop offset="45%" stopColor="#E50914" />
            <stop offset="100%" stopColor="#8F0208" />
          </linearGradient>

          <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF3A42" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#E50914" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={coreGlowId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#080001" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#2B0003" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="38%" stopColor="#FF9A9E" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="62%" stopColor="#FF9A9E" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={flareGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E50914" stopOpacity="0" />
            <stop offset="30%" stopColor="#E50914" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#FFE6E7" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#E50914" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </linearGradient>

          <filter id={softGlowId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Static clip starting just inside K's open edge so "inoo" emerges directly out of K */}
          <clipPath id={inooClipId}>
            <rect x="44" y="-12" width="166" height="88" />
          </clipPath>

          {/* Mask matching K silhouette for brief prismatic light-ribbon ignition */}
          <mask id={kMaskId}>
            <rect x="6" y="9.5" width="12" height="44.5" rx="6" fill="white" />
            <path
              d="M 40.5 15.5 L 15.5 36.5"
              stroke="white"
              strokeWidth="11.5"
              strokeLinecap="round"
            />
            <path
              d="M 25.5 28.5 L 41.5 48.2"
              stroke="white"
              strokeWidth="11.5"
              strokeLinecap="round"
            />
          </mask>

          {/* Mask matching final full Kinoo wordmark for glossy specular sweep */}
          <mask id={wordmarkMaskId}>
            <rect x="6" y="9.5" width="12" height="44.5" rx="6" fill="white" />
            <path
              d="M 40.5 15.5 L 15.5 36.5"
              stroke="white"
              strokeWidth="11.5"
              strokeLinecap="round"
            />
            <path
              d="M 25.5 28.5 L 41.5 48.2"
              stroke="white"
              strokeWidth="11.5"
              strokeLinecap="round"
            />
            <rect x="53" y="20.5" width="12" height="33.5" rx="6" fill="white" />
            <circle cx="59" cy="11.5" r="6.1" fill="white" />
            <path
              d="M 79.5 26 V 48.2"
              stroke="white"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 79.5 34.5 C 79.5 23.8, 103.5 23.5, 103.5 35.2 V 48.2"
              stroke="white"
              strokeWidth="11.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path fillRule="evenodd" clipRule="evenodd" d={ooPath} fill="white" />
          </mask>
        </defs>

        {/* Outer group: cinematic camera pull-back centered dead-on (99, 32) */}
        <motion.g
          initial={{scale: 1.34}}
          animate={{scale: [1.34, 1.16, 1]}}
          transition={{
            duration: 1.18,
            times: [0, 0.44, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{transformOrigin: '99px 32px'}}
        >
          {/* Inner group: K starts mathematically centered (26.6 + 72.4 = 99.0), glides left as "inoo" emerges */}
          <motion.g
            initial={{x: 72.4}}
            animate={{x: [72.4, 72.4, 0]}}
            transition={{
              duration: 1.18,
              times: [0, 0.44, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          >
          {/* Localized crimson bloom anchored to the K vertex during Act 1 */}
          <motion.circle
            cx="26"
            cy="32"
            r="34"
            fill={`url(#${auraGradId})`}
            initial={{opacity: 0, scale: 0.35}}
            animate={{
              opacity: [0, 0.95, 0.25, 0],
              scale: [0.35, 1.15, 1.4, 1.6],
            }}
            transition={{
              duration: 1.15,
              times: [0, 0.3, 0.72, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{transformOrigin: '26px 32px'}}
          />

          {/* ACT 2: "inoo" unfolds smoothly straight out from behind K's spine */}
          <g clipPath={`url(#${inooClipId})`}>
            {/* i — stem rises while dot locks cleanly above */}
            <motion.g
              initial={{x: -24, opacity: 0}}
              animate={{x: 0, opacity: 1}}
              transition={{duration: 0.56, delay: 0.62, ease: [0.16, 1, 0.3, 1]}}
            >
              <motion.path
                d="M 59 48.0 L 59 26.5"
                stroke={`url(#${bodyGradId})`}
                strokeWidth="12"
                strokeLinecap="round"
                initial={{pathLength: 0, opacity: 0.3}}
                animate={{pathLength: 1, opacity: 1}}
                transition={{duration: 0.42, delay: 0.66, ease: [0.16, 1, 0.3, 1]}}
              />
              <motion.circle
                cx="59"
                cy="11.5"
                r="6.1"
                fill={`url(#${bodyGradId})`}
                initial={{y: -14, scale: 0.35, opacity: 0}}
                animate={{y: 0, scale: 1, opacity: 1}}
                transition={{duration: 0.44, delay: 0.82, ease: [0.22, 1, 0.36, 1]}}
                style={{transformOrigin: '59px 11.5px'}}
              />
            </motion.g>

            {/* n — emerges rightward drawing a single liquid rounded arch */}
            <motion.g
              initial={{x: -44, opacity: 0}}
              animate={{x: 0, opacity: 1}}
              transition={{duration: 0.64, delay: 0.72, ease: [0.16, 1, 0.3, 1]}}
            >
              <motion.path
                d="M 79.5 48.2 L 79.5 26"
                stroke={`url(#${bodyGradId})`}
                strokeWidth="12"
                strokeLinecap="round"
                initial={{pathLength: 0, opacity: 0.25}}
                animate={{pathLength: 1, opacity: 1}}
                transition={{duration: 0.36, delay: 0.75, ease: [0.16, 1, 0.3, 1]}}
              />
              <motion.path
                d="M 79.5 34.5 C 79.5 23.8, 103.5 23.5, 103.5 35.2 V 48.2"
                stroke={`url(#${bodyGradId})`}
                strokeWidth="11.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{pathLength: 0, opacity: 0.25}}
                animate={{pathLength: 1, opacity: 1}}
                transition={{duration: 0.5, delay: 0.82, ease: [0.16, 1, 0.3, 1]}}
              />
            </motion.g>

            {/* oo — iconic fused infinity symbol glides out, traces crimson edge, then fills obsidian lenses */}
            <motion.g
              initial={{x: -66, scale: 0.86, opacity: 0}}
              animate={{x: 0, scale: 1, opacity: 1}}
              transition={{duration: 0.74, delay: 0.84, ease: [0.16, 1, 0.3, 1]}}
              style={{transformOrigin: '155px 37px'}}
            >
              {/* Crisp scarlet contour ribbon that leads the solid body fill */}
              <motion.path
                fillRule="evenodd"
                clipRule="evenodd"
                d={ooPath}
                fill="none"
                stroke="#FF5258"
                strokeWidth="1.6"
                filter={`url(#${softGlowId})`}
                initial={{pathLength: 0, opacity: 0}}
                animate={{
                  pathLength: [0, 1, 1],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.68,
                  delay: 0.86,
                  times: [0, 0.58, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
              {/* Solid Kinoo infinity body */}
              <motion.path
                fillRule="evenodd"
                clipRule="evenodd"
                d={ooPath}
                fill={`url(#${bodyGradId})`}
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                transition={{duration: 0.42, delay: 1.0, ease: [0.16, 1, 0.3, 1]}}
              />
              {/* Obsidian cinema-lens core shadows */}
              <motion.circle
                cx="135"
                cy="37"
                r="7.4"
                fill={`url(#${coreGlowId})`}
                initial={{opacity: 0, scale: 0.4}}
                animate={{opacity: 1, scale: 1}}
                transition={{duration: 0.42, delay: 1.12, ease: [0.16, 1, 0.3, 1]}}
                style={{transformOrigin: '135px 37px'}}
              />
              <motion.circle
                cx="175"
                cy="37"
                r="7.4"
                fill={`url(#${coreGlowId})`}
                initial={{opacity: 0, scale: 0.4}}
                animate={{opacity: 1, scale: 1}}
                transition={{duration: 0.42, delay: 1.18, ease: [0.16, 1, 0.3, 1]}}
                style={{transformOrigin: '175px 37px'}}
              />
            </motion.g>
          </g>

          {/* ACT 1: Iconic K — stem drops with cinematic weight, diagonals ignite outward */}
          <g>
            {/* Vertical K stem */}
            <motion.path
              d="M 12 15.5 L 12 48.0"
              stroke={`url(#${stemGradId})`}
              strokeWidth="12"
              strokeLinecap="round"
              initial={{pathLength: 0, opacity: 0.25}}
              animate={{pathLength: 1, opacity: 1}}
              transition={{duration: 0.36, ease: [0.16, 1, 0.3, 1]}}
            />
            {/* Upper diagonal blade shooting from stem vertex */}
            <motion.path
              d="M 15.5 36.5 L 40.5 15.5"
              stroke={`url(#${bodyGradId})`}
              strokeWidth="11.5"
              strokeLinecap="round"
              initial={{pathLength: 0, opacity: 0}}
              animate={{pathLength: 1, opacity: 1}}
              transition={{duration: 0.34, delay: 0.14, ease: [0.16, 1, 0.3, 1]}}
            />
            {/* Lower diagonal leg kicking cleanly out from stem */}
            <motion.path
              d="M 25.5 28.5 L 41.5 48.2"
              stroke={`url(#${bodyGradId})`}
              strokeWidth="11.5"
              strokeLinecap="round"
              initial={{pathLength: 0, opacity: 0}}
              animate={{pathLength: 1, opacity: 1}}
              transition={{duration: 0.34, delay: 0.22, ease: [0.16, 1, 0.3, 1]}}
            />

            {/* Netflix-inspired glossy prismatic crimson ribbon stripes sweeping inside K */}
            <g mask={`url(#${kMaskId})`}>
              <motion.rect
                x="6"
                y="4"
                width="3"
                height="56"
                fill="#FFFFFF"
                initial={{opacity: 0, y: -56}}
                animate={{opacity: [0, 0.9, 0], y: [-56, 0, 56]}}
                transition={{
                  duration: 0.56,
                  delay: 0.04,
                  times: [0, 0.45, 1],
                  ease: [0.65, 0, 0.35, 1],
                }}
              />
              <motion.rect
                x="11"
                y="4"
                width="2.4"
                height="56"
                fill="#FF6E74"
                initial={{opacity: 0, y: 56}}
                animate={{opacity: [0, 0.85, 0], y: [56, 0, -56]}}
                transition={{
                  duration: 0.62,
                  delay: 0.08,
                  times: [0, 0.45, 1],
                  ease: [0.65, 0, 0.35, 1],
                }}
              />
              <motion.path
                d="M 15.5 36.5 L 40.5 15.5"
                stroke="#FFE5E6"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{pathLength: 0, opacity: 0}}
                animate={{pathLength: [0, 1, 1], opacity: [0, 0.9, 0]}}
                transition={{
                  duration: 0.46,
                  delay: 0.17,
                  times: [0, 0.55, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
              <motion.path
                d="M 25.5 28.5 L 41.5 48.2"
                stroke="#FFC2C5"
                strokeWidth="2.2"
                strokeLinecap="round"
                initial={{pathLength: 0, opacity: 0}}
                animate={{pathLength: [0, 1, 1], opacity: [0, 0.85, 0]}}
                transition={{
                  duration: 0.46,
                  delay: 0.25,
                  times: [0, 0.55, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </g>
          </g>

          {/* ACT 3: Glossy diagonal specular sheen sweeping smoothly across the full Kinoo wordmark */}
          <g mask={`url(#${wordmarkMaskId})`}>
            <motion.rect
              x="-70"
              y="-14"
              width="58"
              height="94"
              fill={`url(#${sheenGradId})`}
              initial={{x: -80, skewX: -22, opacity: 0}}
              animate={{
                x: [-80, 285],
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: 0.78,
                delay: 1.24,
                times: [0, 0.18, 0.82, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
            />
            {/* Gentle repeating ambient glint if auth/loading persists beyond intro */}
            <motion.rect
              x="-70"
              y="-14"
              width="48"
              height="94"
              fill={`url(#${sheenGradId})`}
              initial={{x: -80, skewX: -22, opacity: 0}}
              animate={{
                x: [-80, 285],
                opacity: [0, 0.55, 0],
              }}
              transition={{
                duration: 1.05,
                delay: 2.8,
                repeat: Infinity,
                repeatDelay: 1.9,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </g>
          </motion.g>
        </motion.g>

        {/* Minimalist crimson cinema horizon filament settling beneath the complete lockup */}
        <motion.rect
          x="18"
          y="63.5"
          width="162"
          height="1.6"
          rx="0.8"
          fill={`url(#${flareGradId})`}
          initial={{scaleX: 0, opacity: 0}}
          animate={{
            scaleX: [0, 1, 0.58],
            opacity: [0, 0.95, 0.25],
          }}
          transition={{
            duration: 1.05,
            delay: 0.95,
            times: [0, 0.45, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{transformOrigin: '99px 64.3px'}}
        />
      </svg>
    </div>
  );
}

export function KinooCardMark({className = ''}: {className?: string}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 z-10 select-none ${className}`}
    >
      <div className="absolute right-0 top-0 h-14 w-24 bg-[radial-gradient(ellipse_at_top_right,rgba(0,0,0,0.62)_0%,transparent_72%)]" />
      <span className="absolute right-2.5 top-2 font-display text-[11px] sm:text-xs font-extrabold tracking-[-0.02em] leading-none text-[#E50914] [text-shadow:0_1px_6px_rgba(0,0,0,0.92),0_0_2px_rgba(0,0,0,0.85)]">
        Kinoo
      </span>
    </div>
  );
}
