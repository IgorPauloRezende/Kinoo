import {
  ArrowLeft,
  Check,
  LayoutGrid,
  Loader2,
  LogOut,
  MailCheck,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type FormEvent, useEffect, useMemo, useState} from 'react';
import {type KinooProfile, useAuth} from '../context/AuthContext';
import {LANGUAGE_OPTIONS, type Translations} from '../i18n';
import {resendConfirmationEmail, verifyOtpCodeRequest} from '../lib/authApi';
import {
  ALL_SITE_PROFILE_ICONS,
  ANIMATED_AVATAR_VARIANTS,
  PRESET_AVATARS,
  type ProfileIconCategoryId,
  getProfileIconCategories,
} from '../lib/avatars';
import {CountryFlag} from './CountryFlag';
import {KinooWordmark} from './KinooWordmark';
import {PWAInstallButton} from './PWAInstallControls';
import {ProfileAvatar} from './ProfileAvatar';
import {TVModeSettingsRow} from './TVModeControls';

export interface AccountModalLaunch {
  view?: 'choose' | 'edit' | 'add' | 'icons';
  managing?: boolean;
}

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  copy: Translations['login'];
  plans: Translations['subscribe']['plans'];
  initialLaunch?: AccountModalLaunch | null;
}

export function AccountModal({
  open,
  onClose,
  copy,
  plans,
  initialLaunch,
}: AccountModalProps) {
  const {
    supabaseUser,
    memberAccount,
    isEmailVerified,
    activeEmail,
    activeProfile,
    profiles,
    selectProfile,
    addProfile,
    updateProfileById,
    deleteProfileById,
    language,
    setLanguage,
    refreshAccount,
    signOutAll,
  } = useAuth();

  const [subView, setSubView] = useState<'choose' | 'edit' | 'add' | 'icons'>('choose');
  const [iconReturnView, setIconReturnView] = useState<'edit' | 'add'>('edit');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProfileIconCategoryId>('all');
  const [managing, setManaging] = useState(false);

  // Active draft state for Add / Edit profile
  const [editingProfileId, setEditingProfileId] = useState<string>('primary');
  const [draftName, setDraftName] = useState('');
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(null);
  const [preferredPlan, setPreferredPlan] = useState<'ads' | 'standard' | 'premium'>('premium');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  // Unverified email gate controls
  const [otpCode, setOtpCode] = useState('');
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [gateNotice, setGateNotice] = useState('');

  const iconCategories = useMemo(() => getProfileIconCategories(language), [language]);
  const visibleCategories = useMemo(
    () =>
      selectedCategory === 'all'
        ? iconCategories
        : iconCategories.filter((cat) => cat.id === selectedCategory),
    [iconCategories, selectedCategory],
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    setGateNotice('');
    setPreferredPlan(memberAccount?.preferredPlan ?? 'premium');

    const requestedView = initialLaunch?.view;
    if (requestedView === 'add') {
      setDraftName('');
      setDraftAvatarUrl(null);
      setManaging(false);
      setSubView('add');
      return;
    }

    if ((requestedView === 'edit' || requestedView === 'icons') && activeProfile) {
      setEditingProfileId(activeProfile.id);
      setDraftName(activeProfile.name);
      setDraftAvatarUrl(activeProfile.avatarUrl);
      setManaging(false);
      if (requestedView === 'icons') {
        setIconReturnView('edit');
        setSelectedCategory('all');
        setSubView('icons');
      } else {
        setSubView('edit');
      }
      return;
    }

    setManaging(Boolean(initialLaunch?.managing));
    setSubView('choose');
  }, [open, initialLaunch, activeProfile, memberAccount?.preferredPlan]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (subView === 'icons') {
          setSubView(iconReturnView);
        } else if (subView === 'edit' || subView === 'add') {
          setSubView('choose');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, subView, iconReturnView]);

  const openEditProfile = (profile: KinooProfile) => {
    setError('');
    setEditingProfileId(profile.id);
    setDraftName(profile.name);
    setDraftAvatarUrl(profile.avatarUrl);
    setPreferredPlan(memberAccount?.preferredPlan ?? 'premium');
    setSubView('edit');
  };

  const openAddProfile = () => {
    setError('');
    setDraftName('');
    setDraftAvatarUrl(null);
    setSubView('add');
  };

  const openIconsGallery = (from: 'edit' | 'add') => {
    setIconReturnView(from);
    setSelectedCategory('all');
    setError('');
    setSubView('icons');
  };

  const handleCreateProfile = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (trimmed.length < 1) {
      setError(copy.nameError);
      return;
    }
    const res = addProfile({
      name: trimmed,
      avatarUrl: draftAvatarUrl,
    });
    if (!res.ok) {
      setError(copy.genericError);
      return;
    }
    setError('');
    setManaging(false);
    setSubView('choose');
  };

  const handleSaveEditProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmed = draftName.trim();
    if (trimmed.length < 2) {
      setError(copy.nameError);
      return;
    }

    setError('');
    setSaving(true);
    try {
      const editingTarget = profiles.find((p) => p.id === editingProfileId);
      const isPrimary = Boolean(editingTarget?.isPrimary || editingTarget?.id === 'primary');

      const res = await updateProfileById(editingProfileId, {
        name: trimmed,
        avatarUrl: draftAvatarUrl,
        preferredPlan: isPrimary && supabaseUser ? preferredPlan : undefined,
      });

      if (!res.ok) {
        setError(copy.genericError);
        return;
      }

      setSubView('choose');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCurrentProfile = () => {
    deleteProfileById(editingProfileId);
    setSubView('choose');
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

  const editingTarget = profiles.find((p) => p.id === editingProfileId);
  const isEditingPrimary = Boolean(editingTarget?.isPrimary || editingTarget?.id === 'primary');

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
          transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#050507] text-white"
        >
          {/* Ambient crimson liquid pools behind frosted Liquid Glass cards */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="absolute -top-24 left-[18%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.20)_0%,transparent_72%)] blur-3xl" />
            <div className="absolute bottom-[-8%] right-[12%] h-[380px] w-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.16)_0%,transparent_72%)] blur-3xl" />
          </div>

          {/* Top Navigation Bar */}
          <header className="relative z-10 flex w-full shrink-0 items-center justify-end px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-12 sm:py-5">
            <div className="flex items-center gap-3 sm:gap-4">
              {isEmailVerified && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="liquid-glass-nav inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-medium text-white/85 transition-[transform,border-color,color] duration-200 hover:scale-[1.03] hover:border-white/40 hover:text-white active:scale-[0.97] cursor-pointer disabled:opacity-60"
                >
                  {signingOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">{copy.signOut}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label={copy.closeAria}
                className="liquid-glass-nav flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-[transform,border-color,color] duration-200 hover:scale-105 hover:border-white/40 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Main Stage */}
          <main
            className={`relative z-10 flex flex-1 justify-center px-4 sm:px-10 ${
              subView === 'icons' ? 'items-start pb-12 pt-2' : 'items-center pb-8 pt-2'
            }`}
          >
            <AnimatePresence mode="wait">
              {!isEmailVerified && supabaseUser ? (
                <motion.div
                  key="unverified-gate"
                  initial={{opacity: 0, scale: 0.96, y: 14}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.97, y: -10}}
                  transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                  className="liquid-glass-panel relative w-full max-w-[460px] overflow-hidden rounded-[28px] p-7 sm:p-10 shadow-[0_28px_88px_rgba(0,0,0,0.82)]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />

                  <p className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4D55]/35 bg-[#E50914]/15 px-3 py-1 text-xs font-medium text-[#ff7c82] backdrop-blur-md">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{copy.unverifiedBadge}</span>
                  </p>

                  <h1
                    id="account-modal-title"
                    className="mt-3.5 font-display text-3xl font-bold tracking-tight text-white"
                  >
                    {copy.unverifiedGateTitle}
                  </h1>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                    {copy.unverifiedGateBody}{' '}
                    <span className="font-semibold text-white">{activeEmail}</span>.
                  </p>

                  <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4" noValidate>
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
                      className="liquid-glass-input h-14 w-full rounded-2xl px-4 text-center font-mono text-xl tracking-[0.35em] tabular-nums text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/45 focus:outline-none"
                    />

                    {error && (
                      <p className="rounded-2xl border border-[#FF4D55]/45 bg-[#E50914]/16 px-4 py-3 text-center text-xs text-[#ff848a] backdrop-blur-md">
                        {error}
                      </p>
                    )}
                    {gateNotice && (
                      <p className="rounded-2xl border border-emerald-400/35 bg-emerald-950/50 px-4 py-3 text-center text-xs text-emerald-300 backdrop-blur-md">
                        {gateNotice}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={otpSubmitting}
                      className="liquid-glass-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold tracking-wide text-white transition-all duration-200 hover:scale-[1.015] active:scale-[0.985] whitespace-nowrap cursor-pointer disabled:opacity-75"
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
                      className="liquid-glass-nav inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-medium text-white transition-all hover:border-white/40 whitespace-nowrap cursor-pointer disabled:opacity-55"
                    >
                      {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span className="tabular-nums">
                        {cooldownSeconds > 0
                          ? `${copy.resendCooldownPrefix} ${cooldownSeconds}s`
                          : copy.resendCodeButton}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void refreshAccount()}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
                    >
                      <MailCheck className="h-3.5 w-3.5" />
                      <span>{copy.refreshVerificationButton}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 text-xs font-medium text-white/55 transition-colors hover:text-[#ff6b71] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>{copy.signOut}</span>
                    </button>
                  </div>
                </motion.div>
              ) : subView === 'choose' ? (
                /* Netflix "Choose your profile" / "Quem está assistindo?" Stage */
                <motion.div
                  key="netflix-choose-profile"
                  initial={{opacity: 0, scale: 0.96, y: 12}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.97, y: -8}}
                  transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                  className="w-full max-w-[900px] px-2 py-6 sm:px-6 sm:py-10"
                >
                  <h1
                    id="account-modal-title"
                    className="font-display text-center text-3xl sm:text-[48px] font-medium tracking-tight text-white"
                  >
                    {managing ? copy.manageProfilesButton : copy.chooseProfileTitle}
                  </h1>

                  <div className="mt-8 sm:mt-11 flex flex-wrap items-start justify-center gap-5 sm:gap-7">
                    {profiles.map((profile) => {
                      const isCurrent = activeProfile?.id === profile.id;
                      return (
                        <button
                          key={profile.id}
                          type="button"
                          onClick={() => {
                            if (managing) {
                              openEditProfile(profile);
                            } else {
                              selectProfile(profile.id);
                              onClose();
                            }
                          }}
                          className="group flex flex-col items-center focus-visible:outline-none cursor-pointer"
                        >
                          <div
                            className={`relative h-24 w-24 sm:h-36 sm:w-36 overflow-hidden rounded-2xl border-2 transition-[border-color,transform] duration-200 group-hover:scale-[1.03] group-hover:border-white group-focus-visible:border-white shadow-[0_12px_32px_rgba(0,0,0,0.6)] ${
                              isCurrent && !managing
                                ? 'border-white/85'
                                : 'border-white/15'
                            }`}
                          >
                            <ProfileAvatar
                              avatarUrl={profile.avatarUrl}
                              name={profile.name}
                              email={activeEmail}
                              sizeClass="h-full w-full"
                              roundedClass="rounded-none"
                            />

                            {managing && (
                              <span className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px] transition-colors group-hover:bg-black/40">
                                <span className="liquid-glass-nav flex h-10 w-10 items-center justify-center rounded-full text-white">
                                  <Pencil className="h-4 w-4" />
                                </span>
                              </span>
                            )}
                          </div>

                          <span
                            className={`mt-3 max-w-[112px] sm:max-w-[144px] truncate text-center text-sm sm:text-[16px] transition-colors ${
                              isCurrent && !managing
                                ? 'font-medium text-white'
                                : 'text-white/60 group-hover:text-white'
                            }`}
                          >
                            {profile.name}
                          </span>
                        </button>
                      );
                    })}

                    {profiles.length < 5 && (
                      <button
                        type="button"
                        onClick={openAddProfile}
                        className="group flex flex-col items-center focus-visible:outline-none cursor-pointer"
                      >
                        <div className="liquid-glass-nav flex h-24 w-24 sm:h-36 sm:w-36 items-center justify-center rounded-2xl text-white/70 transition-[transform,border-color,color] duration-200 group-hover:scale-[1.03] group-hover:border-white/45 group-hover:text-white">
                          <Plus className="h-10 w-10 sm:h-12 sm:w-12" strokeWidth={2.2} />
                        </div>
                        <span className="mt-3 max-w-[112px] sm:max-w-[144px] truncate text-center text-sm sm:text-[16px] text-white/60 transition-colors group-hover:text-white">
                          {copy.addProfileButton}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-10 sm:mt-14 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setManaging((prev) => !prev)}
                      className={
                        managing
                          ? 'liquid-glass-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-full px-8 py-2 text-sm font-semibold tracking-wide text-white transition-transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer'
                          : 'liquid-glass-nav inline-flex min-h-[44px] items-center justify-center rounded-full px-8 py-2 text-sm font-medium tracking-wide text-white/85 transition-[transform,border-color,color] hover:scale-[1.03] hover:border-white/45 hover:text-white active:scale-[0.97] cursor-pointer'
                      }
                    >
                      {managing ? copy.doneManagingButton : copy.manageProfilesButton}
                    </button>
                  </div>
                </motion.div>
              ) : subView === 'icons' ? (
                /* Escolher ícone do perfil Full Gallery Sub-view */
                <motion.div
                  key="kalifix-icons-gallery"
                  initial={{opacity: 0, x: 18}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: -18}}
                  transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                  className="liquid-glass-panel w-full max-w-5xl rounded-[28px] p-5 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => setSubView(iconReturnView)}
                        aria-label={copy.backHome}
                        className="liquid-glass-nav flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-[transform,color] hover:scale-105 hover:text-white cursor-pointer"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <div>
                        <h1
                          id="account-modal-title"
                          className="font-display text-2xl sm:text-[36px] font-bold tracking-tight text-white"
                        >
                          {copy.avatarSectionLabel}
                        </h1>
                        <p className="mt-1 text-sm text-white/65">{copy.avatarHint}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-white/90 hidden sm:inline">
                        {draftName || activeEmail}
                      </span>
                      <ProfileAvatar
                        avatarUrl={draftAvatarUrl}
                        name={draftName}
                        email={activeEmail}
                        sizeClass="h-14 w-14"
                        roundedClass="rounded-2xl"
                        className="border border-white/25"
                      />
                    </div>
                  </div>

                  {/* Category Filter Tabs */}
                  <nav
                    aria-label={copy.avatarSectionLabel}
                    className="no-scrollbar mt-4 sm:mt-5 flex items-center gap-5 overflow-x-auto border-b border-white/12"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className={`relative flex min-h-[44px] sm:min-h-0 shrink-0 items-center pb-0 sm:pb-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selectedCategory === 'all'
                          ? 'text-white'
                          : 'text-white/50 hover:text-white/85'
                      }`}
                    >
                      <span>
                        {copy.allCategoriesLabel}{' '}
                        <span className="text-xs text-white/40 tabular-nums">
                          ({ALL_SITE_PROFILE_ICONS.length + ANIMATED_AVATAR_VARIANTS.length})
                        </span>
                      </span>
                      {selectedCategory === 'all' && (
                        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#E50914]" />
                      )}
                    </button>

                    {iconCategories.map((category) => {
                      const active = selectedCategory === category.id;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => setSelectedCategory(category.id)}
                          className={`relative flex min-h-[44px] sm:min-h-0 shrink-0 items-center pb-0 sm:pb-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active ? 'text-white' : 'text-white/50 hover:text-white/85'
                          }`}
                        >
                          <span>
                            {category.title}{' '}
                            <span className="text-xs text-white/40 tabular-nums">
                              (
                              {category.id === 'classicos'
                                ? category.icons.length + ANIMATED_AVATAR_VARIANTS.length
                                : category.icons.length}
                              )
                            </span>
                          </span>
                          {active && (
                            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#E50914]" />
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  {/* Categorized Kinoo Icons Sections */}
                  <div className="mt-8 space-y-10">
                    {visibleCategories.map((category) => (
                      <section key={category.id}>
                        <div className="mb-4 flex items-baseline justify-between gap-3">
                          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-white/95">
                            {category.title}
                          </h2>
                          <span className="text-xs font-medium text-white/40 tabular-nums">
                            {category.id === 'classicos'
                              ? category.icons.length + ANIMATED_AVATAR_VARIANTS.length
                              : category.icons.length}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 min-[360px]:grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 sm:gap-4">
                          {category.id === 'classicos' &&
                            ANIMATED_AVATAR_VARIANTS.map((variant) => {
                              const selected =
                                variant.id === null
                                  ? !draftAvatarUrl
                                  : draftAvatarUrl === variant.id;
                              const label = variant.labels[language];
                              return (
                                <button
                                  key={variant.id ?? 'animated-default'}
                                  type="button"
                                  onClick={() => {
                                    setDraftAvatarUrl(variant.id);
                                    setError('');
                                    setSubView(iconReturnView);
                                  }}
                                  title={label}
                                  aria-label={label}
                                  aria-pressed={selected}
                                  className="group cursor-pointer focus-visible:outline-none"
                                >
                                  <div
                                    className={`relative aspect-square w-full overflow-hidden rounded-[4px] border-2 ${variant.bgClass} transition-colors duration-150 group-hover:border-white ${
                                      selected ? 'border-white' : 'border-transparent'
                                    }`}
                                  >
                                    <ProfileAvatar
                                      avatarUrl={variant.id}
                                      name={draftName}
                                      email={activeEmail}
                                      sizeClass="h-full w-full"
                                      roundedClass="rounded-none"
                                    />
                                  </div>
                                </button>
                              );
                            })}

                          {category.icons.map((preset) => {
                            const selected = draftAvatarUrl === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  setDraftAvatarUrl(preset.id);
                                  setError('');
                                  setSubView(iconReturnView);
                                }}
                                title={preset.label}
                                aria-label={preset.label}
                                aria-pressed={selected}
                                className="group cursor-pointer focus-visible:outline-none"
                              >
                                <div
                                  className={`relative aspect-square w-full overflow-hidden rounded-[4px] border-2 bg-[#222222] transition-colors duration-150 group-hover:border-white ${
                                    selected ? 'border-white' : 'border-transparent'
                                  }`}
                                >
                                  <img
                                    src={preset.src}
                                    alt={preset.label}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                </motion.div>
              ) : subView === 'add' ? (
                /* Adicionar perfil Screen */
                <motion.div
                  key="kalifix-add-profile"
                  initial={{opacity: 0, scale: 0.96, y: 12}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.97, y: -12}}
                  transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                  className="liquid-glass-panel w-full max-w-[620px] rounded-[28px] p-6 sm:p-9 shadow-[0_28px_88px_rgba(0,0,0,0.82)]"
                >
                  <h1
                    id="account-modal-title"
                    className="font-display text-3xl sm:text-[42px] font-bold tracking-tight text-white"
                  >
                    {copy.addProfileTitle}
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-white/65 border-b border-white/12 pb-5">
                    {copy.addProfileSubtitle}
                  </p>

                  <form onSubmit={handleCreateProfile} noValidate>
                    <div className="flex flex-col gap-6 py-7 sm:flex-row sm:gap-8">
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => openIconsGallery('add')}
                          aria-label={copy.avatarSectionLabel}
                          className="group relative block h-28 w-28 sm:h-32 sm:w-32 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <ProfileAvatar
                            avatarUrl={draftAvatarUrl}
                            name={draftName || copy.profileNamePlaceholder}
                            email={activeEmail}
                            sizeClass="h-full w-full"
                            roundedClass="rounded-2xl"
                            className="border border-white/25"
                          />
                          <span className="liquid-glass-nav absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform group-hover:scale-105">
                            <Pencil className="h-3.5 w-3.5" />
                          </span>
                        </button>

                        <div className="mt-3 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => openIconsGallery('add')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            <span>{copy.chooseIconButton}</span>
                          </button>

                          {draftAvatarUrl && (
                            <button
                              type="button"
                              onClick={() => setDraftAvatarUrl(null)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55 transition-colors hover:text-[#ff6b72] cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{copy.removePhotoButton}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 space-y-5">
                        <div>
                          <label htmlFor="add-profile-name" className="sr-only">
                            {copy.profileNamePlaceholder}
                          </label>
                          <input
                            id="add-profile-name"
                            type="text"
                            value={draftName}
                            onChange={(e) => {
                              setDraftName(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder={copy.profileNamePlaceholder}
                            maxLength={40}
                            autoFocus
                            className="liquid-glass-input h-12 w-full rounded-2xl px-4 text-base font-medium text-white placeholder-white/55 transition-[border-color,box-shadow] focus:outline-none"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-sm font-medium text-white/75">
                              {copy.avatarPresetLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => openIconsGallery('add')}
                              className="text-xs font-medium text-white/65 underline underline-offset-4 hover:text-white cursor-pointer"
                            >
                              {copy.viewAllIconsButton}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {PRESET_AVATARS.map((preset) => {
                              const selected = draftAvatarUrl === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => setDraftAvatarUrl(preset.id)}
                                  title={preset.label}
                                  aria-label={preset.label}
                                  aria-pressed={selected}
                                  className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 transition-transform hover:scale-105 cursor-pointer ${
                                    selected
                                      ? 'border-white'
                                      : 'border-white/15 opacity-80 hover:border-white/70 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={preset.src}
                                    alt={preset.label}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {error && (
                          <p className="rounded-2xl border border-[#FF4D55]/45 bg-[#E50914]/16 px-4 py-3 text-xs text-[#ff848a] backdrop-blur-md">
                            {error}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 border-t border-white/12 pt-6">
                      <button
                        type="submit"
                        className="liquid-glass-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold tracking-wide text-white transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>{copy.createProfileSubmit}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setSubView('choose');
                        }}
                        className="liquid-glass-nav inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {copy.cancelButton}
                      </button>
                    </div>
                  </form>
                </motion.div>
              ) : (
                /* Main "Editar perfil" Two-Column Stage */
                <motion.div
                  key="kalifix-edit-profile"
                  initial={{opacity: 0, scale: 0.96, y: 12}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.97, y: -12}}
                  transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                  className="liquid-glass-panel w-full max-w-[680px] rounded-[28px] p-6 sm:p-9 shadow-[0_28px_88px_rgba(0,0,0,0.82)]"
                >
                  <div className="flex items-center gap-3 border-b border-white/12 pb-4">
                    <button
                      type="button"
                      onClick={() => setSubView('choose')}
                      aria-label={copy.cancelButton}
                      className="liquid-glass-nav flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-transform hover:scale-105 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <h1
                      id="account-modal-title"
                      className="font-display text-3xl sm:text-[40px] font-bold leading-none tracking-tight text-white"
                    >
                      {copy.accountTitle}
                    </h1>
                  </div>

                  <form onSubmit={handleSaveEditProfile} noValidate>
                    <div className="flex flex-col gap-6 py-7 sm:flex-row sm:gap-8">
                      {/* Left Column: Profile Avatar + Pencil */}
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => openIconsGallery('edit')}
                          aria-label={copy.avatarSectionLabel}
                          className="group relative block h-28 w-28 sm:h-32 sm:w-32 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <ProfileAvatar
                            avatarUrl={draftAvatarUrl}
                            name={draftName}
                            email={activeEmail}
                            sizeClass="h-full w-full"
                            roundedClass="rounded-2xl"
                            className="border border-white/25"
                          />
                          <span className="liquid-glass-nav absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform group-hover:scale-105">
                            <Pencil className="h-3.5 w-3.5" />
                          </span>
                        </button>

                        <div className="mt-3 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => openIconsGallery('edit')}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            <span>{copy.chooseIconButton}</span>
                          </button>

                          {draftAvatarUrl && (
                            <button
                              type="button"
                              onClick={() => setDraftAvatarUrl(null)}
                              disabled={saving}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55 transition-colors hover:text-[#ff6b72] cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{copy.removePhotoButton}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right Column: Profile Name, Verified Email, Quick Icons & Preferences */}
                      <div className="min-w-0 flex-1 space-y-5">
                        <div>
                          <label htmlFor="account-fullname" className="sr-only">
                            {copy.fullNameLabel}
                          </label>
                          <input
                            id="account-fullname"
                            type="text"
                            value={draftName}
                            onChange={(e) => {
                              setDraftName(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder={copy.fullNameLabel}
                            disabled={saving}
                            className="liquid-glass-input h-12 w-full rounded-2xl px-4 text-base font-medium text-white placeholder-white/55 transition-[border-color,box-shadow] focus:outline-none"
                          />
                          {isEditingPrimary && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{copy.verifiedBadge}</span>
                              </span>
                              <span className="text-white/55 truncate">{activeEmail}</span>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-white/12 pt-4">
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-sm font-medium text-white/75">
                              {copy.avatarPresetLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => openIconsGallery('edit')}
                              className="text-xs font-medium text-white/65 underline underline-offset-4 hover:text-white cursor-pointer"
                            >
                              {copy.viewAllIconsButton}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {PRESET_AVATARS.map((preset) => {
                              const selected = draftAvatarUrl === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    setDraftAvatarUrl(preset.id);
                                    if (error) setError('');
                                  }}
                                  title={preset.label}
                                  aria-label={preset.label}
                                  aria-pressed={selected}
                                  className={`relative h-12 w-12 sm:h-[52px] sm:w-[52px] overflow-hidden rounded-xl border-2 transition-transform hover:scale-105 cursor-pointer ${
                                    selected
                                      ? 'border-white'
                                      : 'border-white/15 opacity-80 hover:border-white/70 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={preset.src}
                                    alt={preset.label}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {isEditingPrimary && supabaseUser && (
                          <div className="border-t border-white/12 pt-4">
                            <span className="block text-sm font-medium text-white/75 mb-2.5">
                              {copy.planLabel}
                            </span>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              {plans.map((plan) => {
                                const selected = preferredPlan === plan.id;
                                return (
                                  <button
                                    key={plan.id}
                                    type="button"
                                    onClick={() => setPreferredPlan(plan.id)}
                                    className={`rounded-2xl px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                                      selected
                                        ? 'liquid-glass-btn-primary text-white'
                                        : 'liquid-glass-nav text-white/80 hover:border-white/35 hover:text-white'
                                    }`}
                                  >
                                    <p className="relative z-10 text-xs font-semibold truncate">{plan.name}</p>
                                    <p className="relative z-10 mt-0.5 text-[11px] text-white/65 tabular-nums">
                                      {plan.price}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="border-t border-white/12 pt-4">
                          <span className="block text-sm font-medium text-white/75 mb-2.5">
                            {copy.languageLabel}
                          </span>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {LANGUAGE_OPTIONS.map((option) => {
                              const selected = language === option.code;
                              return (
                                <button
                                  key={option.code}
                                  type="button"
                                  onClick={() => setLanguage(option.code)}
                                  aria-pressed={selected}
                                  className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'liquid-glass-btn-primary text-white'
                                      : 'liquid-glass-nav text-white/80 hover:border-white/35 hover:text-white'
                                  }`}
                                >
                                  <CountryFlag code={option.code} className="relative z-10 h-4 w-6" />
                                  <span className="relative z-10 min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold">
                                      {option.label}
                                    </span>
                                    <span className="block truncate text-[10px] text-white/65">
                                      {option.regionLabel}
                                    </span>
                                  </span>
                                  {selected && (
                                    <Check className="relative z-10 h-3.5 w-3.5 shrink-0 text-white" strokeWidth={2.6} />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-2 text-[11px] text-white/50">
                            {copy.languageHint}
                          </p>
                        </div>

                        <PWAInstallButton language={language} variant="settings" />
                        <TVModeSettingsRow language={language} />

                        {error && (
                          <p className="rounded-2xl border border-[#FF4D55]/45 bg-[#E50914]/16 px-4 py-3 text-xs text-[#ff848a] backdrop-blur-md">
                            {error}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 border-t border-white/12 pt-6">
                      <button
                        type="submit"
                        disabled={saving}
                        className="liquid-glass-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold tracking-wide text-white transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap cursor-pointer disabled:opacity-75"
                      >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.saveProfileButton}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubView('choose')}
                        className="liquid-glass-nav inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {copy.cancelButton}
                      </button>

                      {!isEditingPrimary && profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={handleDeleteCurrentProfile}
                          className="liquid-glass-nav inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white/75 transition-colors hover:border-[#FF4D55]/60 hover:text-[#ff7379] whitespace-nowrap sm:ml-auto cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>{copy.deleteProfileButton}</span>
                        </button>
                      )}
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
