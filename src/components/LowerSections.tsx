import {Check, ChevronDown, ChevronLeft, ChevronRight, Film, Languages, Plus, Search, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {FormEvent, useCallback, useEffect, useId, useRef, useState} from 'react';
import {LANGUAGE_OPTIONS, type Language, type Translations, type TrendingItem} from '../i18n';
import {fetchTmdbTrending, searchTmdbCatalog} from '../lib/tmdbClient';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';
import {CINEMA_EASE, FadeUpReveal, VIEWPORT_ONCE} from './CinemaMotion';
import {CountryFlag} from './CountryFlag';
import {KinooCardMark} from './KinooWordmark';
import {PWAInstallButton} from './PWAInstallControls';
import {TmdbImage} from './TmdbImage';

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

      {/* Open top clapper arm */}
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

      {/* Main obsidian-crimson slate body */}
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

      {/* Specular glass reflection */}
      <path
        d="M16 25.5 H35 L23 53.5 H16.5 C14.6 53.5 13.5 52.3 13.5 50.5 V28 C13.5 26.6 14.6 25.5 16 25.5 Z"
        fill="#FFFFFF"
        fillOpacity="0.08"
      />

      {/* Top slate hinge rivets */}
      <circle cx="17.5" cy="24" r="2.2" fill="#090102" stroke="#FF7075" strokeWidth="1.1" />

      {/* Crisp centered play prism */}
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

        {/* Three crisp constellation stars */}
        <path d={starPath} transform="translate(21 15) scale(0.72) rotate(-12)" fill="#FF3B36" />
        <path d={starPath} transform="translate(14 28) scale(0.86) rotate(14)" fill="#E01148" />
        <path d={starPath} transform="translate(47 47) scale(0.95) rotate(-8)" fill="#E50914" />

        {/* 3-stage telescoping spyglass angled cleanly upward-right */}
        <g transform="translate(33 31) rotate(48)">
          {/* Eyepiece stage */}
          <rect x="-4.3" y="13" width="8.6" height="8.5" rx="2.4" fill={`url(#${seg1Grad})`} />

          {/* Middle telescoping barrel */}
          <path
            d="M -6.4 5.5 H 6.4 V 14.5 C 6.4 16.3, -6.4 16.3, -6.4 14.5 Z"
            fill={`url(#${seg2Grad})`}
          />

          {/* Main front barrel */}
          <path
            d="M -9.2 -14.5 H 9.2 V 6.2 C 9.2 8.8, -9.2 8.8, -9.2 6.2 Z"
            fill={`url(#${gradId})`}
          />

          {/* Subtle collar highlights between stages */}
          <path d="M -8.4 6.1 C -4 8, 4 8, 8.4 6.1" stroke="#FF7A82" strokeOpacity="0.28" strokeWidth="0.9" />

          {/* Glowing front lens bezel */}
          <ellipse cx="0" cy="-14.5" rx="9.6" ry="4.7" fill={`url(#${rimGrad})`} />
          <ellipse cx="0" cy="-14.5" rx="7.2" ry="3.3" fill={`url(#${lensGrad})`} />

          {/* Specular glass arc */}
          <path
            d="M -4.4 -15.4 C -2.2 -16.8, 2 -16.8, 4.2 -15.4"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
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
      {/* Back obsidian-ruby mask */}
      <g transform="rotate(-10 24 26)">
        <rect x="12" y="13" width="24" height="24" rx="6" fill="#2A0207" stroke="#A60612" strokeWidth="1.3" />
        <circle cx="20" cy="22" r="1.6" fill="#FF7076" />
        <circle cx="28" cy="22" r="1.6" fill="#FF7076" />
        <path d="M19.5 28 C21.5 30.5, 26.5 30.5, 28.5 28" stroke="#FF7076" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* Front crimson mask */}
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
  const [logoFailed, setLogoFailed] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rimGradId = `kinoo-rank-rim-${uid}`;
  const isDoubleDigit = item.rank >= 10;
  const logoUrl = !logoFailed ? item.titleLogo : undefined;
  const useNetflixLogoCover = Boolean(item.posterClean && logoUrl);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`group relative flex shrink-0 items-end text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-2xl active:scale-[0.98] sm:active:scale-100 transition-transform duration-150 cursor-pointer hover:z-10 ${
        showRank
          ? isDoubleDigit
            ? 'w-[218px] pl-[78px] sm:w-[304px] sm:pl-[112px] md:w-[328px] md:pl-[124px]'
            : 'w-[192px] pl-[52px] sm:w-[270px] sm:pl-[78px] md:w-[292px] md:pl-[86px]'
          : 'w-[156px] sm:w-[204px] md:w-[216px] lg:w-[220px]'
      }`}
    >
      {/* Sculptural Top-10 SVG numeral tucked BEHIND the left edge of the poster card */}
      {showRank && (
        <svg
          viewBox={isDoubleDigit ? '0 0 185 150' : '0 0 116 150'}
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 bottom-0 z-0 overflow-visible select-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:-translate-x-2 ${
            isDoubleDigit
              ? 'h-[130px] w-[144px] sm:h-[190px] sm:w-[210px] md:h-[210px] md:w-[232px]'
              : 'h-[134px] w-[102px] sm:h-[196px] sm:w-[148px] md:h-[214px] md:w-[162px]'
          }`}
        >
          <defs>
            <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="150" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#D6D6DE" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#6D2024" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          <text
            x={isDoubleDigit ? 90 : 54}
            y="138"
            textAnchor="middle"
            fill="#070102"
            stroke={`url(#${rimGradId})`}
            strokeWidth="5.5"
            strokeLinejoin="round"
            style={{
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              fontWeight: 900,
              fontSize: isDoubleDigit ? '156px' : '178px',
              letterSpacing: isDoubleDigit ? '-0.11em' : '-0.06em',
              paintOrder: 'stroke fill',
            }}
          >
            {item.rank}
          </text>
        </svg>
      )}

      <div className="relative z-10 aspect-[2/3] w-full">
        {/* Expanding poster surface only: sits ABOVE (z-10) so the numeral tucks behind it */}
        <div className="relative h-full w-full transform-gpu [backface-visibility:hidden] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:scale-[1.045] group-active:scale-[0.99]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl border border-[#E50914] shadow-[0_14px_40px_rgba(229,9,20,0.28)] opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:opacity-100 z-10"
          />

          <div className="relative h-full w-full overflow-hidden rounded-xl sm:rounded-2xl border border-[#7c1216]/55 bg-[#0c0203] shadow-[-12px_10px_30px_rgba(0,0,0,0.88)]">
            <TmdbImage
              src={useNetflixLogoCover ? item.posterClean : item.poster}
              fallbackSrcs={
                useNetflixLogoCover
                  ? [item.poster, item.posterThumb, item.backdropCard, item.backdrop]
                  : [item.posterThumb, item.backdropCard, item.backdrop]
              }
              category="poster"
              sizes="(max-width: 639px) 140px, (max-width: 1023px) 192px, 206px"
              alt={item.title}
              className="h-full w-full object-cover transform-gpu will-change-transform [backface-visibility:hidden]"
              fallback={
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#250307] to-[#080102] p-4 text-center">
                  <Film className="h-7 w-7 text-[#ff3b43]" />
                  <span className="font-display text-sm font-bold text-white">{item.title}</span>
                </div>
              }
            />

            {/* Measured bottom contrast scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/92 via-black/48 via-58% to-transparent"
            />

            <KinooCardMark />
          </div>
        </div>

        {/* Personalized title artwork centered at bottom when textless cover + logo are available */}
        {useNetflixLogoCover && logoUrl ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:translate-y-[4px] group-active:translate-y-0">
            <img
              src={logoUrl}
              alt={item.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="max-h-11 sm:max-h-12 max-w-[84%] w-auto object-contain object-bottom select-none drop-shadow-[0_3px_12px_rgba(0,0,0,0.96)]"
            />
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:translate-y-[4px] group-active:translate-y-0">
            <p className="font-display text-[13px] sm:text-[14.5px] font-bold leading-tight text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.95)] truncate">
              {item.title}
            </p>
            <p className="mt-0.5 text-[11px] sm:text-xs text-white/75 [text-shadow:0_1px_6px_rgba(0,0,0,0.95)] truncate">
              {item.genre}
            </p>
          </div>
        )}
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
    <div className="relative z-20 bg-black text-white">
      {/* Curved glowing crimson horizon arch transitioning from the Lava Lamp hero */}
      <div className="relative -mt-12 sm:-mt-16 w-full overflow-hidden pointer-events-none select-none">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-2 h-24 bg-[radial-gradient(ellipse_62%_70%_at_50%_0%,rgba(229,9,20,0.34)_0%,rgba(120,4,10,0.12)_50%,transparent_80%)]"
        />
        <svg
          viewBox="0 0 1440 84"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="relative block h-14 sm:h-20 w-full"
        >
          <defs>
            <linearGradient id="kinoo-arch-stroke" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B0205" stopOpacity="0.2" />
              <stop offset="20%" stopColor="#C80710" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#FF2A32" stopOpacity="1" />
              <stop offset="80%" stopColor="#C80710" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#3B0205" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d="M 0 64 Q 720 -8 1440 64 L 1440 84 L 0 84 Z"
            fill="#000000"
          />
          <path
            d="M 0 64 Q 720 -8 1440 64"
            stroke="url(#kinoo-arch-stroke)"
            strokeWidth="3.5"
            fill="none"
          />
        </svg>
      </div>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-10 md:px-12 pb-20">
        {/* 1. Promotional Banner */}
        <section aria-label={landing.promoTitle} className="below-fold-section pt-2">
          <FadeUpReveal distance={28} duration={0.7}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-5 rounded-3xl border border-[#7c1216]/60 bg-gradient-to-r from-[#180204]/95 via-[#0b0102]/95 to-[#160204]/95 px-5 py-5 sm:px-8 sm:py-5 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#E50914]/80 hover:shadow-[0_18px_48px_rgba(229,9,20,0.16)]">
              <div className="flex items-center gap-4 sm:gap-5">
                <PromoPopcornPassIllustration />
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white [text-wrap:balance]">
                    {landing.promoTitle}
                  </h2>
                  <p className="mt-1 text-sm text-white/75">{landing.promoSubtitle}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenPlans}
                className="inline-flex h-11 sm:h-10 w-full sm:w-auto shrink-0 items-center justify-center rounded-full border border-[#7c1216]/85 bg-white/[0.08] px-6 text-xs sm:text-sm font-semibold tracking-wide text-white transition-[transform,border-color,background-color] duration-200 hover:scale-[1.04] hover:border-[#E50914] hover:bg-[#E50914]/20 active:scale-[0.97] whitespace-nowrap cursor-pointer"
              >
                {landing.promoCta}
              </button>
            </div>
          </FadeUpReveal>
        </section>

        {/* 2. Trending Now ("Em alta") Carousel + Live TMDB Filter & Search */}
        <section id="kinoo-trending" className="mt-12 sm:mt-16 scroll-mt-10">
          <FadeUpReveal distance={22} duration={0.62} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                {isSearching ? landing.searchResultsTitle : landing.trendingTitle}
              </h2>

              {!isSearching && (
                <div
                  role="tablist"
                  aria-label={landing.trendingTitle}
                  className="inline-flex items-center gap-1 rounded-full border border-[#7c1216]/60 bg-[#090102]/90 p-1"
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
                        className={`min-h-[38px] sm:min-h-0 rounded-full px-3.5 py-1.5 sm:py-1 text-xs font-medium transition-[color,background-color,box-shadow] duration-200 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#FF1F27] to-[#CC0710] text-white shadow-[0_0_16px_rgba(229,9,20,0.35)]'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {landing.trendingFilters[filterKey]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="relative w-full md:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45"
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
                className="h-10 w-full rounded-full border border-[#7c1216]/65 bg-[#090102]/85 pl-10 pr-9 text-xs sm:text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#E50914] focus:outline-none"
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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </FadeUpReveal>

          <div className="relative mt-5">
            {canScrollLeft && !isLoadingRail && displayedItems.length > 0 && (
              <button
                type="button"
                onClick={() => scrollRail('left')}
                aria-label={landing.scrollLeftAria}
                className="hidden sm:flex absolute sm:-left-9 md:-left-11 top-1/2 z-30 h-32 w-8 md:w-9 -translate-y-1/2 items-center justify-center rounded-xl border border-[#7c1216]/80 bg-[#180406]/90 text-white/90 transition-[border-color,background-color,color,transform] duration-200 hover:border-[#E50914] hover:bg-[#2a060a] hover:text-white active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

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
                    className="no-scrollbar -mt-2 -mb-4 flex items-stretch gap-3 sm:gap-5 overflow-hidden pt-4 pb-8 pl-3 pr-4 sm:pr-6"
                  >
                    {Array.from({length: 6}).map((_, idx) => (
                      <div
                        key={idx}
                        className={`shrink-0 ${
                          isSearching
                            ? 'w-[156px] sm:w-[204px] md:w-[216px] lg:w-[220px]'
                            : 'w-[164px] pl-6 sm:w-[228px] md:w-[240px] lg:w-[244px] sm:pl-6'
                        }`}
                      >
                        <div className="t-card-skeleton aspect-[7/10] w-full rounded-xl sm:rounded-2xl border border-[#7c1216]/40 p-3.5 flex flex-col justify-end">
                          <div className="h-3.5 w-3/4 rounded bg-white/10" />
                          <div className="mt-1.5 h-2.5 w-1/2 rounded bg-white/[0.06]" />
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
                    className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#7c1216]/45 bg-[#0a0102]/85 px-6 py-10 text-center text-sm text-white/65"
                  >
                    <span>{isSearching ? landing.searchEmpty : landing.catalogUnavailable}</span>
                    {!isSearching && (
                      <button
                        type="button"
                        onClick={() => setTmdbReloadTick((prev) => prev + 1)}
                        className="min-h-[44px] rounded-full border border-[#7c1216]/80 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E50914] hover:bg-[#E50914]/20 cursor-pointer"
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
                    className="mobile-snap-rail no-scrollbar -mt-2 -mb-4 flex items-stretch gap-3 sm:gap-5 overflow-x-auto pt-4 pb-8 pl-3 pr-4 sm:pr-6 scroll-smooth [&>*]:snap-start"
                  >
                    {displayedItems.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{opacity: 0, y: 26, scale: 0.96}}
                        animate={{opacity: 1, y: 0, scale: 1}}
                        transition={{
                          duration: 0.56,
                          delay: Math.min(idx, 8) * 0.055,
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

            {canScrollRight && !isLoadingRail && displayedItems.length > 0 && (
              <button
                type="button"
                onClick={() => scrollRail('right')}
                aria-label={landing.scrollRightAria}
                className="hidden sm:flex absolute sm:-right-9 md:-right-11 top-1/2 z-30 h-32 w-8 md:w-9 -translate-y-1/2 items-center justify-center rounded-xl border border-[#7c1216]/80 bg-[#180406]/90 text-white/90 transition-[border-color,background-color,color,transform] duration-200 hover:border-[#E50914] hover:bg-[#2a060a] hover:text-white active:scale-95 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>

        {/* 3. More Reasons to Join ("Mais motivos para assinar") */}
        <section className="below-fold-section mt-14 sm:mt-16">
          <FadeUpReveal distance={22}>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white">
              {landing.reasonsTitle}
            </h2>
          </FadeUpReveal>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {landing.reasons.map((reason, idx) => (
              <motion.article
                key={reason.id}
                initial={{opacity: 0, y: 32, scale: 0.97}}
                whileInView={{opacity: 1, y: 0, scale: 1}}
                viewport={VIEWPORT_ONCE}
                transition={{
                  duration: 0.62,
                  delay: idx * 0.08,
                  ease: CINEMA_EASE,
                }}
                whileHover={{y: -6, transition: {duration: 0.25, ease: CINEMA_EASE}}}
                className="flex min-h-[228px] flex-col justify-between rounded-3xl border border-[#7c1216]/50 bg-gradient-to-b from-[#130204]/95 via-[#0a0102]/98 to-[#050001] p-6 transition-colors duration-300 hover:border-[#E50914]/75 hover:shadow-[0_18px_42px_rgba(229,9,20,0.16)]"
              >
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold leading-snug text-white [text-wrap:balance]">
                    {reason.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    {reason.description}
                  </p>
                </div>

                <div className="mt-6 flex justify-end">
                  <ReasonIcon kind={reason.id} />
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* 4. Frequently Asked Questions ("Perguntas frequentes") */}
        <section id="kinoo-faq" className="below-fold-section mt-14 sm:mt-16 scroll-mt-10">
          <FadeUpReveal distance={22}>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white">
              {landing.faqTitle}
            </h2>
          </FadeUpReveal>

          <div className="mt-5 space-y-2.5">
            {landing.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <motion.div
                  key={faq.question}
                  initial={{opacity: 0, y: 22}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: 0.55,
                    delay: Math.min(idx, 6) * 0.06,
                    ease: CINEMA_EASE,
                  }}
                  className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                    isOpen
                      ? 'border-[#E50914]/65 bg-[#120204]/95'
                      : 'border-[#7c1216]/45 bg-[#0a0102]/90 hover:border-[#7c1216]/85 hover:bg-[#120203]/95'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                    className="flex min-h-[54px] w-full items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E50914]"
                  >
                    <span className="font-display text-[15px] sm:text-lg font-semibold text-white">
                      {faq.question}
                    </span>
                    <Plus
                      className={`h-5 w-5 shrink-0 text-white/80 transition-transform duration-300 ease-out ${
                        isOpen ? '-rotate-45 text-[#ff3b43]' : ''
                      }`}
                      strokeWidth={2}
                    />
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
                        <div className="border-t border-white/10 px-4 pb-4 pt-3.5 sm:px-6 sm:pb-5 sm:pt-4 text-sm sm:text-base leading-relaxed text-white/75">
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

        {/* 5. Bottom Email Capture CTA */}
        <section className="below-fold-section mt-14 sm:mt-16 text-center">
          <FadeUpReveal distance={24}>
            <p className="mx-auto max-w-xl text-sm sm:text-base text-white/85">
              {landing.bottomCtaTitle}
            </p>
          </FadeUpReveal>

          <FadeUpReveal delay={0.1} distance={24}>
          <form
            onSubmit={handleBottomSubmit}
            noValidate
            className="mx-auto mt-5 flex max-w-xl flex-col sm:flex-row items-stretch sm:items-center gap-3"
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
                className="h-[52px] w-full rounded-full border border-[#7c1216]/75 bg-[#090102]/85 px-6 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#E50914] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] px-8 text-sm sm:text-base font-semibold tracking-wide text-white shadow-[0_0_26px_rgba(229,9,20,0.34)] transition-[transform,box-shadow] duration-300 ease-out hover:scale-[1.04] hover:from-[#FF2C34] hover:to-[#E50914] hover:shadow-[0_0_34px_rgba(229,9,20,0.52)] active:scale-[0.97] whitespace-nowrap cursor-pointer"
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
                className="mt-2.5 text-xs text-[#ff5259]"
              >
                {bottomError}
              </motion.p>
            )}
          </AnimatePresence>
          </FadeUpReveal>
        </section>

        {/* 6. Quiet Footer */}
        <motion.footer
          initial={{opacity: 0, y: 24}}
          whileInView={{opacity: 1, y: 0}}
          viewport={VIEWPORT_ONCE}
          transition={{duration: 0.65, ease: CINEMA_EASE}}
          className="mt-16 border-t border-white/10 pt-12 text-sm text-white/60"
        >
          <p>
            {landing.footerQuestions}{' '}
            <a
              href={`tel:${landing.footerPhone.replace(/\s+/g, '')}`}
              className="text-white/80 underline underline-offset-4 hover:text-white transition-colors tabular-nums"
            >
              {landing.footerPhone}
            </a>
          </p>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-xs sm:text-[13px]">
            {landing.footerLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => handleFooterAction(link.action, link.infoText)}
                className="min-h-[44px] sm:min-h-[38px] text-left text-white/65 underline underline-offset-4 hover:text-white transition-colors cursor-pointer"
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
                className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#7c1216]/60 bg-[#0d0203]/95 px-4 py-3 text-xs text-white/85"
              >
                <span>{footerInfo}</span>
                <button
                  type="button"
                  onClick={() => setFooterInfo(null)}
                  className="min-h-[44px] sm:min-h-[36px] px-2 shrink-0 font-medium text-[#ff4d55] hover:text-white transition-colors cursor-pointer"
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
                className="inline-flex h-11 sm:h-10 items-center gap-2 rounded-full border border-[#7c1216]/75 bg-[#090102]/80 px-4 text-xs sm:text-[13px] font-medium text-white/90 transition-[border-color,color] duration-200 hover:border-[#E50914] hover:text-white cursor-pointer"
              >
                <Languages className="h-4 w-4 text-white/80" />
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
                    className="absolute bottom-full left-0 mb-2 w-44 overflow-hidden rounded-2xl border border-[#7c1216]/70 bg-[#080102]/95 p-1.5 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.88)] z-30"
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
                              ? 'bg-[#E50914]/20 font-medium text-white'
                              : 'text-white/75 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <CountryFlag code={option.code} className="h-3.5 w-5" />
                            <span>{option.label}</span>
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#ff3b43]" />}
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
