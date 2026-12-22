import {Download, Share, Smartphone, WifiOff, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useState} from 'react';
import type {Language} from '../i18n';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

const PWA_COPY: Record<
  Language,
  {
    sectionLabel: string;
    sectionHint: string;
    installButton: string;
    installIOSButton: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
    offlineLabel: string;
  }
> = {
  pt: {
    sectionLabel: 'App no celular',
    sectionHint: 'Instale o Kalifix na tela inicial para abrir em tela cheia como um app.',
    installButton: 'Instalar app',
    installIOSButton: 'Instalar no iPhone',
    iosTitle: 'Instalar o Kalifix no iPhone / iPad',
    iosStep1: 'Toque no botão Compartilhar na barra do Safari.',
    iosStep2: 'Role para baixo e toque em Adicionar à Tela de Início.',
    close: 'Fechar',
    offlineLabel: 'Sem conexão — usando dados em cache.',
  },
  en: {
    sectionLabel: 'Mobile app',
    sectionHint: 'Install Kalifix on your home screen to launch it full screen like an app.',
    installButton: 'Install app',
    installIOSButton: 'Install on iPhone',
    iosTitle: 'Install Kalifix on iPhone / iPad',
    iosStep1: 'Tap the Share button in Safari toolbar.',
    iosStep2: 'Scroll down and tap Add to Home Screen.',
    close: 'Close',
    offlineLabel: 'Offline — showing cached data.',
  },
  es: {
    sectionLabel: 'App móvil',
    sectionHint: 'Instala Kalifix en tu pantalla de inicio para abrirla en pantalla completa.',
    installButton: 'Instalar app',
    installIOSButton: 'Instalar en iPhone',
    iosTitle: 'Instalar Kalifix en iPhone / iPad',
    iosStep1: 'Toca el botón Compartir en la barra de Safari.',
    iosStep2: 'Desliza hacia abajo y toca Añadir a pantalla de inicio.',
    close: 'Cerrar',
    offlineLabel: 'Sin conexión — mostrando datos en caché.',
  },
};

export function PWAInstallButton({
  language = 'pt',
  variant = 'compact',
}: {
  language?: Language;
  variant?: 'compact' | 'settings';
}) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const copy = PWA_COPY[language] ?? PWA_COPY.pt;

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'settings' ? (
        <div className="border-t border-[#333333] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-medium text-[#d4d4d4]">
                <Smartphone className="h-4 w-4 text-[#a3a3a3]" />
                <span>{copy.sectionLabel}</span>
              </span>
              <p className="mt-1 text-[11px] text-[#808080]">{copy.sectionHint}</p>
            </div>
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-[2px] border border-[#808080] bg-transparent px-4 text-xs font-semibold uppercase tracking-[0.06em] text-[#b3b3b3] transition-colors hover:border-white hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isInstallable ? copy.installButton : copy.installIOSButton}</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="liquid-glass-nav inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs sm:text-[13px] font-medium text-white/95 transition-[transform,border-color,color] duration-200 hover:scale-[1.03] hover:border-white/45 hover:text-white active:scale-[0.97] cursor-pointer whitespace-nowrap"
        >
          <Download className="h-4 w-4 text-white/85" />
          <span>{isInstallable ? copy.installButton : copy.installIOSButton}</span>
        </button>
      )}

      <AnimatePresence>
        {showIOSGuide && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="kinoo-ios-install-title"
              initial={{opacity: 0, scale: 0.96, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.96, y: 8}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#141416] p-6 text-white shadow-[0_24px_64px_rgba(0,0,0,0.88)]"
            >
              <div className="flex items-start justify-between gap-3">
                <h3
                  id="kinoo-ios-install-title"
                  className="font-display text-lg font-bold tracking-tight text-white"
                >
                  {copy.iosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={copy.close}
                  className="liquid-glass-nav flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm text-white/80">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
                    1
                  </span>
                  <span className="leading-relaxed">
                    {copy.iosStep1} <Share className="inline h-4 w-4 align-text-bottom text-white" />
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
                    2
                  </span>
                  <span className="leading-relaxed">{copy.iosStep2}</span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="liquid-glass-btn-primary mt-6 h-11 w-full rounded-full text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                {copy.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function OfflineIndicator({language = 'pt'}: {language?: Language}) {
  const isOnline = useOnlineStatus();
  const copy = PWA_COPY[language] ?? PWA_COPY.pt;

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{opacity: 0, y: 16}}
          animate={{opacity: 1, y: 0}}
          exit={{opacity: 0, y: 12}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          className="fixed bottom-4 left-4 z-[100] flex items-center gap-2 rounded-full border border-white/15 bg-[#141416]/95 px-4 py-2 text-xs font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.75)] backdrop-blur-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#ff6b71]" />
          <span>{copy.offlineLabel}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
