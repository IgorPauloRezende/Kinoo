import {ChevronDown, Plus} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {LANGUAGE_OPTIONS, type Language, type Translations} from '../i18n';
import type {AccountModalLaunch} from './AccountModal';
import {ProfileAvatar} from './ProfileAvatar';

interface ProfileHoverMenuProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  copy: Translations['catalog']['profileMenu'];
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onOpenMyList?: () => void;
  onViewLanding?: () => void;
  onSignOut: () => void;
  avatarSizeClass?: string;
}

export function ProfileHoverMenu({
  language,
  onChangeLanguage,
  copy,
  activeAvatarUrl,
  activeDisplayName,
  onOpenAccount,
  onOpenMyList,
  onViewLanding,
  onSignOut,
  avatarSizeClass = 'h-9 w-9',
}: ProfileHoverMenuProps) {
  const {activeEmail, activeProfile, profiles, selectProfile} = useAuth();
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = () => {
    cancelScheduledClose();
    setOpen(true);
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 170);
  };

  useEffect(() => {
    return () => cancelScheduledClose();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelScheduledClose();
        setOpen(false);
      }
    };
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        cancelScheduledClose();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onOutsideClick, {passive: true});
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onOutsideClick);
    };
  }, [open]);

  const displayedProfiles =
    profiles.length > 0
      ? profiles
      : [
          {
            id: activeProfile?.id ?? 'primary',
            name: activeDisplayName || 'Kinoo',
            avatarUrl: activeAvatarUrl,
            isPrimary: true,
          },
        ];

  return (
    <div
      ref={containerRef}
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
      className="relative"
    >
      <button
        type="button"
        onClick={() => {
          cancelScheduledClose();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={activeDisplayName || copy.manageProfiles}
        className="group inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full p-0.5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
      >
        <ProfileAvatar
          avatarUrl={activeAvatarUrl}
          name={activeDisplayName}
          email={activeEmail}
          sizeClass={avatarSizeClass}
          roundedClass="rounded-full"
          className={`border-2 transition-[border-color,box-shadow] duration-200 ${
            open
              ? 'border-white shadow-[0_0_18px_rgba(255,255,255,0.28)]'
              : 'border-white/25 shadow-[0_6px_18px_rgba(0,0,0,0.5)] group-hover:border-white'
          }`}
        />
        <ChevronDown
          className={`hidden sm:block h-3.5 w-3.5 text-white/75 transition-transform duration-200 ${
            open ? 'rotate-180 text-white' : ''
          }`}
          strokeWidth={2.2}
        />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.18}}
              onClick={() => {
                cancelScheduledClose();
                setOpen(false);
              }}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm sm:hidden"
            />
            <div className="fixed inset-x-0 bottom-0 z-50 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:pt-3">
              <motion.div
                role="menu"
                initial={{opacity: 0, y: 24, scale: 0.99}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 18, scale: 0.99}}
                transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                className="max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl border-t border-white/[0.12] bg-[#121215]/[0.96] px-5 pt-3 pb-6 pb-safe sm:max-h-none sm:w-[min(94vw,520px)] sm:origin-top-right sm:overflow-hidden sm:rounded-2xl sm:border sm:border-white/[0.08] sm:bg-[#141416]/[0.86] sm:p-7 backdrop-blur-[40px] backdrop-saturate-150 shadow-[0_-18px_50px_rgba(0,0,0,0.85)] sm:shadow-[0_24px_64px_rgba(0,0,0,0.78)]"
              >
                <div
                  aria-hidden="true"
                  className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/25 sm:hidden"
                />
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-[0.88fr_1.12fr] sm:gap-0 sm:divide-x sm:divide-white/[0.14]">
                  {/* Left Column: Account Navigation & Language */}
                  <div className="flex flex-col justify-between sm:pr-6">
                    <div>
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
                        {copy.accountHeading}
                      </p>

                      <div className="mt-2.5 sm:mt-3.5 space-y-1">
                      {onOpenMyList && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpen(false);
                            onOpenMyList();
                          }}
                          className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                        >
                          {copy.myListLink}
                        </button>
                      )}

                      {onViewLanding && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpen(false);
                            onViewLanding();
                          }}
                          className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                        >
                          {copy.viewLanding}
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpen(false);
                          onOpenAccount({view: 'edit'});
                        }}
                        className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {copy.accountSettingsLink}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpen(false);
                          onSignOut();
                        }}
                        className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-[#ff7a80] whitespace-nowrap cursor-pointer"
                      >
                        {copy.signOut}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-6 flex items-center gap-2 sm:gap-1 px-2">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const selected = opt.code === language;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => onChangeLanguage(opt.code)}
                          className={`min-h-[40px] sm:min-h-0 rounded-lg sm:rounded-md px-3.5 py-2 sm:px-2.5 sm:py-1 text-xs sm:text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            selected
                              ? 'bg-white/[0.16] text-white'
                              : 'text-white/60 hover:bg-white/[0.08] hover:text-white'
                          }`}
                        >
                          {opt.code.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Instant Profile Switcher & Actions */}
                <div className="border-t border-white/[0.12] pt-5 sm:border-t-0 sm:pl-6 sm:pt-0">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
                    {copy.profilesHeading}
                  </p>

                  <div className="mt-3 sm:mt-3.5 space-y-1">
                    {displayedProfiles.map((profile) => {
                      const isCurrent =
                        activeProfile?.id === profile.id ||
                        (!activeProfile && profile.id === 'primary');
                      return (
                        <button
                          key={profile.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            if (profiles.length > 0) {
                              selectProfile(profile.id);
                            }
                            setOpen(false);
                          }}
                          className="group flex min-h-[44px] sm:min-h-0 w-full items-center gap-3 rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left transition-colors duration-150 hover:bg-white/[0.08] cursor-pointer"
                        >
                          <ProfileAvatar
                            avatarUrl={profile.avatarUrl}
                            name={profile.name}
                            email={activeEmail}
                            sizeClass="h-8 w-8"
                            roundedClass="rounded-full"
                            className={
                              isCurrent
                                ? 'ring-2 ring-white/85 shrink-0'
                                : 'border border-white/15 shrink-0'
                            }
                          />
                          <span
                            className={`min-w-0 flex-1 truncate text-[15px] sm:text-[14px] font-semibold transition-colors ${
                              isCurrent
                                ? 'text-white'
                                : 'text-white/85 group-hover:text-white'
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
                        role="menuitem"
                        onClick={() => {
                          setOpen(false);
                          onOpenAccount({view: 'add'});
                        }}
                        className="group flex min-h-[44px] sm:min-h-0 w-full items-center gap-3 rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.14] text-white transition-colors group-hover:bg-white/25">
                          <Plus className="h-4 w-4" strokeWidth={2.2} />
                        </span>
                        <span className="text-[15px] sm:text-[14px] font-semibold whitespace-nowrap">
                          {copy.addNewProfileLink}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-2 sm:mt-2.5 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onOpenAccount({view: 'choose', managing: true});
                      }}
                      className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      {copy.editProfilesLink}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onOpenAccount({view: 'icons'});
                      }}
                      className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      {copy.changeIconLink}
                    </button>
                  </div>
                </div>
              </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
