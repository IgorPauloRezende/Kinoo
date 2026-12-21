import {
  ArrowLeft,
  Check,
  Loader2,
  LogOut,
  MailCheck,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#141414] text-white"
        >
          {/* Ambient Kinoo crimson-obsidian theater depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(229,9,20,0.09)_0%,rgba(0,0,0,0)_58%)]"
          />

          {/* Top Navigation Bar */}
          <header className="relative z-10 flex w-full shrink-0 items-center justify-between px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-12 sm:py-6">
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.backHome}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <KinooWordmark className="h-5 w-auto sm:h-6.5" />
            </button>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {isEmailVerified && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex h-11 sm:h-10 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 text-xs font-medium text-white/75 transition-colors hover:border-[#E50914]/70 hover:text-white cursor-pointer disabled:opacity-60"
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
                className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/75 transition-[transform,border-color,color] duration-200 hover:border-white/45 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </header>

          {/* Main Theater Stage */}
          <main
            className={`relative z-10 flex flex-1 justify-center px-4 sm:px-10 ${
              subView === 'icons' ? 'items-start pb-12 pt-2' : 'items-center pb-8 pt-2'
            }`}
          >
            <AnimatePresence mode="wait">
              {!isEmailVerified && supabaseUser ? (
                <motion.div
                  key="unverified-gate"
                  initial={{opacity: 0, y: 14}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -10}}
                  transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                  className="w-full max-w-[460px] rounded-xl bg-black/75 p-8 sm:p-11 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff6b71]">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{copy.unverifiedBadge}</span>
                  </p>

                  <h1
                    id="account-modal-title"
                    className="mt-3 font-display text-3xl font-bold tracking-tight text-white"
                  >
                    {copy.unverifiedGateTitle}
                  </h1>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/70">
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
                      className="h-14 w-full rounded-[4px] border border-white/30 bg-[#161616] px-4 text-center font-mono text-xl tracking-[0.35em] tabular-nums text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-white/45 focus:border-white focus:outline-none"
                    />

                    {error && (
                      <p className="rounded-[4px] bg-[#E50914]/18 px-3.5 py-2.5 text-center text-xs text-[#ff7379]">
                        {error}
                      </p>
                    )}
                    {gateNotice && (
                      <p className="rounded-[4px] bg-emerald-950/60 px-3.5 py-2.5 text-center text-xs text-emerald-300">
                        {gateNotice}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={otpSubmitting}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-[#E50914] text-[15px] font-semibold text-white transition-colors hover:bg-[#c11119] whitespace-nowrap cursor-pointer disabled:opacity-75"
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
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-white/15 text-xs font-medium text-white transition-colors hover:bg-white/22 whitespace-nowrap cursor-pointer disabled:opacity-55"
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
                  className="w-full max-w-[840px] rounded-2xl border border-white/[0.07] bg-[#0c0809]/92 px-4 py-7 sm:px-14 sm:py-12 shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
                >
                  <h1
                    id="account-modal-title"
                    className="font-display text-center text-2xl sm:text-[42px] font-normal tracking-tight text-white"
                  >
                    {managing ? copy.manageProfilesButton : copy.chooseProfileTitle}
                  </h1>

                  <div className="mt-7 sm:mt-10 flex flex-wrap items-start justify-center gap-5 sm:gap-8">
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
                            className={`relative h-20 w-20 min-[380px]:h-24 min-[380px]:w-24 sm:h-32 sm:w-32 overflow-hidden rounded-[20px] sm:rounded-[22px] border-2 transition-[transform,border-color,box-shadow] duration-200 group-hover:scale-[1.04] group-hover:border-white group-focus-visible:border-white ${
                              isCurrent && !managing
                                ? 'border-white/90 shadow-[0_12px_32px_rgba(255,255,255,0.12)]'
                                : 'border-transparent shadow-[0_14px_34px_rgba(0,0,0,0.6)]'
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
                              <span className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[1px] transition-colors group-hover:bg-black/45">
                                <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/85 text-white transition-transform group-hover:scale-110">
                                  <Pencil className="h-4 w-4" />
                                </span>
                              </span>
                            )}
                          </div>

                          <span
                            className={`mt-2.5 sm:mt-3 max-w-[104px] sm:max-w-[128px] truncate text-center text-sm sm:text-[15px] transition-colors ${
                              isCurrent && !managing
                                ? 'font-medium text-white'
                                : 'text-white/55 group-hover:text-white'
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
                        <div className="flex h-20 w-20 min-[380px]:h-24 min-[380px]:w-24 sm:h-32 sm:w-32 items-center justify-center rounded-[20px] sm:rounded-[22px] border-2 border-dashed border-white/20 bg-white/[0.03] text-white/55 transition-[transform,border-color,background-color,color] duration-200 group-hover:scale-[1.04] group-hover:border-white/80 group-hover:bg-white/[0.09] group-hover:text-white">
                          <Plus className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.75} />
                        </div>
                        <span className="mt-2.5 sm:mt-3 max-w-[104px] sm:max-w-[128px] truncate text-center text-sm sm:text-[15px] text-white/55 transition-colors group-hover:text-white">
                          {copy.addProfileButton}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-8 sm:mt-11 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setManaging((prev) => !prev)}
                      className={
                        managing
                          ? 'inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-8 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-black transition-colors hover:bg-[#E50914] hover:text-white cursor-pointer'
                          : 'inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/35 px-7 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-white/75 transition-[border-color,color,transform] duration-200 hover:border-white hover:text-white active:scale-[0.98] cursor-pointer'
                      }
                    >
                      {managing ? copy.doneManagingButton : copy.manageProfilesButton}
                    </button>
                  </div>
                </motion.div>
              ) : subView === 'icons' ? (
                /* Netflix "Escolher ícone do perfil" Full Gallery Sub-view (all 316 site icons) */
                <motion.div
                  key="netflix-icons-gallery"
                  initial={{opacity: 0, x: 18}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: -18}}
                  transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                  className="w-full max-w-5xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => setSubView(iconReturnView)}
                        aria-label={copy.backHome}
                        className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-white hover:text-white cursor-pointer"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <div>
                        <h1
                          id="account-modal-title"
                          className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white"
                        >
                          {copy.avatarSectionLabel}
                        </h1>
                        <p className="mt-1 text-sm text-white/60">{copy.avatarHint}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-white/80 hidden sm:inline">
                        {draftName || activeEmail}
                      </span>
                      <ProfileAvatar
                        avatarUrl={draftAvatarUrl}
                        name={draftName}
                        email={activeEmail}
                        sizeClass="h-14 w-14"
                        roundedClass="rounded-xl"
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
                                    className={`relative aspect-square w-full overflow-hidden rounded-xl border-2 ${variant.bgClass} transition-all duration-150 group-hover:scale-105 group-hover:border-white ${
                                      selected
                                        ? 'border-white shadow-[0_0_20px_rgba(229,9,20,0.5)]'
                                        : 'border-transparent'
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
                                  className={`relative aspect-square w-full overflow-hidden rounded-xl border-2 bg-[#222222] transition-all duration-150 group-hover:scale-105 group-hover:border-white ${
                                    selected
                                      ? 'border-white shadow-[0_0_20px_rgba(229,9,20,0.45)]'
                                      : 'border-transparent'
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
                /* Netflix "Adicionar perfil" Screen */
                <motion.div
                  key="netflix-add-profile"
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -12}}
                  transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                  className="w-full max-w-[600px]"
                >
                  <h1
                    id="account-modal-title"
                    className="font-display text-4xl sm:text-[48px] font-normal tracking-tight text-white"
                  >
                    {copy.addProfileTitle}
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-white/60 border-b border-white/15 pb-5">
                    {copy.addProfileSubtitle}
                  </p>

                  <form onSubmit={handleCreateProfile} noValidate>
                    <div className="flex flex-col gap-6 py-7 sm:flex-row sm:gap-8">
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => openIconsGallery('add')}
                          aria-label={copy.avatarSectionLabel}
                          className="group relative block h-32 w-32 rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <ProfileAvatar
                            avatarUrl={draftAvatarUrl}
                            name={draftName || copy.profileNamePlaceholder}
                            email={activeEmail}
                            sizeClass="h-full w-full"
                            roundedClass="rounded-[22px]"
                            className="shadow-[0_14px_38px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                          <span className="absolute bottom-2 left-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/90 bg-black/85 text-white shadow-lg transition-transform duration-200 group-hover:scale-110">
                            <Pencil className="h-4 w-4" />
                          </span>
                        </button>

                        <div className="mt-3 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => openIconsGallery('add')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>{copy.chooseIconButton}</span>
                          </button>

                          {draftAvatarUrl && (
                            <button
                              type="button"
                              onClick={() => setDraftAvatarUrl(null)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/50 transition-colors hover:text-[#ff6b71] cursor-pointer"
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
                            className="h-11 w-full rounded-[2px] border border-transparent bg-[#666666]/45 px-4 text-base text-white placeholder-white/55 transition-colors focus:border-white focus:bg-[#555555]/60 focus:outline-none"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-sm font-medium text-white/80">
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
                          <div className="flex flex-wrap items-center gap-2.5">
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
                                  className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 transition-transform duration-150 hover:scale-105 cursor-pointer ${
                                    selected
                                      ? 'border-white shadow-[0_0_16px_rgba(255,255,255,0.25)]'
                                      : 'border-transparent opacity-85 hover:border-white/60 hover:opacity-100'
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
                          <p className="rounded-[2px] bg-[#E50914]/20 px-3.5 py-2.5 text-xs text-[#ff7379]">
                            {error}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 border-t border-white/15 pt-6">
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-white px-7 py-2.5 text-base font-bold tracking-wide text-black transition-colors hover:bg-[#E50914] hover:text-white whitespace-nowrap cursor-pointer"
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
                        className="inline-flex items-center justify-center rounded-[2px] border border-white/45 px-6 py-2.5 text-base font-medium text-white/75 transition-colors hover:border-white hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {copy.cancelButton}
                      </button>
                    </div>
                  </form>
                </motion.div>
              ) : (
                /* Main Netflix "Editar perfil" Two-Column Stage */
                <motion.div
                  key="netflix-edit-profile"
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -12}}
                  transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
                  className="w-full max-w-[680px]"
                >
                  <div className="flex items-center gap-3 border-b border-white/15 pb-4">
                    <button
                      type="button"
                      onClick={() => setSubView('choose')}
                      aria-label={copy.cancelButton}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white/75 transition-colors hover:border-white hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <h1
                      id="account-modal-title"
                      className="font-display text-3xl sm:text-[48px] font-normal tracking-tight text-white"
                    >
                      {copy.accountTitle}
                    </h1>
                  </div>

                  <form onSubmit={handleSaveEditProfile} noValidate>
                    <div className="flex flex-col gap-6 py-7 sm:flex-row sm:gap-8">
                      {/* Left Column: Iconic Large Square-Rounded Netflix Avatar + Pencil */}
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => openIconsGallery('edit')}
                          aria-label={copy.avatarSectionLabel}
                          className="group relative block h-32 w-32 sm:h-36 sm:w-36 rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <ProfileAvatar
                            avatarUrl={draftAvatarUrl}
                            name={draftName}
                            email={activeEmail}
                            sizeClass="h-full w-full"
                            roundedClass="rounded-[22px]"
                            className="shadow-[0_14px_38px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                          <span className="absolute inset-0 rounded-[22px] bg-black/25 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                          <span className="absolute bottom-2 left-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/90 bg-black/85 text-white shadow-lg transition-transform duration-200 group-hover:scale-110">
                            <Pencil className="h-4 w-4" />
                          </span>
                        </button>

                        <div className="mt-3 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => openIconsGallery('edit')}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white cursor-pointer"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>{copy.chooseIconButton}</span>
                          </button>

                          {draftAvatarUrl && (
                            <button
                              type="button"
                              onClick={() => setDraftAvatarUrl(null)}
                              disabled={saving}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/50 transition-colors hover:text-[#ff6b71] cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{copy.removePhotoButton}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right Column: Profile Name, Verified Email, Quick Icons & Plan */}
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
                            className="h-11 w-full rounded-[2px] border border-transparent bg-[#666666]/45 px-4 text-base text-white placeholder-white/55 transition-colors focus:border-white focus:bg-[#555555]/60 focus:outline-none"
                          />
                          {isEditingPrimary && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{copy.verifiedBadge}</span>
                              </span>
                              <span className="text-white/50 truncate">{activeEmail}</span>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-white/15 pt-4">
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-sm font-medium text-white/80">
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
                          <div className="flex flex-wrap items-center gap-2.5">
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
                                  className={`relative h-12 w-12 sm:h-14 sm:w-14 overflow-hidden rounded-xl border-2 transition-transform duration-150 hover:scale-105 cursor-pointer ${
                                    selected
                                      ? 'border-white shadow-[0_0_16px_rgba(255,255,255,0.25)]'
                                      : 'border-transparent opacity-85 hover:border-white/60 hover:opacity-100'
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
                          <div className="border-t border-white/15 pt-4">
                            <span className="block text-sm font-medium text-white/80 mb-2.5">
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
                                    className={`rounded-[2px] border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                      selected
                                        ? 'border-white bg-white/12 text-white'
                                        : 'border-white/15 bg-[#222222] text-white/70 hover:border-white/45'
                                    }`}
                                  >
                                    <p className="text-xs font-semibold truncate">{plan.name}</p>
                                    <p className="mt-0.5 text-[11px] text-white/55 tabular-nums">
                                      {plan.price}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="border-t border-white/15 pt-4">
                          <span className="block text-sm font-medium text-white/80 mb-2">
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
                                  className={`flex items-center gap-2.5 rounded-[4px] border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-white bg-white/12 text-white'
                                      : 'border-white/15 bg-[#222222] text-white/75 hover:border-white/45 hover:text-white'
                                  }`}
                                >
                                  <CountryFlag code={option.code} className="h-4 w-6" />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold">
                                      {option.label}
                                    </span>
                                    <span className="block truncate text-[10px] text-white/50">
                                      {option.regionLabel}
                                    </span>
                                  </span>
                                  {selected && (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-white" strokeWidth={2.4} />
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
                          <p className="rounded-[2px] bg-[#E50914]/20 px-3.5 py-2.5 text-xs text-[#ff7379]">
                            {error}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 border-t border-white/15 pt-6">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-white px-7 py-2.5 text-base font-bold tracking-wide text-black transition-colors hover:bg-[#E50914] hover:text-white whitespace-nowrap cursor-pointer disabled:opacity-75"
                      >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.saveProfileButton}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubView('choose')}
                        className="inline-flex items-center justify-center rounded-[2px] border border-white/45 px-6 py-2.5 text-base font-medium text-white/75 transition-colors hover:border-white hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {copy.cancelButton}
                      </button>

                      {!isEditingPrimary && profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={handleDeleteCurrentProfile}
                          className="inline-flex items-center justify-center gap-2 rounded-[2px] border border-white/25 px-5 py-2.5 text-sm font-medium text-white/60 transition-colors hover:border-[#E50914] hover:text-[#ff6b71] whitespace-nowrap sm:ml-auto cursor-pointer"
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
