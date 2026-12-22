import {motion, useReducedMotion} from 'motion/react';

// Logos temporarily hidden per user request while keeping exports intact for callers.
export function KalifixWordmark(_props: {className?: string}) {
  return null;
}

export function KalifixMonogram(_props: {className?: string}) {
  return null;
}

export const KinooWordmark = KalifixWordmark;
export const KinooMonogram = KalifixMonogram;

export function KinooScrollLogo(_props: {
  expanded?: boolean;
  heightClass?: string;
}) {
  return null;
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
      <div
        aria-hidden="true"
        className={`liquid-glass-nav h-12 w-12 rounded-full ${className}`}
      />
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{opacity: 0, scale: 0.9}}
      animate={{opacity: [0.65, 1, 0.65], scale: [0.96, 1.04, 0.96]}}
      transition={{duration: 1.4, repeat: Infinity, ease: 'easeInOut'}}
      className="liquid-glass-nav h-12 w-12 rounded-full shadow-[0_0_28px_rgba(229,9,20,0.35)]"
    />
  );
}

export const KalifixRefreshLoader = KinooRefreshLoader;

export function KinooCardMark(_props: {className?: string}) {
  return null;
}

export const KalifixCardMark = KinooCardMark;
