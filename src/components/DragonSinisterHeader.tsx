import {type ReactNode} from 'react';

interface DragonNavItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface DragonSinisterHeaderProps {
  navItems: ReadonlyArray<DragonNavItem>;
  rightControls: ReactNode;
}

/**
 * Sinister forged-dragon navigation bar replacing the generic pill header.
 * Features razor-sharp SVG dragon wing/fang brackets, dorsal spine rail,
 * glowing crimson blade line, and Liquid Glass navigation buttons.
 */
export function DragonSinisterHeader({
  navItems,
  rightControls,
}: DragonSinisterHeaderProps) {
  return (
    <header className="relative z-40 w-full">
      {/* Main row: Liquid Glass nav buttons on left, Language/Auth Liquid Glass controls on right */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 px-2 py-2 sm:px-4 md:px-6">
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-2 shrink-0"
        >
          {navItems.map((item) =>
            item.href ? (
              <a
                key={item.label}
                href={item.href}
                className="liquid-glass-nav inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-medium tracking-wide text-white/90 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:border-[#FF5C63]/55 hover:text-white active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                {item.label}
              </a>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="liquid-glass-nav inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-medium tracking-wide text-white/90 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:border-[#FF5C63]/55 hover:text-white active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                {item.label}
              </button>
            ),
          )}
        </nav>

        {/* Mobile compact crest mark so the bar stays balanced on narrow screens */}
        <span
          aria-hidden="true"
          className="flex md:hidden items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] text-[#FF6B70]/90 uppercase select-none"
        >
          <svg viewBox="0 0 28 16" className="h-3.5 w-6 fill-current" aria-hidden="true">
            <path d="M14 0 L18 6 L28 4 L21 10 L24 16 L14 12 L4 16 L7 10 L0 4 L10 6 Z" />
          </svg>
          <span>Kalifix</span>
        </span>

        <div className="relative z-40 ml-auto flex items-center">{rightControls}</div>
      </div>

      {/* Sinister Forged Dragon Spine & Wing-Blade Divider Rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative mt-1 flex w-full items-center select-none"
      >
        {/* Left curved dragon horn & talon bracket */}
        <svg
          viewBox="0 0 110 26"
          fill="none"
          className="h-[18px] sm:h-[24px] w-auto shrink-0 overflow-visible drop-shadow-[0_0_10px_rgba(229,9,20,0.6)]"
        >
          <defs>
            <linearGradient id="df-left-blade" x1="0" y1="13" x2="110" y2="13" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#140204" />
              <stop offset="35%" stopColor="#FF3B43" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          {/* Upper jagged wing horn sweeping back */}
          <path
            d="M2 13 C12 4, 22 1, 34 2 C25 5, 22 8, 24 11 L46 6 C38 9, 36 11, 39 12.5 L62 11 L110 13 L62 15 L39 13.5 C36 15, 38 17, 46 20 L24 15 C22 18, 25 21, 34 24 C22 25, 12 22, 2 13 Z"
            fill="#140305"
            stroke="#FF3B43"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Glowing inner ember fang */}
          <path d="M6 13 L18 9 L14 13 L18 17 Z" fill="#FF3B43" />
          <path d="M24 13 H110" stroke="url(#df-left-blade)" strokeWidth="1.4" />
        </svg>

        {/* Left razor spine line with subtle dorsal spikes */}
        <div className="relative h-[2px] flex-1 bg-gradient-to-r from-[#FF4D55]/90 via-[#E50914] to-[#FF7A80]/95 shadow-[0_0_12px_rgba(229,9,20,0.65)]">
          <div className="hidden sm:block absolute left-[24%] -top-[5px] h-0 w-0 border-x-[4px] border-b-[5px] border-x-transparent border-b-[#FF4D55]/75" />
          <div className="hidden lg:block absolute left-[58%] -top-[4px] h-0 w-0 border-x-[3px] border-b-[4px] border-x-transparent border-b-[#FF7A80]/65" />
        </div>

        {/* Center Sinister Horned Dragon Crest */}
        <svg
          viewBox="0 0 124 32"
          fill="none"
          className="-my-2 h-[26px] sm:h-[32px] w-auto shrink-0 overflow-visible drop-shadow-[0_0_14px_rgba(229,9,20,0.75)]"
        >
          <defs>
            <linearGradient id="df-crest-core" x1="62" y1="2" x2="62" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE5E7" />
              <stop offset="45%" stopColor="#FF3B43" />
              <stop offset="100%" stopColor="#7A040C" />
            </linearGradient>
          </defs>
          {/* Twin swept horns flanking center crest */}
          <path
            d="M62 15 L44 6 C35 2, 24 2, 16 7 C26 7, 34 10, 41 15 L12 16 L41 17 C34 21, 28 23, 21 25 C31 25, 42 22, 50 17 L62 30 L74 17 C82 22, 93 25, 103 25 C96 23, 90 21, 83 17 L112 16 L83 15 C90 10, 98 7, 108 7 C100 2, 89 2, 80 6 Z"
            fill="#120204"
            stroke="#FF3B43"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Sharp downward blade diamond */}
          <path
            d="M62 5 L70 16 L62 28 L54 16 Z"
            fill="url(#df-crest-core)"
          />
          {/* Inner dark obsidian pupil slit */}
          <path d="M62 9.5 L64.2 16 L62 22.5 L59.8 16 Z" fill="#0B0102" />
          {/* Tiny flanking glowing dragon eyes */}
          <path d="M44 15.5 L51 14.2 L48 17.2 Z" fill="#FF6B70" />
          <path d="M80 15.5 L73 14.2 L76 17.2 Z" fill="#FF6B70" />
        </svg>

        {/* Right razor spine line with subtle dorsal spikes */}
        <div className="relative h-[2px] flex-1 bg-gradient-to-l from-[#FF4D55]/90 via-[#E50914] to-[#FF7A80]/95 shadow-[0_0_12px_rgba(229,9,20,0.65)]">
          <div className="hidden sm:block absolute right-[24%] -top-[5px] h-0 w-0 border-x-[4px] border-b-[5px] border-x-transparent border-b-[#FF4D55]/75" />
          <div className="hidden lg:block absolute right-[58%] -top-[4px] h-0 w-0 border-x-[3px] border-b-[4px] border-x-transparent border-b-[#FF7A80]/65" />
        </div>

        {/* Right curved dragon horn & talon bracket (mirrored) */}
        <svg
          viewBox="0 0 110 26"
          fill="none"
          className="h-[18px] sm:h-[24px] w-auto shrink-0 scale-x-[-1] overflow-visible drop-shadow-[0_0_10px_rgba(229,9,20,0.6)]"
        >
          <defs>
            <linearGradient id="df-right-blade" x1="0" y1="13" x2="110" y2="13" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#140204" />
              <stop offset="35%" stopColor="#FF3B43" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          <path
            d="M2 13 C12 4, 22 1, 34 2 C25 5, 22 8, 24 11 L46 6 C38 9, 36 11, 39 12.5 L62 11 L110 13 L62 15 L39 13.5 C36 15, 38 17, 46 20 L24 15 C22 18, 25 21, 34 24 C22 25, 12 22, 2 13 Z"
            fill="#140305"
            stroke="#FF3B43"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M6 13 L18 9 L14 13 L18 17 Z" fill="#FF3B43" />
          <path d="M24 13 H110" stroke="url(#df-right-blade)" strokeWidth="1.4" />
        </svg>
      </div>
    </header>
  );
}
