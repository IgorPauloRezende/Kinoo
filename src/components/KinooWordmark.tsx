import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import kinooInooUrl from '../assets/kinoo-inoo.png';
import kinooKUrl from '../assets/kinoo-k.png';
import kinooLogoUrl from '../assets/kinoo-logo.png';

export function KinooWordmark({className = ''}: {className?: string}) {
  return (
    <img
      src={kinooLogoUrl}
      alt="Kinoo"
      draggable={false}
      decoding="async"
      className={`block select-none object-contain ${className}`}
    />
  );
}

export function KinooMonogram({className = ''}: {className?: string}) {
  return (
    <img
      src={kinooKUrl}
      alt="Kinoo"
      draggable={false}
      decoding="async"
      className={`block select-none object-contain ${className}`}
    />
  );
}

export function KinooScrollLogo({
  expanded,
  heightClass = 'h-6 sm:h-7',
}: {
  expanded: boolean;
  heightClass?: string;
}) {
  // Exact cropped source ratios: K = 311x240, inoo = 675x240 (seamless at identical height)
  return (
    <span
      role="img"
      aria-label="Kinoo"
      className="inline-flex items-center select-none"
    >
      <img
        src={kinooKUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className={`${heightClass} w-auto shrink-0 object-contain`}
      />

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.span
            key="kinoo-suffix"
            initial={{width: 0, opacity: 0}}
            animate={{width: 'auto', opacity: 1}}
            exit={{width: 0, opacity: 0}}
            transition={{
              width: {duration: 0.72, ease: [0.16, 1, 0.3, 1]},
              opacity: {duration: 0.5, ease: [0.16, 1, 0.3, 1]},
            }}
            className="inline-flex items-center overflow-hidden"
          >
            <motion.img
              src={kinooInooUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              initial={{x: -14, opacity: 0, filter: 'blur(3px)'}}
              animate={{x: 0, opacity: 1, filter: 'blur(0px)'}}
              exit={{x: -10, opacity: 0, filter: 'blur(2px)'}}
              transition={{duration: 0.62, delay: 0.08, ease: [0.16, 1, 0.3, 1]}}
              className={`${heightClass} w-auto max-w-none shrink-0 object-contain`}
            />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function KinooRefreshLoader({
  className = 'w-[250px] sm:w-[340px] md:w-[410px] h-auto',
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className="relative flex flex-col items-center justify-center select-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-40 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(248,1,15,0.22)_0%,transparent_72%)] blur-xl"
        />
        <KinooWordmark className={`relative z-10 ${className}`} />
      </div>
    );
  }

  // Exact pixel split ratios of kinoo-logo.png (986x240): K = 311/986 (31.54%), inoo = 675/986 (68.46%)
  // Starting shift centers K dead-on: (0.5 - 0.3154 / 2) = 0.3423 -> x = +34.23% of total container width
  return (
    <div
      role="img"
      aria-label="Kinoo"
      className="relative flex flex-col items-center justify-center select-none"
    >
      {/* Atmospheric theater radial bloom */}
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
        className="pointer-events-none absolute -inset-x-28 -inset-y-24 bg-[radial-gradient(ellipse_at_center,rgba(248,1,15,0.34)_0%,rgba(160,4,12,0.12)_38%,transparent_72%)] blur-2xl"
      />

      {/* Horizontal anamorphic lens flash */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scaleX: 0.08}}
        animate={{
          opacity: [0, 0.85, 0.22, 0],
          scaleX: [0.08, 1.25, 1.55, 1.75],
        }}
        transition={{
          duration: 0.92,
          delay: 0.14,
          times: [0, 0.28, 0.65, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[2px] w-[420px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(90deg,transparent_0%,rgba(248,1,15,0.65)_22%,rgba(255,215,218,0.95)_50%,rgba(248,1,15,0.65)_78%,transparent_100%)] blur-[1px]"
      />

      {/* Gentle pulsing halo for slower loads */}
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
        className="pointer-events-none absolute h-32 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,40,48,0.22)_0%,transparent_70%)] blur-2xl"
      />

      {/* Exact Kinoo lockup with cinematic pull-back, K glide & inoo emergence */}
      <motion.div
        initial={{scale: 1.26}}
        animate={{scale: [1.26, 1.12, 1]}}
        transition={{
          duration: 1.18,
          times: [0, 0.44, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`relative z-10 aspect-[986/240] ${className}`}
      >
        <motion.div
          initial={{x: '34.23%'}}
          animate={{x: ['34.23%', '34.23%', '0%']}}
          transition={{
            duration: 1.12,
            times: [0, 0.42, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          className="relative flex h-full w-full items-center"
        >
          {/* K monogram ignition */}
          <motion.img
            src={kinooKUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            initial={{opacity: 0, scale: 0.88, filter: 'brightness(1.8) blur(4px)'}}
            animate={{opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)'}}
            transition={{duration: 0.56, ease: [0.16, 1, 0.3, 1]}}
            className="h-full w-[31.54%] shrink-0 object-contain"
          />

          {/* "inoo" smoothly emerges straight out from behind K */}
          <div className="h-full w-[68.46%] shrink-0 overflow-hidden">
            <motion.img
              src={kinooInooUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              initial={{x: '-24%', opacity: 0, filter: 'blur(4px)'}}
              animate={{x: '0%', opacity: 1, filter: 'blur(0px)'}}
              transition={{duration: 0.68, delay: 0.56, ease: [0.16, 1, 0.3, 1]}}
              className="h-full w-full object-contain"
            />
          </div>

          {/* Glossy diagonal sheen masked strictly to the exact new logo silhouette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              WebkitMaskImage: `url(${kinooLogoUrl})`,
              maskImage: `url(${kinooLogoUrl})`,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
          >
            <motion.div
              initial={{x: '-120%', opacity: 0}}
              animate={{x: ['-120%', '220%'], opacity: [0, 0.9, 0]}}
              transition={{duration: 0.82, delay: 1.15, ease: [0.22, 1, 0.36, 1]}}
              className="h-full w-1/3 -skew-x-[22deg] bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.68)_50%,transparent_100%)]"
            />
          </div>
        </motion.div>

        {/* Minimalist crimson cinema horizon filament beneath lockup */}
        <motion.div
          aria-hidden="true"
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
          className="absolute -bottom-3 left-1/2 h-[2px] w-4/5 -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,transparent_0%,rgba(248,1,15,0.65)_30%,rgba(255,230,231,0.95)_50%,rgba(248,1,15,0.65)_70%,transparent_100%)]"
        />
      </motion.div>
    </div>
  );
}

export function KinooCardMark({className = ''}: {className?: string}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 z-10 select-none ${className}`}
    >
      <div className="absolute right-0 top-0 h-14 w-24 bg-[radial-gradient(ellipse_at_top_right,rgba(0,0,0,0.68)_0%,transparent_72%)]" />
      <img
        src={kinooLogoUrl}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute right-2.5 top-2.5 h-[9.5px] sm:h-[11px] w-auto object-contain drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]"
      />
    </div>
  );
}
