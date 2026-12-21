import {Bookmark} from 'lucide-react';
import {motion} from 'motion/react';
import type {ReactNode} from 'react';
import type {CatalogNavSection} from './CatalogScreen';

interface MobileBottomNavProps {
  activeSection: CatalogNavSection | null;
  labels: {
    home: string;
    movies: string;
    series: string;
    myList: string;
  };
  onSelectSection: (section: CatalogNavSection) => void;
  profileSlot?: ReactNode;
}

/**
 * Custom cohesive 24x24 streaming icon set (Apple TV / Netflix style):
 * - Início: soft arched pavilion house
 * - Filmes: modern rounded clapperboard with play mark
 * - Séries: layered widescreen episode deck with play mark
 * - Minha Lista: clean classic bookmark ribbon (restored per user preference)
 */
function NavIcon({id, isActive}: {id: CatalogNavSection; isActive: boolean}) {
  if (id === 'home') {
    if (isActive) {
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[20px] w-[20px] shrink-0">
          <path d="M10.42 3.1a2.5 2.5 0 0 1 3.16 0l6.1 5a3.2 3.2 0 0 1 1.17 2.48v7.17A3.25 3.25 0 0 1 17.6 21h-2.9a1 1 0 0 1-1-1v-4.2a1.7 1.7 0 0 0-3.4 0V20a1 1 0 0 1-1 1H6.4a3.25 3.25 0 0 1-3.25-3.25v-7.17A3.2 3.2 0 0 1 4.32 8.1l6.1-5z" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-[20px] w-[20px] shrink-0"
      >
        <path d="M4.2 10.6a2.6 2.6 0 0 1 .95-2l5.6-4.6a2 2 0 0 1 2.5 0l5.6 4.6a2.6 2.6 0 0 1 .95 2v6.65A2.75 2.75 0 0 1 17.05 20h-10.1A2.75 2.75 0 0 1 4.2 17.25v-6.65z" />
        <path d="M9.8 20v-4.1a2.2 2.2 0 0 1 4.4 0V20" />
      </svg>
    );
  }

  if (id === 'movies') {
    if (isActive) {
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[20px] w-[20px] shrink-0">
          <path d="M5.1 4.2a2.2 2.2 0 0 0-1.65 2.65l.45 1.85 3.85-.94L6.8 3.78l-1.7.42z" />
          <path d="M8.6 3.34l.95 3.98 3.7-.9-.95-3.98-3.7.9z" />
          <path d="M14.1 2l.95 3.98 3.7-.9a2.2 2.2 0 0 0-2.66-1.6L14.1 2z" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M3.2 10.1A1.1 1.1 0 0 1 4.3 9h15.4a1.1 1.1 0 0 1 1.1 1.1v7.4A3.5 3.5 0 0 1 17.3 21H6.7a3.5 3.5 0 0 1-3.5-3.5v-7.4zm7.4 2.15a.85.85 0 0 1 1.28-.73l3.35 1.98a.85.85 0 0 1 0 1.46l-3.35 1.98a.85.85 0 0 1-1.28-.73v-3.96z"
          />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-[20px] w-[20px] shrink-0"
      >
        <path d="M3.7 9.8h16.6v7.4a3 3 0 0 1-3 3H6.7a3 3 0 0 1-3-3V9.8z" />
        <path d="M3.9 9.8 3.4 7.7a2 2 0 0 1 1.5-2.4l12-2.75a2 2 0 0 1 2.4 1.5l.45 2" />
        <path d="M7.9 4.75l2.2 3.1" />
        <path d="M12.9 3.6l2.2 3.1" />
        <path d="M10.8 13.1l3.3 1.95-3.3 1.95v-3.9z" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (id === 'series') {
    if (isActive) {
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[20px] w-[20px] shrink-0">
          <rect x="6" y="3.2" width="12" height="1.8" rx="0.9" opacity="0.6" />
          <rect x="4" y="6.1" width="16" height="1.8" rx="0.9" opacity="0.82" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2.25 12.2A3.2 3.2 0 0 1 5.45 9h13.1a3.2 3.2 0 0 1 3.2 3.2v5.6A3.2 3.2 0 0 1 18.55 21H5.45a3.2 3.2 0 0 1-3.2-3.2v-5.6zm8.25.62a.8.8 0 0 1 1.22-.68l3.55 2.18a.8.8 0 0 1 0 1.36l-3.55 2.18a.8.8 0 0 1-1.22-.68v-4.36z"
          />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-[20px] w-[20px] shrink-0"
      >
        <path d="M6.8 4h10.4" />
        <path d="M4.8 6.8h14.4" />
        <rect x="2.75" y="9.5" width="18.5" height="11" rx="2.9" />
        <path d="M10.4 12.9l3.7 2.1-3.7 2.1v-4.2z" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // Clean classic Bookmark ribbon for Minha Lista
  return (
    <Bookmark
      className={`h-[19px] w-[19px] shrink-0 ${isActive ? 'fill-current' : ''}`}
      strokeWidth={isActive ? 1.8 : 1.75}
    />
  );
}

export function MobileBottomNav({
  activeSection,
  labels,
  onSelectSection,
  profileSlot,
}: MobileBottomNavProps) {
  const leftItems: ReadonlyArray<{id: CatalogNavSection; label: string}> = [
    {id: 'home', label: labels.home},
    {id: 'movies', label: labels.movies},
  ];
  const rightItems: ReadonlyArray<{id: CatalogNavSection; label: string}> = [
    {id: 'series', label: labels.series},
    {id: 'myList', label: labels.myList},
  ];

  const renderNavItem = ({id, label}: {id: CatalogNavSection; label: string}) => {
    const isActive = activeSection === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectSection(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative z-10 flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 transition-colors duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
          isActive ? 'text-white' : 'text-white/60 hover:text-white/90'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="mobile-nav-glass-pill"
            aria-hidden="true"
            className="liquid-glass-nav-active pointer-events-none absolute inset-0 rounded-full"
            initial={false}
            transition={{type: 'spring', stiffness: 420, damping: 34}}
          />
        )}
        <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
          <NavIcon id={id} isActive={isActive} />
          <span
            className={`max-w-full truncate text-[10px] leading-tight tracking-[-0.01em] ${
              isActive ? 'font-semibold text-white' : 'font-normal text-white/65'
            }`}
          >
            {label}
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] md:hidden">
      <nav
        aria-label={labels.home}
        className="liquid-glass-nav pointer-events-auto mx-auto max-w-[440px] rounded-full px-1.5 py-1.5"
      >
        <div
          className={`grid items-center gap-0.5 ${
            profileSlot ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {leftItems.map(renderNavItem)}
          {profileSlot && (
            <div className="relative z-10 flex items-center justify-center">
              {profileSlot}
            </div>
          )}
          {rightItems.map(renderNavItem)}
        </div>
      </nav>
    </div>
  );
}
