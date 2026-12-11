import {Check, Eye, EyeOff, Loader2, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {FormEvent, useEffect, useRef, useState} from 'react';
import type {Translations} from '../i18n';
import {CARD_RESIZE_VARIANTS, CardResizeShell} from './CardResizeShell';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToSubscribe: () => void;
  copy: Translations['login'];
}

export function LoginModal({open, onClose, onSwitchToSubscribe, copy}: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitTimerRef = useRef<number | null>(null);

  const clearSubmitTimer = () => {
    if (submitTimerRef.current !== null) {
      window.clearTimeout(submitTimerRef.current);
      submitTimerRef.current = null;
    }
  };

  useEffect(() => clearSubmitTimer, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSubmitTimer();
        setIsSubmitting(false);
        onClose();
        window.setTimeout(() => {
          setSubmitted(false);
          setError('');
        }, 280);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(copy.emailError);
      return;
    }
    if (password.trim().length < 4) {
      setError(copy.passwordError);
      return;
    }
    setError('');
    clearSubmitTimer();
    setIsSubmitting(true);
    submitTimerRef.current = window.setTimeout(() => {
      submitTimerRef.current = null;
      setIsSubmitting(false);
      setSubmitted(true);
    }, 320);
  };

  const resetAndClose = () => {
    clearSubmitTimer();
    setIsSubmitting(false);
    onClose();
    window.setTimeout(() => {
      setSubmitted(false);
      setError('');
    }, 280);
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
          transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) resetAndClose();
          }}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 20, filter: 'blur(8px)'}}
            animate={{opacity: 1, scale: 1, y: 0, filter: 'blur(0px)'}}
            exit={{opacity: 0, scale: 0.95, y: 12, filter: 'blur(6px)'}}
            transition={{type: 'spring', stiffness: 300, damping: 26, mass: 0.85}}
            className="relative w-full max-w-md rounded-3xl border border-[#7c1216]/70 bg-[#080202]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(229,9,20,0.2)]"
          >
            <button
              type="button"
              onClick={resetAndClose}
              aria-label={copy.closeAria}
              className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition-all duration-200 hover:border-white/25 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <CardResizeShell>
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="logged-in"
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
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.successTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/70">
                      {copy.successBodyPrefix} <span className="text-white font-medium">{email}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="mt-6 rounded-full bg-[#E50914] px-8 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#f6121d] active:scale-[0.98] cursor-pointer"
                    >
                      {copy.backHome}
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="login-form"
                    variants={CARD_RESIZE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <h2 id="login-title" className="font-display text-2xl font-bold text-white">
                      {copy.title}
                    </h2>
                    <p className="mt-1 text-sm text-white/65">{copy.subtitle}</p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-3.5" noValidate>
                      <div>
                        <label htmlFor="login-email" className="sr-only">
                          {copy.emailPlaceholder}
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.emailPlaceholder}
                          className="w-full rounded-xl border border-white/15 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#E50914] focus:outline-none"
                        />
                      </div>

                      <div className="relative">
                        <label htmlFor="login-password" className="sr-only">
                          {copy.passwordPlaceholder}
                        </label>
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={copy.passwordPlaceholder}
                          className="w-full rounded-xl border border-white/15 bg-black/60 py-3 pl-4 pr-11 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#E50914] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <AnimatePresence>
                        {error && (
                          <motion.p
                            initial={{opacity: 0, y: -4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.18}}
                            className="text-xs text-[#ff5259]"
                          >
                            {error}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      <label className="flex items-center gap-2.5 pt-1 text-xs text-white/70 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-white/25 bg-black/60 accent-[#E50914] cursor-pointer"
                        />
                        <span>{copy.rememberMe}</span>
                      </label>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E50914] py-3.5 text-sm font-semibold tracking-wide text-white transition-all duration-200 hover:bg-[#f6121d] active:scale-[0.985] cursor-pointer disabled:opacity-85 disabled:cursor-wait"
                      >
                        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{copy.submit}</span>
                      </button>
                    </form>

                    <p className="mt-5 text-center text-xs text-white/60">
                      {copy.newPrefix}{' '}
                      <button
                        type="button"
                        onClick={() => {
                          resetAndClose();
                          window.setTimeout(() => onSwitchToSubscribe(), 200);
                        }}
                        className="font-semibold text-white hover:text-[#ff4048] transition-colors cursor-pointer"
                      >
                        {copy.newAction}
                      </button>
                    </p>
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
