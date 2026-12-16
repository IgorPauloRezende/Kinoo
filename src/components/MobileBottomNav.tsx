import {Bookmark, Film, Home, Tv} from 'lucide-react';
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
}

export function MobileBottomNav({
  activeSection,
  labels,
  onSelectSection,
}: MobileBottomNavProps) {
  const items: ReadonlyArray<{
    id: CatalogNavSection;
    label: string;
    Icon: typeof Home;
  }> = [
    {id: 'home', label: labels.home, Icon: Home},
    {id: 'movies', label: labels.movies, Icon: Film},
    {id: 'series', label: labels.series, Icon: Tv},
    {id: 'myList', label: labels.myList, Icon: Bookmark},
  ];

  return (
    <nav
      aria-label={labels.home}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.09] bg-[#0a0a0d]/[0.92] backdrop-blur-2xl backdrop-saturate-150 pb-safe md:hidden"
    >
      <div className="grid h-14 grid-cols-4 items-stretch">
        {items.map(({id, label, Icon}) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSection(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E50914] cursor-pointer ${
                isActive ? 'text-white' : 'text-white/55 hover:text-white/85'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 h-[2.5px] w-7 -translate-x-1/2 rounded-b-full bg-[#E50914]"
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] transition-transform duration-150 ${
                  isActive ? 'scale-105 text-white' : ''
                }`}
                strokeWidth={isActive ? 2.3 : 1.9}
              />
              <span className="max-w-full truncate text-[10.5px] font-semibold leading-tight tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
