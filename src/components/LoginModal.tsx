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
  Camera,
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
import {type ChangeEvent, type FormEvent, useEffect, useId, useRef, useState} from 'react';
import loginCinemaBackdrop from '../assets/images/login_cinema_backdrop_1797082568468.jpg';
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
import {PRESET_AVATARS, compressProfileImage} from '../lib/avatars';
import {supabase} from '../lib/supabaseClient';
import {KinooWordmark} from './KinooWordmark';
import {ProfileAvatar} from './ProfileAvatar';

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

interface FloatingFieldProps {
  type: 'text' | 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  label: string;
  autoComplete?: string;
  disabled?: boolean;
  trailingToggle?: {
    shown: boolean;
    onToggle: () => void;
    showAria: string;
    hideAria: string;
  };
}

function NetflixFloatingField({
  type,
  value,
  onChange,
  label,
  autoComplete,
  disabled = false,
  trailingToggle,
}: FloatingFieldProps) {
  const inputId = useId();
  return (
    <div className="relative">
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        autoComplete={autoComplete}
        disabled={disabled}
        className={`peer h-14 w-full rounded-[4px] border border-white/35 bg-[#161616]/85 pt-5 pb-1.5 pl-4 text-[15px] text-white transition-colors focus:border-white focus:bg-[#1e1e1e] focus:outline-none disabled:opacity-60 ${
          trailingToggle ? 'pr-12' : 'pr-4'
        }`}
      />
      <label
        htmlFor={inputId}
        className="pointer-events-none absolute left-4 top-2 origin-left text-[11px] font-medium text-white/70 transition-all duration-150 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-placeholder-shown:font-normal peer-placeholder-shown:text-white/60 peer-focus:top-2 peer-focus:text-[11px] peer-focus:font-medium peer-focus:text-white/80"
      >
        {label}
      </label>
      {trailingToggle && (
        <button
          type="button"
          onClick={trailingToggle.onToggle}
          aria-label={trailingToggle.shown ? trailingToggle.hideAria : trailingToggle.showAria}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded text-white/55 transition-colors hover:text-white cursor-pointer"
        >
          {trailingToggle.shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const PRIMARY_BUTTON_CLASS =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-[#E50914] px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#c11119] active:scale-[0.99] whitespace-nowrap cursor-pointer disabled:opacity-70 disabled:cursor-wait';

const SECONDARY_BUTTON_CLASS =
  'inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[4px] bg-white/16 px-6 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-white/24 active:scale-[0.99] whitespace-nowrap cursor-pointer disabled:opacity-65 disabled:cursor-wait';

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
  const [registerAvatarUrl, setRegisterAvatarUrl] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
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
  const wasOpenRef = useRef(false);
  const handledActionTokenRef = useRef<string | null>(null);
  const registerFileInputRef = useRef<HTMLInputElement | null>(null);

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
    if (!open) {
      wasOpenRef.current = false;
      handledActionTokenRef.current = null;
      return;
    }

    const isOpening = !wasOpenRef.current;
    wasOpenRef.current = true;

    if (pendingAuthAction?.type === 'confirm-email') {
      const token = pendingAuthAction.token;
      if (handledActionTokenRef.current === `confirm:${token}`) return;
      handledActionTokenRef.current = `confirm:${token}`;

      setError('');
      setNotice('');
      setUnverifiedLoginOffer(false);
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
      if (handledActionTokenRef.current === `reset:${token}`) return;
      handledActionTokenRef.current = `reset:${token}`;

      setError('');
      setNotice('');
      setUnverifiedLoginOffer(false);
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

    if (!isOpening) return;

    setError('');
    setNotice(initialNotice);
    setUnverifiedLoginOffer(false);
    if (initialEmail) {
      setEmail(initialEmail);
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
    setRegisterAvatarUrl(null);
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

  const handleRegisterPhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setProcessingPhoto(true);
    try {
      const compressed = await compressProfileImage(file);
      setRegisterAvatarUrl(compressed);
    } catch {
      setError(copy.avatarFormatError);
    } finally {
      setProcessingPhoto(false);
    }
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
        avatarUrl: registerAvatarUrl ?? undefined,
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
          transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-black text-white"
        >
          {/* Full-screen Netflix-style Dark Cinema Backdrop on tablet/desktop */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 hidden sm:block">
            <img
              src={loginCinemaBackdrop}
              alt=""
              className="h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/45 to-black/95" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.28)_0%,rgba(0,0,0,0.72)_100%)]" />
          </div>

          {/* Netflix-style Top Header Bar */}
          <header className="relative z-10 flex w-full items-center justify-between px-6 py-5 sm:px-12 sm:py-7">
            <button
              type="button"
              onClick={resetAndClose}
              aria-label={copy.closeAria}
              className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <KinooWordmark className="h-7 w-auto sm:h-9" />
            </button>

            <button
              type="button"
              onClick={resetAndClose}
              aria-label={copy.closeAria}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/75 transition-[transform,border-color,color] duration-200 hover:border-white/45 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </header>

          {/* Centered Netflix Authentication Panel */}
          <main className="relative z-10 flex flex-1 items-start sm:items-center justify-center px-4 pb-12 pt-2 sm:px-6 sm:pb-16">
            <motion.div
              initial={{opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: 10}}
              transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
              className="w-full max-w-[450px] px-2 py-4 sm:rounded-[6px] sm:bg-black/78 sm:px-14 sm:py-12 sm:backdrop-blur-sm sm:shadow-[0_24px_80px_rgba(0,0,0,0.88)]"
            >
              <AnimatePresence mode="wait">
                {mode === 'login' && (
                  <motion.div
                    key="auth-login"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                  >
                    <h1
                      id="login-title"
                      className="font-display text-[32px] font-bold tracking-tight text-white"
                    >
                      {copy.title}
                    </h1>

                    {notice && (
                      <p className="mt-4 rounded-[4px] bg-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-white/90">
                        {notice}
                      </p>
                    )}

                    <form onSubmit={handleLoginSubmit} noValidate className="mt-7 space-y-4">
                      <NetflixFloatingField
                        type="email"
                        value={email}
                        onChange={(val) => {
                          setEmail(val);
                          if (error) setError('');
                          if (unverifiedLoginOffer) setUnverifiedLoginOffer(false);
                        }}
                        label={copy.emailPlaceholder}
                        autoComplete="email"
                        disabled={isBusy}
                      />

                      <NetflixFloatingField
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(val) => {
                          setPassword(val);
                          if (error) setError('');
                        }}
                        label={copy.passwordPlaceholder}
                        autoComplete="current-password"
                        disabled={isBusy}
                        trailingToggle={{
                          shown: showPassword,
                          onToggle: () => setShowPassword((prev) => !prev),
                          showAria: copy.showPasswordAria,
                          hideAria: copy.hidePasswordAria,
                        }}
                      />

                      <AnimatePresence>
                        {error && (
                          <motion.div
                            role="alert"
                            initial={{opacity: 0, y: -4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.16}}
                            className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff767c]"
                          >
                            <p>{error}</p>
                            {unverifiedLoginOffer && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOtpCode('');
                                  switchMode('verify-email');
                                }}
                                className="mt-1.5 inline-flex font-semibold text-white underline underline-offset-4 hover:text-[#ff4d55] cursor-pointer"
                              >
                                {copy.verifyTitle}
                              </button>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON_CLASS}>
                        {submittingMode === 'login' && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.submit}</span>
                      </button>
                    </form>

                    <div className="my-3.5 text-center text-sm uppercase tracking-wider text-white/55">
                      {copy.orDivider}
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={isBusy}
                      className={SECONDARY_BUTTON_CLASS}
                    >
                      {submittingMode === 'google' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <GoogleGlyph />
                      )}
                      <span>{copy.googleButton}</span>
                    </button>

                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={() => switchMode('forgot-password')}
                        className="text-sm text-white/90 underline-offset-4 transition-colors hover:text-white/75 hover:underline cursor-pointer"
                      >
                        {copy.forgotPasswordLink}
                      </button>
                    </div>

                    <div className="mt-7 space-y-4">
                      <label className="inline-flex items-center gap-2.5 text-sm text-white/85 select-none cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          disabled={isBusy}
                          className="h-4 w-4 rounded-[2px] border-white/40 bg-black accent-white cursor-pointer"
                        />
                        <span>{copy.rememberMe}</span>
                      </label>

                      <p className="text-[15px] text-white/65">
                        {copy.newPrefix}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            resetAndClose();
                            window.setTimeout(() => onSwitchToSubscribe(), 200);
                          }}
                          className="font-semibold text-white hover:underline underline-offset-4 cursor-pointer"
                        >
                          {copy.newAction}
                        </button>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => switchMode('register')}
                          className="font-medium text-white/85 hover:text-white hover:underline underline-offset-4 cursor-pointer"
                        >
                          {copy.createAccountAction}
                        </button>
                      </p>
                    </div>
                  </motion.div>
                )}

                {mode === 'register' && (
                  <motion.div
                    key="auth-register"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                  >
                    <h1
                      id="login-title"
                      className="font-display text-[32px] font-bold tracking-tight text-white"
                    >
                      {copy.registerTitle}
                    </h1>
                    <p className="mt-1.5 text-sm text-white/65">{copy.registerSubtitle}</p>

                    <form onSubmit={handleRegisterSubmit} noValidate className="mt-6 space-y-3.5">
                      {/* Optional Netflix-style profile photo selector at sign up */}
                      <div className="pb-1">
                        <span className="block text-xs font-medium text-white/65 mb-2.5">
                          {copy.avatarSectionLabel}
                        </span>
                        <input
                          ref={registerFileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleRegisterPhotoChange}
                          className="hidden"
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => registerFileInputRef.current?.click()}
                            disabled={processingPhoto || isBusy}
                            aria-label={copy.uploadPhotoButton}
                            title={copy.uploadPhotoButton}
                            className="group relative shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                          >
                            <ProfileAvatar
                              avatarUrl={registerAvatarUrl}
                              name={fullName}
                              email={email}
                              sizeClass="h-14 w-14"
                              roundedClass="rounded-[4px]"
                              className="border border-white/25 transition-colors group-hover:border-white"
                            />
                            <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-black text-white shadow">
                              {processingPhoto ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Camera className="h-3 w-3" />
                              )}
                            </span>
                          </button>

                          <div className="flex flex-wrap items-center gap-2">
                            {PRESET_AVATARS.map((preset) => {
                              const selected = registerAvatarUrl === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() =>
                                    setRegisterAvatarUrl((prev) =>
                                      prev === preset.id ? null : preset.id,
                                    )
                                  }
                                  title={preset.label}
                                  aria-label={preset.label}
                                  aria-pressed={selected}
                                  className={`relative h-10 w-10 overflow-hidden rounded-[4px] border-2 transition-transform duration-150 hover:scale-105 cursor-pointer ${
                                    selected
                                      ? 'border-white opacity-100'
                                      : 'border-transparent opacity-80 hover:border-white/60 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={preset.src}
                                    alt={preset.label}
                                    className={`h-full w-full object-cover ${preset.zoomClass ?? ''}`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <NetflixFloatingField
                        type="text"
                        value={fullName}
                        onChange={(val) => {
                          setFullName(val);
                          if (error) setError('');
                        }}
                        label={copy.namePlaceholder}
                        autoComplete="name"
                        disabled={isBusy}
                      />

                      <NetflixFloatingField
                        type="email"
                        value={email}
                        onChange={(val) => {
                          setEmail(val);
                          if (error) setError('');
                        }}
                        label={copy.emailPlaceholder}
                        autoComplete="email"
                        disabled={isBusy}
                      />

                      <NetflixFloatingField
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(val) => {
                          setPassword(val);
                          if (error) setError('');
                        }}
                        label={copy.passwordPlaceholder}
                        autoComplete="new-password"
                        disabled={isBusy}
                        trailingToggle={{
                          shown: showPassword,
                          onToggle: () => setShowPassword((prev) => !prev),
                          showAria: copy.showPasswordAria,
                          hideAria: copy.hidePasswordAria,
                        }}
                      />

                      <NetflixFloatingField
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(val) => {
                          setConfirmPassword(val);
                          if (error) setError('');
                        }}
                        label={copy.confirmPasswordPlaceholder}
                        autoComplete="new-password"
                        disabled={isBusy}
                        trailingToggle={{
                          shown: showConfirmPassword,
                          onToggle: () => setShowConfirmPassword((prev) => !prev),
                          showAria: copy.showPasswordAria,
                          hideAria: copy.hidePasswordAria,
                        }}
                      />

                      <p className="text-[11px] leading-relaxed text-white/55">
                        {copy.passwordStrengthError}
                      </p>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff767c]"
                        >
                          {error}
                        </p>
                      )}

                      <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON_CLASS}>
                        {submittingMode === 'register' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.registerSubmit}</span>
                      </button>
                    </form>

                    <p className="mt-6 text-[15px] text-white/65">
                      {copy.alreadyHaveAccountPrefix}{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-white hover:underline underline-offset-4 cursor-pointer"
                      >
                        {copy.alreadyHaveAccountAction}
                      </button>
                    </p>
                  </motion.div>
                )}

                {mode === 'verify-email' && (
                  <motion.div
                    key="auth-verify"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#E50914]/20 text-[#ff4d55]">
                      <MailCheck className="h-5 w-5" />
                    </div>

                    <h1
                      id="login-title"
                      className="font-display text-[30px] font-bold tracking-tight text-white"
                    >
                      {copy.verifyTitle}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">
                      {copy.verifySubtitle}{' '}
                      <span className="font-semibold text-white break-all">{email}</span>.
                    </p>

                    {notice && (
                      <p className="mt-4 rounded-[4px] bg-emerald-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-300">
                        {notice}
                      </p>
                    )}

                    <form onSubmit={handleVerifyOtpSubmit} noValidate className="mt-5 space-y-4">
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
                        className="h-14 w-full rounded-[4px] border border-white/35 bg-[#161616] px-4 text-center font-mono text-xl tracking-[0.35em] tabular-nums text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/45 focus:border-white focus:outline-none"
                      />

                      <p className="text-center text-xs text-white/55">{copy.otpHint}</p>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#ff767c]"
                        >
                          {error}
                        </p>
                      )}

                      <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON_CLASS}>
                        {submittingMode === 'verify-otp' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.otpButton}</span>
                      </button>
                    </form>

                    <div className="mt-4 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleResendCodeAndLink}
                        disabled={isBusy || cooldownSeconds > 0}
                        className={SECONDARY_BUTTON_CLASS}
                      >
                        {submittingMode === 'resend' && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span className="tabular-nums text-sm">
                          {cooldownSeconds > 0
                            ? `${copy.resendCooldownPrefix} ${cooldownSeconds}s`
                            : copy.resendCodeButton}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-white/65 hover:text-white cursor-pointer"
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
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#E50914]/20 text-[#ff4d55]">
                      <KeyRound className="h-5 w-5" />
                    </div>

                    <h1
                      id="login-title"
                      className="font-display text-[30px] font-bold tracking-tight text-white"
                    >
                      {copy.forgotTitle}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">
                      {copy.forgotSubtitle}
                    </p>

                    <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
                      <NetflixFloatingField
                        type="email"
                        value={email}
                        onChange={(val) => {
                          setEmail(val);
                          if (error) setError('');
                        }}
                        label={copy.emailPlaceholder}
                        autoComplete="email"
                        disabled={isBusy}
                      />

                      {error && (
                        <p
                          role="alert"
                          className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff767c]"
                        >
                          {error}
                        </p>
                      )}

                      <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON_CLASS}>
                        {submittingMode === 'forgot' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.forgotSubmit}</span>
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="mt-5 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-white/65 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{copy.backToLogin}</span>
                    </button>
                  </motion.div>
                )}

                {mode === 'forgot-sent' && (
                  <motion.div
                    key="auth-forgot-sent"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                    className="py-2 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[4px] bg-[#E50914]/20 text-[#ff4d55]">
                      <MailCheck className="h-6 w-6" />
                    </div>
                    <h1 id="login-title" className="font-display text-[30px] font-bold text-white">
                      {copy.forgotSentTitle}
                    </h1>
                    <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                      {copy.forgotSentBody}
                    </p>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`mt-6 ${PRIMARY_BUTTON_CLASS}`}
                    >
                      {copy.backToLogin}
                    </button>
                  </motion.div>
                )}

                {mode === 'reset-password' && (
                  <motion.div
                    key="auth-reset"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                  >
                    <h1
                      id="login-title"
                      className="font-display text-[30px] font-bold tracking-tight text-white"
                    >
                      {copy.resetTitle}
                    </h1>

                    {submittingMode === 'reset-validate' ? (
                      <div className="py-10 text-center">
                        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#E50914]" />
                        <p className="mt-3 text-sm text-white/70">{copy.validatingLinkText}</p>
                      </div>
                    ) : resetTokenStatus === 'invalid' ? (
                      <div className="mt-5">
                        <div className="flex items-start gap-3 rounded-[4px] bg-[#E50914]/18 p-4 text-xs leading-relaxed text-[#ff767c]">
                          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                          <p>{error || copy.confirmLinkExpiredError}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => switchMode('forgot-password')}
                          className={`mt-5 ${PRIMARY_BUTTON_CLASS}`}
                        >
                          {copy.forgotSubmit}
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                          {copy.resetSubtitle}
                        </p>

                        <form
                          onSubmit={handleResetPasswordSubmit}
                          noValidate
                          className="mt-6 space-y-4"
                        >
                          <NetflixFloatingField
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(val) => {
                              setPassword(val);
                              if (error) setError('');
                            }}
                            label={copy.newPasswordPlaceholder}
                            autoComplete="new-password"
                            disabled={isBusy}
                            trailingToggle={{
                              shown: showPassword,
                              onToggle: () => setShowPassword((prev) => !prev),
                              showAria: copy.showPasswordAria,
                              hideAria: copy.hidePasswordAria,
                            }}
                          />

                          <NetflixFloatingField
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(val) => {
                              setConfirmPassword(val);
                              if (error) setError('');
                            }}
                            label={copy.confirmNewPasswordPlaceholder}
                            autoComplete="new-password"
                            disabled={isBusy}
                            trailingToggle={{
                              shown: showConfirmPassword,
                              onToggle: () => setShowConfirmPassword((prev) => !prev),
                              showAria: copy.showPasswordAria,
                              hideAria: copy.hidePasswordAria,
                            }}
                          />

                          {error && (
                            <p
                              role="alert"
                              className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff767c]"
                            >
                              {error}
                            </p>
                          )}

                          <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON_CLASS}>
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
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                    className="py-2 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[4px] bg-emerald-950/60 text-emerald-300">
                      <Check className="h-6 w-6" />
                    </div>
                    <h1 id="login-title" className="font-display text-[30px] font-bold text-white">
                      {copy.resetSuccessTitle}
                    </h1>
                    <p className="mt-2.5 text-sm text-white/70">{copy.resetSuccessBody}</p>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`mt-6 ${PRIMARY_BUTTON_CLASS}`}
                    >
                      {copy.submit}
                    </button>
                  </motion.div>
                )}

                {mode === 'confirm-result' && (
                  <motion.div
                    key="auth-confirm-result"
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -8}}
                    transition={{duration: 0.2}}
                    className="py-2 text-center"
                  >
                    {confirmResultStatus === 'loading' ? (
                      <div className="py-8">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#E50914]" />
                        <p className="mt-3 text-sm text-white/70">{copy.confirmingLinkText}</p>
                      </div>
                    ) : confirmResultStatus === 'success' ? (
                      <>
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[4px] bg-emerald-950/60 text-emerald-300">
                          <Check className="h-6 w-6" />
                        </div>
                        <h1
                          id="login-title"
                          className="font-display text-[30px] font-bold text-white"
                        >
                          {copy.emailConfirmedSuccessTitle}
                        </h1>
                        <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                          {copy.emailConfirmedSuccessBody}
                        </p>
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className={`mt-6 ${PRIMARY_BUTTON_CLASS}`}
                        >
                          {copy.submit}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[4px] bg-[#E50914]/20 text-[#ff767c]">
                          <ShieldAlert className="h-6 w-6" />
                        </div>
                        <h1
                          id="login-title"
                          className="font-display text-[30px] font-bold text-white"
                        >
                          {copy.verifyTitle}
                        </h1>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#ff767c]">
                          {error || copy.confirmLinkExpiredError}
                        </p>
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className={`mt-6 ${PRIMARY_BUTTON_CLASS}`}
                        >
                          {copy.backToLogin}
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
