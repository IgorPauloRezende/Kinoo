import {Check, ChevronDown, Plus} from 'lucide-react';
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
        className="group inline-flex items-center gap-1.5 rounded-full p-0.5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
      >
        <ProfileAvatar
          avatarUrl={activeAvatarUrl}
          name={activeDisplayName}
          email={activeEmail}
          sizeClass={avatarSizeClass}
          roundedClass="rounded-full"
          className={`border-2 transition-[border-color,box-shadow] duration-200 ${
            open
              ? 'border-[#E50914] shadow-[0_0_20px_rgba(229,9,20,0.4)]'
              : 'border-white/25 shadow-[0_6px_18px_rgba(0,0,0,0.5)] group-hover:border-[#E50914]'
          }`}
        />
        <ChevronDown
          className={`h-3.5 w-3.5 text-white/75 transition-transform duration-200 ${
            open ? 'rotate-180 text-white' : ''
          }`}
          strokeWidth={2.2}
        />
      </button>

      <AnimatePresence>
        {open && (
          <div className="absolute right-0 top-full z-50 pt-2.5">
            <motion.div
              role="menu"
              initial={{opacity: 0, y: -6, scale: 0.97}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -4, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              className="w-[min(92vw,460px)] origin-top-right overflow-hidden rounded-2xl border border-[#7c1216]/75 bg-[#090203]/95 p-5 sm:p-6 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.92)]"
            >
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-white/12">
                {/* Left Column: Account Navigation & Language */}
                <div className="flex flex-col justify-between sm:pr-5">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-white/45">
                      {copy.accountHeading}
                    </p>

                    <div className="mt-3 space-y-1">
                      {onOpenMyList && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpen(false);
                            onOpenMyList();
                          }}
                          className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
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
                          className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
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
                        className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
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
                        className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-[#ff6b72] transition-colors duration-150 hover:bg-[#E50914]/15 hover:text-[#ff8f94] whitespace-nowrap cursor-pointer"
                      >
                        {copy.signOut}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-white/10 pt-3.5">
                    <div className="flex items-center gap-1">
                      {LANGUAGE_OPTIONS.map((opt) => {
                        const selected = opt.code === language;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            onClick={() => onChangeLanguage(opt.code)}
                            className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              selected
                                ? 'border border-[#E50914]/65 bg-[#E50914]/25 text-white'
                                : 'text-white/60 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {opt.code.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Instant Profile Switcher & Actions */}
                <div className="border-t border-white/10 pt-5 sm:border-t-0 sm:pl-5 sm:pt-0">
                  <p className="text-xs font-semibold tracking-wide text-white/45">
                    {copy.profilesHeading}
                  </p>

                  <div className="mt-3 space-y-1">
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
                          className={`group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors duration-150 cursor-pointer ${
                            isCurrent
                              ? 'bg-white/[0.08] text-white'
                              : 'text-white/85 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          <ProfileAvatar
                            avatarUrl={profile.avatarUrl}
                            name={profile.name}
                            email={activeEmail}
                            sizeClass="h-8 w-8"
                            roundedClass="rounded-full"
                            className={
                              isCurrent
                                ? 'ring-2 ring-[#E50914] shrink-0'
                                : 'border border-white/15 shrink-0'
                            }
                          />
                          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                            {profile.name}
                          </span>
                          {isCurrent && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#ff4d55]" strokeWidth={2.5} />
                          )}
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
                        className="group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-white/90 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition-colors group-hover:bg-[#E50914]">
                          <Plus className="h-4 w-4" strokeWidth={2.2} />
                        </span>
                        <span className="min-w-0 truncate text-[14px] font-semibold">
                          {copy.addNewProfileLink}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-1 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onOpenAccount({view: 'choose', managing: true});
                      }}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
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
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[14px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      {copy.changeIconLink}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
