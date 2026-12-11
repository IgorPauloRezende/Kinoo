import {onAuthStateChanged, signOut, type User} from 'firebase/auth';
import {MotionConfig} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {HeaderControls} from './components/HeaderControls';
import {KinooWordmark} from './components/KinooWordmark';
import {LavaButton} from './components/LavaButton';
import {LavaLampCanvas} from './components/LavaLampCanvas';
import {LoginModal} from './components/LoginModal';
import {LowerSections} from './components/LowerSections';
import {type ModalStep, SubscribeModal} from './components/SubscribeModal';
import {TitlePreviewModal} from './components/TitlePreviewModal';
import {auth, isAuthorizedModerator, syncModeratorSession} from './firebase';
import {type Language, TRANSLATIONS, type TrendingItem} from './i18n';

interface SubscribeLaunchConfig {
  step: ModalStep;
  email: string;
  plan: 'ads' | 'standard' | 'premium';
}

export default function App() {
  const [language, setLanguage] = useState<Language>('pt');
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [subscribeConfig, setSubscribeConfig] = useState<SubscribeLaunchConfig>({
    step: 'email',
    email: '',
    plan: 'premium',
  });
  const [loginOpen, setLoginOpen] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<TrendingItem | null>(null);
  const [moderatorUser, setModeratorUser] = useState<User | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        syncedUidRef.current = null;
        setModeratorUser(null);
        return;
      }

      if (!isAuthorizedModerator(user)) {
        syncedUidRef.current = null;
        setModeratorUser(null);
        await signOut(auth);
        return;
      }

      setModeratorUser(user);
      if (syncedUidRef.current !== user.uid) {
        syncedUidRef.current = user.uid;
        try {
          await syncModeratorSession(user);
        } catch (err) {
          console.error('Failed to sync moderator session:', err);
        }
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    document.documentElement.lang =
      language === 'pt' ? 'pt-BR' : language === 'es' ? 'es' : 'en';
  }, [language]);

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
              onOpenLogin={() => setLoginOpen(true)}
              languageAria={t.languageAria}
              signInLabel={t.signIn}
              isAuthenticated={Boolean(moderatorUser)}
              accountLabel={t.myAccount}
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
          onStartWithEmail={(email) => openSubscribe('setup', email, 'premium')}
          onOpenLogin={() => setLoginOpen(true)}
          onSelectTitle={setSelectedTitle}
        />

        <SubscribeModal
          open={subscribeOpen}
          onClose={() => setSubscribeOpen(false)}
          copy={t.subscribe}
          initialStep={subscribeConfig.step}
          initialEmail={subscribeConfig.email}
          initialPlan={subscribeConfig.plan}
        />

        <LoginModal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          onSwitchToSubscribe={() => openSubscribe('email', '', 'premium')}
          copy={t.login}
          moderatorUser={moderatorUser}
          onModeratorAuthenticated={(user) => {
            syncedUidRef.current = user.uid;
            setModeratorUser(user);
          }}
          onModeratorSignedOut={() => {
            syncedUidRef.current = null;
            setModeratorUser(null);
          }}
        />

        <TitlePreviewModal
          item={selectedTitle}
          language={language}
          onClose={() => setSelectedTitle(null)}
          onWatch={() => openSubscribe('email', '', 'premium')}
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
