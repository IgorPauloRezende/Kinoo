import {MotionConfig} from 'motion/react';
import {useCallback, useEffect, useState} from 'react';
import {AccountModal} from './components/AccountModal';
import {HeaderControls} from './components/HeaderControls';
import {KinooWordmark} from './components/KinooWordmark';
import {LavaButton} from './components/LavaButton';
import {LavaLampCanvas} from './components/LavaLampCanvas';
import {type AuthModalMode, LoginModal} from './components/LoginModal';
import {LowerSections} from './components/LowerSections';
import {type ModalStep, SubscribeModal} from './components/SubscribeModal';
import {TitlePreviewModal} from './components/TitlePreviewModal';
import {useAuth} from './context/AuthContext';
import {TRANSLATIONS, type TrendingItem} from './i18n';

interface SubscribeLaunchConfig {
  step: ModalStep;
  email: string;
  plan: 'ads' | 'standard' | 'premium';
}

export default function App() {
  const {
    language,
    setLanguage,
    isAuthenticated,
    authLoading,
    activeEmail,
    activeAvatarUrl,
    activeDisplayName,
    pendingAuthAction,
    clearPendingAuthAction,
    setModeratorAuthenticated,
  } = useAuth();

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
  const [selectedTitle, setSelectedTitle] = useState<TrendingItem | null>(null);

  const t = TRANSLATIONS[language];
  const anyModalOpen = subscribeOpen || loginOpen || accountOpen || Boolean(selectedTitle);

  useEffect(() => {
    document.documentElement.lang =
      language === 'pt' ? 'pt-BR' : language === 'es' ? 'es' : 'en';
  }, [language]);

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

  // Open confirmation or password reset modal automatically when landing via email callback URL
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

  // Protected route guard for #/conta or #conta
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
      <div id="top" className="min-h-screen w-full overflow-x-hidden bg-black text-white">
        {/* Hero section with scoped WebGL2 metaball lava lamp background */}
        <section className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden px-6 py-6 sm:px-10 sm:py-8 md:px-16 md:py-10">
          <LavaLampCanvas />

          {/* Subtle contrast scrim strictly behind the left hero text zone */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_24%_56%,rgba(0,0,0,0.42)_0%,rgba(0,0,0,0.12)_48%,transparent_75%)]"
          />

          {/* Top bar */}
          <header className="relative z-20 flex w-full items-center justify-between gap-4 sm:gap-8">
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
              className="inline-flex shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm"
              aria-label={t.homeAria}
            >
              <KinooWordmark className="h-7 w-auto sm:h-8 md:h-9" />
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
            />
          </header>

          {/* Hero Proposition & Primary CTA */}
          <main className="relative z-20 my-auto pb-10 sm:pb-14 md:pl-6 lg:pl-12">
            <div className="max-w-xl">
              <h1 className="font-display text-[clamp(2.35rem,5.1vw,4.25rem)] font-extrabold leading-[1.04] tracking-[-0.025em] text-white [text-wrap:balance] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
                {t.headlineLines[0]}
                <br />
                {t.headlineLines[1]}
                <br />
                {t.headlineLines[2]}
              </h1>

              <p className="mt-4 text-sm sm:text-base font-medium text-white/85 drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                {t.heroSubtext}
              </p>

              <div className="mt-7 sm:mt-8">
                <LavaButton onClick={() => openSubscribe('email', '', 'premium')}>
                  {t.subscribeCta}
                </LavaButton>
              </div>
            </div>
          </main>

          {/* Intentional bottom breathing spacer above the crimson horizon arch */}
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
          onAuthenticatedSuccess={() => setAccountOpen(true)}
        />

        <AccountModal
          open={accountOpen}
          onClose={() => {
            setAccountOpen(false);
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
            if (isAuthenticated) {
              setAccountOpen(true);
            } else {
              openSubscribe('email', '', 'premium');
            }
          }}
          watchCta={t.landing.watchCta}
          trailerCta={t.landing.trailerCta}
          closeTrailerCta={t.landing.closeTrailerCta}
          castLabel={t.landing.castLabel}
          closeAria={t.subscribe.closeAria}
        />
      </div>
    </MotionConfig>
  );
}
