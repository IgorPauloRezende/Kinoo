import {Check, Loader2, LogOut, MailCheck, ShieldAlert, ShieldCheck, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useEffect, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import type {Translations} from '../i18n';
import {resendConfirmationEmail, verifyOtpCodeRequest} from '../lib/authApi';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  copy: Translations['login'];
  plans: Translations['subscribe']['plans'];
}

export function AccountModal({open, onClose, copy, plans}: AccountModalProps) {
  const {
    supabaseUser,
    moderatorUser,
    memberAccount,
    isEmailVerified,
    activeEmail,
    language,
    refreshAccount,
    updateAccountProfile,
    signOutAll,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [preferredPlan, setPreferredPlan] = useState<'ads' | 'standard' | 'premium'>('premium');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  // Unverified email gate controls
  const [otpCode, setOtpCode] = useState('');
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [gateNotice, setGateNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSavedNotice(false);
    setGateNotice('');
    setFullName(
      memberAccount?.fullName ||
        (typeof supabaseUser?.user_metadata?.full_name === 'string'
          ? supabaseUser.user_metadata.full_name
          : moderatorUser?.displayName || activeEmail?.split('@')[0] || ''),
    );
    setPreferredPlan(memberAccount?.preferredPlan ?? 'premium');
  }, [open, memberAccount, supabaseUser, moderatorUser, activeEmail]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !supabaseUser) return;
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setError(copy.nameError);
      return;
    }

    setError('');
    setSavedNotice(false);
    setSaving(true);
    try {
      const res = await updateAccountProfile({
        fullName: trimmed,
        preferredPlan,
      });
      if (!res.ok) {
        setError(copy.genericError);
        return;
      }
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (otpSubmitting || !activeEmail) return;
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError(copy.otpInvalidError);
      return;
    }

    setError('');
    setGateNotice('');
    setOtpSubmitting(true);
    try {
      const res = await verifyOtpCodeRequest({
        email: activeEmail,
        code: otpCode.trim(),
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
          setError(copy.otpInvalidError);
        }
        return;
      }

      setOtpCode('');
      await refreshAccount();
      setGateNotice(copy.emailConfirmedSuccessBody);
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldownSeconds > 0 || !activeEmail) return;
    setError('');
    setGateNotice('');
    setResending(true);
    try {
      const res = await resendConfirmationEmail({email: activeEmail, locale: language});
      if (!res.ok) {
        setError(
          res.error === 'RATE_LIMITED' || res.error === 'EMAIL_COOLDOWN'
            ? copy.rateLimitedError
            : copy.genericError,
        );
        return;
      }
      setCooldownSeconds(45);
      setGateNotice(res.data?.emailSent ? copy.emailSentNotice : copy.emailNotSentNotice);
    } finally {
      setResending(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAll();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 20}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.95, y: 12}}
            transition={{type: 'spring', stiffness: 300, damping: 26, mass: 0.85}}
            className="relative w-full max-w-lg rounded-3xl border border-[#7c1216]/70 bg-[#080202]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(229,9,20,0.22)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition-[transform,border-color,color] duration-200 hover:border-white/25 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <CardResizeShell>
              <AnimatePresence mode="wait">
                {!isEmailVerified && supabaseUser ? (
                  <motion.div
                    key="unverified-gate"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-1"
                  >
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#E50914]/50 bg-[#2a0408]/80 px-3 py-1 text-xs font-semibold text-[#ff6b71]">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>{copy.unverifiedBadge}</span>
                    </div>

                    <h2
                      id="account-modal-title"
                      className="mt-4 font-display text-2xl font-bold text-white pr-8"
                    >
                      {copy.unverifiedGateTitle}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">
                      {copy.unverifiedGateBody}{' '}
                      <span className="font-semibold text-white">{activeEmail}</span>.
                    </p>

                    <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3" noValidate>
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
                        className="w-full rounded-xl border border-[#7c1216]/75 bg-black/75 px-4 py-3 text-center font-mono text-lg tracking-[0.35em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/40 focus:border-[#E50914] focus:outline-none"
                      />

                      {error && (
                        <p className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs text-[#ff6b71]">
                          {error}
                        </p>
                      )}
                      {gateNotice && (
                        <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2.5 text-center text-xs text-emerald-300">
                          {gateNotice}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={otpSubmitting}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-all hover:from-[#FF2C34] hover:to-[#E50914] cursor-pointer disabled:opacity-75"
                      >
                        {otpSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.otpButton}</span>
                      </button>
                    </form>

                    <div className="mt-4 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={resending || cooldownSeconds > 0}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-2.5 text-xs font-medium text-white/85 hover:border-[#7c1216] hover:bg-white/[0.08] cursor-pointer disabled:opacity-55"
                      >
                        {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>
                          {cooldownSeconds > 0
                            ? `${copy.resendCooldownPrefix} ${cooldownSeconds}s`
                            : copy.resendCodeButton}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void refreshAccount()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 py-2.5 text-xs font-medium text-white/75 hover:text-white cursor-pointer"
                      >
                        <MailCheck className="h-3.5 w-3.5" />
                        <span>{copy.refreshVerificationButton}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full py-2 text-xs font-medium text-white/60 hover:text-[#ff6b71] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{copy.signOut}</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="verified-account"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="pt-1"
                  >
                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/50 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{copy.verifiedBadge}</span>
                    </div>

                    <h2
                      id="account-modal-title"
                      className="mt-4 font-display text-2xl font-bold text-white pr-8"
                    >
                      {copy.accountTitle}
                    </h2>
                    <p className="mt-1.5 text-sm text-white/65">{copy.accountSubtitle}</p>

                    {supabaseUser ? (
                      <form onSubmit={handleSaveProfile} className="mt-5 space-y-4" noValidate>
                        <div>
                          <label className="block text-xs font-medium text-white/60 mb-1.5">
                            {copy.emailLabel}
                          </label>
                          <input
                            type="email"
                            value={activeEmail ?? ''}
                            readOnly
                            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-white/70 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="account-fullname"
                            className="block text-xs font-medium text-white/60 mb-1.5"
                          >
                            {copy.fullNameLabel}
                          </label>
                          <input
                            id="account-fullname"
                            type="text"
                            value={fullName}
                            onChange={(e) => {
                              setFullName(e.target.value);
                              if (error) setError('');
                              if (savedNotice) setSavedNotice(false);
                            }}
                            disabled={saving}
                            className="w-full rounded-xl border border-[#7c1216]/70 bg-black/70 px-4 py-3 text-sm text-white focus:border-[#E50914] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-white/60 mb-1.5">
                            {copy.planLabel}
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {plans.map((plan) => {
                              const selected = preferredPlan === plan.id;
                              return (
                                <button
                                  key={plan.id}
                                  type="button"
                                  onClick={() => {
                                    setPreferredPlan(plan.id);
                                    if (savedNotice) setSavedNotice(false);
                                  }}
                                  className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-[#E50914] bg-[#E50914]/15 text-white'
                                      : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25'
                                  }`}
                                >
                                  <p className="text-xs font-semibold truncate">{plan.name}</p>
                                  <p className="text-[11px] text-white/55 tabular-nums">{plan.price}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {error && (
                          <p className="rounded-xl border border-[#E50914]/45 bg-[#2a0408]/75 px-3.5 py-2.5 text-center text-xs text-[#ff6b71]">
                            {error}
                          </p>
                        )}
                        {savedNotice && (
                          <p className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-300">
                            <Check className="h-3.5 w-3.5" />
                            <span>{copy.profileSavedNotice}</span>
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={saving}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF1F27] to-[#CC0710] py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-all hover:from-[#FF2C34] hover:to-[#E50914] cursor-pointer disabled:opacity-75"
                        >
                          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                          <span>{copy.saveProfileButton}</span>
                        </button>
                      </form>
                    ) : (
                      <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-xs text-white/60">{copy.emailLabel}</p>
                        <p className="mt-1 text-sm font-medium text-white">{activeEmail}</p>
                      </div>
                    )}

                    <p className="mt-4 text-center text-[11px] text-white/45">
                      {copy.sessionActiveNote}
                    </p>

                    <div className="mt-5 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.05] py-3 text-sm font-semibold text-white hover:border-white/30 cursor-pointer"
                      >
                        {copy.backHome}
                      </button>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] py-2.5 text-xs font-medium text-white/75 transition-colors hover:border-[#7c1216] hover:bg-white/[0.08] hover:text-white cursor-pointer disabled:opacity-60"
                      >
                        {signingOut ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5" />
                        )}
                        <span>{copy.signOut}</span>
                      </button>
                    </div>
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
