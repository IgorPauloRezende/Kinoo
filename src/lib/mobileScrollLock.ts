import {useEffect} from 'react';

let activeMobileLocks = 0;
let savedHtmlOverflow = '';
let savedBodyOverflow = '';

function acquireScrollLock() {
  if (typeof document === 'undefined') return;
  if (activeMobileLocks === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  activeMobileLocks += 1;
}

function releaseScrollLock() {
  if (typeof document === 'undefined' || activeMobileLocks === 0) return;
  activeMobileLocks -= 1;
  if (activeMobileLocks === 0) {
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
  }
}

export function useMobileScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const mq = window.matchMedia('(max-width: 639px)');
    let locked = false;

    const syncLock = () => {
      if (mq.matches && !locked) {
        acquireScrollLock();
        locked = true;
      } else if (!mq.matches && locked) {
        releaseScrollLock();
        locked = false;
      }
    };

    syncLock();
    mq.addEventListener('change', syncLock);
    return () => {
      mq.removeEventListener('change', syncLock);
      if (locked) {
        releaseScrollLock();
        locked = false;
      }
    };
  }, [active]);
}
