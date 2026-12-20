import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {useCallback, useEffect, useState} from 'react';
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
  CINEMA_EASE,
  FadeUpReveal,
  MaskedLineReveal,
  ScrollProgressHairline,
} from './components/CinemaMotion';
import {CinemaPlayerModal} from './components/CinemaPlayerModal';
import {HeaderControls} from './components/HeaderControls';
import {KinooRefreshLoader, KinooWordmark} from './components/KinooWordmark';
import {LavaButton} from './components/LavaButton';
import {LavaLampCanvas} from './components/LavaLampCanvas';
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

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen w-full overflow-x-clip bg-black text-white">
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
            {/* Hero section with scoped WebGL2 metaball lava lamp background */}
            <ScrollProgressHairline />
            <section className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-5 sm:px-10 sm:py-8 md:px-16 md:py-10">
              <LavaLampCanvas />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_24%_56%,rgba(0,0,0,0.42)_0%,rgba(0,0,0,0.12)_48%,transparent_75%)]"
              />

              <motion.header
                initial={{opacity: 0, y: -16}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.65, ease: CINEMA_EASE}}
                className="relative z-20 flex w-full items-center justify-between gap-2 sm:gap-8"
              >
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
                  className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm"
                  aria-label={t.homeAria}
                >
                  <KinooWordmark className="h-6 w-auto sm:h-8 md:h-9" />
                </a>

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
                    isAuthenticated && isEmailVerified ? t.catalog.openCatalogCta : undefined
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
              </motion.header>

              <main className="relative z-20 my-auto pb-10 sm:pb-14 md:pl-6 lg:pl-12">
                <div className="max-w-xl">
                  <h1 className="font-display text-[clamp(2rem,8vw,4.25rem)] font-extrabold leading-[1.06] sm:leading-[1.04] tracking-[-0.025em] text-white [text-wrap:balance] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
                    <MaskedLineReveal delay={0.1}>{t.headlineLines[0]}</MaskedLineReveal>
                    <MaskedLineReveal delay={0.2}>{t.headlineLines[1]}</MaskedLineReveal>
                    <MaskedLineReveal delay={0.3}>{t.headlineLines[2]}</MaskedLineReveal>
                  </h1>

                  <FadeUpReveal immediate delay={0.44} distance={20} duration={0.7}>
                    <p className="mt-4 text-sm sm:text-base font-medium text-white/85 drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                      {t.heroSubtext}
                    </p>
                  </FadeUpReveal>

                  <FadeUpReveal immediate delay={0.56} distance={22} duration={0.7} className="mt-7 sm:mt-8">
                    {isAuthenticated && isEmailVerified ? (
                      <LavaButton
                        onClick={() => {
                          setBrowseLanding(false);
                          window.scrollTo({top: 0, behavior: 'smooth'});
                        }}
                      >
                        {t.catalog.openCatalogCta}
                      </LavaButton>
                    ) : (
                      <LavaButton onClick={() => openSubscribe('email', '', 'premium')}>
                        {t.subscribeCta}
                      </LavaButton>
                    )}
                  </FadeUpReveal>
                </div>
              </main>

              <div className="relative z-20 h-6 sm:h-10" aria-hidden="true" />
            </section>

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
