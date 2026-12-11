import {
  browserLocalPersistence,
  browserSessionPersistence,
  sendEmailVerification,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {Check, Eye, EyeOff, Loader2, LogOut, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useEffect, useState} from 'react';
import {
  MODERATOR_EMAIL,
  auth,
  googleProvider,
  isAuthorizedModerator,
  syncModeratorSession,
} from '../firebase';
import type {Translations} from '../i18n';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToSubscribe: () => void;
  copy: Translations['login'];
  moderatorUser: User | null;
  onModeratorAuthenticated: (user: User) => void;
  onModeratorSignedOut: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#FFFFFF"
        d="M21.35 11.1H12v3.2h5.35c-.23 1.45-1.66 4.25-5.35 4.25-3.22 0-5.85-2.66-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 4.1 14.55 3.15 12 3.15 7.02 3.15 3 7.18 3 12.15s4.02 9 9 9c5.19 0 8.63-3.65 8.63-8.79 0-.59-.06-1.03-.18-1.26Z"
      />
    </svg>
  );
}

export function LoginModal({
  open,
  onClose,
  onSwitchToSubscribe,
  copy,
  moderatorUser,
  onModeratorAuthenticated,
  onModeratorSignedOut,
}: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'email' | 'google' | 'signout' | null>(null);

  const isBusy = submittingMode !== null;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSubmittingMode(null);
        setShowPassword(false);
        setError('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const resetAndClose = () => {
    setSubmittingMode(null);
    setShowPassword(false);
    setError('');
    onClose();
  };

  const handleEmailPasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError(copy.emailError);
      return;
    }

    if (password.length < 6) {
      setError(copy.passwordError);
      return;
    }

    setError('');
    setSubmittingMode('email');

    try {
      if (trimmedEmail.toLowerCase() !== MODERATOR_EMAIL) {
        setError(copy.invalidCredentialsError);
        return;
      }

      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence,
      );

      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const user = credential.user;

      if (!user.emailVerified) {
        try {
          await sendEmailVerification(user);
        } catch {
          // Ignore verification throttling errors
        }
        await signOut(auth);
        setError(copy.emailNotVerifiedError);
        return;
      }

      const ok = await syncModeratorSession(user);
      if (!ok) {
        setError(copy.invalidCredentialsError);
        return;
      }

      setPassword('');
      setShowPassword(false);
      onModeratorAuthenticated(user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: string}).code)
          : '';

      if (code === 'auth/operation-not-allowed') {
        setError(copy.emailProviderDisabledError);
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found' ||
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-email'
      ) {
        setError(copy.invalidCredentialsError);
      } else {
        setError(copy.genericError);
      }
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleGoogleLogin = async () => {
    if (isBusy) return;
    setError('');
    setSubmittingMode('google');

    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence,
      );

      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;

      if (!isAuthorizedModerator(user)) {
        await signOut(auth);
        setError(copy.invalidCredentialsError);
        return;
      }

      const ok = await syncModeratorSession(user);
      if (!ok) {
        setError(copy.invalidCredentialsError);
        return;
      }

      setPassword('');
      setShowPassword(false);
      onModeratorAuthenticated(user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: string}).code)
          : '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('');
      } else if (code === 'auth/popup-blocked') {
        setError(copy.popupBlockedError);
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(host ? `${copy.unauthorizedDomainError} ${host}` : copy.unauthorizedDomainError);
      } else {
        setError(copy.genericError);
      }
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleSignOut = async () => {
    if (isBusy) return;
    setSubmittingMode('signout');
    try {
      await signOut(auth);
      onModeratorSignedOut();
      setError('');
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-title"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) resetAndClose();
          }}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 20}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.95, y: 12}}
            transition={{type: 'spring', stiffness: 300, damping: 26, mass: 0.85}}
            className="relative w-full max-w-md rounded-3xl border border-[#7c1216]/70 bg-[#080202]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(229,9,20,0.2)]"
          >
            <button
              type="button"
              onClick={resetAndClose}
              aria-label={copy.closeAria}
              className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition-[transform,border-color,color] duration-200 hover:border-white/25 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <CardResizeShell>
              <AnimatePresence mode="wait">
                {moderatorUser ? (
                  <motion.div
                    key="account-active"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-4 text-center"
                  >
                    <motion.div
                      initial={{scale: 0.5, opacity: 0}}
                      animate={{scale: 1, opacity: 1}}
                      transition={{type: 'spring', stiffness: 360, damping: 20, delay: 0.05}}
                      className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E50914]/20 border border-[#E50914]/60 text-[#ff4048] shadow-[0_0_24px_rgba(229,9,20,0.28)]"
                    >
                      <Check className="h-6 w-6" />
                    </motion.div>

                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.successTitle}
                    </h2>

                    <p className="mt-2 text-sm text-white/75">
                      {copy.successBodyPrefix}{' '}
                      <span className="font-medium text-white">{moderatorUser.email}</span>.
                    </p>

                    <div className="mt-6 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={resetAndClose}
                        className="inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] px-8 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-[transform,box-shadow] duration-200 hover:scale-[1.02] hover:from-[#FF2C34] hover:to-[#E50914] active:scale-[0.98] cursor-pointer"
                      >
                        {copy.backHome}
                      </button>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-6 py-2.5 text-xs font-medium text-white/75 transition-colors hover:border-[#7c1216] hover:bg-white/[0.08] hover:text-white cursor-pointer disabled:opacity-60"
                      >
                        {submittingMode === 'signout' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5" />
                        )}
                        <span>{copy.signOut}</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="login-form"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">{copy.subtitle}</p>

                    <form onSubmit={handleEmailPasswordSubmit} noValidate className="mt-6 space-y-3.5">
                      <div>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.emailPlaceholder}
                          autoComplete="email"
                          disabled={isBusy}
                          className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 px-4 py-3 text-sm text-white placeholder-white/40 transition-colors focus:border-[#E50914] focus:outline-none disabled:opacity-60"
                        />
                      </div>

                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.passwordPlaceholder}
                          autoComplete="current-password"
                          disabled={isBusy}
                          className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 py-3 pl-4 pr-11 text-sm text-white placeholder-white/40 transition-colors focus:border-[#E50914] focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 transition-colors hover:text-white cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <label className="inline-flex items-center gap-2.5 text-xs text-white/75 select-none cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          disabled={isBusy}
                          className="h-4 w-4 rounded border-[#7c1216]/80 bg-black/80 accent-[#E50914] cursor-pointer"
                        />
                        <span>{copy.rememberMe}</span>
                      </label>

                      <AnimatePresence>
                        {error && (
                          <motion.p
                            role="alert"
                            initial={{opacity: 0, y: -4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.18}}
                            className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                          >
                            {error}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 px-6 text-sm font-semibold tracking-wide text-white shadow-[0_0_26px_rgba(229,9,20,0.34)] transition-[transform,box-shadow] duration-200 hover:scale-[1.02] hover:from-[#FF2C34] hover:to-[#E50914] hover:shadow-[0_0_34px_rgba(229,9,20,0.52)] active:scale-[0.985] cursor-pointer disabled:opacity-80 disabled:cursor-wait"
                      >
                        {submittingMode === 'email' && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.submit}</span>
                      </button>
                    </form>

                    <div className="my-4 flex items-center gap-3">
                      <div className="h-px flex-1 bg-white/10" />
                      <span className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                        {copy.orDivider}
                      </span>
                      <div className="h-px flex-1 bg-white/10" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={isBusy}
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.05] py-3 px-6 text-sm font-medium text-white transition-[transform,border-color,background-color] duration-200 hover:scale-[1.015] hover:border-white/30 hover:bg-white/[0.1] active:scale-[0.985] cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                    >
                      {submittingMode === 'google' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <GoogleGlyph />
                      )}
                      <span>{copy.googleButton}</span>
                    </button>

                    <p className="mt-6 text-center text-xs text-white/60">
                      {copy.newPrefix}{' '}
                      <button
                        type="button"
                        onClick={() => {
                          resetAndClose();
                          window.setTimeout(() => onSwitchToSubscribe(), 200);
                        }}
                        className="font-semibold text-white hover:text-[#ff4048] transition-colors cursor-pointer"
                      >
                        {copy.newAction}
                      </button>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardResizeShell>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
