import {Check, ChevronDown, Languages, User} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {LANGUAGE_OPTIONS, type Language} from '../i18n';

interface HeaderControlsProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onOpenLogin: () => void;
  languageAria: string;
  signInLabel: string;
  isAuthenticated?: boolean;
  accountLabel?: string;
}

export function HeaderControls({
  language,
  onChangeLanguage,
  onOpenLogin,
  languageAria,
  signInLabel,
  isAuthenticated = false,
  accountLabel = 'Minha conta',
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
    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
      {/* Language selector pill adapted to Kinoo's obsidian-crimson aesthetic */}
      <div ref={dropdownRef} className="relative z-30">
        <button
          type="button"
          onClick={() => setLangOpen((prev) => !prev)}
          aria-label={languageAria}
          aria-expanded={langOpen}
          aria-haspopup="listbox"
          className={`inline-flex h-10 items-center gap-2 rounded-full border px-3.5 sm:px-4 text-[13px] font-medium text-white/95 backdrop-blur-md transition-[transform,border-color,background-color,box-shadow] duration-300 ease-out hover:scale-[1.04] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] whitespace-nowrap shrink-0 cursor-pointer ${
            langOpen
              ? 'border-[#E50914] bg-[#190305]/85 shadow-[0_0_24px_rgba(229,9,20,0.3)]'
              : 'border-[#7c1216]/80 bg-[#090102]/75 hover:border-[#E50914]/90 hover:bg-[#160204]/80 hover:shadow-[0_0_22px_rgba(229,9,20,0.22)]'
          }`}
        >
          <Languages className="h-4 w-4 shrink-0 text-white/85" strokeWidth={1.9} />
          <span>{currentLabel}</span>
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
              initial={{opacity: 0, y: -10, scale: 0.94}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -8, scale: 0.96}}
              transition={{type: 'spring', stiffness: 340, damping: 28, mass: 0.8}}
              style={{transformOrigin: 'top right'}}
              className="absolute right-0 mt-2.5 w-44 overflow-hidden rounded-2xl border border-[#7c1216]/70 bg-[#080102]/95 p-1.5 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.88)]"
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
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E50914]/20 font-medium text-white'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{option.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-[#ff3b43]" strokeWidth={2.4} />}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sign In or active account pill adapted to Kinoo's obsidian-crimson aesthetic */}
      <button
        type="button"
        onClick={onOpenLogin}
        className={
          isAuthenticated
            ? 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#E50914]/85 bg-[#190305]/85 px-4 sm:px-5 text-[13px] font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(229,9,20,0.3)] backdrop-blur-md transition-[transform,box-shadow,border-color,background-color] duration-300 ease-out hover:scale-[1.04] hover:border-[#ff474e] hover:bg-[#260408]/90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex h-10 items-center justify-center rounded-full border border-[#ff474e]/35 bg-gradient-to-b from-[#FF1F27] to-[#CC0710] px-5 sm:px-6 text-[13px] font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(229,9,20,0.34)] transition-[transform,box-shadow] duration-300 ease-out hover:scale-[1.06] hover:from-[#FF2C34] hover:to-[#E50914] hover:shadow-[0_0_34px_rgba(229,9,20,0.55)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {isAuthenticated && <User className="h-4 w-4 shrink-0 text-[#ff4048]" strokeWidth={2.2} />}
        <span>{isAuthenticated ? accountLabel : signInLabel}</span>
      </button>
    </div>
  );
}
