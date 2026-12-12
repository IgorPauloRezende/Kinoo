import {
  browserLocalPersistence,
  browserSessionPersistence,
  sendEmailVerification,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldAlert,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useEffect, useState} from 'react';
import {type PendingAuthAction, useAuth} from '../context/AuthContext';
import {
  MODERATOR_EMAIL,
  auth,
  googleProvider,
  isAuthorizedModerator,
  syncModeratorSession,
} from '../firebase';
import type {Language, Translations} from '../i18n';
import {
  confirmEmailToken,
  registerAccount,
  requestPasswordReset,
  resendConfirmationEmail,
  resetPasswordRequest,
  validateResetTokenRequest,
  verifyOtpCodeRequest,
} from '../lib/authApi';
import {supabase} from '../lib/supabaseClient';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

export type AuthModalMode =
  | 'login'
  | 'register'
  | 'verify-email'
  | 'forgot-password'
  | 'forgot-sent'
  | 'reset-password'
  | 'reset-success'
  | 'confirm-result';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToSubscribe: () => void;
  copy: Translations['login'];
  language: Language;
  initialMode?: AuthModalMode;
  initialEmail?: string;
  initialNotice?: string;
  pendingAuthAction?: PendingAuthAction;
  onClearPendingAuthAction?: () => void;
  onModeratorAuthenticated: (user: FirebaseUser) => void;
  onAuthenticatedSuccess?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isStrongPassword(value: string): boolean {
  return value.length >= 8 && value.length <= 128 && /[A-Za-zÀ-ÿ]/.test(value) && /\d/.test(value);
}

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
  language,
  initialMode = 'login',
  initialEmail = '',
  initialNotice = '',
  pendingAuthAction = null,
  onClearPendingAuthAction,
  onModeratorAuthenticated,
  onAuthenticatedSuccess,
}: LoginModalProps) {
  const {rememberMe, setRememberMe, refreshAccount} = useAuth();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingSessionPassword, setPendingSessionPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [unverifiedLoginOffer, setUnverifiedLoginOffer] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<
    | 'login'
    | 'google'
    | 'register'
    | 'verify-otp'
    | 'resend'
    | 'forgot'
    | 'reset-validate'
    | 'reset-submit'
    | 'confirm-link'
    | null
  >(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Token callback states
  const [activeResetToken, setActiveResetToken] = useState('');
  const [resetTokenStatus, setResetTokenStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [confirmResultStatus, setConfirmResultStatus] = useState<'loading' | 'success' | 'error'>(
    'loading',
  );

  const isBusy = submittingMode !== null;

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setError('');
        setNotice('');
        setSubmittingMode(null);
        setShowPassword(false);
        setShowConfirmPassword(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setNotice(initialNotice);
    setUnverifiedLoginOffer(false);

    if (initialEmail) {
      setEmail(initialEmail);
    }

    if (pendingAuthAction?.type === 'confirm-email') {
      const token = pendingAuthAction.token;
      setMode('confirm-result');
      setConfirmResultStatus('loading');
      setSubmittingMode('confirm-link');
      void confirmEmailToken({token, locale: language})
        .then(async (res) => {
          onClearPendingAuthAction?.();
          if (res.ok && res.data?.verified) {
            if (res.data.email) setEmail(res.data.email);
            await refreshAccount();
            setConfirmResultStatus('success');
            return;
          }
          setConfirmResultStatus('error');
          if (res.error === 'TOKEN_EXPIRED') setError(copy.confirmLinkExpiredError);
          else if (res.error === 'TOKEN_USED') setError(copy.confirmLinkUsedError);
          else if (res.error === 'AUTH_NOT_CONFIGURED') setError(copy.configMissingError);
          else if (res.error === 'CONNECTION_ERROR') setError(copy.connectionError);
          else setError(copy.confirmLinkInvalidError);
        })
        .finally(() => {
          setSubmittingMode(null);
        });
      return;
    }

    if (pendingAuthAction?.type === 'reset-password') {
      const token = pendingAuthAction.token;
      setActiveResetToken(token);
      setMode('reset-password');
      setResetTokenStatus('idle');
      setSubmittingMode('reset-validate');
      void validateResetTokenRequest(token)
        .then((res) => {
          onClearPendingAuthAction?.();
          if (res.ok && res.data?.valid) {
            setResetTokenStatus('valid');
            return;
          }
          setResetTokenStatus('invalid');
          if (res.error === 'TOKEN_EXPIRED') setError(copy.confirmLinkExpiredError);
          else if (res.error === 'TOKEN_USED') setError(copy.confirmLinkUsedError);
          else if (res.error === 'CONNECTION_ERROR') setError(copy.connectionError);
          else setError(copy.confirmLinkInvalidError);
        })
        .finally(() => {
          setSubmittingMode(null);
        });
      return;
    }

    setMode(initialMode);
  }, [
    open,
    initialMode,
    initialEmail,
    initialNotice,
    pendingAuthAction,
    language,
    copy.confirmLinkExpiredError,
    copy.confirmLinkInvalidError,
    copy.confirmLinkUsedError,
    copy.configMissingError,
    copy.connectionError,
    onClearPendingAuthAction,
    refreshAccount,
  ]);

  const resetAndClose = () => {
    setSubmittingMode(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setPassword('');
    setConfirmPassword('');
    setPendingSessionPassword('');
    setError('');
    setNotice('');
    setUnverifiedLoginOffer(false);
    onClose();
  };

  const switchMode = (nextMode: AuthModalMode) => {
    setError('');
    setNotice('');
    setUnverifiedLoginOffer(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setMode(nextMode);
  };

  const mapBackendError = (code?: string, retrySeconds?: number): string => {
    if (code === 'RATE_LIMITED' || code === 'EMAIL_COOLDOWN') {
      return retrySeconds ? `${copy.rateLimitedError} (${retrySeconds}s)` : copy.rateLimitedError;
    }
    if (code === 'AUTH_NOT_CONFIGURED' || code === 'RESEND_NOT_CONFIGURED') {
      return copy.configMissingError;
    }
    if (code === 'RESEND_DOMAIN_REQUIRED') {
      return copy.resendDomainRequiredError;
    }
    if (code === 'API_BASE_MISSING') {
      return copy.apiBaseMissingError;
    }
    if (code === 'BACKEND_UNAVAILABLE') {
      return copy.backendUnavailableError;
    }
    if (code === 'CONNECTION_ERROR') {
      return copy.connectionError;
    }
    if (code === 'EMAIL_ALREADY_REGISTERED') return copy.alreadyRegisteredError;
    if (code === 'INVALID_NAME') return copy.nameError;
    if (code === 'INVALID_EMAIL') return copy.emailError;
    if (code === 'WEAK_PASSWORD') return copy.passwordStrengthError;
    if (code === 'TOKEN_EXPIRED') return copy.confirmLinkExpiredError;
    if (code === 'TOKEN_USED') return copy.confirmLinkUsedError;
    if (code === 'TOKEN_INVALID') return copy.confirmLinkInvalidError;
    return copy.genericError;
  };

  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError(copy.emailError);
      return;
    }
    if (password.length < 6) {
      setError(copy.passwordError);
      return;
    }

    setError('');
    setNotice('');
    setUnverifiedLoginOffer(false);
    setSubmittingMode('login');

    try {
      // Primary user authentication via Supabase Auth when configured
      if (supabase) {
        const {data, error: signInErr} = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (!signInErr && data.session) {
          if (!data.session.user.email_confirmed_at) {
            setPendingSessionPassword(password);
            setError(copy.emailNotVerifiedError);
            setUnverifiedLoginOffer(true);
            return;
          }

          setPassword('');
          setPendingSessionPassword('');
          await refreshAccount();
          onAuthenticatedSuccess?.();
          resetAndClose();
          return;
        }

        const msg = signInErr?.message?.toLowerCase() ?? '';
        if (msg.includes('email not confirmed')) {
          setPendingSessionPassword(password);
          setError(copy.emailNotVerifiedError);
          setUnverifiedLoginOffer(true);
          return;
        }

        // Preserve fallback ONLY for authorized Firebase moderator when not registered in Supabase
        if (trimmedEmail !== MODERATOR_EMAIL) {
          if (msg.includes('fetch') || msg.includes('network')) {
            setError(copy.connectionError);
          } else {
            setError(copy.invalidCredentialsError);
          }
          return;
        }
      }

      // Firebase moderator compatibility fallback (igortimao.rezende@gmail.com)
      if (trimmedEmail !== MODERATOR_EMAIL) {
        setError(copy.configMissingError);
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
          // Ignore verification throttling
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
      onModeratorAuthenticated(user);
      onAuthenticatedSuccess?.();
      resetAndClose();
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

  const handleRegisterSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const cleanName = fullName.replace(/\s+/g, ' ').trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) {
      setError(copy.nameError);
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }
    if (!isStrongPassword(password)) {
      setError(copy.passwordStrengthError);
      return;
    }
    if (password !== confirmPassword) {
      setError(copy.confirmPasswordError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingMode('register');

    try {
      const res = await registerAccount({
        name: cleanName,
        email: cleanEmail,
        password,
        locale: language,
      });

      if (!res.ok || !res.data) {
        setError(mapBackendError(res.error, res.retryAfterSeconds));
        return;
      }

      setPendingSessionPassword(password);
      setPassword('');
      setConfirmPassword('');
      setOtpCode('');
      setCooldownSeconds(45);
      setMode('verify-email');
      if (res.data.emailSent) {
        setNotice(copy.emailSentNotice);
      } else {
        setError(
          res.data.emailError === 'RESEND_DOMAIN_REQUIRED'
            ? copy.resendDomainRequiredError
            : res.data.emailError === 'RESEND_NOT_CONFIGURED'
              ? copy.configMissingError
              : copy.emailNotSentNotice,
        );
      }
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleVerifyOtpSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanedOtp = otpCode.trim();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setError(copy.otpInvalidError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingMode('verify-otp');

    try {
      const res = await verifyOtpCodeRequest({
        email: cleanEmail,
        code: cleanedOtp,
        locale: language,
      });

      if (!res.ok) {
        if (res.error === 'OTP_EXPIRED') setError(copy.otpExpiredError);
        else if (res.error === 'OTP_USED') setError(copy.otpUsedError);
        else if (res.error === 'OTP_MAX_ATTEMPTS') setError(copy.otpMaxAttemptsError);
        else if (res.error === 'RATE_LIMITED') setError(copy.rateLimitedError);
        else if (res.remainingAttempts !== undefined) {
          setError(`${copy.otpInvalidError} ${copy.otpAttemptsLeft} ${res.remainingAttempts}`);
        } else {
          setError(mapBackendError(res.error, res.retryAfterSeconds));
        }
        return;
      }

      // Sign user in automatically if password from signup/login is available in memory
      if (supabase && pendingSessionPassword) {
        const signInRes = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: pendingSessionPassword,
        });
        setPendingSessionPassword('');
        if (!signInRes.error && signInRes.data.session) {
          await refreshAccount();
          onAuthenticatedSuccess?.();
          resetAndClose();
          return;
        }
      }

      setConfirmResultStatus('success');
      setMode('confirm-result');
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleResendCodeAndLink = async () => {
    if (isBusy || cooldownSeconds > 0) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingMode('resend');
    try {
      const res = await resendConfirmationEmail({
        email: cleanEmail,
        locale: language,
      });
      if (!res.ok) {
        setError(mapBackendError(res.error, res.retryAfterSeconds));
        return;
      }
      setCooldownSeconds(45);
      if (res.data?.emailSent) {
        setNotice(copy.emailSentNotice);
      } else {
        setError(
          res.data?.emailError === 'RESEND_DOMAIN_REQUIRED'
            ? copy.resendDomainRequiredError
            : res.data?.emailError === 'RESEND_NOT_CONFIGURED'
              ? copy.configMissingError
              : copy.emailNotSentNotice,
        );
      }
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleForgotSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingMode('forgot');
    try {
      const res = await requestPasswordReset({
        email: cleanEmail,
        locale: language,
      });
      if (!res.ok) {
        setError(mapBackendError(res.error, res.retryAfterSeconds));
        return;
      }
      setMode('forgot-sent');
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy || resetTokenStatus !== 'valid') return;

    if (!isStrongPassword(password)) {
      setError(copy.passwordStrengthError);
      return;
    }
    if (password !== confirmPassword) {
      setError(copy.confirmPasswordError);
      return;
    }

    setError('');
    setSubmittingMode('reset-submit');
    try {
      const res = await resetPasswordRequest({
        token: activeResetToken,
        password,
      });
      if (!res.ok) {
        if (res.error === 'TOKEN_EXPIRED' || res.error === 'TOKEN_USED' || res.error === 'TOKEN_INVALID') {
          setResetTokenStatus('invalid');
        }
        setError(mapBackendError(res.error, res.retryAfterSeconds));
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setActiveResetToken('');
      setMode('reset-success');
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
      onModeratorAuthenticated(user);
      onAuthenticatedSuccess?.();
      resetAndClose();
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 overflow-y-auto backdrop-blur-md"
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
                {mode === 'login' && (
                  <motion.div
                    key="auth-login"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white pr-8">
                      {copy.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">{copy.subtitle}</p>

                    {notice && (
                      <p className="mt-4 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs leading-relaxed text-white/85">
                        {notice}
                      </p>
                    )}

                    <form onSubmit={handleLoginSubmit} noValidate className="mt-6 space-y-3.5">
                      <div>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError('');
                            if (unverifiedLoginOffer) setUnverifiedLoginOffer(false);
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
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-2 text-white/75 select-none cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            disabled={isBusy}
                            className="h-4 w-4 rounded border-[#7c1216]/80 bg-black/80 accent-[#E50914] cursor-pointer"
                          />
                          <span>{copy.rememberMe}</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => switchMode('forgot-password')}
                          className="font-medium text-white/70 hover:text-[#ff4d55] transition-colors cursor-pointer"
                        >
                          {copy.forgotPasswordLink}
                        </button>
                      </div>

                      <AnimatePresence>
                        {error && (
                          <motion.div
                            role="alert"
                            initial={{opacity: 0, y: -4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.18}}
                            className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                          >
                            <p>{error}</p>
                            {unverifiedLoginOffer && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOtpCode('');
                                  switchMode('verify-email');
                                }}
                                className="mt-2 inline-flex items-center justify-center font-semibold text-white underline underline-offset-2 hover:text-[#ff4d55] cursor-pointer"
                              >
                                {copy.verifyTitle}
                              </button>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 px-6 text-sm font-semibold tracking-wide text-white shadow-[0_0_26px_rgba(229,9,20,0.34)] transition-[transform,box-shadow] duration-200 hover:scale-[1.02] hover:from-[#FF2C34] hover:to-[#E50914] hover:shadow-[0_0_34px_rgba(229,9,20,0.52)] active:scale-[0.985] cursor-pointer disabled:opacity-80 disabled:cursor-wait"
                      >
                        {submittingMode === 'login' && <Loader2 className="h-4 w-4 animate-spin" />}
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

                    <div className="mt-5 flex flex-col items-center gap-2 text-xs text-white/60">
                      <p>
                        {copy.newPrefix}{' '}
                        <button
                          type="button"
                          onClick={() => switchMode('register')}
                          className="font-semibold text-white hover:text-[#ff4048] transition-colors cursor-pointer"
                        >
                          {copy.createAccountAction}
                        </button>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => {
                            resetAndClose();
                            window.setTimeout(() => onSwitchToSubscribe(), 200);
                          }}
                          className="font-medium text-white/75 hover:text-[#ff4048] transition-colors cursor-pointer"
                        >
                          {copy.newAction}
                        </button>
                      </p>
                    </div>
                  </motion.div>
                )}

                {mode === 'register' && (
                  <motion.div
                    key="auth-register"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white pr-8">
                      {copy.registerTitle}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">
                      {copy.registerSubtitle}
                    </p>

                    <form onSubmit={handleRegisterSubmit} noValidate className="mt-5 space-y-3">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder={copy.namePlaceholder}
                        autoComplete="name"
                        disabled={isBusy}
                        className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 px-4 py-3 text-sm text-white placeholder-white/40 transition-colors focus:border-[#E50914] focus:outline-none disabled:opacity-60"
                      />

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

                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.passwordPlaceholder}
                          autoComplete="new-password"
                          disabled={isBusy}
                          className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 py-3 pl-4 pr-11 text-sm text-white placeholder-white/40 transition-colors focus:border-[#E50914] focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.confirmPasswordPlaceholder}
                          autoComplete="new-password"
                          disabled={isBusy}
                          className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 py-3 pl-4 pr-11 text-sm text-white placeholder-white/40 transition-colors focus:border-[#E50914] focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? copy.hidePasswordAria : copy.showPasswordAria
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 hover:text-white cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <p className="text-[11px] leading-relaxed text-white/50">
                        {copy.passwordStrengthError}
                      </p>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                        >
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 px-6 text-sm font-semibold tracking-wide text-white shadow-[0_0_26px_rgba(229,9,20,0.34)] transition-all hover:from-[#FF2C34] hover:to-[#E50914] cursor-pointer disabled:opacity-80"
                      >
                        {submittingMode === 'register' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.registerSubmit}</span>
                      </button>
                    </form>

                    <p className="mt-5 text-center text-xs text-white/60">
                      {copy.alreadyHaveAccountPrefix}{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-white hover:text-[#ff4048] transition-colors cursor-pointer"
                      >
                        {copy.alreadyHaveAccountAction}
                      </button>
                    </p>
                  </motion.div>
                )}

                {mode === 'verify-email' && (
                  <motion.div
                    key="auth-verify"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#E50914]/60 bg-[#E50914]/15 text-[#ff4048]">
                      <MailCheck className="h-5 w-5" />
                    </div>

                    <h2 id="login-title" className="font-display text-2xl font-bold text-white pr-8">
                      {copy.verifyTitle}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">
                      {copy.verifySubtitle}{' '}
                      <span className="font-semibold text-white break-all">{email}</span>.
                    </p>

                    {notice && (
                      <p className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/45 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-300">
                        {notice}
                      </p>
                    )}

                    <form onSubmit={handleVerifyOtpSubmit} noValidate className="mt-5 space-y-3.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => {
                          setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                          if (error) setError('');
                        }}
                        placeholder={copy.otpPlaceholder}
                        disabled={isBusy}
                        className="w-full rounded-xl border border-[#7c1216]/80 bg-black/75 px-4 py-3.5 text-center font-mono text-xl tracking-[0.35em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/40 focus:border-[#E50914] focus:outline-none"
                      />

                      <p className="text-center text-[11px] text-white/50">{copy.otpHint}</p>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                        >
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-all hover:from-[#FF2C34] hover:to-[#E50914] cursor-pointer disabled:opacity-75"
                      >
                        {submittingMode === 'verify-otp' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.otpButton}</span>
                      </button>
                    </form>

                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleResendCodeAndLink}
                        disabled={isBusy || cooldownSeconds > 0}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-2.5 text-xs font-medium text-white/85 transition-colors hover:border-[#7c1216] hover:bg-white/[0.08] cursor-pointer disabled:opacity-55"
                      >
                        {submittingMode === 'resend' && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>
                          {cooldownSeconds > 0
                            ? `${copy.resendCooldownPrefix} ${cooldownSeconds}s`
                            : copy.resendCodeButton}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-white/60 hover:text-white cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>{copy.backToLogin}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {mode === 'forgot-password' && (
                  <motion.div
                    key="auth-forgot"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#E50914]/60 bg-[#E50914]/15 text-[#ff4048]">
                      <KeyRound className="h-5 w-5" />
                    </div>

                    <h2 id="login-title" className="font-display text-2xl font-bold text-white pr-8">
                      {copy.forgotTitle}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">
                      {copy.forgotSubtitle}
                    </p>

                    <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-3.5">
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

                      {error && (
                        <p
                          role="alert"
                          className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                        >
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-all hover:from-[#FF2C34] hover:to-[#E50914] cursor-pointer disabled:opacity-75"
                      >
                        {submittingMode === 'forgot' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.forgotSubmit}</span>
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-white/60 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{copy.backToLogin}</span>
                    </button>
                  </motion.div>
                )}

                {mode === 'forgot-sent' && (
                  <motion.div
                    key="auth-forgot-sent"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-4 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#E50914]/60 bg-[#E50914]/20 text-[#ff4048]">
                      <MailCheck className="h-6 w-6" />
                    </div>
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.forgotSentTitle}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">{copy.forgotSentBody}</p>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer"
                    >
                      {copy.backToLogin}
                    </button>
                  </motion.div>
                )}

                {mode === 'reset-password' && (
                  <motion.div
                    key="auth-reset"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white pr-8">
                      {copy.resetTitle}
                    </h2>

                    {submittingMode === 'reset-validate' ? (
                      <div className="py-10 text-center">
                        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#E50914]" />
                        <p className="mt-3 text-sm text-white/70">{copy.validatingLinkText}</p>
                      </div>
                    ) : resetTokenStatus === 'invalid' ? (
                      <div className="mt-4">
                        <div className="flex items-start gap-3 rounded-2xl border border-[#E50914]/45 bg-[#2a0408]/75 p-4 text-xs leading-relaxed text-[#ff6b71]">
                          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                          <p>{error || copy.confirmLinkExpiredError}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => switchMode('forgot-password')}
                          className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer"
                        >
                          {copy.forgotSubmit}
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="mt-1.5 text-sm leading-relaxed text-white/65">
                          {copy.resetSubtitle}
                        </p>

                        <form
                          onSubmit={handleResetPasswordSubmit}
                          noValidate
                          className="mt-5 space-y-3.5"
                        >
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => {
                                setPassword(e.target.value);
                                if (error) setError('');
                              }}
                              placeholder={copy.newPasswordPlaceholder}
                              autoComplete="new-password"
                              disabled={isBusy}
                              className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 py-3 pl-4 pr-11 text-sm text-white placeholder-white/40 focus:border-[#E50914] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={
                                showPassword ? copy.hidePasswordAria : copy.showPasswordAria
                              }
                              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 hover:text-white cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>

                          <div className="relative">
                            <input
                              type={showConfirmPassword ? 'text' : 'password'}
                              value={confirmPassword}
                              onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (error) setError('');
                              }}
                              placeholder={copy.confirmNewPasswordPlaceholder}
                              autoComplete="new-password"
                              disabled={isBusy}
                              className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 py-3 pl-4 pr-11 text-sm text-white placeholder-white/40 focus:border-[#E50914] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((prev) => !prev)}
                              aria-label={
                                showConfirmPassword ? copy.hidePasswordAria : copy.showPasswordAria
                              }
                              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 hover:text-white cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>

                          {error && (
                            <p
                              role="alert"
                              className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff6b71]"
                            >
                              {error}
                            </p>
                          )}

                          <button
                            type="submit"
                            disabled={isBusy}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-75"
                          >
                            {submittingMode === 'reset-submit' && (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            <span>{copy.resetSubmit}</span>
                          </button>
                        </form>
                      </>
                    )}
                  </motion.div>
                )}

                {mode === 'reset-success' && (
                  <motion.div
                    key="auth-reset-success"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-4 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-950/50 text-emerald-300">
                      <Check className="h-6 w-6" />
                    </div>
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.resetSuccessTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/75">{copy.resetSuccessBody}</p>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer"
                    >
                      {copy.submit}
                    </button>
                  </motion.div>
                )}

                {mode === 'confirm-result' && (
                  <motion.div
                    key="auth-confirm-result"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-4 text-center"
                  >
                    {confirmResultStatus === 'loading' ? (
                      <div className="py-6">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#E50914]" />
                        <p className="mt-3 text-sm text-white/75">{copy.confirmingLinkText}</p>
                      </div>
                    ) : confirmResultStatus === 'success' ? (
                      <>
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-950/50 text-emerald-300">
                          <Check className="h-6 w-6" />
                        </div>
                        <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                          {copy.emailConfirmedSuccessTitle}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-white/75">
                          {copy.emailConfirmedSuccessBody}
                        </p>
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer"
                        >
                          {copy.submit}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#E50914]/60 bg-[#2a0408]/80 text-[#ff6b71]">
                          <ShieldAlert className="h-6 w-6" />
                        </div>
                        <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                          {copy.verifyTitle}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#ff6b71]">
                          {error || copy.confirmLinkExpiredError}
                        </p>
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white cursor-pointer"
                        >
                          {copy.backToLogin}
                        </button>
                      </>
                    )}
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
