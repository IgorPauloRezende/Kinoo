import {Check, ChevronDown, ChevronLeft, ChevronRight, Film, Languages, Plus, Search, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useCallback, useEffect, useId, useRef, useState} from 'react';
import {LANGUAGE_OPTIONS, type Language, type Translations, type TrendingItem} from '../i18n';
import {fetchTmdbTrending, searchTmdbCatalog} from '../lib/tmdbClient';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';
import {CINEMA_EASE, FadeUpReveal, VIEWPORT_ONCE} from './CinemaMotion';
import {CountryFlag} from './CountryFlag';
import {KinooMonogram} from './KinooWordmark';
import {PersonalizedTitleArtwork} from './PersonalizedTitleArtwork';
import {PWAInstallButton} from './PWAInstallControls';

interface LowerSectionsProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  languageAria: string;
  landing: Translations['landing'];
  onOpenPlans: () => void;
  onStartWithEmail: (email: string) => void;
  onOpenLogin: () => void;
  onSelectTitle: (item: TrendingItem) => void;
}

function PromoPopcornPassIllustration() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const boardGrad = `kinoo-clap-board-${uid}`;
  const armGrad = `kinoo-clap-arm-${uid}`;
  const rimGrad = `kinoo-clap-rim-${uid}`;
  const orbGrad = `kinoo-promo-orb-${uid}`;

  return (
    <svg
      viewBox="0 0 74 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-14 w-auto shrink-0 overflow-visible drop-shadow-[0_12px_26px_rgba(229,9,20,0.34)]"
    >
      <defs>
        <linearGradient id={boardGrad} x1="12" y1="22" x2="62" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A0205" />
          <stop offset="55%" stopColor="#5E040D" />
          <stop offset="100%" stopColor="#B80713" />
        </linearGradient>
        <linearGradient id={armGrad} x1="12" y1="10" x2="60" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#260307" />
          <stop offset="55%" stopColor="#B80714" />
          <stop offset="100%" stopColor="#FF2830" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="10" y1="12" x2="62" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A7F" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#E50914" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#7A040C" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id={orbGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF474E" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#E50914" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="37" cy="34" r="28" fill={`url(#${orbGrad})`} />

      <g transform="rotate(-13 13 24)">
        <rect
          x="12"
          y="13"
          width="48"
          height="10.5"
          rx="3"
          fill={`url(#${armGrad})`}
          stroke="#FF6368"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <path
          d="M21 13.5 L26 23 M33 13.5 L38 23 M45 13.5 L50 23"
          stroke="#0C0102"
          strokeOpacity="0.65"
          strokeWidth="3.4"
          strokeLinecap="butt"
        />
      </g>

      <rect
        x="12"
        y="24"
        width="49"
        height="31"
        rx="5.5"
        fill={`url(#${boardGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1.4"
      />

      <path
        d="M16 25.5 H35 L23 53.5 H16.5 C14.6 53.5 13.5 52.3 13.5 50.5 V28 C13.5 26.6 14.6 25.5 16 25.5 Z"
        fill="#FFFFFF"
        fillOpacity="0.08"
      />

      <circle cx="17.5" cy="24" r="2.2" fill="#090102" stroke="#FF7075" strokeWidth="1.1" />

      <path
        d="M32.5 33.2 L44.5 39.5 L32.5 45.8 Z"
        fill="#FFF3F4"
        stroke="#FF5258"
        strokeOpacity="0.45"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReasonIcon({kind}: {kind: 'tv' | 'offline' | 'everywhere' | 'kids'}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `kinoo-reason-${kind}-${uid}`;
  const orbId = `kinoo-reason-orb-${kind}-${uid}`;

  if (kind === 'tv') {
    return (
      <svg viewBox="0 0 64 56" fill="none" aria-hidden="true" className="h-12 w-auto overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="8" y1="10" x2="56" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B0204" />
            <stop offset="65%" stopColor="#8A0614" />
            <stop offset="100%" stopColor="#FF2830" />
          </linearGradient>
          <radialGradient id={orbId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF5258" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="34" cy="28" r="24" fill={`url(#${orbId})`} />
        <rect
          x="8"
          y="10"
          width="48"
          height="31"
          rx="4.5"
          fill={`url(#${gradId})`}
          stroke="#FF4D54"
          strokeWidth="1.4"
        />
        <path d="M14 13 H28 L18 39 H12 Z" fill="#FFFFFF" fillOpacity="0.08" />
        <path d="M32 41 V47 M21 47 H43" stroke="#FF3B43" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'offline') {
    return (
      <svg viewBox="0 0 60 60" fill="none" aria-hidden="true" className="h-12 w-auto overflow-visible">
        <defs>
          <radialGradient id={gradId} cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#160103" />
            <stop offset="60%" stopColor="#9C0410" />
            <stop offset="100%" stopColor="#FF2830" />
          </radialGradient>
          <radialGradient id={orbId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF5258" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="30" cy="30" r="26" fill={`url(#${orbId})`} />
        <circle cx="30" cy="30" r="20" fill={`url(#${gradId})`} stroke="#FF4D54" strokeWidth="1.5" />
        <path
          d="M30 20 V38 M23.5 32 L30 38.5 L36.5 32"
          stroke="#FFE6E8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === 'everywhere') {
    const seg1Grad = `kinoo-scope-s1-${uid}`;
    const seg2Grad = `kinoo-scope-s2-${uid}`;
    const rimGrad = `kinoo-scope-rim-${uid}`;
    const lensGrad = `kinoo-scope-lens-${uid}`;
    const starPath =
      'M0 -4.2 L1.15 -1.45 L4.1 -1.25 L1.85 0.7 L2.55 3.6 L0 2.05 L-2.55 3.6 L-1.85 0.7 L-4.1 -1.25 L-1.15 -1.45 Z';

    return (
      <svg viewBox="0 0 64 60" fill="none" aria-hidden="true" className="h-12 w-auto overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="-9.2" y1="0" x2="9.2" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5258" />
            <stop offset="28%" stopColor="#FF1F27" />
            <stop offset="68%" stopColor="#B80514" />
            <stop offset="100%" stopColor="#5C020B" />
          </linearGradient>
          <linearGradient id={seg2Grad} x1="-6.4" y1="0" x2="6.4" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E51424" />
            <stop offset="45%" stopColor="#9E0514" />
            <stop offset="100%" stopColor="#4A020A" />
          </linearGradient>
          <linearGradient id={seg1Grad} x1="-4.4" y1="0" x2="4.4" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8081C" />
            <stop offset="55%" stopColor="#700310" />
            <stop offset="100%" stopColor="#320107" />
          </linearGradient>
          <linearGradient id={rimGrad} x1="-9.6" y1="-19" x2="9.6" y2="-10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFD4D8" />
            <stop offset="50%" stopColor="#FF6B78" />
            <stop offset="100%" stopColor="#B80618" />
          </linearGradient>
          <radialGradient id={lensGrad} cx="36%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#FFF0F2" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#FF8A96" stopOpacity="0.88" />
            <stop offset="65%" stopColor="#8A0518" />
            <stop offset="100%" stopColor="#260106" />
          </radialGradient>
          <radialGradient id={orbId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF3B43" stopOpacity="0.58" />
            <stop offset="60%" stopColor="#E50914" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="38" cy="23" r="22" fill={`url(#${orbId})`} />
        <path d={starPath} transform="translate(21 15) scale(0.72) rotate(-12)" fill="#FF3B36" />
        <path d={starPath} transform="translate(14 28) scale(0.86) rotate(14)" fill="#E01148" />
        <path d={starPath} transform="translate(47 47) scale(0.95) rotate(-8)" fill="#E50914" />

        <g transform="translate(33 31) rotate(48)">
          <rect x="-4.3" y="13" width="8.6" height="8.5" rx="2.4" fill={`url(#${seg1Grad})`} />
          <path d="M -6.4 5.5 H 6.4 V 14.5 C 6.4 16.3, -6.4 16.3, -6.4 14.5 Z" fill={`url(#${seg2Grad})`} />
          <path d="M -9.2 -14.5 H 9.2 V 6.2 C 9.2 8.8, -9.2 8.8, -9.2 6.2 Z" fill={`url(#${gradId})`} />
          <path d="M -8.4 6.1 C -4 8, 4 8, 8.4 6.1" stroke="#FF7A82" strokeOpacity="0.28" strokeWidth="0.9" />
          <ellipse cx="0" cy="-14.5" rx="9.6" ry="4.7" fill={`url(#${rimGrad})`} />
          <ellipse cx="0" cy="-14.5" rx="7.2" ry="3.3" fill={`url(#${lensGrad})`} />
          <path d="M -4.4 -15.4 C -2.2 -16.8, 2 -16.8, 4.2 -15.4" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.15" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 58" fill="none" aria-hidden="true" className="h-12 w-auto overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="12" y1="14" x2="54" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8E0518" />
          <stop offset="55%" stopColor="#D6081B" />
          <stop offset="100%" stopColor="#FF3B43" />
        </linearGradient>
        <radialGradient id={orbId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF5258" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="34" cy="30" r="24" fill={`url(#${orbId})`} />
      <g transform="rotate(-10 24 26)">
        <rect x="12" y="13" width="24" height="24" rx="6" fill="#2A0207" stroke="#A60612" strokeWidth="1.3" />
        <circle cx="20" cy="22" r="1.6" fill="#FF7076" />
        <circle cx="28" cy="22" r="1.6" fill="#FF7076" />
        <path d="M19.5 28 C21.5 30.5, 26.5 30.5, 28.5 28" stroke="#FF7076" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 40 34)">
        <rect x="27" y="21" width="26" height="26" rx="6.5" fill={`url(#${gradId})`} stroke="#FF6B70" strokeWidth="1.2" />
        <circle cx="35.5" cy="30.5" r="1.7" fill="#FFE6E8" />
        <circle cx="44.5" cy="30.5" r="1.7" fill="#FFE6E8" />
        <path d="M34.5 37 C37 40, 43 40, 45.5 37" stroke="#FFE6E8" strokeWidth="1.7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function TrendingPosterCard({
  item,
  onSelect,
  showRank = true,
}: {
  item: TrendingItem;
  onSelect: (item: TrendingItem) => void;
  showRank?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rimGradId = `kinoo-rank-rim-${uid}`;
  const bodyGradId = `kinoo-rank-body-${uid}`;
  const sheenGradId = `kinoo-rank-sheen-${uid}`;
  const outerRimMaskId = `kinoo-rank-mask-${uid}`;
  const glowFilterId = `kinoo-rank-glow-${uid}`;
  const isDoubleDigit = item.rank >= 10;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={item.title}
      className={`group relative flex shrink-0 items-end text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5C63] rounded-2xl active:scale-[0.98] sm:active:scale-100 transition-transform duration-150 cursor-pointer hover:z-10 ${
        showRank
          ? isDoubleDigit
            ? 'w-[214px] pl-[76px] sm:w-[292px] sm:pl-[108px] md:w-[316px] md:pl-[118px]'
            : 'w-[190px] pl-[50px] sm:w-[260px] sm:pl-[74px] md:w-[280px] md:pl-[82px]'
          : 'w-[156px] sm:w-[200px] md:w-[212px]'
      }`}
    >
      {/* Sculptural Liquid Glass Top-10 SVG numeral tucked behind the left edge */}
      {showRank && (
        <svg
          viewBox={isDoubleDigit ? '0 0 185 150' : '0 0 116 150'}
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 bottom-0 z-0 overflow-visible select-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:-translate-x-2 ${
            isDoubleDigit
              ? 'h-[126px] w-[140px] sm:h-[184px] sm:w-[204px] md:h-[202px] md:w-[224px]'
              : 'h-[130px] w-[98px] sm:h-[190px] sm:w-[144px] md:h-[208px] md:w-[156px]'
          }`}
        >
          <defs>
            <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="32%" stopColor="#DCE8FF" stopOpacity="0.11" />
              <stop offset="68%" stopColor="#121622" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="38%" stopColor="#E4EEFF" stopOpacity="0.50" />
              <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id={sheenGradId} x1="0" y1="0" x2="116" y2="150" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="62%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.14" />
            </linearGradient>
            <mask
              id={outerRimMaskId}
              maskUnits="userSpaceOnUse"
              x="-40"
              y="-40"
              width="280"
              height="240"
            >
              <rect x="-40" y="-40" width="280" height="240" fill="white" />
              <text
                x={isDoubleDigit ? 90 : 54}
                y="138"
                textAnchor="middle"
                fill="black"
                style={{
                  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                  fontWeight: 800,
                  fontSize: isDoubleDigit ? '156px' : '178px',
                  letterSpacing: isDoubleDigit ? '-0.11em' : '-0.06em',
                }}
              >
                {item.rank}
              </text>
            </mask>
            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.68" />
            </filter>
          </defs>

          <g filter={`url(#${glowFilterId})`}>
            <text
              x={isDoubleDigit ? 90 : 54}
              y="138"
              textAnchor="middle"
              fill="none"
              stroke={`url(#${rimGradId})`}
              strokeWidth="4.8"
              strokeLinejoin="round"
              mask={`url(#${outerRimMaskId})`}
              style={{
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                fontWeight: 800,
                fontSize: isDoubleDigit ? '156px' : '178px',
                letterSpacing: isDoubleDigit ? '-0.11em' : '-0.06em',
              }}
            >
              {item.rank}
            </text>
            <text
              x={isDoubleDigit ? 90 : 54}
              y="138"
              textAnchor="middle"
              fill={`url(#${bodyGradId})`}
              style={{
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                fontWeight: 800,
                fontSize: isDoubleDigit ? '156px' : '178px',
                letterSpacing: isDoubleDigit ? '-0.11em' : '-0.06em',
              }}
            >
              {item.rank}
            </text>
            <text
              x={isDoubleDigit ? 90 : 54}
              y="138"
              textAnchor="middle"
              fill={`url(#${sheenGradId})`}
              style={{
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                fontWeight: 800,
                fontSize: isDoubleDigit ? '156px' : '178px',
                letterSpacing: isDoubleDigit ? '-0.11em' : '-0.06em',
              }}
            >
              {item.rank}
            </text>
          </g>
        </svg>
      )}

      {/* Clean borderless squircle poster matching reference photo */}
      <div className="relative z-10 aspect-[2/3] w-full">
        <div className="relative h-full w-full transform-gpu [backface-visibility:hidden] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:-translate-y-2.5 sm:group-hover:scale-[1.04] group-active:scale-[0.99]">
          <div className="relative h-full w-full overflow-hidden rounded-[20px] sm:rounded-[22px] bg-[#0E0E12] shadow-[0_18px_42px_rgba(0,0,0,0.78)]">
            <PersonalizedTitleArtwork
              item={item}
              sizes="(max-width: 639px) 140px, (max-width: 1023px) 192px, 206px"
              imageClassName="h-full w-full object-cover object-center transform-gpu will-change-transform [backface-visibility:hidden]"
              fallback={
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#141418] p-4 text-center">
                  <Film className="h-7 w-7 text-white/45" />
                  <span className="font-display text-sm font-bold text-white">{item.title}</span>
                </div>
              }
            />

            <KinooMonogram className="pointer-events-none absolute left-3 top-3 z-10 h-[28px] sm:h-[34px] w-auto drop-shadow-[0_3px_8px_rgba(0,0,0,0.92)]" />
          </div>
        </div>
      </div>
    </button>
  );
}

export function LowerSections({
  language,
  onChangeLanguage,
  languageAria,
  landing,
  onOpenPlans,
  onStartWithEmail,
  onOpenLogin,
  onSelectTitle,
}: LowerSectionsProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railNode, setRailNode] = useState<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [bottomEmail, setBottomEmail] = useState('');
  const [bottomError, setBottomError] = useState('');
  const [footerInfo, setFooterInfo] = useState<string | null>(null);
  const [footerLangOpen, setFooterLangOpen] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [liveTrending, setLiveTrending] = useState<TrendingItem[] | null>(null);
  const [searchResults, setSearchResults] = useState<TrendingItem[] | null>(null);
  const [isTrendingLoading, setIsTrendingLoading] = useState(true);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [tmdbReloadTick, setTmdbReloadTick] = useState(0);
  const footerLangRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  const handleRailRef = useCallback((node: HTMLDivElement | null) => {
    railRef.current = node;
    setRailNode(node);
  }, []);

  const updateScrollButtons = () => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const scheduleScrollButtons = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      updateScrollButtons();
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    setIsTrendingLoading(true);

    fetchTmdbTrending(language, mediaFilter, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setLiveTrending(items && items.length > 0 ? items : null);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLiveTrending(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsTrendingLoading(false);
        }
      });

    return () => controller.abort();
  }, [language, mediaFilter, tmdbReloadTick]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      setIsSearchLoading(false);
      return;
    }

    setIsSearchLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchTmdbCatalog(trimmed, language, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setSearchResults(items ?? []);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearchResults([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchLoading(false);
          }
        });
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, language]);

  const isSearching = searchQuery.trim().length > 0;
  const isLoadingRail = isSearching ? isSearchLoading : isTrendingLoading;
  const displayedItems = isSearching ? (searchResults ?? []) : (liveTrending ?? []);

  useEffect(() => {
    if (!railNode) return;
    railNode.scrollTo({left: 0});
    railNode.addEventListener('scroll', scheduleScrollButtons, {passive: true});
    const id = window.requestAnimationFrame(updateScrollButtons);
    window.addEventListener('resize', scheduleScrollButtons, {passive: true});
    return () => {
      railNode.removeEventListener('scroll', scheduleScrollButtons);
      window.cancelAnimationFrame(id);
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
      window.removeEventListener('resize', scheduleScrollButtons);
    };
  }, [railNode, displayedItems.length, isSearching, mediaFilter, isLoadingRail]);

  useEffect(() => {
    if (!footerLangOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (footerLangRef.current && !footerLangRef.current.contains(e.target as Node)) {
        setFooterLangOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside, {passive: true});
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [footerLangOpen]);

  const getRailSnapPoints = (el: HTMLDivElement): number[] => {
    const maxScroll = Math.max(0, Math.round(el.scrollWidth - el.clientWidth));
    if (maxScroll <= 4) return [0];

    const cards = Array.from(el.children) as HTMLElement[];
    if (cards.length === 0) return [0, maxScroll];

    const railRect = el.getBoundingClientRect();
    const railPadLeft = parseFloat(window.getComputedStyle(el).paddingLeft) || 0;
    const cardPositions = cards.map((card) => {
      const rect = card.getBoundingClientRect();
      const left = rect.left - railRect.left + el.scrollLeft;
      return {left, right: left + rect.width};
    });

    const anchors: number[] = [0];
    let cursor = 0;

    for (let guard = 0; guard < cardPositions.length; guard++) {
      const viewportRight = cursor + el.clientWidth;
      const nextCard = cardPositions.find(
        (card) => card.left > cursor + 8 && card.right > viewportRight - 4,
      );

      if (!nextCard) break;

      const nextAnchor = Math.min(
        maxScroll,
        Math.max(0, Math.round(nextCard.left - railPadLeft)),
      );
      if (nextAnchor <= cursor + 8) break;

      anchors.push(nextAnchor);
      if (nextAnchor >= maxScroll - 4) break;
      cursor = nextAnchor;
    }

    if (anchors[anchors.length - 1] < maxScroll - 4) {
      anchors.push(maxScroll);
    }

    return anchors;
  };

  const scrollRail = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const anchors = getRailSnapPoints(el);
    const current = el.scrollLeft;

    const target =
      direction === 'right'
        ? (anchors.find((pos) => pos > current + 10) ?? anchors[anchors.length - 1])
        : ([...anchors].reverse().find((pos) => pos < current - 10) ?? 0);

    el.scrollTo({
      left: target,
      behavior: 'smooth',
    });
  };

  const handleBottomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = bottomEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setBottomError(landing.bottomCtaError);
      return;
    }
    setBottomError('');
    onStartWithEmail(trimmed);
  };

  const handleFooterAction = (
    action: 'faq' | 'trending' | 'subscribe' | 'login' | 'info',
    infoText?: string,
  ) => {
    if (action === 'faq') {
      document.getElementById('kinoo-faq')?.scrollIntoView({behavior: 'smooth'});
    } else if (action === 'trending') {
      document.getElementById('kinoo-trending')?.scrollIntoView({behavior: 'smooth'});
    } else if (action === 'subscribe') {
      onOpenPlans();
    } else if (action === 'login') {
      onOpenLogin();
    } else if (infoText) {
      setFooterInfo(infoText);
    }
  };

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.label ?? 'Português';

  return (
    <div className="relative z-10 w-full bg-[#050507] text-white pt-10 sm:pt-14 pb-20 overflow-x-clip">
      {/* Soft ambient crimson glow pools behind floating Liquid Glass sections */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-16 right-[12%] h-[360px] w-[540px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.16)_0%,transparent_72%)] blur-3xl" />
        <div className="absolute top-[38%] -left-36 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(229,9,20,0.13)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute top-[64%] right-[-6%] h-[420px] w-[540px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.14)_0%,transparent_72%)] blur-3xl" />
        <div className="absolute bottom-[4%] left-[18%] h-[340px] w-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,40,52,0.10)_0%,transparent_72%)] blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-7 md:px-10">
        {/* 1. "EM ALTA" Shelf Header */}
        <section id="kinoo-trending" className="scroll-mt-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
              <h2 className="font-condensed text-[clamp(2.35rem,4.4vw,3.65rem)] font-extrabold leading-[0.9] tracking-[-0.02em] text-[#F7F5F2] uppercase">
                {isSearching ? landing.searchResultsTitle : landing.trendingTitle}
              </h2>

              <div className="flex flex-wrap items-center gap-2 pb-0.5">
                {!isSearching && (
                  <div
                    role="tablist"
                    aria-label={landing.trendingTitle}
                    className="inline-flex items-center gap-2"
                  >
                    {(['all', 'movie', 'tv'] as const).map((filterKey) => {
                      const active = mediaFilter === filterKey;
                      return (
                        <button
                          key={filterKey}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            if (filterKey !== mediaFilter) {
                              setIsTrendingLoading(true);
                              setMediaFilter(filterKey);
                            }
                          }}
                          className={`relative inline-flex min-h-[38px] items-center justify-center rounded-full px-4 text-xs transition-[transform,color,border-color] duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer whitespace-nowrap ${
                            active
                              ? 'font-semibold text-white'
                              : 'liquid-glass-nav font-medium text-white/75 hover:text-white hover:border-white/35'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="landing-trending-glass-pill"
                              transition={{type: 'spring', stiffness: 420, damping: 34}}
                              className="liquid-glass-btn-primary pointer-events-none absolute inset-0 rounded-full"
                            />
                          )}
                          <span className="relative z-10">
                            {landing.trendingFilters[filterKey]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                    <div className="relative w-full sm:w-[228px]">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          const next = e.target.value;
                          setSearchQuery(next);
                          if (next.trim()) {
                            setIsSearchLoading(true);
                          } else {
                            setIsSearchLoading(false);
                            setSearchResults(null);
                          }
                        }}
                        placeholder={landing.searchPlaceholder}
                        aria-label={landing.searchPlaceholder}
                        className="liquid-glass-input h-10 w-full rounded-full pl-10 pr-10 text-xs sm:text-sm text-white placeholder:text-white/50 transition-colors focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setIsSearchLoading(false);
                            setSearchResults(null);
                          }}
                          aria-label={landing.clearSearchAria}
                          className="liquid-glass-nav absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-white/85 hover:text-white hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Two clear crystal Liquid Glass arrow buttons (< >) */}
                <div className="flex items-center gap-2.5 self-start lg:self-end shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollRail('left')}
                    disabled={!canScrollLeft || isLoadingRail || displayedItems.length === 0}
                    aria-label={landing.scrollLeftAria}
                    className={`liquid-glass-nav inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full text-white transition-[transform,opacity,border-color] duration-200 ${
                      !canScrollLeft || isLoadingRail || displayedItems.length === 0
                        ? 'opacity-40 cursor-not-allowed'
                        : 'hover:scale-105 hover:border-white/45 active:scale-95 cursor-pointer'
                    }`}
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={2.4} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRail('right')}
                    disabled={!canScrollRight || isLoadingRail || displayedItems.length === 0}
                    aria-label={landing.scrollRightAria}
                    className={`liquid-glass-nav inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full text-white transition-[transform,opacity,border-color] duration-200 ${
                      !canScrollRight || isLoadingRail || displayedItems.length === 0
                        ? 'opacity-40 cursor-not-allowed'
                        : 'hover:scale-105 hover:border-white/45 active:scale-95 cursor-pointer'
                    }`}
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
                  </button>
                </div>
              </div>

              {/* Live TMDB Poster Rail */}
              <div className="relative mt-7">
                <CardResizeShell>
                  <AnimatePresence mode="wait">
                    {isLoadingRail ? (
                      <motion.div
                        key="rail-loading"
                        variants={CARD_RESIZE_VARIANTS}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        aria-busy="true"
                        className="no-scrollbar -mt-2 -mb-4 flex items-stretch gap-3.5 sm:gap-5 overflow-hidden pt-4 pb-8 pl-2 pr-4 sm:pr-6"
                      >
                        {Array.from({length: 6}).map((_, idx) => (
                          <div
                            key={idx}
                            className={`shrink-0 ${
                              isSearching
                                ? 'w-[156px] sm:w-[200px] md:w-[212px]'
                                : 'w-[164px] pl-6 sm:w-[224px] md:w-[238px]'
                            }`}
                          >
                            <div className="t-card-skeleton aspect-[2/3] w-full rounded-[20px] sm:rounded-[22px] p-4 flex flex-col justify-end shadow-[0_18px_42px_rgba(0,0,0,0.62)]">
                              <div className="h-3 w-3/4 rounded-full bg-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]" />
                              <div className="mt-2 h-2.5 w-1/2 rounded-full bg-white/[0.08]" />
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    ) : displayedItems.length === 0 ? (
                      <motion.div
                        key="rail-empty"
                        variants={CARD_RESIZE_VARIANTS}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="liquid-glass-panel flex flex-col items-center justify-center gap-4 rounded-[24px] px-6 py-12 text-center text-sm text-white/75"
                      >
                        <span>
                          {isSearching ? landing.searchEmpty : landing.catalogUnavailable}
                        </span>
                        {!isSearching && (
                          <button
                            type="button"
                            onClick={() => setTmdbReloadTick((prev) => prev + 1)}
                            className="liquid-glass-btn-primary inline-flex h-10 items-center justify-center rounded-full px-6 text-xs font-semibold text-white transition-transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
                          >
                            {landing.retryLoad}
                          </button>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`rail-${isSearching ? 'search' : mediaFilter}-${displayedItems[0]?.id ?? 'list'}`}
                        ref={handleRailRef}
                        onAnimationComplete={scheduleScrollButtons}
                        variants={CARD_RESIZE_VARIANTS}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="mobile-snap-rail no-scrollbar -mt-2 -mb-4 flex items-stretch gap-3.5 sm:gap-5 overflow-x-auto pt-5 pb-10 pl-2 pr-4 sm:pr-6 scroll-smooth [&>*]:snap-start"
                      >
                        {displayedItems.map((item, idx) => (
                          <motion.div
                            key={item.id}
                            initial={{opacity: 0, y: 24, scale: 0.96}}
                            animate={{opacity: 1, y: 0, scale: 1}}
                            transition={{
                              duration: 0.54,
                              delay: Math.min(idx, 8) * 0.05,
                              ease: CINEMA_EASE,
                            }}
                            className="shrink-0"
                          >
                            <TrendingPosterCard
                              item={item}
                              onSelect={onSelectTitle}
                              showRank={!isSearching}
                            />
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardResizeShell>
              </div>
            </section>

            {/* 2. Rounded Liquid Glass Promo Banner */}
            <section
              aria-label={landing.promoTitle}
              className="below-fold-section mt-14 sm:mt-16"
            >
              <FadeUpReveal distance={22} duration={0.64}>
                <div className="liquid-glass-panel group relative overflow-hidden rounded-[26px] px-6 py-7 sm:px-9 sm:py-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-16 h-60 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.28)_0%,transparent_72%)] blur-2xl"
                  />
                  <div className="relative z-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4 sm:gap-5">
                      <PromoPopcornPassIllustration />
                      <div>
                        <h2 className="font-condensed text-2xl sm:text-3xl font-extrabold leading-none text-[#F7F5F2] [text-wrap:balance]">
                          {landing.promoTitle}
                        </h2>
                        <p className="mt-1.5 text-sm text-white/75">{landing.promoSubtitle}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onOpenPlans}
                      className="liquid-glass-btn-primary inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-full px-7 text-xs sm:text-sm font-semibold tracking-wide text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] sm:w-auto whitespace-nowrap cursor-pointer"
                    >
                      <span>{landing.promoCta}</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
                    </button>
                  </div>
                </div>
              </FadeUpReveal>
            </section>

            {/* 3. Reasons / Vantagens — 4-Column Rounded Obsidian-Crimson Glass Cards */}
            <section
              id="kinoo-reasons"
              className="below-fold-section mt-16 sm:mt-20 scroll-mt-10"
            >
              <FadeUpReveal distance={22} duration={0.62}>
                <h2 className="font-condensed text-[clamp(2.2rem,4vw,3.35rem)] font-extrabold leading-[0.94] tracking-[-0.02em] text-[#F7F5F2]">
                  {landing.reasonsTitle}
                </h2>
              </FadeUpReveal>

              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {landing.reasons.map((reason, idx) => (
                  <motion.article
                    key={reason.id}
                    initial={{opacity: 0, y: 22, scale: 0.97}}
                    whileInView={{opacity: 1, y: 0, scale: 1}}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: 0.54,
                      delay: idx * 0.07,
                      ease: CINEMA_EASE,
                    }}
                    whileHover={{y: -4, transition: {duration: 0.22, ease: CINEMA_EASE}}}
                    className="liquid-glass-panel group relative flex min-h-[224px] flex-col justify-between overflow-hidden rounded-[24px] p-6"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(229,9,20,0.26)_0%,transparent_72%)] blur-xl transition-opacity duration-300 group-hover:opacity-100 opacity-75"
                    />
                    <div className="relative z-10">
                      <h3 className="font-display text-lg font-bold leading-snug tracking-[-0.015em] text-[#F7F5F2] [text-wrap:balance]">
                        {reason.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                        {reason.description}
                      </p>
                    </div>

                    <div className="relative z-10 mt-6 flex items-end justify-between">
                      <span className="font-condensed text-2xl font-extrabold leading-none text-[#FF4D55]/85 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="transition-transform duration-300 group-hover:scale-105">
                        <ReasonIcon kind={reason.id} />
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </section>

            {/* 4. FAQ Accordions — Every trigger uses Liquid Glass */}
            <section id="kinoo-faq" className="below-fold-section mt-16 sm:mt-20 scroll-mt-10">
              <FadeUpReveal distance={22}>
                <h2 className="font-condensed text-[clamp(2.2rem,4vw,3.35rem)] font-extrabold leading-[0.94] tracking-[-0.02em] text-[#F7F5F2]">
                  {landing.faqTitle}
                </h2>
              </FadeUpReveal>

              <div className="mt-7 space-y-3">
                {landing.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <motion.div
                      key={faq.question}
                      initial={{opacity: 0, y: 18}}
                      whileInView={{opacity: 1, y: 0}}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        duration: 0.48,
                        delay: Math.min(idx, 6) * 0.05,
                        ease: CINEMA_EASE,
                      }}
                      className={`overflow-hidden rounded-[22px] transition-all duration-200 ${
                        isOpen
                          ? 'liquid-glass-panel ring-1 ring-inset ring-[#FF5C63]/45'
                          : 'liquid-glass-panel'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                        className="group flex min-h-[62px] w-full items-center justify-between gap-4 rounded-[22px] px-5 py-4 sm:px-7 sm:py-5 text-left transition-colors duration-200 hover:bg-white/[0.04] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF5C63]"
                      >
                        <span className="font-display text-[15px] sm:text-lg font-semibold text-white">
                          {faq.question}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 ${
                            isOpen
                              ? 'liquid-glass-btn-primary text-white'
                              : 'liquid-glass-nav text-white/90'
                          }`}
                        >
                          <Plus
                            className={`h-4 w-4 transition-transform duration-300 ease-out ${
                              isOpen ? '-rotate-45' : ''
                            }`}
                            strokeWidth={2.4}
                          />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{opacity: 0, y: -6, scaleY: 0.96}}
                            animate={{opacity: 1, y: 0, scaleY: 1}}
                            exit={{opacity: 0, y: -4, scaleY: 0.98}}
                            transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                            style={{transformOrigin: 'top'}}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-white/[0.08] px-5 pb-5 pt-4 sm:px-7 sm:pb-6 text-sm sm:text-base leading-relaxed text-white/75">
                              {faq.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </section>

            {/* 5. Bottom Email Capture — Rounded Liquid Glass Callout */}
            <section className="below-fold-section mt-16 sm:mt-20">
              <FadeUpReveal distance={22}>
                <div className="liquid-glass-panel relative overflow-hidden rounded-[28px] px-6 py-10 text-center sm:px-10 sm:py-12">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-0 h-44 w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.24)_0%,transparent_72%)] blur-2xl"
                  />
                  <p className="relative mx-auto max-w-xl text-sm sm:text-base font-medium text-white/90">
                    {landing.bottomCtaTitle}
                  </p>

                  <form
                    onSubmit={handleBottomSubmit}
                    noValidate
                    className="relative mx-auto mt-6 flex max-w-[590px] flex-col sm:flex-row items-stretch sm:items-center gap-3"
                  >
                    <div className="flex-1 text-left">
                      <label htmlFor="bottom-email" className="sr-only">
                        {landing.bottomCtaPlaceholder}
                      </label>
                      <input
                        id="bottom-email"
                        type="email"
                        value={bottomEmail}
                        onChange={(e) => {
                          setBottomEmail(e.target.value);
                          if (bottomError) setBottomError('');
                        }}
                        placeholder={landing.bottomCtaPlaceholder}
                        className="liquid-glass-input h-[52px] w-full rounded-full px-5 text-sm sm:text-[15px] text-white placeholder:text-white/50 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="liquid-glass-btn-primary inline-flex h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-full px-8 text-sm sm:text-base font-semibold tracking-wide text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <span>{landing.bottomCtaButton}</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                  </form>

                  <AnimatePresence>
                    {bottomError && (
                      <motion.p
                        initial={{opacity: 0, y: -4}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: -4}}
                        transition={{duration: 0.18}}
                        className="relative mt-2.5 text-xs font-medium text-[#ff6b72]"
                      >
                        {bottomError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </FadeUpReveal>
            </section>

            {/* 6. Quiet Obsidian-Glass Footer — Every button uses Liquid Glass */}
            <motion.footer
              initial={{opacity: 0, y: 20}}
              whileInView={{opacity: 1, y: 0}}
              viewport={VIEWPORT_ONCE}
              transition={{duration: 0.6, ease: CINEMA_EASE}}
              className="mt-16 border-t border-white/[0.08] pt-10 text-sm text-white/60"
            >
              <p>
                {landing.footerQuestions}{' '}
                <a
                  href={
                    landing.footerPhone.includes('@')
                      ? `mailto:${landing.footerPhone.trim()}`
                      : `tel:${landing.footerPhone.replace(/\s+/g, '')}`
                  }
                  className="liquid-glass-nav ml-1 inline-flex h-8 items-center rounded-full px-3 text-xs font-medium text-white/90 hover:text-white transition-transform hover:scale-[1.02]"
                >
                  {landing.footerPhone}
                </a>
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                {landing.footerLinks.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => handleFooterAction(link.action, link.infoText)}
                    className="liquid-glass-nav inline-flex h-9 items-center rounded-full px-4 text-xs font-medium text-white/75 transition-[transform,color,border-color] duration-200 hover:scale-[1.03] hover:text-white hover:border-white/40 active:scale-[0.97] cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {footerInfo && (
                  <motion.div
                    initial={{opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: 4}}
                    transition={{duration: 0.22}}
                    className="liquid-glass-panel mt-5 flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-xs text-white/85"
                  >
                    <span>{footerInfo}</span>
                    <button
                      type="button"
                      onClick={() => setFooterInfo(null)}
                      className="liquid-glass-btn-primary inline-flex h-8 shrink-0 items-center justify-center rounded-full px-4 text-xs font-semibold text-white transition-transform hover:scale-[1.04] active:scale-[0.96] cursor-pointer"
                    >
                      OK
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Footer language selector & mobile app install button */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <div ref={footerLangRef} className="relative inline-block">
                  <button
                    type="button"
                    onClick={() => setFooterLangOpen((prev) => !prev)}
                    aria-label={languageAria}
                    aria-expanded={footerLangOpen}
                    className={`liquid-glass-nav inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs sm:text-[13px] font-medium text-white/90 transition-[transform,border-color,color] duration-200 hover:scale-[1.03] hover:text-white cursor-pointer ${
                      footerLangOpen ? 'border-white/40 text-white' : 'hover:border-white/35'
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5 text-white/80" />
                    <span>{currentLangLabel}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-white/70 transition-transform duration-200 ${
                        footerLangOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {footerLangOpen && (
                      <motion.div
                        initial={{opacity: 0, y: 8, scale: 0.95}}
                        animate={{opacity: 1, y: 0, scale: 1}}
                        exit={{opacity: 0, y: 6, scale: 0.96}}
                        transition={{type: 'spring', stiffness: 340, damping: 28}}
                        style={{transformOrigin: 'bottom left'}}
                        className="liquid-glass-panel absolute bottom-full left-0 mb-2 w-48 overflow-hidden rounded-[20px] p-1.5 z-30"
                      >
                        {LANGUAGE_OPTIONS.map((option) => {
                          const selected = option.code === language;
                          return (
                            <button
                              key={option.code}
                              type="button"
                              onClick={() => {
                                onChangeLanguage(option.code);
                                setFooterLangOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                                selected
                                  ? 'liquid-glass-btn-primary font-medium text-white'
                                  : 'liquid-glass-icon-btn text-white/80 hover:text-white'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <CountryFlag code={option.code} className="h-3.5 w-5" />
                                <span>{option.label}</span>
                              </span>
                              {selected && <Check className="h-3.5 w-3.5 text-white" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <PWAInstallButton language={language} variant="compact" />
              </div>

              <p className="mt-6 text-xs font-medium text-white/65">{landing.footerCountry}</p>
              <p className="mt-2 text-xs text-white/45">{landing.footerNote}</p>
            </motion.footer>
      </div>
    </div>
  );
}
