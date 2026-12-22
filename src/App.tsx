import {ChevronRight} from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {type FormEvent, useCallback, useEffect, useState} from 'react';
import {AccountModal, type AccountModalLaunch} from './components/AccountModal';
import {
  type CatalogGenreFilter,
  type CatalogNavSection,
  CatalogScreen,
} from './components/CatalogScreen';
import {
  readStoredWatchHistory,
  removeWatchHistoryEntry,
  upsertWatchHistory,
  type WatchHistoryEntry,
  type WatchProgressUpdate,
  writeStoredWatchHistory,
} from './lib/watchHistory';
import type {TmdbPersonRef} from './lib/tmdbClient';
import {
  FadeUpReveal,
  MaskedLineReveal,
  ScrollProgressHairline,
} from './components/CinemaMotion';
import {CinemaPlayerModal} from './components/CinemaPlayerModal';
import {HeaderControls} from './components/HeaderControls';
import {KalifixTiltedHero} from './components/KalifixTiltedHero';
import {KinooRefreshLoader, KinooWordmark} from './components/KinooWordmark';
import {LavaButton} from './components/LavaButton';
import {type AuthModalMode, LoginModal} from './components/LoginModal';
import {LowerSections} from './components/LowerSections';
import {OfflineIndicator} from './components/PWAInstallControls';
import {type ModalStep, SubscribeModal} from './components/SubscribeModal';
import {TitleDetailsPage, type TitleReaction} from './components/TitleDetailsPage';
import {TitlePreviewModal} from './components/TitlePreviewModal';
import {TVRemoteHintBar} from './components/TVModeControls';
import {useAuth} from './context/AuthContext';
import {useTVMode} from './context/TVModeContext';
import {TRANSLATIONS, type TrendingItem} from './i18n';

interface SubscribeLaunchConfig {
  step: ModalStep;
  email: string;
  plan: 'ads' | 'standard' | 'premium';
}

function getProfileListKey(email: string, profileId: string): string {
  return `kinoo:mylist:v1:${email.trim().toLowerCase()}:${profileId}`;
}

function readStoredMyList(email: string | null, profileId: string): TrendingItem[] {
  if (typeof window === 'undefined' || !email) return [];
  try {
    const raw = window.localStorage.getItem(getProfileListKey(email, profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TrendingItem[]) : [];
  } catch {
    return [];
  }
}

function writeStoredMyList(
  email: string | null,
  profileId: string,
  items: TrendingItem[],
): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    window.localStorage.setItem(getProfileListKey(email, profileId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function getProfileReactionsKey(email: string, profileId: string): string {
  return `kinoo:reactions:v1:${email.trim().toLowerCase()}:${profileId}`;
}

function readStoredReactions(
  email: string | null,
  profileId: string,
): Record<string, TitleReaction> {
  if (typeof window === 'undefined' || !email) return {};
  try {
    const raw = window.localStorage.getItem(getProfileReactionsKey(email, profileId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, TitleReaction>) : {};
  } catch {
    return {};
  }
}

function writeStoredReactions(
  email: string | null,
  profileId: string,
  reactions: Record<string, TitleReaction>,
): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    window.localStorage.setItem(
      getProfileReactionsKey(email, profileId),
      JSON.stringify(reactions),
    );
  } catch {
    // Ignore storage quota errors
  }
}

const NAV_STATE_STORAGE_KEY = 'kinoo:nav-state:v1';

interface StoredNavState {
  section: CatalogNavSection;
  genre: CatalogGenreFilter;
  detailsTitle: TrendingItem | null;
  browseLanding: boolean;
}

const VALID_NAV_SECTIONS: ReadonlySet<CatalogNavSection> = new Set([
  'home',
  'movies',
  'series',
  'trending',
  'myList',
]);

const VALID_GENRES: ReadonlySet<CatalogGenreFilter> = new Set([
  'all',
  'action',
  'drama',
  'comedy',
  'scifi',
  'thriller',
  'animation',
]);

function readStoredNavState(): StoredNavState {
  const fallback: StoredNavState = {
    section: 'home',
    genre: 'all',
    detailsTitle: null,
    browseLanding: false,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredNavState>;
    const section =
      parsed.section && VALID_NAV_SECTIONS.has(parsed.section) ? parsed.section : 'home';
    const genre = parsed.genre && VALID_GENRES.has(parsed.genre) ? parsed.genre : 'all';
    const detailsTitle =
      parsed.detailsTitle &&
      typeof parsed.detailsTitle === 'object' &&
      typeof parsed.detailsTitle.id === 'string' &&
      typeof parsed.detailsTitle.title === 'string'
        ? parsed.detailsTitle
        : null;
    return {
      section,
      genre,
      detailsTitle,
      browseLanding: Boolean(parsed.browseLanding),
    };
  } catch {
    return fallback;
  }
}

function writeStoredNavState(state: StoredNavState): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(NAV_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const {
    language,
    setLanguage,
    isAuthenticated,
    isEmailVerified,
    authLoading,
    activeEmail,
    activeAvatarUrl,
    activeDisplayName,
    activeProfile,
    pendingAuthAction,
    clearPendingAuthAction,
    setModeratorAuthenticated,
    signOutAll,
  } = useAuth();
  const {registerBackHandler} = useTVMode();

  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [subscribeConfig, setSubscribeConfig] = useState<SubscribeLaunchConfig>({
    step: 'email',
    email: '',
    plan: 'premium',
  });
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginMode, setLoginMode] = useState<AuthModalMode>('login');
  const [loginInitialEmail, setLoginInitialEmail] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountLaunch, setAccountLaunch] = useState<AccountModalLaunch | null>(null);
  const [initialNav] = useState<StoredNavState>(() => readStoredNavState());
  const [selectedTitle, setSelectedTitle] = useState<TrendingItem | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<TmdbPersonRef | null>(null);
  const [detailsTitle, setDetailsTitle] = useState<TrendingItem | null>(
    () => initialNav.detailsTitle,
  );
  const [catalogSection, setCatalogSection] = useState<CatalogNavSection>(
    () => initialNav.section,
  );
  const [catalogGenre, setCatalogGenre] = useState<CatalogGenreFilter>(() => initialNav.genre);
  const [playerItem, setPlayerItem] = useState<TrendingItem | null>(null);
  const [playerMode, setPlayerMode] = useState<'watch' | 'trailer'>('watch');
  const [playSessionId, setPlaySessionId] = useState(0);
  const [playerIsPip, setPlayerIsPip] = useState(false);
  const [browseLanding, setBrowseLanding] = useState(() => initialNav.browseLanding);
  const [introDone, setIntroDone] = useState(false);
  const [heroEmail, setHeroEmail] = useState('');
  const [heroEmailError, setHeroEmailError] = useState('');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setIntroDone(true), prefersReduced ? 180 : 2100);
    return () => window.clearTimeout(timer);
  }, []);

  const profileStorageId = activeProfile?.id ?? 'primary';
  const [myList, setMyList] = useState<TrendingItem[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>([]);
  const [reactions, setReactions] = useState<Record<string, TitleReaction>>({});

  const t = TRANSLATIONS[language];
  const showCatalogScreen = Boolean(isAuthenticated && isEmailVerified && !browseLanding);
  const showSplash = authLoading || !introDone;
  const anyModalOpen =
    subscribeOpen ||
    loginOpen ||
    accountOpen ||
    Boolean(selectedTitle) ||
    Boolean(playerItem && !playerIsPip);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setBrowseLanding(false);
      setDetailsTitle(null);
      setCatalogSection('home');
      setCatalogGenre('all');
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;
    writeStoredNavState({
      section: catalogSection,
      genre: catalogGenre,
      detailsTitle,
      browseLanding,
    });
  }, [authLoading, catalogSection, catalogGenre, detailsTitle, browseLanding]);

  useEffect(() => {
    setMyList(readStoredMyList(activeEmail, profileStorageId));
    setWatchHistory(readStoredWatchHistory(activeEmail, profileStorageId));
    setReactions(readStoredReactions(activeEmail, profileStorageId));
  }, [activeEmail, profileStorageId]);

  const handleToggleMyList = useCallback(
    (item: TrendingItem) => {
      setMyList((prev) => {
        const exists = prev.some((entry) => entry.id === item.id);
        const next = exists ? prev.filter((entry) => entry.id !== item.id) : [item, ...prev];
        writeStoredMyList(activeEmail, profileStorageId, next);
        return next;
      });
    },
    [activeEmail, profileStorageId],
  );

  const handleSetReaction = useCallback(
    (item: TrendingItem, reaction: TitleReaction) => {
      setReactions((prev) => {
        const next = {...prev};
        if (reaction === null) {
          delete next[item.id];
        } else {
          next[item.id] = reaction;
        }
        writeStoredReactions(activeEmail, profileStorageId, next);
        return next;
      });
    },
    [activeEmail, profileStorageId],
  );

  const handleOpenDetailsPage = useCallback((item: TrendingItem) => {
    try {
      window.sessionStorage.removeItem('kinoo:catalog-scroll:v1');
    } catch {
      // Ignore storage errors
    }
    setDetailsTitle(item);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleSelectPerson = useCallback((person: TmdbPersonRef) => {
    try {
      window.sessionStorage.removeItem('kinoo:catalog-scroll:v1');
    } catch {
      // Ignore storage errors
    }
    setDetailsTitle(null);
    setCatalogSection('home');
    setCatalogGenre('all');
    setSelectedPerson(person);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const openAccountWithLaunch = useCallback((launch?: AccountModalLaunch) => {
    setAccountLaunch(launch ?? null);
    setAccountOpen(true);
  }, []);

  const handleBackFromDetails = useCallback(
    (targetSection?: CatalogNavSection, targetGenre?: CatalogGenreFilter) => {
      try {
        window.sessionStorage.removeItem('kinoo:catalog-scroll:v1');
      } catch {
        // Ignore storage errors
      }
      if (targetSection) {
        setCatalogSection(targetSection);
      }
      if (targetGenre !== undefined) {
        setCatalogGenre(targetGenre);
      }
      setDetailsTitle(null);
      setSelectedPerson(null);
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [],
  );

  const handleUpdateWatchProgress = useCallback(
    (item: TrendingItem, update: WatchProgressUpdate) => {
      setWatchHistory((prev) => {
        const next = upsertWatchHistory(prev, item, update);
        writeStoredWatchHistory(activeEmail, profileStorageId, next);
        return next;
      });
    },
    [activeEmail, profileStorageId],
  );

  const handlePlayTitle = useCallback(
    (item: TrendingItem, initialUpdate?: WatchProgressUpdate) => {
      setPlayerMode('watch');
      setPlayerIsPip(false);
      setPlaySessionId((prev) => prev + 1);
      setWatchHistory((prev) => {
        const next = upsertWatchHistory(prev, item, initialUpdate ?? {});
        writeStoredWatchHistory(activeEmail, profileStorageId, next);
        return next;
      });
      setPlayerItem(item);
    },
    [activeEmail, profileStorageId],
  );

  const handlePlayTrailer = useCallback((item: TrendingItem) => {
    setPlayerMode('trailer');
    setPlayerIsPip(false);
    setPlaySessionId((prev) => prev + 1);
    setPlayerItem(item);
  }, []);

  const handleRemoveFromContinueWatching = useCallback(
    (item: TrendingItem) => {
      setWatchHistory((prev) => {
        const next = removeWatchHistoryEntry(prev, item.id);
        writeStoredWatchHistory(activeEmail, profileStorageId, next);
        return next;
      });
    },
    [activeEmail, profileStorageId],
  );

  useEffect(() => {
    document.documentElement.lang =
      language === 'pt' ? 'pt-BR' : language === 'es' ? 'es' : 'en';
  }, [language]);

  useEffect(() => {
    return registerBackHandler(() => {
      if (playerItem && !playerIsPip) {
        setPlayerIsPip(false);
        setPlayerItem(null);
        return true;
      }
      if (selectedTitle) {
        setSelectedTitle(null);
        return true;
      }
      if (accountOpen) {
        setAccountOpen(false);
        return true;
      }
      if (subscribeOpen) {
        setSubscribeOpen(false);
        return true;
      }
      if (loginOpen) {
        setLoginOpen(false);
        return true;
      }
      if (detailsTitle) {
        handleBackFromDetails();
        return true;
      }
      if (selectedPerson) {
        setSelectedPerson(null);
        return true;
      }
      return false;
    });
  }, [
    registerBackHandler,
    playerItem,
    playerIsPip,
    selectedTitle,
    accountOpen,
    subscribeOpen,
    loginOpen,
    detailsTitle,
    selectedPerson,
    handleBackFromDetails,
  ]);

  useEffect(() => {
    if (!anyModalOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [anyModalOpen]);

  useEffect(() => {
    if (!pendingAuthAction) return;
    setAccountOpen(false);
    setSubscribeOpen(false);
    setLoginNotice('');
    setLoginMode(
      pendingAuthAction.type === 'confirm-email' ? 'confirm-result' : 'reset-password',
    );
    setLoginOpen(true);
  }, [pendingAuthAction]);

  const handleOpenAccountOrLogin = useCallback(
    (requireAuthNotice = false) => {
      if (isAuthenticated) {
        setLoginOpen(false);
        setAccountOpen(true);
        return;
      }
      setAccountOpen(false);
      setLoginMode('login');
      setLoginNotice(requireAuthNotice ? t.login.protectedLoginNotice : '');
      setLoginOpen(true);
    },
    [isAuthenticated, t.login.protectedLoginNotice],
  );

  useEffect(() => {
    const checkHashRoute = () => {
      if (authLoading) return;
      const hash = window.location.hash.toLowerCase();
      if (hash === '#/conta' || hash === '#conta' || hash === '#/account') {
        handleOpenAccountOrLogin(true);
      }
    };
    checkHashRoute();
    window.addEventListener('hashchange', checkHashRoute);
    return () => window.removeEventListener('hashchange', checkHashRoute);
  }, [authLoading, handleOpenAccountOrLogin]);

  const openSubscribe = (
    step: ModalStep = 'email',
    email = '',
    plan: 'ads' | 'standard' | 'premium' = 'premium',
  ) => {
    setSubscribeConfig({step, email, plan});
    setSubscribeOpen(true);
  };

  const handleHeroEmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setHeroEmailError(t.landing.bottomCtaError);
      return;
    }
    setHeroEmailError('');
    openSubscribe('email', trimmed, 'premium');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen w-full overflow-x-clip bg-[#050507] text-white">
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
        >
          <defs>
            <filter
              id="kalifix-liquid-bottom-wave"
              x="-8%"
              y="-8%"
              width="116%"
              height="116%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.044 0.011"
                numOctaves="2"
                seed="7"
                result="waves"
              />
              <feGaussianBlur in="waves" stdDeviation="1.4" result="smoothWaves" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="smoothWaves"
                scale="10"
                xChannelSelector="R"
                yChannelSelector="G"
                result="warped"
              />
              <feGaussianBlur in="warped" stdDeviation="0.65" result="meltedGlass" />
              <feColorMatrix
                in="meltedGlass"
                type="saturate"
                values="1.18"
                result="richGlass"
              />
            </filter>
          </defs>
        </svg>
        <AnimatePresence>
          {showSplash && (
            <motion.div
              key="kinoo-refresh-splash"
              aria-busy="true"
              initial={{opacity: 1, scale: 1}}
              exit={{opacity: 0, scale: 1.08}}
              transition={{duration: 0.52, ease: [0.16, 1, 0.3, 1]}}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black px-6 pointer-events-none overflow-hidden"
            >
              <KinooRefreshLoader />
            </motion.div>
          )}
        </AnimatePresence>

        {authLoading ? (
          <div className="min-h-dvh w-full bg-black" />
        ) : showCatalogScreen ? (
          detailsTitle ? (
            <TitleDetailsPage
              item={detailsTitle}
              language={language}
              copy={t.catalog}
              homeAria={t.homeAria}
              activeAvatarUrl={activeAvatarUrl}
              activeDisplayName={activeDisplayName || activeEmail || ''}
              myList={myList}
              continueProgress={
                watchHistory.find((entry) => entry.item.id === detailsTitle.id)?.progress ?? 0
              }
              watchEntry={watchHistory.find((entry) => entry.item.id === detailsTitle.id)}
              reaction={reactions[detailsTitle.id] ?? null}
              onSetReaction={handleSetReaction}
              onToggleMyList={handleToggleMyList}
              onPlayTitle={handlePlayTitle}
              onPlayTrailer={handlePlayTrailer}
              onSelectTitle={handleOpenDetailsPage}
              onSelectPerson={handleSelectPerson}
              onBackToCatalog={handleBackFromDetails}
              onOpenAccount={openAccountWithLaunch}
              onViewLanding={() => {
                setDetailsTitle(null);
                setBrowseLanding(true);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onSignOut={() => {
                setDetailsTitle(null);
                void signOutAll();
              }}
            />
          ) : (
            <CatalogScreen
              language={language}
              copy={t.catalog}
              homeAria={t.homeAria}
              activeAvatarUrl={activeAvatarUrl}
              activeDisplayName={activeDisplayName || activeEmail || ''}
              myList={myList}
              watchHistory={watchHistory}
              reactions={reactions}
              navSection={catalogSection}
              onChangeNavSection={setCatalogSection}
              genreFilter={catalogGenre}
              onChangeGenreFilter={setCatalogGenre}
              selectedPerson={selectedPerson}
              onClearSelectedPerson={() => setSelectedPerson(null)}
              onToggleMyList={handleToggleMyList}
              onRemoveFromContinue={handleRemoveFromContinueWatching}
              onSelectTitle={handleOpenDetailsPage}
              onPlayTitle={handlePlayTitle}
              onOpenAccount={openAccountWithLaunch}
              onViewLanding={() => {
                setDetailsTitle(null);
                setBrowseLanding(true);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onSignOut={() => {
                setDetailsTitle(null);
                void signOutAll();
              }}
            />
          )
        ) : (
          <>
            {/* Kalifix Liquid Glass Hero with Curved 3D Streaming Gallery */}
            <ScrollProgressHairline />
            {(() => {
              const ed =
                language === 'en'
                  ? {
                      navAbout: 'About',
                      navTrending: 'Trending',
                      navPlans: 'Plans',
                      navFaq: 'FAQ',
                    }
                  : language === 'es'
                    ? {
                        navAbout: 'Nosotros',
                        navTrending: 'Tendencias',
                        navPlans: 'Planes',
                        navFaq: 'Ayuda',
                      }
                    : {
                        navAbout: 'Sobre',
                        navTrending: 'Em Alta',
                        navPlans: 'Planos',
                        navFaq: 'Dúvidas',
                      };

              const heroNavItems: Array<{
                label: string;
                href?: string;
                onClick?: () => void;
              }> = [
                {label: ed.navAbout, href: '#kinoo-reasons'},
                {label: ed.navTrending, href: '#kinoo-trending'},
                {label: ed.navPlans, onClick: () => openSubscribe('plan', '', 'ads')},
                {label: ed.navFaq, href: '#kinoo-faq'},
              ];

              return (
                <section className="relative w-full bg-[#050507]">
                  {/* Ambient obsidian + ruby glow field behind the floating Liquid Glass UI */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute left-1/2 -top-28 h-[560px] w-[1080px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.28)_0%,rgba(140,8,16,0.12)_44%,transparent_72%)] blur-3xl" />
                    <div className="absolute left-[10%] top-[44%] h-[360px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,44,54,0.16)_0%,transparent_70%)] blur-3xl" />
                    <div className="absolute right-[8%] top-[46%] h-[380px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(229,9,20,0.18)_0%,transparent_70%)] blur-3xl" />
                    <div className="crimson-grain-surface absolute inset-0 opacity-[0.06] mix-blend-overlay" />
                  </div>

                  {/* Floating Minimal Header (NO outer bar — individual Liquid Glass controls) */}
                  <header className="relative z-40 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 pt-[calc(0.95rem+env(safe-area-inset-top,0px))] pb-3 sm:px-7 sm:pt-5 md:px-10">
                    <a
                      href="#top"
                      onClick={(e) => {
                        e.preventDefault();
                        setSubscribeOpen(false);
                        setLoginOpen(false);
                        setAccountOpen(false);
                        setSelectedTitle(null);
                        window.scrollTo({top: 0, behavior: 'smooth'});
                      }}
                      aria-label={t.homeAria}
                      className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      <KinooWordmark className="h-[34px] min-[400px]:h-[38px] sm:h-[44px] md:h-[48px] w-auto drop-shadow-[0_6px_20px_rgba(0,0,0,0.85)]" />
                    </a>

                    <nav
                      aria-label="Navegação principal"
                      className="hidden lg:flex items-center gap-2.5"
                    >
                      {heroNavItems.map((item) =>
                        item.href ? (
                          <a
                            key={item.label}
                            href={item.href}
                            className="liquid-glass-nav inline-flex h-9 items-center justify-center rounded-full px-4 text-[13px] font-medium text-white/85 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:text-white hover:border-white/40 active:scale-[0.97] whitespace-nowrap"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            className="liquid-glass-nav inline-flex h-9 items-center justify-center rounded-full px-4 text-[13px] font-medium text-white/85 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:text-white hover:border-white/40 active:scale-[0.97] whitespace-nowrap cursor-pointer"
                          >
                            {item.label}
                          </button>
                        ),
                      )}
                    </nav>

                    <HeaderControls
                      language={language}
                      onChangeLanguage={setLanguage}
                      onOpenLogin={() => handleOpenAccountOrLogin(false)}
                      languageAria={t.languageAria}
                      signInLabel={t.signIn}
                      isAuthenticated={isAuthenticated}
                      accountLabel={t.myAccount}
                      activeAvatarUrl={activeAvatarUrl}
                      activeDisplayName={activeDisplayName || activeEmail || ''}
                      catalogLabel={
                        isAuthenticated && isEmailVerified
                          ? t.catalog.openCatalogCta
                          : undefined
                      }
                      onOpenCatalog={
                        isAuthenticated && isEmailVerified
                          ? () => {
                              setBrowseLanding(false);
                              window.scrollTo({top: 0, behavior: 'smooth'});
                            }
                          : undefined
                      }
                      profileMenuCopy={isAuthenticated ? t.catalog.profileMenu : undefined}
                      onOpenAccountLaunch={openAccountWithLaunch}
                      onOpenMyList={
                        isAuthenticated && isEmailVerified
                          ? () => {
                              setCatalogSection('myList');
                              setBrowseLanding(false);
                              window.scrollTo({top: 0, behavior: 'smooth'});
                            }
                          : undefined
                      }
                      onSignOut={() => {
                        void signOutAll();
                      }}
                    />
                  </header>

                  {/* Full-bleed 3D Curved Streaming Gallery Hero */}
                  <main className="relative z-10 w-full">
                    <KalifixTiltedHero
                      language={language}
                      speed={4.6}
                      tileHeight={30}
                      aspectRatio={16 / 9}
                      gap={5}
                      axis={51}
                      curve={78}
                      fade={14}
                      className="h-[calc(100dvh-76px)] min-h-[600px] max-h-[860px] w-full sm:min-h-[660px] lg:min-h-[710px]"
                    >
                      {/* Subtle atmospheric scrims so headline & floating Liquid Glass controls stay crisp */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-44 bg-[linear-gradient(180deg,rgba(5,5,7,0.82)_0%,rgba(5,5,7,0.34)_62%,transparent_100%)]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-52 bg-[linear-gradient(0deg,#050507_0%,rgba(5,5,7,0.82)_34%,rgba(5,5,7,0.28)_72%,transparent_100%)]"
                      />

                      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-4 pt-5 pb-8 text-center sm:px-6 sm:pt-7 sm:pb-10 lg:pt-8 lg:pb-11">
                        {/* Top Centered Monumental Copy */}
                        <div className="mx-auto max-w-2xl">
                          <h1 className="font-condensed text-[clamp(2.35rem,4.9vw,4.35rem)] font-extrabold leading-[0.94] tracking-[-0.015em] text-[#F7F5F2] [text-wrap:balance] drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)]">
                            <MaskedLineReveal delay={0.06}>{t.headlineLines[0]}</MaskedLineReveal>
                            <MaskedLineReveal delay={0.14}>{t.headlineLines[1]}</MaskedLineReveal>
                            <MaskedLineReveal delay={0.22}>{t.headlineLines[2]}</MaskedLineReveal>
                          </h1>

                          <FadeUpReveal immediate delay={0.3} distance={12} duration={0.55}>
                            <p className="mx-auto mt-3 max-w-lg text-sm sm:text-[15px] leading-relaxed text-white/80 [text-wrap:balance] drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                              {t.heroSubtext}
                            </p>
                          </FadeUpReveal>
                        </div>

                        {/* Bottom Centered Floating Liquid Glass Controls */}
                        <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-3.5">
                          {isAuthenticated && isEmailVerified ? (
                            <FadeUpReveal immediate delay={0.38} distance={14} duration={0.56}>
                              <LavaButton
                                onClick={() => {
                                  setBrowseLanding(false);
                                  window.scrollTo({top: 0, behavior: 'smooth'});
                                }}
                              >
                                {t.catalog.openCatalogCta}
                              </LavaButton>
                            </FadeUpReveal>
                          ) : (
                            <FadeUpReveal immediate delay={0.38} distance={14} duration={0.56} className="w-full">
                              <form
                                onSubmit={handleHeroEmailSubmit}
                                noValidate
                                className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center"
                              >
                                <div className="flex-1 min-w-0">
                                  <label htmlFor="hero-email" className="sr-only">
                                    {t.landing.bottomCtaPlaceholder}
                                  </label>
                                  <input
                                    id="hero-email"
                                    type="email"
                                    value={heroEmail}
                                    onChange={(e) => {
                                      setHeroEmail(e.target.value);
                                      if (heroEmailError) setHeroEmailError('');
                                    }}
                                    placeholder={t.landing.bottomCtaPlaceholder}
                                    className="liquid-glass-input h-[50px] w-full rounded-full px-5 text-sm text-white placeholder:text-white/55 focus:outline-none"
                                  />
                                </div>

                                <button
                                  type="submit"
                                  className="liquid-glass-btn-primary inline-flex h-[50px] shrink-0 items-center justify-center gap-1.5 rounded-full px-7 text-sm font-semibold tracking-wide text-white transition-[transform,box-shadow] duration-200 hover:scale-[1.03] active:scale-[0.97] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                >
                                  <span>{t.landing.bottomCtaButton}</span>
                                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                                </button>
                              </form>

                              <AnimatePresence>
                                {heroEmailError && (
                                  <motion.p
                                    initial={{opacity: 0, y: -4}}
                                    animate={{opacity: 1, y: 0}}
                                    exit={{opacity: 0, y: -4}}
                                    transition={{duration: 0.18}}
                                    className="mt-2 text-xs font-medium text-[#FFD0D2] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                                  >
                                    {heroEmailError}
                                  </motion.p>
                                )}
                              </AnimatePresence>
                            </FadeUpReveal>
                          )}

                          {/* Quick floating anchor pills */}
                          <FadeUpReveal immediate delay={0.46} distance={10} duration={0.5}>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <a
                                href="#kinoo-trending"
                                className="liquid-glass-nav inline-flex h-8 items-center rounded-full px-4 text-xs font-medium text-white/85 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:text-white hover:border-white/40 active:scale-[0.97]"
                              >
                                {ed.navTrending}
                              </a>
                              <button
                                type="button"
                                onClick={() => openSubscribe('plan', '', 'ads')}
                                className="liquid-glass-nav inline-flex h-8 items-center rounded-full px-4 text-xs font-medium text-white/85 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:text-white hover:border-white/40 active:scale-[0.97] cursor-pointer"
                              >
                                {ed.navPlans}
                              </button>
                              <a
                                href="#kinoo-faq"
                                className="liquid-glass-nav lg:hidden inline-flex h-8 items-center rounded-full px-4 text-xs font-medium text-white/85 transition-[transform,color,border-color] duration-200 hover:scale-[1.04] hover:text-white hover:border-white/40 active:scale-[0.97]"
                              >
                                {ed.navFaq}
                              </a>
                            </div>
                          </FadeUpReveal>
                        </div>
                      </div>
                    </KalifixTiltedHero>
                  </main>
                </section>
              );
            })()}

            <LowerSections
              language={language}
              onChangeLanguage={setLanguage}
              languageAria={t.languageAria}
              landing={t.landing}
              onOpenPlans={() => openSubscribe('plan', '', 'ads')}
              onStartWithEmail={(email) => {
                setLoginInitialEmail(email);
                setLoginNotice('');
                setLoginMode('register');
                setLoginOpen(true);
              }}
              onOpenLogin={() => handleOpenAccountOrLogin(false)}
              onSelectTitle={setSelectedTitle}
            />
          </>
        )}

        <SubscribeModal
          open={subscribeOpen}
          onClose={() => setSubscribeOpen(false)}
          copy={t.subscribe}
          authCopy={t.login}
          language={language}
          initialStep={subscribeConfig.step}
          initialEmail={subscribeConfig.email}
          initialPlan={subscribeConfig.plan}
          onOpenLogin={(email) => {
            setSubscribeOpen(false);
            setLoginInitialEmail(email);
            setLoginNotice('');
            setLoginMode('login');
            setLoginOpen(true);
          }}
        />

        <LoginModal
          open={loginOpen}
          onClose={() => {
            setLoginOpen(false);
            setLoginNotice('');
            if (window.location.hash.toLowerCase() === '#/conta') {
              window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
            }
          }}
          onSwitchToSubscribe={() => openSubscribe('email', '', 'premium')}
          copy={t.login}
          language={language}
          initialMode={loginMode}
          initialEmail={loginInitialEmail}
          initialNotice={loginNotice}
          pendingAuthAction={pendingAuthAction}
          onClearPendingAuthAction={clearPendingAuthAction}
          onModeratorAuthenticated={setModeratorAuthenticated}
          onAuthenticatedSuccess={() => {
            setBrowseLanding(false);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
        />

        <AccountModal
          open={accountOpen}
          initialLaunch={accountLaunch}
          onClose={() => {
            setAccountOpen(false);
            setAccountLaunch(null);
            if (window.location.hash.toLowerCase() === '#/conta') {
              window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
            }
          }}
          copy={t.login}
          plans={t.subscribe.plans}
        />

        <TitlePreviewModal
          item={selectedTitle}
          language={language}
          onClose={() => setSelectedTitle(null)}
          onWatch={() => {
            const current = selectedTitle;
            if (isAuthenticated && isEmailVerified && current) {
              handlePlayTitle(current);
            } else if (isAuthenticated) {
              setAccountOpen(true);
            } else {
              openSubscribe('email', '', 'premium');
            }
          }}
          onWatchTrailer={() => {
            const current = selectedTitle;
            if (current) {
              handlePlayTrailer(current);
            }
          }}
          watchCta={t.landing.watchCta}
          trailerCta={t.landing.trailerCta}
          closeTrailerCta={t.landing.closeTrailerCta}
          castLabel={t.landing.castLabel}
          closeAria={t.subscribe.closeAria}
        />

        <CinemaPlayerModal
          item={playerItem}
          playbackMode={playerMode}
          playSessionId={playSessionId}
          isPip={playerIsPip}
          onPipChange={setPlayerIsPip}
          language={language}
          copy={t.catalog.player}
          closeAria={t.subscribe.closeAria}
          watchEntry={
            playerItem
              ? watchHistory.find((entry) => entry.item.id === playerItem.id)
              : undefined
          }
          onUpdateProgress={playerMode === 'watch' ? handleUpdateWatchProgress : undefined}
          onSelectTitle={handleOpenDetailsPage}
          onOpenPersonSearch={handleSelectPerson}
          onClose={() => {
            setPlayerIsPip(false);
            setPlayerItem(null);
          }}
        />
        <OfflineIndicator language={language} />
        <TVRemoteHintBar
          language={language}
          hidden={Boolean(playerItem && !playerIsPip)}
        />
      </div>
    </MotionConfig>
  );
}
