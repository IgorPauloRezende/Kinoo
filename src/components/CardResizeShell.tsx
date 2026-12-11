import {type ReactNode} from 'react';

interface CardResizeShellProps {
  children: ReactNode;
  className?: string;
}

export const CARD_RESIZE_EASE = [0.22, 1, 0.36, 1] as const;

export const CARD_RESIZE_VARIANTS = {
  initial: {
    opacity: 0,
    y: 10,
    scale: 0.975,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.34,
      ease: CARD_RESIZE_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.98,
    transition: {
      duration: 0.2,
      ease: CARD_RESIZE_EASE,
    },
  },
};

export function CardResizeShell({children, className = ''}: CardResizeShellProps) {
  return className ? <div className={className}>{children}</div> : <>{children}</>;
}
