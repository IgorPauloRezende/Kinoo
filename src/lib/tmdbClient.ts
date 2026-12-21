import type {Language, TrendingItem} from '../i18n';
import {
  DEFAULT_TMDB_IMAGE_CONFIG,
  setClientTmdbImageConfig,
  type TmdbImageConfig,
} from './tmdbImages';

export interface TmdbSeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  posterUrl?: string;
  airDate?: string;
}

export interface TmdbEpisodeItem {
  episodeNumber: number;
  name: string;
  overview: string;
  runtime?: number;
  stillUrl?: string;
  stillThumbUrl?: string;
  airDate?: string;
}

export interface TmdbSeasonPayload {
  configured?: boolean;
  seasonNumber: number;
  name?: string;
  overview?: string;
  posterUrl?: string;
  episodes: TmdbEpisodeItem[];
}

export interface TmdbPersonRef {
  id?: number;
  name: string;
  profileUrl?: string;
}

export interface TmdbCastProfile {
  id?: number;
  name: string;
  character?: string;
  profileUrl?: string;
}

export interface TmdbPersonCreditsPayload {
  configured?: boolean;
  person?: {
    id: number;
    name: string;
    profileUrl?: string;
    department?: string;
  };
  items: TrendingItem[];
}

export interface TmdbPersonImageItem {
  url: string;
  thumbUrl: string;
  aspectRatio?: number;
  width?: number;
  height?: number;
}

export interface TmdbPersonFullDetailsPayload {
  configured?: boolean;
  person?: {
    id: number;
    name: string;
    biography?: string;
    birthday?: string;
    deathday?: string;
    placeOfBirth?: string;
    department?: string;
    profileUrl?: string;
  };
  knownFor: TrendingItem[];
  images: TmdbPersonImageItem[];
}

export interface TmdbDetailsPayload {
  configured?: boolean;
  title?: string;
  synopsis?: string;
  tagline?: string;
  year?: string;
  rating?: string;
  duration?: string;
  genre?: string;
  voteAverage?: number;
  genreIds?: number[];
  runtimeMinutes?: number;
  backdrop?: string;
  backdropCard?: string;
  poster?: string;
  posterOriginal?: string;
  titleLogo?: string;
  trailerKey?: string;
  trailerLanguage?: string;
  hasCaptions?: boolean;
  cast?: string[];
  castProfiles?: TmdbCastProfile[];
  directors?: string[];
  directorProfiles?: TmdbPersonRef[];
  producers?: string[];
  producerProfiles?: TmdbPersonRef[];
  studios?: string[];
  originalLanguage?: string;
  spokenLanguages?: string[];
  countries?: string[];
  status?: string;
  releaseDate?: string;
  numberOfEpisodes?: number;
  seasons?: TmdbSeasonSummary[];
  recommendations?: TrendingItem[];
}

export interface RecommendationAnchorPayload {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  weight: number;
  genreIds?: number[];
}

export interface PersonalizedRecommendationsRequest {
  targetType: 'movie' | 'tv';
  anchors: RecommendationAnchorPayload[];
  preferredGenreIds?: number[];
  excludeIds?: string[];
  dislikedIds?: string[];
  lang: Language;
  page?: number;
}

export interface PaginatedCatalogShelfPayload {
  configured?: boolean;
  items: TrendingItem[];
  page: number;
  hasMore: boolean;
}

interface TmdbSnapshotPayload {
  generatedAt?: string;
  configuration?: TmdbImageConfig;
  trending?: Partial<
    Record<Language, Partial<Record<'all' | 'movie' | 'tv', TrendingItem[]>>>
  >;
  catalog?: Partial<Record<Language, TrendingItem[]>>;
  details?: Record<string, Partial<Record<Language, TmdbDetailsPayload>>>;
}

const API_BASE = (
  import.meta.env?.VITE_API_BASE_URL ||
  import.meta.env?.VITE_TMDB_PROXY_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

let confirmedStaticHost = false;
let snapshotCache: TmdbSnapshotPayload | null = null;
let snapshotInFlight: Promise<TmdbSnapshotPayload | null> | null = null;

interface ClientCacheEntry<T> {
  expiresAt: number;
  value: T;
}

const clientConfigCache: {expiresAt: number; value: TmdbImageConfig | null} = {
  expiresAt: 0,
  value: null,
};
const trendingClientCache = new Map<string, ClientCacheEntry<TrendingItem[]>>();
const catalogClientCache = new Map<string, ClientCacheEntry<TmdbCatalogShelf[]>>();
const searchClientCache = new Map<string, ClientCacheEntry<TrendingItem[]>>();
const personCreditsClientCache = new Map<string, ClientCacheEntry<TmdbPersonCreditsPayload>>();
const personDetailsClientCache = new Map<string, ClientCacheEntry<TmdbPersonFullDetailsPayload>>();
const detailsClientCache = new Map<string, ClientCacheEntry<TmdbDetailsPayload>>();
const seasonClientCache = new Map<string, ClientCacheEntry<TmdbSeasonPayload>>();
const personalizedClientCache = new Map<string, ClientCacheEntry<PaginatedCatalogShelfPayload>>();
const becauseWatchedClientCache = new Map<string, ClientCacheEntry<PaginatedCatalogShelfPayload>>();
const seriesCategoryClientCache = new Map<string, ClientCacheEntry<PaginatedCatalogShelfPayload>>();
const movieCategoryClientCache = new Map<string, ClientCacheEntry<PaginatedCatalogShelfPayload>>();
const specialCategoryClientCache = new Map<string, ClientCacheEntry<SpecialCategoryPayload>>();

const inFlightRequests = new Map<string, Promise<unknown>>();

function getClientCached<T>(cache: Map<string, ClientCacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setClientCached<T>(
  cache: Map<string, ClientCacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number,
  maxEntries = 120,
): void {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, {expiresAt: Date.now() + ttlMs, value});
}

function waitOrAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, {once: true});
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

function coalesceClientRequest<T>(
  key: string,
  factory: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  let shared = inFlightRequests.get(key) as Promise<T> | undefined;
  if (!shared) {
    shared = factory().finally(() => {
      inFlightRequests.delete(key);
    });
    inFlightRequests.set(key, shared);
  }
  return waitOrAbort(shared, signal);
}

function buildApiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, {once: true});
  });
}

async function loadStaticSnapshot(): Promise<TmdbSnapshotPayload | null> {
  if (snapshotCache) return snapshotCache;
  if (!snapshotInFlight) {
    snapshotInFlight = fetch('./tmdb-snapshot.json', {cache: 'no-cache'})
      .then(async (res) => {
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) {
          return null;
        }
        const data = (await res.json()) as TmdbSnapshotPayload;
        if (data && typeof data === 'object') {
          snapshotCache = data;
          if (data.configuration) {
            setClientTmdbImageConfig(data.configuration);
          }
          return data;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        snapshotInFlight = null;
      });
  }

  return snapshotInFlight;
}

async function fetchJsonEndpoint<T>(
  path: string,
  signal?: AbortSignal,
  allowRetry = true,
): Promise<T | null> {
  if (confirmedStaticHost) return null;

  try {
    const res = await fetch(buildApiUrl(path), {signal});
    const contentType = res.headers.get('content-type') ?? '';

    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      if (!API_BASE) {
        const snap = await loadStaticSnapshot();
        if (snap) {
          confirmedStaticHost = true;
          return null;
        }
      }
      if (allowRetry) {
        await waitWithSignal(500, signal);
        return fetchJsonEndpoint<T>(path, signal, false);
      }
      return null;
    }

    if (!res.ok) {
      if (res.status >= 500 && allowRetry) {
        await waitWithSignal(500, signal);
        return fetchJsonEndpoint<T>(path, signal, false);
      }
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (allowRetry) {
      await waitWithSignal(500, signal);
      return fetchJsonEndpoint<T>(path, signal, false);
    }
    return null;
  }
}

export async function fetchTmdbImageConfiguration(signal?: AbortSignal): Promise<TmdbImageConfig> {
  if (clientConfigCache.value && clientConfigCache.expiresAt > Date.now()) {
    return clientConfigCache.value;
  }

  return coalesceClientRequest(
    'tmdb:configuration',
    async () => {
      const data = await fetchJsonEndpoint<{
        configured?: boolean;
        configuration?: TmdbImageConfig;
      }>('/api/tmdb/configuration');

      if (data?.configuration?.secureBaseUrl) {
        setClientTmdbImageConfig(data.configuration);
        clientConfigCache.value = data.configuration;
        clientConfigCache.expiresAt = Date.now() + 12 * 60 * 60 * 1000;
        return data.configuration;
      }

      const snapshot = await loadStaticSnapshot();
      if (snapshot?.configuration?.secureBaseUrl) {
        setClientTmdbImageConfig(snapshot.configuration);
        clientConfigCache.value = snapshot.configuration;
        clientConfigCache.expiresAt = Date.now() + 12 * 60 * 60 * 1000;
        return snapshot.configuration;
      }

      clientConfigCache.value = DEFAULT_TMDB_IMAGE_CONFIG;
      clientConfigCache.expiresAt = Date.now() + 5 * 60 * 1000;
      return DEFAULT_TMDB_IMAGE_CONFIG;
    },
    signal,
  );
}

function ensureClientImageConfigWarm(): void {
  if (!clientConfigCache.value || clientConfigCache.expiresAt <= Date.now()) {
    void fetchTmdbImageConfiguration().catch(() => {});
  }
}

export async function fetchTmdbTrending(
  lang: Language,
  mediaScope: 'all' | 'movie' | 'tv',
  signal?: AbortSignal,
): Promise<TrendingItem[] | null> {
  ensureClientImageConfigWarm();
  const cacheKey = `trending:${lang}:${mediaScope}`;
  const cached = getClientCached(trendingClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const data = await fetchJsonEndpoint<{configured?: boolean; items?: TrendingItem[]}>(
        `/api/tmdb/trending?lang=${lang}&type=${mediaScope}&cv=2`,
      );

      if (data && data.configured !== false && Array.isArray(data.items) && data.items.length > 0) {
        setClientCached(trendingClientCache, cacheKey, data.items, 5 * 60 * 1000, 30);
        return data.items;
      }

      const snapshot = await loadStaticSnapshot();
      const snapshotItems = snapshot?.trending?.[lang]?.[mediaScope];
      if (Array.isArray(snapshotItems) && snapshotItems.length > 0) {
        setClientCached(trendingClientCache, cacheKey, snapshotItems, 5 * 60 * 1000, 30);
        return snapshotItems;
      }
      return null;
    },
    signal,
  );
}

export async function searchTmdbCatalog(
  query: string,
  lang: Language,
  signal?: AbortSignal,
): Promise<TrendingItem[] | null> {
  ensureClientImageConfigWarm();
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [];
  const cacheKey = `search:${lang}:${normalizedQuery.toLowerCase()}`;
  const cached = getClientCached(searchClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const data = await fetchJsonEndpoint<{configured?: boolean; items?: TrendingItem[]}>(
        `/api/tmdb/search?q=${encodeURIComponent(normalizedQuery)}&lang=${lang}&cv=2`,
      );

      if (data && data.configured !== false && Array.isArray(data.items)) {
        setClientCached(searchClientCache, cacheKey, data.items, 3 * 60 * 1000, 100);
        return data.items;
      }

      const snapshot = await loadStaticSnapshot();
      if (!snapshot) return null;

      const qNorm = normalizeText(normalizedQuery);
      const pool: TrendingItem[] = [];
      const seen = new Set<string>();

      const appendPool = (items?: TrendingItem[]) => {
        if (!Array.isArray(items)) return;
        for (const item of items) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            pool.push(item);
          }
        }
      };

      appendPool(snapshot.trending?.[lang]?.all);
      appendPool(snapshot.trending?.[lang]?.movie);
      appendPool(snapshot.trending?.[lang]?.tv);
      appendPool(snapshot.catalog?.[lang]);

      if (pool.length === 0) return null;

      const hydrateLogo = (item: TrendingItem): TrendingItem => {
        if (item.titleLogo) return item;
        const snapLogo = snapshot.details?.[`${item.mediaType ?? 'movie'}-${item.tmdbId}`]?.[lang]?.titleLogo;
        return snapLogo ? {...item, titleLogo: snapLogo} : item;
      };

      const matched = pool
        .filter((item) => {
          const haystack = normalizeText(`${item.title} ${item.genre} ${item.synopsis}`);
          return haystack.includes(qNorm);
        })
        .slice(0, 18)
        .map((item, idx) => hydrateLogo({...item, rank: idx + 1}));

      setClientCached(searchClientCache, cacheKey, matched, 3 * 60 * 1000, 100);
      return matched;
    },
    signal,
  );
}

export async function fetchTmdbPersonCredits(
  person: TmdbPersonRef,
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbPersonCreditsPayload | null> {
  ensureClientImageConfigWarm();
  const safeName = person.name.trim();
  const personId =
    typeof person.id === 'number' && Number.isInteger(person.id) && person.id > 0
      ? person.id
      : undefined;
  if (!personId && !safeName) return null;

  const cacheKey = `person:${lang}:${personId ? `id-${personId}` : `name-${safeName.toLowerCase()}`}`;
  const cached = getClientCached(personCreditsClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({lang});
      if (personId) qs.set('id', String(personId));
      if (safeName) qs.set('name', safeName);

      const data = await fetchJsonEndpoint<TmdbPersonCreditsPayload>(
        `/api/tmdb/person/credits?${qs.toString()}`,
        signal,
      );
      if (data && data.configured !== false && Array.isArray(data.items)) {
        setClientCached(personCreditsClientCache, cacheKey, data, 10 * 60 * 1000, 100);
        return data;
      }

      // Fallback when running on static host without proxy: search by person name
      if (safeName) {
        const items = await searchTmdbCatalog(safeName, lang, signal);
        if (items) {
          return {configured: true, items};
        }
      }

      return null;
    },
    signal,
  );
}

export async function fetchTmdbPersonDetails(
  person: TmdbPersonRef,
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbPersonFullDetailsPayload | null> {
  ensureClientImageConfigWarm();
  const safeName = person.name.trim();
  const personId =
    typeof person.id === 'number' && Number.isInteger(person.id) && person.id > 0
      ? person.id
      : undefined;
  if (!personId && !safeName) return null;

  const cacheKey = `person-details:${lang}:${personId ? `id-${personId}` : `name-${safeName.toLowerCase()}`}`;
  const cached = getClientCached(personDetailsClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({lang});
      if (personId) qs.set('id', String(personId));
      if (safeName) qs.set('name', safeName);

      const data = await fetchJsonEndpoint<TmdbPersonFullDetailsPayload>(
        `/api/tmdb/person/details?${qs.toString()}`,
        signal,
      );
      if (data && data.configured !== false && data.person) {
        setClientCached(personDetailsClientCache, cacheKey, data, 15 * 60 * 1000, 120);
        return data;
      }

      return null;
    },
    signal,
  );
}

export type CatalogShelfId =
  | 'trending'
  | 'popular_movies'
  | 'acclaimed_series'
  | 'critics_choice'
  | 'action_scifi'
  | 'thriller_mystery'
  | 'animation_family';

export interface TmdbCatalogShelf {
  id: CatalogShelfId;
  kind: 'ranked' | 'landscape';
  items: TrendingItem[];
}

export async function fetchTmdbCatalog(
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbCatalogShelf[] | null> {
  ensureClientImageConfigWarm();
  const cacheKey = `catalog:${lang}`;
  const cached = getClientCached(catalogClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const data = await fetchJsonEndpoint<{configured?: boolean; shelves?: TmdbCatalogShelf[]}>(
        `/api/tmdb/catalog?lang=${lang}&cv=2`,
      );

      if (data && data.configured !== false && Array.isArray(data.shelves) && data.shelves.length > 0) {
        setClientCached(catalogClientCache, cacheKey, data.shelves, 5 * 60 * 1000, 12);
        return data.shelves;
      }

      const snapshot = await loadStaticSnapshot();
      if (snapshot) {
        const hydrateLogo = (item: TrendingItem): TrendingItem => {
          if (item.titleLogo) return item;
          const snapLogo =
            snapshot.details?.[`${item.mediaType ?? 'movie'}-${item.tmdbId}`]?.[lang]?.titleLogo;
          return snapLogo ? {...item, titleLogo: snapLogo} : item;
        };

        const trendingAll = (snapshot.trending?.[lang]?.all ?? []).map(hydrateLogo);
        const pool = (snapshot.catalog?.[lang] ?? []).map(hydrateLogo);
        const movies = pool.filter((item) => item.mediaType === 'movie');
        const series = pool.filter((item) => item.mediaType === 'tv');
        const rawFallbackShelves: TmdbCatalogShelf[] = [
          {id: 'trending', kind: 'ranked', items: trendingAll},
          {id: 'popular_movies', kind: 'landscape', items: movies.slice(0, 16)},
          {id: 'acclaimed_series', kind: 'landscape', items: series.slice(0, 16)},
          {id: 'critics_choice', kind: 'landscape', items: pool.slice(0, 16)},
        ];
        const fallbackShelves = rawFallbackShelves.filter((shelf) => shelf.items.length > 0);
        if (fallbackShelves.length > 0) {
          setClientCached(catalogClientCache, cacheKey, fallbackShelves, 5 * 60 * 1000, 12);
          return fallbackShelves;
        }
      }

      // Last-resort client fallback via /api/tmdb/trending endpoints
      const [trendingAll, trendingMovies, trendingTv] = await Promise.all([
        fetchTmdbTrending(lang, 'all'),
        fetchTmdbTrending(lang, 'movie'),
        fetchTmdbTrending(lang, 'tv'),
      ]);

      const minimalShelves: TmdbCatalogShelf[] = [];
      if (trendingAll?.length) minimalShelves.push({id: 'trending', kind: 'ranked', items: trendingAll});
      if (trendingMovies?.length) {
        minimalShelves.push({id: 'popular_movies', kind: 'landscape', items: trendingMovies});
      }
      if (trendingTv?.length) {
        minimalShelves.push({id: 'acclaimed_series', kind: 'landscape', items: trendingTv});
      }

      if (minimalShelves.length > 0) {
        setClientCached(catalogClientCache, cacheKey, minimalShelves, 5 * 60 * 1000, 12);
        return minimalShelves;
      }
      return null;
    },
    signal,
  );
}

export async function fetchTmdbDetails(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbDetailsPayload | null> {
  ensureClientImageConfigWarm();
  const cacheKey = `details:${mediaType}:${tmdbId}:${lang}`;
  const cached = getClientCached(detailsClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const data = await fetchJsonEndpoint<TmdbDetailsPayload>(
        `/api/tmdb/details/${mediaType}/${tmdbId}?lang=${lang}&tv=5`,
      );

      if (data && data.configured !== false) {
        setClientCached(detailsClientCache, cacheKey, data, 10 * 60 * 1000, 150);
        return data;
      }

      const snapshot = await loadStaticSnapshot();
      const snapDetails = snapshot?.details?.[`${mediaType}-${tmdbId}`]?.[lang] ?? null;
      if (snapDetails) {
        setClientCached(detailsClientCache, cacheKey, snapDetails, 10 * 60 * 1000, 150);
      }
      return snapDetails;
    },
    signal,
  );
}

export async function fetchTmdbSeason(
  tvId: number,
  seasonNumber: number,
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbSeasonPayload | null> {
  ensureClientImageConfigWarm();
  const cacheKey = `season:${tvId}:${seasonNumber}:${lang}`;
  const cached = getClientCached(seasonClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const data = await fetchJsonEndpoint<TmdbSeasonPayload>(
        `/api/tmdb/tv/${tvId}/season/${seasonNumber}?lang=${lang}&tv=3`,
      );

      if (data && data.configured !== false && Array.isArray(data.episodes)) {
        setClientCached(seasonClientCache, cacheKey, data, 10 * 60 * 1000, 150);
        return data;
      }

      return null;
    },
    signal,
  );
}

export async function fetchPersonalizedRecommendations(
  params: PersonalizedRecommendationsRequest,
  signal?: AbortSignal,
): Promise<PaginatedCatalogShelfPayload> {
  ensureClientImageConfigWarm();
  const page = params.page ?? 1;
  const cacheKey = JSON.stringify({
    kind: 'personalized',
    targetType: params.targetType,
    lang: params.lang,
    page,
    anchors: params.anchors.map((a) => `${a.mediaType}:${a.tmdbId}:${Math.round(a.weight)}`),
    preferredGenreIds: params.preferredGenreIds ?? [],
    excludeIds: params.excludeIds ?? [],
    dislikedIds: params.dislikedIds ?? [],
  });

  const cached = getClientCached(personalizedClientCache, cacheKey);
  if (cached) return cached;

  if (params.anchors.length === 0 && (params.preferredGenreIds?.length ?? 0) === 0) {
    return {configured: true, items: [], page, hasMore: false};
  }

  return coalesceClientRequest(
    cacheKey,
    async () => {
      if (confirmedStaticHost) {
        return {configured: true, items: [], page, hasMore: false};
      }
      try {
        const res = await fetch(buildApiUrl('/api/tmdb/recommendations'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(params),
          signal,
        });
        if (!res.ok) {
          return {configured: true, items: [], page, hasMore: false};
        }
        const data = (await res.json()) as PaginatedCatalogShelfPayload;
        const normalized: PaginatedCatalogShelfPayload = {
          configured: data.configured,
          items: Array.isArray(data.items) ? data.items : [],
          page: typeof data.page === 'number' ? data.page : page,
          hasMore: Boolean(data.hasMore),
        };
        setClientCached(personalizedClientCache, cacheKey, normalized, 5 * 60 * 1000, 90);
        return normalized;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') throw err;
        return {configured: true, items: [], page, hasMore: false};
      }
    },
    signal,
  );
}

export async function fetchBecauseWatchedShelf(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: Language,
  page = 1,
  excludeIds: string[] = [],
  signal?: AbortSignal,
): Promise<PaginatedCatalogShelfPayload> {
  ensureClientImageConfigWarm();
  const excludeQuery = excludeIds.slice(0, 80).join(',');
  const cacheKey = `because:${mediaType}:${tmdbId}:${lang}:${page}:${excludeQuery}`;
  const cached = getClientCached(becauseWatchedClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({
        lang,
        page: String(page),
        cv: '2',
      });
      if (excludeQuery) qs.set('exclude', excludeQuery);

      const data = await fetchJsonEndpoint<PaginatedCatalogShelfPayload>(
        `/api/tmdb/because-watched/${mediaType}/${tmdbId}?${qs.toString()}`,
        signal,
      );
      if (data && data.configured !== false && Array.isArray(data.items)) {
        const normalized: PaginatedCatalogShelfPayload = {
          configured: data.configured,
          items: data.items,
          page: typeof data.page === 'number' ? data.page : page,
          hasMore: Boolean(data.hasMore),
        };
        setClientCached(becauseWatchedClientCache, cacheKey, normalized, 8 * 60 * 1000, 120);
        return normalized;
      }

      return {configured: true, items: [], page, hasMore: false};
    },
    signal,
  );
}

export const SERIES_CATEGORY_ORDER = [
  'series_comedy',
  'series_mystery_thriller',
  'series_best',
  'series_drama',
  'series_kids_family',
  'series_action',
  'series_documentary',
  'series_top_imdb',
  'series_romance',
  'series_recently_added',
  'series_action_adventure',
  'series_fantasy',
  'series_young_adult',
  'series_historical',
  'series_sports',
  'series_horror',
  'series_scifi',
  'series_brazilian',
  'series_binge',
] as const;

export type SeriesCategoryId = (typeof SERIES_CATEGORY_ORDER)[number];

export async function fetchTmdbSeriesCategory(
  categoryId: SeriesCategoryId,
  lang: Language,
  page = 1,
  signal?: AbortSignal,
): Promise<PaginatedCatalogShelfPayload> {
  ensureClientImageConfigWarm();
  const cacheKey = `series-category:${categoryId}:${lang}:${page}`;
  const cached = getClientCached(seriesCategoryClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({
        lang,
        page: String(page),
        cv: '2',
      });

      const data = await fetchJsonEndpoint<PaginatedCatalogShelfPayload>(
        `/api/tmdb/series-category/${encodeURIComponent(categoryId)}?${qs.toString()}`,
        signal,
      );

      if (data && data.configured !== false && Array.isArray(data.items)) {
        const normalized: PaginatedCatalogShelfPayload = {
          configured: data.configured,
          items: data.items,
          page: typeof data.page === 'number' ? data.page : page,
          hasMore: Boolean(data.hasMore),
        };
        setClientCached(seriesCategoryClientCache, cacheKey, normalized, 10 * 60 * 1000, 150);
        return normalized;
      }

      return {configured: true, items: [], page, hasMore: false};
    },
    signal,
  );
}

export const MOVIE_CATEGORY_ORDER = [
  'movies_action',
  'movies_best',
  'movies_fantasy',
  'movies_comedy',
  'movies_thriller',
  'movies_kids_family',
  'movies_action_adventure',
  'movies_thriller_mystery',
  'movies_horror',
  'movies_drama',
  'movies_historical',
  'movies_romance',
  'movies_scifi',
  'movies_recently_added',
  'movies_young_adult',
  'movies_war_military',
  'movies_sports',
  'movies_western',
  'movies_anime',
  'movies_national',
  'movies_top_imdb',
] as const;

export type MovieCategoryId = (typeof MOVIE_CATEGORY_ORDER)[number];

export async function fetchTmdbMovieCategory(
  categoryId: MovieCategoryId,
  lang: Language,
  page = 1,
  signal?: AbortSignal,
): Promise<PaginatedCatalogShelfPayload> {
  ensureClientImageConfigWarm();
  const cacheKey = `movie-category:${categoryId}:${lang}:${page}`;
  const cached = getClientCached(movieCategoryClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({
        lang,
        page: String(page),
        cv: '2',
      });

      const data = await fetchJsonEndpoint<PaginatedCatalogShelfPayload>(
        `/api/tmdb/movie-category/${encodeURIComponent(categoryId)}?${qs.toString()}`,
        signal,
      );

      if (data && data.configured !== false && Array.isArray(data.items)) {
        const normalized: PaginatedCatalogShelfPayload = {
          configured: data.configured,
          items: data.items,
          page: typeof data.page === 'number' ? data.page : page,
          hasMore: Boolean(data.hasMore),
        };
        setClientCached(movieCategoryClientCache, cacheKey, normalized, 10 * 60 * 1000, 180);
        return normalized;
      }

      return {configured: true, items: [], page, hasMore: false};
    },
    signal,
  );
}

export const SPECIAL_FUNCTIONAL_CATEGORY_ORDER = [
  'special_best_mixed',
  'special_prime_yearend',
  'special_top10_brazil',
  'special_originals_exclusives',
  'special_trending_now',
  'special_yearend_favorites',
  'special_realities_docs',
  'special_documentaries',
  'special_black_voices',
  'special_james_bond',
  'special_superheroes_villains',
] as const;

export type SpecialFunctionalCategoryId = (typeof SPECIAL_FUNCTIONAL_CATEGORY_ORDER)[number];

export interface SpecialCategoryPayload extends PaginatedCatalogShelfPayload {
  functional?: boolean;
  sourceAttribution?: string;
  weekLabel?: string;
}

export async function fetchTmdbSpecialCategory(
  categoryId: SpecialFunctionalCategoryId,
  lang: Language,
  page = 1,
  signal?: AbortSignal,
): Promise<SpecialCategoryPayload> {
  ensureClientImageConfigWarm();
  const cacheKey = `special-category:${categoryId}:${lang}:${page}`;
  const cached = getClientCached(specialCategoryClientCache, cacheKey);
  if (cached) return cached;

  return coalesceClientRequest(
    cacheKey,
    async () => {
      const qs = new URLSearchParams({
        lang,
        page: String(page),
        cv: '2',
      });

      const data = await fetchJsonEndpoint<SpecialCategoryPayload>(
        `/api/tmdb/special-category/${encodeURIComponent(categoryId)}?${qs.toString()}`,
        signal,
      );

      if (data && data.configured !== false && data.functional !== false && Array.isArray(data.items)) {
        const normalized: SpecialCategoryPayload = {
          configured: data.configured,
          functional: data.functional,
          sourceAttribution: data.sourceAttribution,
          weekLabel: data.weekLabel,
          items: data.items,
          page: typeof data.page === 'number' ? data.page : page,
          hasMore: Boolean(data.hasMore),
        };
        setClientCached(specialCategoryClientCache, cacheKey, normalized, 10 * 60 * 1000, 120);
        return normalized;
      }

      return {configured: true, functional: false, items: [], page, hasMore: false};
    },
    signal,
  );
}



