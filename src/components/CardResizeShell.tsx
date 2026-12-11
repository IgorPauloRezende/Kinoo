import {motion, useReducedMotion} from 'motion/react';
import {type ReactNode, useEffect, useRef, useState} from 'react';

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
    filter: 'blur(6px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.34,
      ease: CARD_RESIZE_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.98,
    filter: 'blur(4px)',
    transition: {
      duration: 0.2,
      ease: CARD_RESIZE_EASE,
    },
  },
};

export function CardResizeShell({children, className = ''}: CardResizeShellProps) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const hasMeasuredRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const el = innerRef.current;
    if (!el || prefersReducedMotion) {
      setHeight('auto');
      return;
    }

    const updateHeight = () => {
      const next = el.getBoundingClientRect().height;
      if (next > 0) {
        setHeight(next);
        hasMeasuredRef.current = true;
      }
    };

    updateHeight();

    const observer = new ResizeObserver(() => {
      updateHeight();
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={false}
      animate={{height}}
      transition={{
        height: {
          duration: hasMeasuredRef.current ? 0.38 : 0,
          ease: CARD_RESIZE_EASE,
        },
      }}
      className={`overflow-hidden ${className}`}
    >
      <div ref={innerRef}>{children}</div>
    </motion.div>
  );
}
