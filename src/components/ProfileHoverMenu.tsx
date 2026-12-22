import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Home,
  LayoutGrid,
  LogOut,
  Pencil,
  Plus,
  Settings,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import type {Translations} from '../i18n';
import {useMobileScrollLock} from '../lib/mobileScrollLock';
import type {AccountModalLaunch} from './AccountModal';
import {MobileBottomSheet} from './MobileBottomSheet';
import {ProfileAvatar} from './ProfileAvatar';

interface ProfileHoverMenuProps {
  copy: Translations['catalog']['profileMenu'];
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  onOpenAccount: (launch?: AccountModalLaunch) => void;
  onOpenMyList?: () => void;
  onViewLanding?: () => void;
  onSignOut: () => void;
  avatarSizeClass?: string;
  dockMode?: boolean;
}

export function ProfileHoverMenu({
  copy,
  activeAvatarUrl,
  activeDisplayName,
  onOpenAccount,
  onOpenMyList,
  onViewLanding,
  onSignOut,
  avatarSizeClass = 'h-8 w-8',
  dockMode = false,
}: ProfileHoverMenuProps) {
  const {activeEmail, activeProfile, profiles, selectProfile} = useAuth();
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mobileSheetRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useMobileScrollLock(open);

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const supportsHover = () =>
    typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

  const openMenu = () => {
    if (!supportsHover()) return;
    cancelScheduledClose();
    setOpen(true);
  };

  const scheduleClose = () => {
    if (!supportsHover()) return;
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
      const target = e.target as Node;
      const inContainer = Boolean(containerRef.current?.contains(target));
      const inMobileSheet = Boolean(mobileSheetRef.current?.contains(target));
      if (!inContainer && !inMobileSheet) {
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
            name: activeDisplayName || 'Kalifix',
            avatarUrl: activeAvatarUrl,
            isPrimary: true,
          },
        ];

  const mobileSheetContent = (
    <div className="space-y-4">
      {/* Netflix-style Horizontal Profile Switcher */}
      <div>
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-white/55">
            {copy.profilesHeading}
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenAccount({view: 'choose', managing: true});
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition-colors hover:bg-white/[0.16] hover:text-white cursor-pointer"
          >
            <Pencil className="h-3 w-3" strokeWidth={2.2} />
            <span>{copy.editProfilesLink}</span>
          </button>
        </div>

        <div className="no-scrollbar flex items-start gap-3 overflow-x-auto px-1 pb-1">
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
                className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-95 cursor-pointer"
              >
                <ProfileAvatar
                  avatarUrl={profile.avatarUrl}
                  name={profile.name}
                  email={activeEmail}
                  sizeClass="h-14 w-14"
                  roundedClass="rounded-xl"
                  className={`transition-[box-shadow,border-color] duration-150 ${
                    isCurrent
                      ? 'ring-2 ring-white shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                      : 'border border-white/20 opacity-80 group-hover:opacity-100'
                  }`}
                />
                <span
                  className={`w-full truncate text-[11.5px] leading-tight ${
                    isCurrent ? 'font-bold text-white' : 'font-medium text-white/65'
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
              className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-95 cursor-pointer"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/[0.16] bg-white/[0.08] text-white/85 transition-colors group-hover:bg-white/[0.16] group-hover:text-white">
                <Plus className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span className="w-full truncate text-[11.5px] font-medium leading-tight text-white/65">
                {copy.addNewProfileLink.replace(/^Adicionar\s+(novo\s+)?/i, '')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Netflix-style Glass Action List */}
      <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.05]">
        {onOpenMyList && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenMyList();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 px-3.5 text-left text-[14.5px] font-medium text-white/90 transition-colors hover:bg-white/[0.08] active:bg-white/[0.12] cursor-pointer"
          >
            <Bookmark className="h-[18px] w-[18px] shrink-0 text-white/70" strokeWidth={1.9} />
            <span className="min-w-0 flex-1 truncate">{copy.myListLink}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
          </button>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpen(false);
            onOpenAccount({view: 'icons'});
          }}
          className="flex min-h-[48px] w-full items-center gap-3 px-3.5 text-left text-[14.5px] font-medium text-white/90 transition-colors hover:bg-white/[0.08] active:bg-white/[0.12] cursor-pointer"
        >
          <LayoutGrid className="h-[18px] w-[18px] shrink-0 text-white/70" strokeWidth={1.9} />
          <span className="min-w-0 flex-1 truncate">{copy.changeIconLink}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
        </button>

        {onViewLanding && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onViewLanding();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 px-3.5 text-left text-[14.5px] font-medium text-white/90 transition-colors hover:bg-white/[0.08] active:bg-white/[0.12] cursor-pointer"
          >
            <Home className="h-[18px] w-[18px] shrink-0 text-white/70" strokeWidth={1.9} />
            <span className="min-w-0 flex-1 truncate">{copy.viewLanding}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
          </button>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpen(false);
            onOpenAccount({view: 'edit'});
          }}
          className="flex min-h-[48px] w-full items-center gap-3 px-3.5 text-left text-[14.5px] font-medium text-white/90 transition-colors hover:bg-white/[0.08] active:bg-white/[0.12] cursor-pointer"
        >
          <Settings className="h-[18px] w-[18px] shrink-0 text-white/70" strokeWidth={1.9} />
          <span className="min-w-0 flex-1 truncate">{copy.accountSettingsLink}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
        </button>
      </div>

      {/* Sign Out Button */}
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpen(false);
          onSignOut();
        }}
        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.05] text-[14px] font-semibold text-white/85 transition-colors hover:bg-white/[0.12] hover:text-[#ff7a80] active:scale-[0.99] cursor-pointer"
      >
        <LogOut className="h-4 w-4" strokeWidth={2} />
        <span>{copy.signOut}</span>
      </button>
    </div>
  );

  const menuContent = (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-[0.88fr_1.12fr] sm:gap-0 sm:divide-x sm:divide-white/[0.14]">
      {/* Left Column: Account Navigation & Language */}
      <div className="flex flex-col justify-between sm:pr-6">
        <div>
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55">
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
                className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white whitespace-nowrap cursor-pointer"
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
                className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white whitespace-nowrap cursor-pointer"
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
              className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white whitespace-nowrap cursor-pointer"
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
              className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-[#ff7a80] whitespace-nowrap cursor-pointer"
            >
              {copy.signOut}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Instant Profile Switcher & Actions */}
      <div className="border-t border-white/[0.12] pt-5 sm:border-t-0 sm:pl-6 sm:pt-0">
        <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55">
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
                className="group flex min-h-[44px] sm:min-h-0 w-full items-center gap-3 rounded-xl px-2.5 py-2 sm:py-1.5 text-left transition-colors duration-150 hover:bg-white/[0.1] cursor-pointer"
              >
                <ProfileAvatar
                  avatarUrl={profile.avatarUrl}
                  name={profile.name}
                  email={activeEmail}
                  sizeClass="h-8 w-8"
                  roundedClass="rounded-lg"
                  className={
                    isCurrent
                      ? 'ring-2 ring-white/90 shrink-0'
                      : 'border border-white/15 shrink-0'
                  }
                />
                <span
                  className={`min-w-0 flex-1 truncate text-[15px] sm:text-[14px] font-semibold transition-colors ${
                    isCurrent ? 'text-white' : 'text-white/85 group-hover:text-white'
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
              className="group flex min-h-[44px] sm:min-h-0 w-full items-center gap-3 rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.14] text-white transition-colors group-hover:bg-white/25">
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
            className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white whitespace-nowrap cursor-pointer"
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
            className="flex min-h-[44px] sm:min-h-0 w-full items-center rounded-xl px-2.5 py-2 sm:py-1.5 text-left text-[15px] sm:text-[14px] font-semibold text-white/90 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white whitespace-nowrap cursor-pointer"
          >
            {copy.changeIconLink}
          </button>
        </div>
      </div>
    </div>
  );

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
        className={
          dockMode
            ? 'group relative z-10 flex min-h-[50px] w-full items-center justify-center rounded-full transition-transform duration-150 hover:scale-[1.04] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer'
            : `liquid-glass-nav group inline-flex h-11 md:h-10 items-center justify-center gap-1.5 rounded-full pl-1 pr-2.5 transition-[transform,border-color] duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer ${
                open ? 'border-white/45' : 'hover:border-white/35'
              }`
        }
      >
        <ProfileAvatar
          avatarUrl={activeAvatarUrl}
          name={activeDisplayName}
          email={activeEmail}
          sizeClass={dockMode ? avatarSizeClass : 'h-8 w-8 md:h-[30px] md:w-[30px]'}
          roundedClass={dockMode ? 'rounded-[9px]' : 'rounded-full'}
          className={`border transition-[border-color,box-shadow] duration-200 ${
            open
              ? 'border-white/85 ring-1 ring-white/50 shadow-[0_0_12px_rgba(255,255,255,0.22)]'
              : dockMode
                ? 'border-white/35 shadow-[0_4px_14px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] group-hover:border-white/85'
                : 'border-white/30 shadow-[0_2px_10px_rgba(0,0,0,0.4)] group-hover:border-white/70'
          }`}
        />
        {!dockMode && (
          <ChevronDown
            className={`hidden sm:block h-3.5 w-3.5 text-white/85 transition-transform duration-200 ${
              open ? 'rotate-180 text-white' : 'group-hover:text-white'
            }`}
            strokeWidth={2.2}
          />
        )}
      </button>

      {/* Desktop Popover (>= sm) */}
      {!dockMode && (
        <AnimatePresence>
          {open && (
            <div className="hidden sm:block sm:absolute sm:right-0 sm:top-full sm:z-50 sm:pt-3">
              <motion.div
                role="menu"
                initial={{opacity: 0, y: 10, scale: 0.98}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 8, scale: 0.98}}
                transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                className="w-[min(94vw,520px)] max-h-[calc(100dvh-5.5rem)] overflow-y-auto origin-top-right rounded-2xl sm:rounded-[22px] border border-white/[0.12] bg-[linear-gradient(135deg,rgba(255,255,255,0.085)_0%,rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.025)_100%),linear-gradient(180deg,rgba(12,12,16,0.56)_0%,rgba(12,12,16,0.68)_100%)] p-6 backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
              >
                {menuContent}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      )}

      {/* Mobile Bottom Sheet (< sm) portaled above MobileBottomNav & draggable to dismiss */}
      <MobileBottomSheet
        open={open}
        onClose={() => {
          cancelScheduledClose();
          setOpen(false);
        }}
        role="menu"
        ariaLabel={activeDisplayName || copy.manageProfiles}
        sheetRef={mobileSheetRef}
      >
        {mobileSheetContent}
      </MobileBottomSheet>
    </div>
  );
}
