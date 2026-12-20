import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Film,
  Images,
  Maximize2,
  Minimize2,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useImperativeHandle, useMemo, useState, type Ref} from 'react';
import type {Language, TrendingItem} from '../i18n';
import {
  fetchTmdbPersonDetails,
  type TmdbCastProfile,
  type TmdbPersonFullDetailsPayload,
  type TmdbPersonRef,
} from '../lib/tmdbClient';
import {TmdbImage} from './TmdbImage';

export interface InSceneXRayDrawerHandle {
  /** Handles Back/Esc inside the drawer: returns true if consumed (lightbox -> detail -> close). */
  handleBack: () => boolean;
}

interface InSceneXRayDrawerProps {
  open: boolean;
  language: Language;
  castProfiles: TmdbCastProfile[];
  crewProfiles: Array<TmdbPersonRef & {roleLabel?: string}>;
  onClose: () => void;
  onSelectTitle?: (item: TrendingItem) => void;
  onOpenPersonSearch?: (person: TmdbPersonRef) => void;
  handleRef?: Ref<InSceneXRayDrawerHandle>;
}

type ListTab = 'scene' | 'crew';
type DetailTab = 'bio' | 'knownFor' | 'photos';

interface DrawerCopy {
  panelTitle: string;
  tabScene: string;
  tabCrew: string;
  rolePrefix: string;
  born: string;
  died: string;
  knownFor: string;
  department: string;
  viewMore: string;
  tabBio: string;
  tabKnownFor: string;
  tabPhotos: string;
  loading: string;
  noData: string;
  noBio: string;
  noKnownFor: string;
  noPhotos: string;
  fullFilmographySearch: string;
  movie: string;
  series: string;
  documentary: string;
  director: string;
  producer: string;
  expandAria: string;
  collapseAria: string;
  backAria: string;
  closeAria: string;
  prevPhotoAria: string;
  nextPhotoAria: string;
  closeLightboxAria: string;
}

const COPY: Record<Language, DrawerCopy> = {
  pt: {
    panelTitle: 'Em cena',
    tabScene: 'Em cena',
    tabCrew: 'Equipe',
    rolePrefix: 'Papel',
    born: 'Nascido(a) em',
    died: 'Falecido(a) em',
    knownFor: 'Conhecido(a) por',
    department: 'Área',
    viewMore: 'Veja a biografia, fotos e muito mais',
    tabBio: 'Biografia',
    tabKnownFor: 'Conhecido(a) por',
    tabPhotos: 'Fotos',
    loading: 'Carregando informações...',
    noData: 'Informações detalhadas indisponíveis no momento.',
    noBio: 'Biografia ainda não disponível no TMDB para esta pessoa.',
    noKnownFor: 'Nenhum título relacionado encontrado.',
    noPhotos: 'Nenhuma foto disponível no momento.',
    fullFilmographySearch: 'Ver filmografia completa na busca',
    movie: 'Filme',
    series: 'Série',
    documentary: 'Documentário',
    director: 'Direção',
    producer: 'Produção',
    expandAria: 'Expandir painel',
    collapseAria: 'Reduzir painel',
    backAria: 'Voltar',
    closeAria: 'Fechar painel',
    prevPhotoAria: 'Foto anterior',
    nextPhotoAria: 'Próxima foto',
    closeLightboxAria: 'Fechar foto',
  },
  en: {
    panelTitle: 'In scene',
    tabScene: 'In scene',
    tabCrew: 'Crew',
    rolePrefix: 'Role',
    born: 'Born',
    died: 'Died',
    knownFor: 'Known for',
    department: 'Department',
    viewMore: 'View biography, photos & more',
    tabBio: 'Biography',
    tabKnownFor: 'Known for',
    tabPhotos: 'Photos',
    loading: 'Loading details...',
    noData: 'Detailed information is unavailable right now.',
    noBio: 'Biography is not yet available on TMDB for this person.',
    noKnownFor: 'No related titles found.',
    noPhotos: 'No photos available right now.',
    fullFilmographySearch: 'View full filmography in search',
    movie: 'Movie',
    series: 'Series',
    documentary: 'Documentary',
    director: 'Direction',
    producer: 'Production',
    expandAria: 'Expand panel',
    collapseAria: 'Collapse panel',
    backAria: 'Back',
    closeAria: 'Close panel',
    prevPhotoAria: 'Previous photo',
    nextPhotoAria: 'Next photo',
    closeLightboxAria: 'Close photo',
  },
  es: {
    panelTitle: 'En escena',
    tabScene: 'En escena',
    tabCrew: 'Equipo',
    rolePrefix: 'Papel',
    born: 'Nacido(a) el',
    died: 'Fallecido(a) el',
    knownFor: 'Conocido(a) por',
    department: 'Área',
    viewMore: 'Ver biografía, fotos y más',
    tabBio: 'Biografía',
    tabKnownFor: 'Conocido(a) por',
    tabPhotos: 'Fotos',
    loading: 'Cargando información...',
    noData: 'Información detallada no disponible en este momento.',
    noBio: 'La biografía aún no está disponible en TMDB para esta persona.',
    noKnownFor: 'No se encontraron títulos relacionados.',
    noPhotos: 'No hay fotos disponibles en este momento.',
    fullFilmographySearch: 'Ver filmografía completa en la búsqueda',
    movie: 'Película',
    series: 'Serie',
    documentary: 'Documental',
    director: 'Dirección',
    producer: 'Producción',
    expandAria: 'Expandir panel',
    collapseAria: 'Contraer panel',
    backAria: 'Volver',
    closeAria: 'Cerrar panel',
    prevPhotoAria: 'Foto anterior',
    nextPhotoAria: 'Siguiente foto',
    closeLightboxAria: 'Cerrar foto',
  },
};

function personKey(person: {id?: number; name: string}): string {
  return person.id ? `id:${person.id}` : `name:${person.name.trim().toLowerCase()}`;
}

function formatIsoDate(isoDate: string | undefined, language: Language): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return isoDate;
  const locale = language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function localizeDepartment(dept: string | undefined, language: Language): string {
  if (!dept) return '';
  const normalized = dept.trim().toLowerCase();
  if (language === 'pt') {
    if (normalized === 'acting') return 'Atuação';
    if (normalized === 'directing') return 'Direção';
    if (normalized === 'production') return 'Produção';
    if (normalized === 'writing') return 'Roteiro';
    if (normalized === 'sound') return 'Som e Trilha';
    if (normalized === 'camera') return 'Fotografia';
    if (normalized === 'editing') return 'Montagem';
    if (normalized === 'art') return 'Arte';
    if (normalized === 'visual effects') return 'Efeitos Visuais';
  } else if (language === 'es') {
    if (normalized === 'acting') return 'Actuación';
    if (normalized === 'directing') return 'Dirección';
    if (normalized === 'production') return 'Producción';
    if (normalized === 'writing') return 'Guion';
    if (normalized === 'sound') return 'Sonido';
    if (normalized === 'camera') return 'Fotografía';
    if (normalized === 'editing') return 'Montaje';
  }
  return dept;
}

function getTitleTypeLabel(item: TrendingItem, copy: DrawerCopy): string {
  const isDoc = Array.isArray(item.genreIds) && item.genreIds.includes(99);
  if (isDoc) return copy.documentary;
  return item.mediaType === 'tv' ? copy.series : copy.movie;
}

function PersonAvatar({
  src,
  name,
  sizeClass = 'h-14 w-14',
}: {
  src?: string;
  name: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] text-white/70`}
      >
        <User className="h-1/2 w-1/2" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-full border border-white/10 bg-white/10 object-cover object-top`}
    />
  );
}

export function InSceneXRayDrawer({
  open,
  language,
  castProfiles,
  crewProfiles,
  onClose,
  onSelectTitle,
  onOpenPersonSearch,
  handleRef,
}: InSceneXRayDrawerProps) {
  const copy = COPY[language] ?? COPY.pt;

  const [listTab, setListTab] = useState<ListTab>('scene');
  const [isExpandedWidth, setIsExpandedWidth] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [detailsMap, setDetailsMap] = useState<Record<string, TmdbPersonFullDetailsPayload | null>>({});
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});

  // Person full detail view state
  const [activePerson, setActivePerson] = useState<(TmdbPersonRef & {character?: string; roleLabel?: string; profileUrl?: string}) | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('bio');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasCrew = crewProfiles.length > 0;

  // Reset transient state when drawer closes or media cast changes
  useEffect(() => {
    if (!open) {
      setLightboxIndex(null);
      return;
    }
    const first = castProfiles[0];
    if (first) {
      const k = personKey(first);
      setExpandedKeys((prev) => (Object.keys(prev).length > 0 ? prev : {[k]: true}));
    }
  }, [open, castProfiles]);

  // Reset when title changes completely (new lead cast list)
  const castSignature = useMemo(
    () => castProfiles.slice(0, 5).map((p) => personKey(p)).join('|'),
    [castProfiles],
  );
  useEffect(() => {
    setActivePerson(null);
    setDetailTab('bio');
    setLightboxIndex(null);
    setListTab('scene');
    const first = castProfiles[0];
    setExpandedKeys(first ? {[personKey(first)]: true} : {});
  }, [castSignature]);

  const loadPersonDetails = useCallback(
    async (person: TmdbPersonRef) => {
      const k = personKey(person);
      if (detailsMap[k] !== undefined || loadingKeys[k]) return;
      setLoadingKeys((prev) => ({...prev, [k]: true}));
      try {
        const result = await fetchTmdbPersonDetails(person, language);
        setDetailsMap((prev) => ({...prev, [k]: result}));
      } catch {
        setDetailsMap((prev) => ({...prev, [k]: null}));
      } finally {
        setLoadingKeys((prev) => {
          const next = {...prev};
          delete next[k];
          return next;
        });
      }
    },
    [detailsMap, loadingKeys, language],
  );

  // Clear cached details when switching app language so bios/titles reload in the new language
  useEffect(() => {
    setDetailsMap({});
    setLoadingKeys({});
  }, [language]);

  // Lazily load details for any currently expanded card when drawer opens
  useEffect(() => {
    if (!open) return;
    const pool = listTab === 'scene' ? castProfiles : crewProfiles;
    for (const person of pool) {
      const k = personKey(person);
      if (expandedKeys[k] && detailsMap[k] === undefined && !loadingKeys[k]) {
        void loadPersonDetails(person);
      }
    }
  }, [open, listTab, castProfiles, crewProfiles, expandedKeys, detailsMap, loadingKeys, loadPersonDetails]);

  // Also ensure active detail person is fetched
  useEffect(() => {
    if (!open || !activePerson) return;
    const k = personKey(activePerson);
    if (detailsMap[k] === undefined && !loadingKeys[k]) {
      void loadPersonDetails(activePerson);
    }
  }, [open, activePerson, detailsMap, loadingKeys, loadPersonDetails]);

  useImperativeHandle(
    handleRef,
    () => ({
      handleBack: () => {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
          return true;
        }
        if (activePerson) {
          setActivePerson(null);
          setDetailTab('bio');
          return true;
        }
        return false;
      },
    }),
    [lightboxIndex, activePerson],
  );

  const toggleCard = (person: TmdbPersonRef) => {
    const k = personKey(person);
    setExpandedKeys((prev) => {
      const nextOpen = !prev[k];
      if (nextOpen) {
        void loadPersonDetails(person);
      }
      return {...prev, [k]: nextOpen};
    });
  };

  const openPersonDetail = (
    person: TmdbPersonRef & {character?: string; roleLabel?: string; profileUrl?: string},
  ) => {
    setActivePerson(person);
    setDetailTab('bio');
    setLightboxIndex(null);
    void loadPersonDetails(person);
  };

  const activeDetails = activePerson ? detailsMap[personKey(activePerson)] : undefined;
  const activeLoading = activePerson ? Boolean(loadingKeys[personKey(activePerson)]) : false;
  const activeImages = activeDetails?.images ?? [];
  const currentLightboxImage =
    lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < activeImages.length
      ? activeImages[lightboxIndex]
      : null;

  const listItems = listTab === 'scene' ? castProfiles : crewProfiles;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.aside
            role="region"
            aria-label={activePerson ? activePerson.name : copy.panelTitle}
            initial={{x: -24, opacity: 0}}
            animate={{x: 0, opacity: 1}}
            exit={{x: -24, opacity: 0}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 bg-[#0c0c10]/[0.94] text-white backdrop-blur-[40px] backdrop-saturate-150 shadow-[0_24px_80px_rgba(0,0,0,0.92)] transition-[width] duration-200 ${
              isExpandedWidth
                ? 'w-full sm:w-[680px] lg:w-[760px]'
                : 'w-full sm:w-[400px]'
            }`}
          >
            {/* Header */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4 pt-[env(safe-area-inset-top,0px)]">
              <div className="flex min-w-0 items-center gap-2.5">
                {activePerson && (
                  <button
                    type="button"
                    onClick={() => {
                      setActivePerson(null);
                      setDetailTab('bio');
                      setLightboxIndex(null);
                    }}
                    aria-label={copy.backAria}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                <h2 className="font-display truncate text-base font-bold tracking-tight text-white">
                  {activePerson ? activePerson.name : copy.panelTitle}
                </h2>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExpandedWidth((prev) => !prev)}
                  aria-label={isExpandedWidth ? copy.collapseAria : copy.expandAria}
                  title={isExpandedWidth ? copy.collapseAria : copy.expandAria}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  {isExpandedWidth ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <span aria-hidden="true" className="hidden sm:block mx-1 h-4 w-px bg-white/15" />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={copy.closeAria}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Underline Tabs */}
            {!activePerson ? (
              <div className="flex shrink-0 border-b border-white/10 px-4">
                <button
                  type="button"
                  onClick={() => setListTab('scene')}
                  className={`relative flex-1 py-3 text-center text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    listTab === 'scene'
                      ? 'text-white'
                      : 'text-white/55 hover:text-white/85'
                  }`}
                >
                  {copy.tabScene}
                  {listTab === 'scene' && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-white" />
                  )}
                </button>
                {hasCrew && (
                  <button
                    type="button"
                    onClick={() => setListTab('crew')}
                    className={`relative flex-1 py-3 text-center text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      listTab === 'crew'
                        ? 'text-white'
                        : 'text-white/55 hover:text-white/85'
                    }`}
                  >
                    {copy.tabCrew}
                    {listTab === 'crew' && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-white" />
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex shrink-0 border-b border-white/10 px-4">
                {(
                  [
                    {id: 'bio', label: copy.tabBio},
                    {id: 'knownFor', label: copy.tabKnownFor},
                    {id: 'photos', label: copy.tabPhotos},
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`relative flex-1 py-3 text-center text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      detailTab === tab.id
                        ? 'text-white'
                        : 'text-white/55 hover:text-white/85'
                    }`}
                  >
                    {tab.label}
                    {detailTab === tab.id && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-white" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]">
              {!activePerson ? (
                <div className="space-y-3">
                  {listItems.map((person, idx) => {
                    const k = personKey(person);
                    const isOpen = Boolean(expandedKeys[k]);
                    const detail = detailsMap[k];
                    const isLoading = Boolean(loadingKeys[k]);
                    const character = 'character' in person ? person.character : undefined;
                    const roleLabel = 'roleLabel' in person ? person.roleLabel : undefined;
                    const avatarUrl =
                      ('profileUrl' in person && person.profileUrl) ||
                      detail?.person?.profileUrl ||
                      undefined;
                    const birthFormatted = formatIsoDate(detail?.person?.birthday, language);
                    const deathFormatted = formatIsoDate(detail?.person?.deathday, language);
                    const place = detail?.person?.placeOfBirth;
                    const deptLabel = localizeDepartment(detail?.person?.department, language);
                    const topKnownFor = detail?.knownFor?.slice(0, 4) ?? [];

                    return (
                      <div
                        key={`${k}-${idx}`}
                        className="overflow-hidden rounded-xl border border-white/10 bg-[#141416]/[0.85] transition-colors hover:border-white/20"
                      >
                        <button
                          type="button"
                          onClick={() => toggleCard(person)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center gap-3.5 p-3.5 text-left cursor-pointer"
                        >
                          <PersonAvatar
                            src={avatarUrl}
                            name={person.name}
                            sizeClass={isOpen ? 'h-16 w-16' : 'h-12 w-12'}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm sm:text-[15px] font-bold text-white">
                              {person.name}
                            </p>
                            {character && (
                              <p className="mt-0.5 truncate text-xs text-white/60">
                                {copy.rolePrefix}:{' '}
                                <span className="font-semibold text-white/90">{character}</span>
                              </p>
                            )}
                            {!character && roleLabel && (
                              <p className="mt-0.5 truncate text-xs text-white/70">{roleLabel}</p>
                            )}
                          </div>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/60">
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{height: 0, opacity: 0}}
                              animate={{height: 'auto', opacity: 1}}
                              exit={{height: 0, opacity: 0}}
                              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                              className="overflow-hidden"
                            >
                              <div className="space-y-3 border-t border-white/10 px-3.5 pb-3.5 pt-3 text-xs">
                                {isLoading ? (
                                  <div className="space-y-2 py-1">
                                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/10" />
                                    <div className="h-3.5 w-1/2 animate-pulse rounded bg-white/10" />
                                    <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/10" />
                                  </div>
                                ) : detail && detail.person ? (
                                  <div className="space-y-2">
                                    {(birthFormatted || place) && (
                                      <div className="grid grid-cols-[108px_1fr] gap-2.5 rounded-lg bg-white/[0.04] px-2.5 py-2">
                                        <span className="font-medium text-white/55">
                                          {copy.born}
                                        </span>
                                        <span className="leading-snug text-white/95">
                                          {birthFormatted && (
                                            <span className="block">{birthFormatted}</span>
                                          )}
                                          {place && (
                                            <span className="block text-white/75">{place}</span>
                                          )}
                                        </span>
                                      </div>
                                    )}

                                    {deathFormatted && (
                                      <div className="grid grid-cols-[108px_1fr] gap-2.5 px-2.5 py-1">
                                        <span className="font-medium text-white/55">
                                          {copy.died}
                                        </span>
                                        <span className="text-white/90">{deathFormatted}</span>
                                      </div>
                                    )}

                                    {topKnownFor.length > 0 && (
                                      <div className="grid grid-cols-[108px_1fr] gap-2.5 px-2.5 py-1">
                                        <span className="font-medium text-white/55">
                                          {copy.knownFor}
                                        </span>
                                        <ul className="space-y-1 text-white/95">
                                          {topKnownFor.map((work) => (
                                            <li key={work.id} className="leading-snug">
                                              {work.title}
                                              {work.year ? ` (${work.year})` : ''}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}

                                    {deptLabel && (
                                      <div className="grid grid-cols-[108px_1fr] gap-2.5 rounded-lg bg-white/[0.04] px-2.5 py-2">
                                        <span className="font-medium text-white/55">
                                          {copy.department}
                                        </span>
                                        <span className="text-white/90">{deptLabel}</span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <p className="py-1 text-white/60">{copy.noData}</p>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    openPersonDetail({
                                      id: detail?.person?.id ?? person.id,
                                      name: detail?.person?.name ?? person.name,
                                      character,
                                      roleLabel,
                                      profileUrl: avatarUrl,
                                    })
                                  }
                                  className="mt-1 flex w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2.5 text-left text-xs font-semibold text-white transition-colors hover:border-white/25 hover:bg-white/[0.1] cursor-pointer"
                                >
                                  <Images className="h-4 w-4 shrink-0 text-white/80" />
                                  <span className="flex-1">{copy.viewMore}</span>
                                  <ChevronRight className="h-4 w-4 shrink-0 text-white/60" />
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Person Detail View (Biography / Known For / Photos) */
                <div className="space-y-5">
                  {activeLoading && !activeDetails ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-white/10" />
                        <div className="flex-1 space-y-2.5">
                          <div className="h-5 w-2/3 animate-pulse rounded bg-white/10" />
                          <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
                          <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/10" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
                        <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
                        <div className="h-3.5 w-5/6 animate-pulse rounded bg-white/10" />
                      </div>
                    </div>
                  ) : detailTab === 'bio' ? (
                    <div className="space-y-5">
                      <div className="flex items-start gap-4">
                        <PersonAvatar
                          src={activeDetails?.person?.profileUrl || activePerson.profileUrl}
                          name={activePerson.name}
                          sizeClass="h-24 w-24 sm:h-28 sm:w-28"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5 text-xs sm:text-[13px]">
                          <h3 className="font-display text-lg font-bold tracking-tight text-white">
                            {activeDetails?.person?.name ?? activePerson.name}
                          </h3>
                          {activePerson.character && (
                            <p className="text-white/70">
                              <span className="text-white/50">{copy.rolePrefix}:</span>{' '}
                              <span className="font-semibold text-white">{activePerson.character}</span>
                            </p>
                          )}
                          {(activeDetails?.person?.birthday || activeDetails?.person?.placeOfBirth) && (
                            <p className="leading-snug text-white/85">
                              <span className="font-semibold text-white">{copy.born}: </span>
                              {[
                                formatIsoDate(activeDetails?.person?.birthday, language),
                                activeDetails?.person?.placeOfBirth,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          )}
                          {activeDetails?.person?.deathday && (
                            <p className="leading-snug text-white/85">
                              <span className="font-semibold text-white">{copy.died}: </span>
                              {formatIsoDate(activeDetails.person.deathday, language)}
                            </p>
                          )}
                          {activeDetails?.person?.department && (
                            <p className="text-white/80">
                              <span className="font-semibold text-white">{copy.department}: </span>
                              {localizeDepartment(activeDetails.person.department, language)}
                            </p>
                          )}
                        </div>
                      </div>

                      {activeDetails?.person?.biography ? (
                        <div className="space-y-3 text-sm leading-relaxed text-white/90">
                          {activeDetails.person.biography
                            .split(/\n{2,}/)
                            .map((paragraph) => paragraph.trim())
                            .filter(Boolean)
                            .map((paragraph, i) => (
                              <p key={i}>{paragraph}</p>
                            ))}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-white/10 bg-[#141416]/80 p-4 text-sm text-white/65">
                          {copy.noBio}
                        </p>
                      )}

                      {onOpenPersonSearch && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPersonSearch({
                              id: activeDetails?.person?.id ?? activePerson.id,
                              name: activeDetails?.person?.name ?? activePerson.name,
                              profileUrl: activeDetails?.person?.profileUrl || activePerson.profileUrl,
                            })
                          }
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-black transition-colors hover:bg-white/90 cursor-pointer"
                        >
                          <Search className="h-4 w-4" />
                          <span>{copy.fullFilmographySearch}</span>
                        </button>
                      )}
                    </div>
                  ) : detailTab === 'knownFor' ? (
                    <div className="space-y-4">
                      {onOpenPersonSearch && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPersonSearch({
                              id: activeDetails?.person?.id ?? activePerson.id,
                              name: activeDetails?.person?.name ?? activePerson.name,
                              profileUrl: activeDetails?.person?.profileUrl || activePerson.profileUrl,
                            })
                          }
                          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-white/[0.12] cursor-pointer"
                        >
                          <Search className="h-4 w-4" />
                          <span>{copy.fullFilmographySearch}</span>
                        </button>
                      )}

                      {activeDetails?.knownFor && activeDetails.knownFor.length > 0 ? (
                        <div
                          className={`grid gap-3 ${
                            isExpandedWidth ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
                          }`}
                        >
                          {activeDetails.knownFor.map((work) => (
                            <button
                              key={work.id}
                              type="button"
                              onClick={() => onSelectTitle?.(work)}
                              className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#141416] text-left transition-all hover:border-white/30 cursor-pointer"
                            >
                              <div className="relative aspect-[2/3] w-full overflow-hidden bg-white/[0.04]">
                                <TmdbImage
                                  src={work.poster || work.backdropCard || work.backdrop}
                                  fallbackSrcs={[work.backdropCard, work.backdrop]}
                                  category={work.poster ? 'poster' : 'backdrop'}
                                  sizes="220px"
                                  alt={work.title}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  fallback={
                                    <div className="flex h-full w-full items-center justify-center bg-[#141416]">
                                      <Film className="h-6 w-6 text-white/35" />
                                    </div>
                                  }
                                />
                                {typeof work.voteAverage === 'number' && work.voteAverage > 0 && (
                                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                                    <Star className="h-3 w-3 fill-[#F5C518] text-[#F5C518]" />
                                    {work.voteAverage.toFixed(1)}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                                <p className="line-clamp-2 text-xs font-bold leading-snug text-white">
                                  {work.title}
                                </p>
                                <p className="mt-auto text-[11px] text-white/55">
                                  {getTitleTypeLabel(work, copy)}
                                  {work.year ? ` · ${work.year}` : ''}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-white/10 bg-[#141416]/80 p-4 text-sm text-white/65">
                          {copy.noKnownFor}
                        </p>
                      )}
                    </div>
                  ) : activeImages.length > 0 ? (
                    <div
                      className={`grid gap-2.5 ${
                        isExpandedWidth ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {activeImages.map((img, idx) => (
                        <button
                          key={`${img.url}-${idx}`}
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="group relative aspect-[2/3] overflow-hidden rounded-lg border border-white/10 bg-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                          <img
                            src={img.thumbUrl || img.url}
                            alt={`${activePerson.name} ${idx + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-white/10 bg-[#141416]/80 p-4 text-sm text-white/65">
                      {copy.noPhotos}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Photo Lightbox Overlay */}
      <AnimatePresence>
        {open && currentLightboxImage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activePerson?.name ?? copy.tabPhotos}
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(null);
              }}
              aria-label={copy.closeLightboxAria}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {activeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + activeImages.length) % activeImages.length,
                    );
                  }}
                  aria-label={copy.prevPhotoAria}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % activeImages.length,
                    );
                  }}
                  aria-label={copy.nextPhotoAria}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <img
              src={currentLightboxImage.url}
              alt={activePerson?.name ?? copy.tabPhotos}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] max-w-[90vw] rounded-xl border border-white/10 object-contain shadow-2xl"
            />

            {lightboxIndex !== null && (
              <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white/85 tabular-nums">
                {lightboxIndex + 1} / {activeImages.length}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
