import {Tv} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useTVMode} from '../context/TVModeContext';
import type {Language} from '../i18n';

const TV_COPY: Record<
  Language,
  {
    sectionLabel: string;
    sectionHint: string;
    activeLabel: string;
    inactiveLabel: string;
    hintNav: string;
    hintOk: string;
    hintBack: string;
  }
> = {
  pt: {
    sectionLabel: 'Modo TV (controle remoto)',
    sectionHint: 'Ative a navegação por setas, OK e Voltar com foco destacado para TVs.',
    activeLabel: 'Ativado',
    inactiveLabel: 'Ativar',
    hintNav: 'Navegar',
    hintOk: 'Selecionar',
    hintBack: 'Voltar',
  },
  en: {
    sectionLabel: 'TV mode (remote control)',
    sectionHint: 'Enable arrow keys, OK and Back navigation with high-contrast TV focus.',
    activeLabel: 'Enabled',
    inactiveLabel: 'Enable',
    hintNav: 'Navigate',
    hintOk: 'Select',
    hintBack: 'Back',
  },
  es: {
    sectionLabel: 'Modo TV (control remoto)',
    sectionHint: 'Activa la navegación con flechas, OK y Atrás con foco destacado para TV.',
    activeLabel: 'Activado',
    inactiveLabel: 'Activar',
    hintNav: 'Navegar',
    hintOk: 'Seleccionar',
    hintBack: 'Atrás',
  },
};

export function TVModeSettingsRow({language = 'pt'}: {language?: Language}) {
  const {tvModeEnabled, toggleTVMode} = useTVMode();
  const copy = TV_COPY[language] ?? TV_COPY.pt;

  return (
    <div className="border-t border-white/15 pt-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="flex items-center gap-2 text-sm font-medium text-white/85">
            <Tv className="h-4 w-4 text-white/70" />
            <span>{copy.sectionLabel}</span>
          </span>
          <p className="mt-1 text-[11px] text-white/50">{copy.sectionHint}</p>
        </div>
        <button
          type="button"
          onClick={toggleTVMode}
          aria-pressed={tvModeEnabled}
          className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[4px] border px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tvModeEnabled
              ? 'border-white bg-white text-black hover:bg-white/90'
              : 'border-white/25 bg-white/10 text-white hover:border-white hover:bg-white/20'
          }`}
        >
          <Tv className="h-3.5 w-3.5" />
          <span>{tvModeEnabled ? copy.activeLabel : copy.inactiveLabel}</span>
        </button>
      </div>
    </div>
  );
}

export function TVRemoteHintBar({
  language = 'pt',
  hidden = false,
}: {
  language?: Language;
  hidden?: boolean;
}) {
  const {tvModeEnabled} = useTVMode();
  const copy = TV_COPY[language] ?? TV_COPY.pt;

  return (
    <AnimatePresence>
      {tvModeEnabled && !hidden && (
        <motion.div
          aria-hidden="true"
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          exit={{opacity: 0, y: 8}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          className="pointer-events-none fixed bottom-4 right-4 z-[90] hidden sm:flex items-center gap-3 rounded-full border border-white/15 bg-black/80 px-4 py-2 text-[11px] font-medium text-white/85 shadow-[0_10px_28px_rgba(0,0,0,0.75)] backdrop-blur-md"
        >
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">
              ↑↓←→
            </kbd>
            <span className="text-white/70">{copy.hintNav}</span>
          </span>
          <span className="text-white/25">·</span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">
              OK
            </kbd>
            <span className="text-white/70">{copy.hintOk}</span>
          </span>
          <span className="text-white/25">·</span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">
              ESC
            </kbd>
            <span className="text-white/70">{copy.hintBack}</span>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
