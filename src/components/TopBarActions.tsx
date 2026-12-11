import {Bell, Search, User, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';

type ActivePanel = 'search' | 'notifications' | 'profile' | null;

const FEATURED_CATALOG = [
  {title: 'Round 6', genre: 'Suspense · Série'},
  {title: 'Stranger Things', genre: 'Ficção Científica · Série'},
  {title: 'Wandinha', genre: 'Mistério · Série'},
  {title: 'O Problema dos 3 Corpos', genre: 'Ficção · Série'},
  {title: 'Resgate 2', genre: 'Ação · Filme'},
  {title: 'Cidade Invisível', genre: 'Fantasia · Série'},
];

const NOTIFICATIONS = [
  {title: 'Novos episódios disponíveis', detail: 'Confira os lançamentos da semana no catálogo.'},
  {title: 'Prévia exclusiva', detail: 'Assista ao novo trailer em 4K HDR.'},
];

const POPOVER_TRANSITION = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 28,
  mass: 0.8,
};

export function TopBarActions({onOpenSubscribe}: {onOpenSubscribe: () => void}) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [query, setQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<'Principal' | 'Kids'>('Principal');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePanel(null);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (activePanel === 'search') {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 90);
      return () => window.clearTimeout(id);
    }
  }, [activePanel]);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const filteredCatalog = FEATURED_CATALOG.filter((item) =>
    item.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div ref={containerRef} className="relative z-30">
      {/* Sleek glass capsule matching the screenshot */}
      <div className="flex items-center gap-1 rounded-full border border-[#7c1216]/75 bg-black/55 px-2.5 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={() => togglePanel('search')}
          aria-label="Buscar títulos"
          aria-expanded={activePanel === 'search'}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
            activePanel === 'search'
              ? 'bg-[#E50914]/25 text-white shadow-[0_0_16px_rgba(229,9,20,0.3)]'
              : 'text-white/90 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => togglePanel('notifications')}
          aria-label="Notificações"
          aria-expanded={activePanel === 'notifications'}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
            activePanel === 'notifications'
              ? 'bg-[#E50914]/25 text-white shadow-[0_0_16px_rgba(229,9,20,0.3)]'
              : 'text-white/90 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => togglePanel('profile')}
          aria-label="Perfil e conta"
          aria-expanded={activePanel === 'profile'}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] cursor-pointer ${
            activePanel === 'profile'
              ? 'bg-[#E50914]/25 text-white shadow-[0_0_16px_rgba(229,9,20,0.3)]'
              : 'text-white/90 hover:bg-white/10 hover:text-white'
          }`}
        >
          <User className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
      </div>

      {/* Animated Popover panels */}
      <AnimatePresence mode="wait">
        {activePanel === 'search' && (
          <motion.div
            key="search"
            role="dialog"
            aria-label="Pesquisar catálogo"
            initial={{opacity: 0, y: -10, scale: 0.94, filter: 'blur(6px)'}}
            animate={{opacity: 1, y: 0, scale: 1, filter: 'blur(0px)'}}
            exit={{opacity: 0, y: -8, scale: 0.96, filter: 'blur(4px)'}}
            transition={POPOVER_TRANSITION}
            style={{transformOrigin: 'top right'}}
            className="absolute right-0 mt-3 w-72 sm:w-80 rounded-2xl border border-[#7c1216]/60 bg-black/90 p-4 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 transition-colors focus-within:border-[#E50914]/80">
              <Search className="h-4 w-4 shrink-0 text-white/60" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar filmes ou séries..."
                className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca"
                  className="text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-3 space-y-1 max-h-56 overflow-y-auto">
              {filteredCatalog.length > 0 ? (
                filteredCatalog.map((item, idx) => (
                  <motion.button
                    key={item.title}
                    type="button"
                    initial={{opacity: 0, x: -6}}
                    animate={{opacity: 1, x: 0}}
                    transition={{duration: 0.22, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1]}}
                    onClick={() => {
                      setActivePanel(null);
                      onOpenSubscribe();
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-white">{item.title}</span>
                    <span className="text-xs text-white/55">{item.genre}</span>
                  </motion.button>
                ))
              ) : (
                <p className="px-2 py-3 text-xs text-white/55">
                  Nenhum título encontrado para &ldquo;{query}&rdquo;.
                </p>
              )}
            </div>
          </motion.div>
        )}

        {activePanel === 'notifications' && (
          <motion.div
            key="notifications"
            role="dialog"
            aria-label="Notificações"
            initial={{opacity: 0, y: -10, scale: 0.94, filter: 'blur(6px)'}}
            animate={{opacity: 1, y: 0, scale: 1, filter: 'blur(0px)'}}
            exit={{opacity: 0, y: -8, scale: 0.96, filter: 'blur(4px)'}}
            transition={POPOVER_TRANSITION}
            style={{transformOrigin: 'top right'}}
            className="absolute right-0 mt-3 w-72 sm:w-80 rounded-2xl border border-[#7c1216]/60 bg-black/90 p-4 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.85)]"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/65">
                Novidades
              </span>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Fechar notificações"
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {NOTIFICATIONS.map((item, idx) => (
                <motion.button
                  key={item.title}
                  type="button"
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.25, delay: 0.04 + idx * 0.05, ease: [0.16, 1, 0.3, 1]}}
                  onClick={() => {
                    setActivePanel(null);
                    onOpenSubscribe();
                  }}
                  className="block w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition-colors hover:border-[#E50914]/50 hover:bg-white/[0.08] cursor-pointer"
                >
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-white/60">{item.detail}</p>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {activePanel === 'profile' && (
          <motion.div
            key="profile"
            role="dialog"
            aria-label="Gerenciar perfil"
            initial={{opacity: 0, y: -10, scale: 0.94, filter: 'blur(6px)'}}
            animate={{opacity: 1, y: 0, scale: 1, filter: 'blur(0px)'}}
            exit={{opacity: 0, y: -8, scale: 0.96, filter: 'blur(4px)'}}
            transition={POPOVER_TRANSITION}
            style={{transformOrigin: 'top right'}}
            className="absolute right-0 mt-3 w-64 rounded-2xl border border-[#7c1216]/60 bg-black/90 p-4 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.85)]"
          >
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-white/60">
              Perfis
            </p>
            <div className="space-y-1.5">
              {(['Principal', 'Kids'] as const).map((profile, idx) => (
                <motion.button
                  key={profile}
                  type="button"
                  initial={{opacity: 0, x: -6}}
                  animate={{opacity: 1, x: 0}}
                  transition={{duration: 0.22, delay: 0.03 + idx * 0.04, ease: [0.16, 1, 0.3, 1]}}
                  onClick={() => {
                    setSelectedProfile(profile);
                    setActivePanel(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer ${
                    selectedProfile === profile
                      ? 'bg-[#E50914]/20 text-white border border-[#E50914]/50'
                      : 'text-white/75 hover:bg-white/10 hover:text-white border border-transparent'
                  }`}
                >
                  <span>{profile}</span>
                  {selectedProfile === profile && (
                    <span className="text-xs text-[#ff4d55]">Ativo</span>
                  )}
                </motion.button>
              ))}
            </div>
            <div className="mt-3 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setActivePanel(null);
                  onOpenSubscribe();
                }}
                className="w-full rounded-xl bg-[#E50914] px-4 py-2 text-xs font-semibold tracking-wide text-white transition-all duration-200 hover:bg-[#f6121d] active:scale-[0.98] cursor-pointer"
              >
                Assinar agora
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
