import {motion, useScroll, useSpring} from 'motion/react';
import type {ReactNode} from 'react';

export const CINEMA_EASE = [0.16, 1, 0.3, 1] as const;

/** Safe viewport trigger so tall or mobile sections never remain stuck invisible. */
export const VIEWPORT_ONCE = {once: true, amount: 'some' as const};

interface FadeUpRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  immediate?: boolean;
}

export function FadeUpReveal({
  children,
  className,
  delay = 0,
  duration = 0.65,
  distance = 26,
  immediate = false,
}: FadeUpRevealProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{opacity: 0, y: distance}}
        animate={{opacity: 1, y: 0}}
        transition={{duration, delay, ease: CINEMA_EASE}}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{opacity: 0, y: distance}}
      whileInView={{opacity: 1, y: 0}}
      viewport={VIEWPORT_ONCE}
      transition={{duration, delay, ease: CINEMA_EASE}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MaskedLineRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
}

/** Editorial masked line reveal where headline lines rise cleanly from below. */
export function MaskedLineReveal({
  children,
  className,
  delay = 0,
  duration = 0.78,
}: MaskedLineRevealProps) {
  return (
    <span className={`block overflow-hidden pb-[0.06em] -mb-[0.06em] ${className ?? ''}`}>
      <motion.span
        className="block will-change-transform"
        initial={{y: '110%', opacity: 0}}
        animate={{y: '0%', opacity: 1}}
        transition={{duration, delay, ease: CINEMA_EASE}}
      >
        {children}
      </motion.span>
    </span>
  );
}

interface ScaleImageRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  immediate?: boolean;
}

export function ScaleImageReveal({
  children,
  className,
  delay = 0,
  duration = 0.72,
  immediate = false,
}: ScaleImageRevealProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{opacity: 0, scale: 1.05, y: 16}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration, delay, ease: CINEMA_EASE}}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{opacity: 0, scale: 1.04, y: 18}}
      whileInView={{opacity: 1, scale: 1, y: 0}}
      viewport={VIEWPORT_ONCE}
      transition={{duration, delay, ease: CINEMA_EASE}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressHairline() {
  const {scrollYProgress} = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{scaleX, transformOrigin: '0% 50%'}}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-gradient-to-r from-[#8f0610] via-[#E50914] to-[#ff4d55]"
    />
  );
}
