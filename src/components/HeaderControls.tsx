import {Check, ChevronDown, Languages} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {LANGUAGE_OPTIONS, type Language, type Translations} from '../i18n';
import type {AccountModalLaunch} from './AccountModal';
import {CountryFlag} from './CountryFlag';
import {ProfileAvatar} from './ProfileAvatar';
import {ProfileHoverMenu} from './ProfileHoverMenu';

interface HeaderControlsProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onOpenLogin: () => void;
  languageAria: string;
  signInLabel: string;
  isAuthenticated?: boolean;
  accountLabel?: string;
  activeAvatarUrl?: string | null;
  activeDisplayName?: string;
  catalogLabel?: string;
  onOpenCatalog?: () => void;
  profileMenuCopy?: Translations['catalog']['profileMenu'];
  onOpenAccountLaunch?: (launch?: AccountModalLaunch) => void;
  onOpenMyList?: () => void;
  onSignOut?: () => void;
}

export function HeaderControls({
  language,
  onChangeLanguage,
  onOpenLogin,
  languageAria,
  signInLabel,
  isAuthenticated = false,
  accountLabel = 'Perfil',
  activeAvatarUrl = null,
  activeDisplayName = '',
  catalogLabel,
  onOpenCatalog,
  profileMenuCopy,
  onOpenAccountLaunch,
  onOpenMyList,
  onSignOut,
}: HeaderControlsProps) {
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleOutside, {passive: true});
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleOutside);
    };
  }, [langOpen]);

  const currentLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.label ?? 'Português';

  return (
    <div className="relative z-10 flex items-center gap-2 sm:gap-3 shrink-0">
      {/* Language selector */}
      <div ref={dropdownRef} className="relative z-40">
        <button
          type="button"
          onClick={() => setLangOpen((prev) => !prev)}
          aria-label={languageAria}
          aria-expanded={langOpen}
          aria-haspopup="listbox"
          className={`liquid-glass-nav inline-flex h-10 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-4 text-xs sm:text-[13px] font-medium text-white/95 transition-[transform,border-color,color] duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 whitespace-nowrap shrink-0 cursor-pointer ${
            langOpen ? 'border-white/40 text-white' : 'hover:border-white/35'
          }`}
        >
          <Languages className="h-3.5 w-3.5 shrink-0 text-white/85" strokeWidth={1.9} />
          <span className="sm:hidden">{language.toUpperCase()}</span>
          <span className="hidden sm:inline">{currentLabel}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-white/75 transition-transform duration-200 ${
              langOpen ? 'rotate-180' : ''
            }`}
            strokeWidth={2}
          />
        </button>

        <AnimatePresence>
          {langOpen && (
            <motion.div
              role="listbox"
              aria-label={languageAria}
              initial={{opacity: 0, y: -8, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -6, scale: 0.96}}
              transition={{type: 'spring', stiffness: 360, damping: 28, mass: 0.8}}
              style={{transformOrigin: 'top right'}}
              className="liquid-glass-panel absolute right-0 top-full mt-5 sm:mt-7 md:mt-8 w-48 overflow-hidden rounded-[20px] p-1.5 z-50 shadow-[0_22px_54px_rgba(0,0,0,0.88)]"
            >
              {LANGUAGE_OPTIONS.map((option, idx) => {
                const selected = option.code === language;
                return (
                  <motion.button
                    key={option.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    initial={{opacity: 0, x: -6}}
                    animate={{opacity: 1, x: 0}}
                    transition={{duration: 0.2, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1]}}
                    onClick={() => {
                      onChangeLanguage(option.code);
                      setLangOpen(false);
                    }}
                    className={`flex min-h-[42px] sm:min-h-0 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm sm:text-[13px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-white/[0.12] font-medium text-white'
                        : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <CountryFlag code={option.code} className="h-3.5 w-5" />
                      <span>{option.label}</span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-[#ff4d55]" strokeWidth={2.4} />}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {isAuthenticated && catalogLabel && onOpenCatalog && (
        <button
          type="button"
          onClick={onOpenCatalog}
          className="liquid-glass-btn-primary inline-flex h-10 sm:h-9 items-center justify-center rounded-full px-4 sm:px-5 text-xs sm:text-[13px] font-semibold tracking-wide text-white transition-[transform,box-shadow] duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{catalogLabel}</span>
        </button>
      )}

      {/* Hover/Click two-column Profile Menu when signed in */}
      {isAuthenticated ? (
        profileMenuCopy && onOpenAccountLaunch && onSignOut ? (
          <ProfileHoverMenu
            copy={profileMenuCopy}
            activeAvatarUrl={activeAvatarUrl}
            activeDisplayName={activeDisplayName}
            onOpenAccount={onOpenAccountLaunch}
            onOpenMyList={onOpenMyList}
            onSignOut={onSignOut}
            avatarSizeClass="h-9 w-9 sm:h-10 sm:w-10"
          />
        ) : (
          <button
            type="button"
            onClick={onOpenLogin}
            aria-label={activeDisplayName ? `${accountLabel}: ${activeDisplayName}` : accountLabel}
            title={activeDisplayName || accountLabel}
            className="group inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full p-0.5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer shrink-0"
          >
            <ProfileAvatar
              avatarUrl={activeAvatarUrl}
              name={activeDisplayName}
              sizeClass="h-9 w-9 sm:h-10 sm:w-10"
              roundedClass="rounded-full"
              className="border-2 border-white/25 shadow-[0_6px_18px_rgba(0,0,0,0.5)] transition-[border-color,box-shadow] duration-200 group-hover:border-white/70"
            />
            <ChevronDown
              className="hidden sm:block h-3.5 w-3.5 text-white/75 transition-[transform,color] duration-200 group-hover:translate-y-0.5 group-hover:text-white"
              strokeWidth={2.2}
            />
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={onOpenLogin}
          className="liquid-glass-btn-primary inline-flex h-10 sm:h-9 items-center justify-center rounded-full px-4 sm:px-5 text-xs sm:text-[13px] font-semibold tracking-wide text-white transition-[transform,box-shadow] duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{signInLabel}</span>
        </button>
      )}
    </div>
  );
}
