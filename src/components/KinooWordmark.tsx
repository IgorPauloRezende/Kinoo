import {AnimatePresence, motion} from 'motion/react';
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

export function KinooRefreshLoader({className = 'h-24 w-24 sm:h-28 sm:w-28'}: {className?: string}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyGradId = `kinoo-loader-body-${uid}`;
  const arcGradId = `kinoo-loader-arc-${uid}`;
  const auraGradId = `kinoo-loader-aura-${uid}`;
  const glowFilterId = `kinoo-loader-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Kinoo"
      className={className}
    >
      <defs>
        <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E50914" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#E50914" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>

        <linearGradient
          id={bodyGradId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="8"
          x2="0"
          y2="54"
        >
          <stop offset="0%" stopColor="#FF2E36" />
          <stop offset="52%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#B8050D" />
        </linearGradient>

        <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="35%" stopColor="#FF2E36" stopOpacity="1" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </linearGradient>

        <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient radial cinema halo */}
      <motion.circle
        cx="60"
        cy="60"
        r="52"
        fill={`url(#${auraGradId})`}
        animate={{opacity: [0.6, 1, 0.6], scale: [0.96, 1.04, 0.96]}}
        transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
      />

      {/* Subtle neutral track ring */}
      <circle
        cx="60"
        cy="60"
        r="46"
        stroke="rgba(255,255,255,0.09)"
        strokeWidth="2"
      />

      {/* Sweeping luminous SVG comet arc */}
      <circle
        cx="60"
        cy="60"
        r="46"
        stroke={`url(#${arcGradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="78 212"
        filter={`url(#${glowFilterId})`}
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 60 60"
          to="360 60 60"
          dur="1.25s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Counter-rotating faint inner ring shimmer */}
      <circle
        cx="60"
        cy="60"
        r="39"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeDasharray="24 220"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="360 60 60"
          to="0 60 60"
          dur="2.4s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Stylized K drawn stroke-by-stroke */}
      <g transform="translate(33.5, 28.5)">
        <motion.path
          d="M 12 15.5 L 12 48"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="12"
          strokeLinecap="round"
          initial={{pathLength: 0, opacity: 0.25}}
          animate={{pathLength: 1, opacity: 1}}
          transition={{duration: 0.42, ease: [0.22, 1, 0.36, 1]}}
        />
        <motion.path
          d="M 40.5 15.5 L 15.5 36.5"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
          initial={{pathLength: 0, opacity: 0.25}}
          animate={{pathLength: 1, opacity: 1}}
          transition={{duration: 0.36, delay: 0.14, ease: [0.22, 1, 0.36, 1]}}
        />
        <motion.path
          d="M 25.5 28.5 L 41.5 48.2"
          stroke={`url(#${bodyGradId})`}
          strokeWidth="11.5"
          strokeLinecap="round"
          initial={{pathLength: 0, opacity: 0.25}}
          animate={{pathLength: 1, opacity: 1}}
          transition={{duration: 0.36, delay: 0.26, ease: [0.22, 1, 0.36, 1]}}
        />
      </g>
    </svg>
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
