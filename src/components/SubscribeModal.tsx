import {Check, ChevronRight, Eye, EyeOff, Loader2, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useEffect, useId, useRef, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import type {Language, Translations} from '../i18n';
import {
  registerAccount,
  resendConfirmationEmail,
  verifyOtpCodeRequest,
} from '../lib/authApi';
import {supabase} from '../lib/supabaseClient';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

interface SubscribeModalProps {
  open: boolean;
  onClose: () => void;
  copy: Translations['subscribe'];
  authCopy: Translations['login'];
  language: Language;
  initialStep?: ModalStep;
  initialEmail?: string;
  initialPlan?: 'ads' | 'standard' | 'premium';
  onOpenLogin?: (email: string) => void;
}

export type ModalStep = 'email' | 'setup' | 'check-email' | 'create-password' | 'plan' | 'submitted';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isStrongPassword(value: string): boolean {
  return value.length >= 8 && value.length <= 128 && /[A-Za-zÀ-ÿ]/.test(value) && /\d/.test(value);
}

function AdventureIllustration() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ringGrad = `kinoo-comp-ring-${uid}`;
  const northGrad = `kinoo-comp-n-${uid}`;
  const southGrad = `kinoo-comp-s-${uid}`;
  const orbGrad = `kinoo-comp-orb-${uid}`;

  return (
    <svg
      viewBox="0 0 76 66"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-14 w-auto sm:h-15 overflow-visible drop-shadow-[0_10px_24px_rgba(229,9,20,0.34)]"
    >
      <defs>
        <linearGradient id={ringGrad} x1="12" y1="10" x2="60" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5258" />
          <stop offset="50%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#6E040B" />
        </linearGradient>
        <linearGradient id={northGrad} x1="34" y1="14" x2="48" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B70" />
          <stop offset="60%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#9C040E" />
        </linearGradient>
        <linearGradient id={southGrad} x1="22" y1="32" x2="36" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4A0208" />
          <stop offset="100%" stopColor="#1B0103" />
        </linearGradient>
        <radialGradient id={orbGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF5A60" stopOpacity="0.82" />
          <stop offset="48%" stopColor="#E50914" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft scarlet halo */}
      <circle cx="36" cy="33" r="27" fill={`url(#${orbGrad})`} />

      {/* Outer obsidian dial & crimson rim */}
      <circle
        cx="36"
        cy="33"
        r="22.5"
        fill="#0B0102"
        fillOpacity="0.92"
        stroke={`url(#${ringGrad})`}
        strokeWidth="1.8"
      />
      <circle
        cx="36"
        cy="33"
        r="17.5"
        stroke="#FF3B43"
        strokeOpacity="0.24"
        strokeWidth="1"
        strokeDasharray="2.5 3.5"
      />

      {/* Cardinal ticks */}
      <path
        d="M36 13.5 V16.5 M36 49.5 V52.5 M16.5 33 H19.5 M52.5 33 H55.5"
        stroke="#FF3B43"
        strokeOpacity="0.7"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Tilted compass needle pointing NE toward adventure */}
      <g transform="rotate(36 36 33)">
        {/* North-east luminous crimson blade */}
        <path
          d="M36 13.5 L41.5 33 L30.5 33 Z"
          fill={`url(#${northGrad})`}
          stroke="#FF7075"
          strokeOpacity="0.55"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* South-west dark obsidian-ruby counterweight blade */}
        <path
          d="M36 52.5 L41.5 33 L30.5 33 Z"
          fill={`url(#${southGrad})`}
          stroke="#8E0712"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* Dark-core glowing pivot orb */}
      <circle cx="36" cy="33" r="3.4" fill="#090001" stroke="#FF474E" strokeWidth="1.5" />
    </svg>
  );
}

function PlanCheckIllustration() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const backGrad = `kinoo-card-back-${uid}`;
  const glassBaseGrad = `kinoo-card-glass-${uid}`;
  const glassSheenGrad = `kinoo-card-sheen-${uid}`;
  const glassRimGrad = `kinoo-card-rim-${uid}`;
  const orbGrad = `kinoo-card-orb-${uid}`;
  const frontClip = `kinoo-card-clip-${uid}`;
  const frostFilter = `kinoo-card-frost-${uid}`;

  return (
    <svg
      viewBox="0 0 92 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-16 w-auto sm:h-[72px] overflow-visible drop-shadow-[0_12px_28px_rgba(229,9,20,0.28)]"
    >
      <defs>
        <linearGradient id={backGrad} x1="12" y1="20" x2="46" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF2E3A" />
          <stop offset="52%" stopColor="#E50914" />
          <stop offset="100%" stopColor="#A6040D" />
        </linearGradient>

        <linearGradient id={glassBaseGrad} x1="36" y1="8" x2="72" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B3D47" stopOpacity="0.54" />
          <stop offset="55%" stopColor="#262830" stopOpacity="0.64" />
          <stop offset="100%" stopColor="#1B1D24" stopOpacity="0.72" />
        </linearGradient>

        <linearGradient id={glassSheenGrad} x1="36" y1="8" x2="70" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>

        <linearGradient id={glassRimGrad} x1="36" y1="7" x2="72" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F7FA" stopOpacity="0.90" />
          <stop offset="48%" stopColor="#D6DAE3" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.56" />
        </linearGradient>

        <radialGradient id={orbGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF3B44" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#E50914" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>

        <clipPath id={frontClip}>
          <rect
            x="36"
            y="8"
            width="34"
            height="46"
            rx="5.5"
            transform="rotate(14 53 31)"
          />
        </clipPath>

        <filter id={frostFilter} filterUnits="userSpaceOnUse" x="-16" y="-12" width="124" height="104">
          <feGaussianBlur stdDeviation="5.2" />
        </filter>
      </defs>

      {/* Soft crimson ambient halo behind the cards */}
      <circle cx="38" cy="40" r="28" fill={`url(#${orbGrad})`} />

      {/* Back vibrant crimson card */}
      <g transform="rotate(-19 29 44)">
        <rect
          x="12"
          y="21"
          width="34"
          height="46"
          rx="5.5"
          fill={`url(#${backGrad})`}
          stroke="#FF7078"
          strokeOpacity="0.68"
          strokeWidth="1.25"
        />
        {/* Metallic light chip */}
        <rect x="25.2" y="26.5" width="7.6" height="10.6" rx="2.4" fill="#E6E8EE" />
      </g>

      {/* Front frosted liquid glass card: optical blurred crimson refraction inside overlap */}
      <g clipPath={`url(#${frontClip})`}>
        {/* Smoked translucent glass body */}
        <rect
          x="36"
          y="8"
          width="34"
          height="46"
          rx="5.5"
          transform="rotate(14 53 31)"
          fill={`url(#${glassBaseGrad})`}
        />

        {/* Blurred crimson card bleeding cleanly through the frosted overlapping glass */}
        <g filter={`url(#${frostFilter})`}>
          <g transform="rotate(-19 29 44)">
            <rect
              x="12"
              y="21"
              width="34"
              height="46"
              rx="5.5"
              fill="#FF2834"
              fillOpacity="0.88"
            />
            <rect x="25.2" y="26.5" width="7.6" height="10.6" rx="2.4" fill="#FFFFFF" fillOpacity="0.42" />
          </g>
        </g>

        {/* Subtle surface frost sheen */}
        <rect
          x="36"
          y="8"
          width="34"
          height="46"
          rx="5.5"
          transform="rotate(14 53 31)"
          fill={`url(#${glassSheenGrad})`}
        />
      </g>

      {/* Crisp silver-white glass perimeter rim & minimal card markings */}
      <g transform="rotate(14 53 31)">
        <rect
          x="36"
          y="8"
          width="34"
          height="46"
          rx="5.5"
          stroke={`url(#${glassRimGrad})`}
          strokeWidth="1.4"
        />
        {/* Light neutral chip */}
        <rect x="46.4" y="13.5" width="7.6" height="10.6" rx="2.4" fill="#E9EBEF" />
        {/* Two minimal frosted vertical pill details */}
        <rect x="58" y="13.5" width="2.8" height="16.5" rx="1.4" fill="#FFFFFF" fillOpacity="0.24" />
        <rect x="58" y="33.2" width="2.8" height="8.2" rx="1.4" fill="#FFFFFF" fillOpacity="0.22" />
      </g>
    </svg>
  );
}

function DevicesIllustration() {
  return (
    <svg
      viewBox="0 0 184 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-11 w-auto sm:h-12 drop-shadow-[0_0_16px_rgba(229,9,20,0.32)]"
    >
      {/* Laptop */}
      <rect x="8" y="12" width="38" height="26" rx="2.5" stroke="#FF242C" strokeWidth="1.9" />
      <path
        d="M3 40.5 H51 C51 42.2 49.6 43.5 47.8 43.5 H6.2 C4.4 43.5 3 42.2 3 40.5 Z"
        stroke="#FF242C"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      {/* Smart TV / Desktop display */}
      <rect x="62" y="5" width="56" height="34" rx="3" stroke="#FF242C" strokeWidth="2" />
      <path d="M90 39 V44.5 M79 44.5 H101" stroke="#FF242C" strokeWidth="2" strokeLinecap="round" />

      {/* Tablet */}
      <rect x="130" y="11" width="25" height="33" rx="3" stroke="#FF242C" strokeWidth="1.9" />
      <circle cx="142.5" cy="39.5" r="1.2" fill="#FF242C" />

      {/* Smartphone */}
      <rect x="161" y="19" width="16" height="25" rx="2.6" stroke="#FF242C" strokeWidth="1.8" />
      <circle cx="169" cy="40.2" r="1" fill="#FF242C" />
    </svg>
  );
}

function EnvelopeGlowIllustration() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const envGrad = `kinoo-env-${uid}`;
  const flapGrad = `kinoo-flap-${uid}`;
  const orbGrad = `kinoo-orb-${uid}`;

  return (
    <svg
      viewBox="0 0 88 70"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-14 w-auto sm:h-16 overflow-visible drop-shadow-[0_10px_24px_rgba(229,9,20,0.35)]"
    >
      <defs>
        <linearGradient id={envGrad} x1="8" y1="22" x2="62" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8E0728" />
          <stop offset="55%" stopColor="#D6081B" />
          <stop offset="100%" stopColor="#FF2830" />
        </linearGradient>
        <linearGradient id={flapGrad} x1="10" y1="18" x2="58" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B80622" />
          <stop offset="100%" stopColor="#FF3B43" />
        </linearGradient>
        <radialGradient id={orbGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF6B6B" stopOpacity="1" />
          <stop offset="38%" stopColor="#E50914" stopOpacity="0.85" />
          <stop offset="72%" stopColor="#E50914" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#E50914" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft notification orb halo at top-right */}
      <circle cx="62" cy="18" r="18" fill={`url(#${orbGrad})`} />

      {/* Tilted crimson envelope */}
      <g transform="rotate(-11 36 40)">
        <rect x="10" y="20" width="50" height="34" rx="5" fill={`url(#${envGrad})`} />
        <path
          d="M12.5 22 L35 39.5 L57.5 22"
          fill={`url(#${flapGrad})`}
          stroke="#FF5C62"
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 52 L28 36 M57.5 52 L42 36"
          stroke="#4A0208"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {/* Bright inner notification dot */}
      <circle cx="60" cy="20" r="4.2" fill="#FF787D" />
    </svg>
  );
}

export function SubscribeModal({
  open,
  onClose,
  copy,
  authCopy,
  language,
  initialStep = 'email',
  initialEmail = '',
  initialPlan = 'premium',
  onOpenLogin,
}: SubscribeModalProps) {
  const {isEmailVerified, activeEmail, refreshAccount, updateAccountProfile} = useAuth();

  const [step, setStep] = useState<ModalStep>(initialStep);
  const [selectedPlan, setSelectedPlan] = useState<'ads' | 'standard' | 'premium'>(initialPlan);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [pendingPassword, setPendingPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resent, setResent] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [alreadyRegisteredOffer, setAlreadyRegisteredOffer] = useState(false);
  const [submittingAction, setSubmittingAction] = useState<
    'register' | 'verify-otp' | 'resend' | 'check-confirmed' | 'plan' | null
  >(null);

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const submitTimerRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);

  const isSubmitting = submittingAction !== null;

  const clearSubmitTimer = () => {
    if (submitTimerRef.current !== null) {
      window.clearTimeout(submitTimerRef.current);
      submitTimerRef.current = null;
    }
  };

  useEffect(() => clearSubmitTimer, []);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    clearSubmitTimer();
    setSubmittingAction(null);
    setStep(initialStep);
    setEmail(
      initialEmail || (initialStep === 'plan' && isEmailVerified && activeEmail ? activeEmail : ''),
    );
    setSelectedPlan(initialPlan);
    setError('');
    setNotice('');
    setAlreadyRegisteredOffer(false);
  }, [open, initialStep, initialEmail, initialPlan, isEmailVerified, activeEmail]);

  const resetAndClose = () => {
    clearSubmitTimer();
    setSubmittingAction(null);
    onClose();
    window.setTimeout(() => {
      setStep('email');
      setError('');
      setNotice('');
      setResent(false);
      setPassword('');
      setPendingPassword('');
      setOtpCode('');
      setShowPassword(false);
      setAlreadyRegisteredOffer(false);
      setCooldownSeconds(0);
    }, 280);
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSubmitTimer();
        setSubmittingAction(null);
        onClose();
        window.setTimeout(() => {
          setStep('email');
          setError('');
          setNotice('');
          setResent(false);
          setPassword('');
          setPendingPassword('');
          setOtpCode('');
          setShowPassword(false);
          setAlreadyRegisteredOffer(false);
          setCooldownSeconds(0);
        }, 280);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (step === 'email') {
      const id = window.setTimeout(() => emailInputRef.current?.focus(), 140);
      return () => window.clearTimeout(id);
    }
    if (step === 'create-password') {
      const id = window.setTimeout(() => nameInputRef.current?.focus(), 140);
      return () => window.clearTimeout(id);
    }
    if (step === 'check-email') {
      const id = window.setTimeout(() => otpInputRef.current?.focus(), 180);
      return () => window.clearTimeout(id);
    }
  }, [open, step]);

  const mapBackendError = (code?: string, retrySeconds?: number): string => {
    if (code === 'RATE_LIMITED' || code === 'EMAIL_COOLDOWN') {
      return retrySeconds
        ? `${authCopy.rateLimitedError} (${retrySeconds}s)`
        : authCopy.rateLimitedError;
    }
    if (code === 'AUTH_NOT_CONFIGURED' || code === 'RESEND_NOT_CONFIGURED') {
      return authCopy.configMissingError;
    }
    if (code === 'RESEND_DOMAIN_REQUIRED') {
      return authCopy.resendDomainRequiredError;
    }
    if (code === 'API_BASE_MISSING') {
      return authCopy.apiBaseMissingError;
    }
    if (code === 'BACKEND_UNAVAILABLE') {
      return authCopy.backendUnavailableError;
    }
    if (code === 'CONNECTION_ERROR') {
      return authCopy.connectionError;
    }
    if (code === 'EMAIL_ALREADY_REGISTERED') return authCopy.alreadyRegisteredError;
    if (code === 'INVALID_NAME') return authCopy.nameError;
    if (code === 'INVALID_EMAIL') return authCopy.emailError;
    if (code === 'WEAK_PASSWORD') return authCopy.passwordStrengthError;
    return authCopy.genericError;
  };

  const resolveEmailDeliveryFailure = (reason?: string): string => {
    if (reason === 'RESEND_DOMAIN_REQUIRED') return authCopy.resendDomainRequiredError;
    if (reason === 'RESEND_NOT_CONFIGURED') return authCopy.configMissingError;
    return authCopy.emailNotSentNotice;
  };

  const handleEmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
      setError(copy.emailError);
      return;
    }
    setEmail(trimmed);
    setError('');
    setNotice('');
    setAlreadyRegisteredOffer(false);
    setStep('setup');
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.replace(/\s+/g, ' ').trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) {
      setError(authCopy.nameError);
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }
    if (!isStrongPassword(password)) {
      setError(copy.passwordError);
      return;
    }

    setError('');
    setNotice('');
    setAlreadyRegisteredOffer(false);
    setSubmittingAction('register');

    try {
      const res = await registerAccount({
        name: cleanName,
        email: cleanEmail,
        password,
        plan: selectedPlan,
        locale: language,
      });

      if (!res.ok || !res.data) {
        if (res.error === 'EMAIL_ALREADY_REGISTERED') {
          setAlreadyRegisteredOffer(true);
        }
        setError(mapBackendError(res.error, res.retryAfterSeconds));
        return;
      }

      if (!res.data.verificationRequired && supabase) {
        const signInRes = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (!signInRes.error && signInRes.data.session) {
          setPendingPassword('');
          setPassword('');
          setOtpCode('');
          await refreshAccount();
          setError('');
          setNotice('');
          setStep('plan');
          return;
        }
      }

      setPendingPassword(password);
      setPassword('');
      setOtpCode('');
      setResent(false);
      setCooldownSeconds(45);
      setStep('check-email');

      if (res.data.emailSent) {
        setNotice(authCopy.emailSentNotice);
      } else {
        setError(resolveEmailDeliveryFailure(res.data.emailError));
      }
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleVerifyOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanedOtp = otpCode.trim();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setError(authCopy.otpInvalidError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingAction('verify-otp');

    try {
      const res = await verifyOtpCodeRequest({
        email: cleanEmail,
        code: cleanedOtp,
        locale: language,
      });

      if (!res.ok) {
        if (res.error === 'OTP_EXPIRED') setError(authCopy.otpExpiredError);
        else if (res.error === 'OTP_USED') setError(authCopy.otpUsedError);
        else if (res.error === 'OTP_MAX_ATTEMPTS') setError(authCopy.otpMaxAttemptsError);
        else if (res.error === 'RATE_LIMITED') setError(authCopy.rateLimitedError);
        else if (res.remainingAttempts !== undefined) {
          setError(`${authCopy.otpInvalidError} ${authCopy.otpAttemptsLeft} ${res.remainingAttempts}`);
        } else {
          setError(mapBackendError(res.error, res.retryAfterSeconds));
        }
        return;
      }

      if (supabase && pendingPassword) {
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: pendingPassword,
        });
        setPendingPassword('');
      }
      await refreshAccount();
      setOtpCode('');
      setError('');
      setNotice('');
      setStep('plan');
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleResend = async () => {
    if (isSubmitting || cooldownSeconds > 0) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingAction('resend');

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
        setNotice(authCopy.emailSentNotice);
        setResent(true);
        clearSubmitTimer();
        submitTimerRef.current = window.setTimeout(() => {
          submitTimerRef.current = null;
          setResent(false);
        }, 3200);
      } else {
        setResent(false);
        setError(resolveEmailDeliveryFailure(res.data?.emailError));
      }
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleCheckAlreadyConfirmed = async () => {
    if (isSubmitting) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(copy.emailError);
      return;
    }

    setError('');
    setNotice('');
    setSubmittingAction('check-confirmed');

    try {
      let confirmed = false;

      if (supabase) {
        if (pendingPassword) {
          const signInRes = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: pendingPassword,
          });
          if (!signInRes.error && signInRes.data.session?.user?.email_confirmed_at) {
            confirmed = true;
            setPendingPassword('');
          }
        }

        if (!confirmed) {
          const {data} = await supabase.auth.refreshSession();
          if (
            data.session?.user?.email?.toLowerCase() === cleanEmail &&
            data.session.user.email_confirmed_at
          ) {
            confirmed = true;
          }
        }
      }

      if (!confirmed) {
        setError(authCopy.emailNotVerifiedError);
        return;
      }

      await refreshAccount();
      setOtpCode('');
      setStep('plan');
    } finally {
      setSubmittingAction(null);
    }
  };

  const handlePlanSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanEmail = (email || activeEmail || '').trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setError('');
      setStep('email');
      return;
    }
    if (!email.trim()) {
      setEmail(cleanEmail);
    }

    setError('');
    setSubmittingAction('plan');
    try {
      const updateRes = await updateAccountProfile({preferredPlan: selectedPlan});
      if (!updateRes.ok) {
        if (updateRes.error === 'UNAUTHORIZED') {
          setError(authCopy.emailNotVerifiedError);
          return;
        }
        setError(mapBackendError(updateRes.error));
        return;
      }
      setStep('submitted');
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="subscribe-title"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3.5 py-5 sm:px-4 sm:py-6 overflow-y-auto backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) resetAndClose();
          }}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 20}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.95, y: 12}}
            transition={{type: 'spring', stiffness: 300, damping: 26, mass: 0.85}}
            className="liquid-glass-panel relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-[28px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-8 shadow-[0_28px_88px_rgba(0,0,0,0.72),0_0_60px_rgba(229,9,20,0.16)]"
          >
            <button
              type="button"
              onClick={resetAndClose}
              aria-label={copy.closeAria}
              className="liquid-glass-nav absolute right-3.5 top-3.5 sm:right-5 sm:top-5 z-20 flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full text-white/80 transition-[transform,border-color,color] duration-200 hover:scale-105 hover:border-white/40 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <CardResizeShell>
              <AnimatePresence mode="wait">
                {step === 'email' && (
                  <motion.div
                    key="step-email"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-1"
                  >
                    <motion.div
                      initial={{opacity: 0, y: 8}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.28, delay: 0.03, ease: [0.16, 1, 0.3, 1]}}
                    >
                      <AdventureIllustration />
                    </motion.div>

                    <h2
                      id="subscribe-title"
                      className="mt-4 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white pr-8"
                    >
                      {copy.emailStepTitle}
                    </h2>
                    <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-white/75">
                      {copy.emailStepSubtitle}
                    </p>

                    <form onSubmit={handleEmailSubmit} className="mt-6 space-y-3.5" noValidate>
                      <div>
                        <label htmlFor="sub-email" className="sr-only">
                          E-mail
                        </label>
                        <input
                          ref={emailInputRef}
                          id="sub-email"
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.emailPlaceholder}
                          autoComplete="email"
                          className="liquid-glass-input w-full rounded-2xl px-4 py-3.5 text-sm text-white placeholder:text-white/45 transition-[border-color,box-shadow] focus:outline-none"
                        />
                        <AnimatePresence>
                          {error && (
                            <motion.p
                              initial={{opacity: 0, y: -4}}
                              animate={{opacity: 1, y: 0}}
                              exit={{opacity: 0, y: -4}}
                              transition={{duration: 0.18}}
                              className="mt-2 text-xs text-[#ff6b72]"
                            >
                              {error}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        type="submit"
                        className="liquid-glass-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold tracking-wide text-white transition-all duration-200 hover:scale-[1.015] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                      >
                        <span>{copy.emailStepButton}</span>
                        <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                    </form>
                  </motion.div>
                )}

                {step === 'setup' && (
                  <motion.div
                    key="step-setup"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-2"
                  >
                    <motion.div
                      initial={{opacity: 0, y: 8}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.3, delay: 0.04, ease: [0.16, 1, 0.3, 1]}}
                    >
                      <DevicesIllustration />
                    </motion.div>

                    <p className="mt-5 text-xs font-medium tracking-wide text-white/60 tabular-nums">
                      {copy.setupStepLabel}
                    </p>

                    <h2
                      id="subscribe-title"
                      className="mt-1.5 font-display text-2xl sm:text-[28px] font-bold leading-[1.15] tracking-tight text-white [text-wrap:balance]"
                    >
                      {copy.setupStepTitle}
                    </h2>

                    <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-white/75">
                      {copy.setupStepBodyBefore}{' '}
                      <span className="font-semibold text-white break-all">{email}</span>.{' '}
                      {copy.setupStepBodyAfter}
                    </p>

                    <div className="mt-2">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setError('');
                          setStep('email');
                        }}
                        className="text-xs font-medium text-[#ff4d55] hover:text-[#ff757b] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {copy.changeEmail}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setError('');
                        setNotice('');
                        setAlreadyRegisteredOffer(false);
                        setStep('create-password');
                      }}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_0_26px_rgba(229,9,20,0.34)] transition-all duration-200 hover:from-[#FF2C34] hover:to-[#E50914] hover:shadow-[0_0_34px_rgba(229,9,20,0.52)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-85 disabled:cursor-wait"
                    >
                      <span>{copy.setupStepButton}</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
                    </button>
                  </motion.div>
                )}

                {step === 'create-password' && (
                  <motion.div
                    key="step-create-password"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-1"
                  >
                    <p className="text-xs font-medium tracking-wide text-white/60 tabular-nums">
                      {copy.setupStepLabel}
                    </p>
                    <h2
                      id="subscribe-title"
                      className="mt-1.5 font-display text-2xl font-bold leading-tight text-white pr-6 [text-wrap:balance]"
                    >
                      {copy.passwordStepTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/70">{copy.passwordStepSubtitle}</p>

                    <div className="mt-3 flex items-center gap-2 text-xs text-white/60">
                      <span className="truncate text-white/90">{email}</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setError('');
                          setAlreadyRegisteredOffer(false);
                          setStep('email');
                        }}
                        className="font-medium text-[#ff4d55] hover:text-[#ff7076] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {copy.changeEmail}
                      </button>
                    </div>

                    <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5" noValidate>
                      <div>
                        <label htmlFor="sub-name" className="sr-only">
                          {authCopy.namePlaceholder}
                        </label>
                        <input
                          ref={nameInputRef}
                          id="sub-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={authCopy.namePlaceholder}
                          autoComplete="name"
                          disabled={isSubmitting}
                          className="liquid-glass-input w-full rounded-2xl px-4 py-3.5 text-sm text-white placeholder:text-white/45 transition-[border-color,box-shadow] focus:outline-none disabled:opacity-60"
                        />
                      </div>

                      <div className="relative">
                        <label htmlFor="sub-password" className="sr-only">
                          {copy.passwordPlaceholder}
                        </label>
                        <input
                          id="sub-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.passwordPlaceholder}
                          autoComplete="new-password"
                          disabled={isSubmitting}
                          className="liquid-glass-input w-full rounded-2xl py-3.5 pl-4 pr-11 text-sm text-white placeholder:text-white/45 transition-[border-color,box-shadow] focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <p className="text-[11px] leading-relaxed text-white/50">
                        {authCopy.passwordStrengthError}
                      </p>

                      <AnimatePresence>
                        {error && (
                          <motion.div
                            role="alert"
                            initial={{opacity: 0, y: -4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.18}}
                            className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff6b71]"
                          >
                            <p>{error}</p>
                            {alreadyRegisteredOffer && onOpenLogin && (
                              <button
                                type="button"
                                onClick={() => onOpenLogin(email.trim().toLowerCase())}
                                className="mt-2 inline-flex font-semibold text-white underline underline-offset-2 hover:text-[#ff4d55] cursor-pointer"
                              >
                                {authCopy.alreadyHaveAccountAction}
                              </button>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(229,9,20,0.32)] transition-all duration-200 hover:from-[#FF2C34] hover:to-[#E50914] active:scale-[0.985] cursor-pointer disabled:opacity-85 disabled:cursor-wait"
                      >
                        {submittingAction === 'register' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.passwordStepButton}</span>
                      </button>
                    </form>
                  </motion.div>
                )}

                {step === 'check-email' && (
                  <motion.div
                    key="step-check-email"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-2"
                  >
                    <motion.div
                      initial={{opacity: 0, scale: 0.88, y: 8}}
                      animate={{opacity: 1, scale: 1, y: 0}}
                      transition={{type: 'spring', stiffness: 320, damping: 22, delay: 0.04}}
                    >
                      <EnvelopeGlowIllustration />
                    </motion.div>

                    <p className="mt-4 text-xs font-medium tracking-wide text-white/60 tabular-nums">
                      {copy.setupStepLabel}
                    </p>

                    <h2
                      id="subscribe-title"
                      className="mt-1.5 font-display text-2xl sm:text-[28px] font-bold leading-[1.15] tracking-tight text-white [text-wrap:balance]"
                    >
                      {copy.checkEmailTitle}
                    </h2>

                    <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-white/75">
                      {copy.checkEmailBodyBefore}{' '}
                      <span className="font-semibold text-white break-all">{email}</span>.{' '}
                      {copy.checkEmailBodyAfter}
                    </p>

                    {notice && (
                      <p className="mt-3.5 rounded-xl border border-emerald-500/35 bg-emerald-950/45 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-300">
                        {notice}
                      </p>
                    )}

                    <form onSubmit={handleVerifyOtpSubmit} noValidate className="mt-4 space-y-3">
                      <input
                        ref={otpInputRef}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => {
                          setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                          if (error) setError('');
                        }}
                        placeholder={authCopy.otpPlaceholder}
                        disabled={isSubmitting}
                        className="liquid-glass-input w-full rounded-2xl px-4 py-3 text-center font-mono text-xl tracking-[0.35em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/40 focus:outline-none disabled:opacity-60"
                      />

                      <p className="text-center text-[11px] text-white/50">{authCopy.otpHint}</p>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-2xl border border-[#FF4D55]/45 bg-[#E50914]/16 px-4 py-3 text-center text-xs leading-relaxed text-[#ff848a] backdrop-blur-md"
                        >
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="liquid-glass-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold tracking-wide text-white transition-all duration-200 hover:scale-[1.015] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-80 disabled:cursor-wait"
                      >
                        {submittingAction === 'verify-otp' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{authCopy.otpButton}</span>
                      </button>
                    </form>

                    <div className="mt-3 space-y-2.5">
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={isSubmitting || cooldownSeconds > 0}
                        className="liquid-glass-nav inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold tracking-wide text-white/95 transition-all duration-200 hover:border-white/40 hover:text-white active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-55"
                      >
                        {submittingAction === 'resend' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : resent ? (
                          <Check className="h-4 w-4 text-emerald-400" strokeWidth={2.5} />
                        ) : null}
                        <span>
                          {resent
                            ? copy.linkResent
                            : cooldownSeconds > 0
                              ? `${authCopy.resendCooldownPrefix} ${cooldownSeconds}s`
                              : copy.resendLink}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setError('');
                          setNotice('');
                          setStep('create-password');
                        }}
                        className="liquid-glass-nav inline-flex w-full items-center justify-center rounded-full py-2.5 text-xs font-medium text-white/75 transition-colors hover:border-white/35 hover:text-white cursor-pointer disabled:opacity-55"
                      >
                        {copy.preferPassword}
                      </button>
                    </div>

                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleCheckAlreadyConfirmed}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer disabled:opacity-55"
                      >
                        {submittingAction === 'check-confirmed' && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>{copy.continueToPlans}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 'plan' && (
                  <motion.div
                    key="step-plan"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-1"
                  >
                    <div className="pr-8">
                      <motion.div
                        initial={{opacity: 0, scale: 0.9, y: 6}}
                        animate={{opacity: 1, scale: 1, y: 0}}
                        transition={{duration: 0.28, delay: 0.03, ease: [0.16, 1, 0.3, 1]}}
                      >
                        <PlanCheckIllustration />
                      </motion.div>

                      <p className="mt-4 text-xs font-medium tracking-wide text-white/60 tabular-nums">
                        {copy.planStepLabel}
                      </p>
                      <h2 id="subscribe-title" className="mt-1 font-display text-2xl font-bold text-white">
                        {copy.title}
                      </h2>
                      <p className="mt-1 text-sm text-white/65">{copy.subtitle}</p>
                      {email.trim() && (
                        <div className="mt-3 flex items-center gap-2 text-xs text-white/60">
                          <span className="truncate text-white/90">{email}</span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => setStep('email')}
                            className="font-medium text-[#ff4d55] hover:text-[#ff7076] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {copy.changeEmail}
                          </button>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handlePlanSubmit} className="mt-5 space-y-2.5">
                      {copy.plans.map((plan, idx) => {
                        const active = selectedPlan === plan.id;
                        return (
                          <motion.button
                            key={plan.id}
                            type="button"
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.26, delay: 0.04 + idx * 0.045, ease: [0.16, 1, 0.3, 1]}}
                            onClick={() => setSelectedPlan(plan.id)}
                            className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition-all duration-200 cursor-pointer ${
                              active
                                ? 'liquid-glass-btn-primary text-white'
                                : 'liquid-glass-nav text-white/90 hover:border-white/35'
                            }`}
                          >
                            <div className="relative z-10">
                              <p className="text-sm font-semibold text-white">{plan.name}</p>
                              <p className="mt-0.5 text-xs text-white/70">{plan.detail}</p>
                            </div>
                            <span className="relative z-10 text-sm font-semibold text-white tabular-nums whitespace-nowrap">
                              {plan.price}
                            </span>
                          </motion.button>
                        );
                      })}

                      {error && (
                        <p
                          role="alert"
                          className="rounded-2xl border border-[#FF4D55]/45 bg-[#E50914]/16 px-4 py-3 text-center text-xs text-[#ff848a] backdrop-blur-md"
                        >
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="liquid-glass-btn-primary !mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold tracking-wide text-white transition-all duration-200 hover:scale-[1.015] active:scale-[0.985] cursor-pointer disabled:opacity-85 disabled:cursor-wait"
                      >
                        {submittingAction === 'plan' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>{copy.submit}</span>
                      </button>
                    </form>
                  </motion.div>
                )}

                {step === 'submitted' && (
                  <motion.div
                    key="step-submitted"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-6 text-center"
                  >
                    <motion.div
                      initial={{scale: 0.5, opacity: 0}}
                      animate={{scale: 1, opacity: 1}}
                      transition={{type: 'spring', stiffness: 360, damping: 20, delay: 0.05}}
                      className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E50914]/20 border border-[#E50914]/50 text-[#ff4048]"
                    >
                      <Check className="h-6 w-6" />
                    </motion.div>
                    <h2 id="subscribe-title" className="font-display text-2xl font-bold text-white">
                      {copy.successTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/70">
                      {copy.successBodyPrefix}{' '}
                      <span className="font-medium text-white">
                        {copy.plans.find((p) => p.id === selectedPlan)?.name}
                      </span>{' '}
                      {copy.successBodyJoiner}{' '}
                      <span className="text-white">{email || activeEmail}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="mt-6 rounded-full bg-[#E50914] px-8 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#f6121d] active:scale-[0.98] cursor-pointer"
                    >
                      {copy.backHome}
                    </button>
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
