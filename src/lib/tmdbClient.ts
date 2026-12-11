import type {Language, TrendingItem} from '../i18n';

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
  backdrop?: string;
  poster?: string;
  titleLogo?: string;
  trailerKey?: string;
  cast?: string[];
}

interface TmdbSnapshotPayload {
  generatedAt?: string;
  trending?: Partial<
    Record<Language, Partial<Record<'all' | 'movie' | 'tv', TrendingItem[]>>>
  >;
  catalog?: Partial<Record<Language, TrendingItem[]>>;
  details?: Record<string, Partial<Record<Language, TmdbDetailsPayload>>>;
}

const API_BASE = (import.meta.env.VITE_TMDB_PROXY_URL ?? '').trim().replace(/\/+$/, '');

let liveApiUnavailable = false;
let snapshotPromise: Promise<TmdbSnapshotPayload | null> | null = null;

function buildApiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

async function fetchJsonEndpoint<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T | null> {
  if (liveApiUnavailable) return null;

  try {
    const res = await fetch(buildApiUrl(path), {signal});
    const contentType = res.headers.get('content-type') ?? '';

    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      if (!API_BASE) {
        liveApiUnavailable = true;
      }
      return null;
    }

    if (!res.ok) {
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

async function loadStaticSnapshot(): Promise<TmdbSnapshotPayload | null> {
  if (!snapshotPromise) {
    snapshotPromise = fetch('./tmdb-snapshot.json', {cache: 'no-cache'})
      .then(async (res) => {
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) {
          return null;
        }
        const data = (await res.json()) as TmdbSnapshotPayload;
        return data && typeof data === 'object' ? data : null;
      })
      .catch(() => null);
  }

  return snapshotPromise;
}

export async function fetchTmdbTrending(
  lang: Language,
  mediaScope: 'all' | 'movie' | 'tv',
  signal?: AbortSignal,
): Promise<TrendingItem[] | null> {
  const data = await fetchJsonEndpoint<{configured?: boolean; items?: TrendingItem[]}>(
    `/api/tmdb/trending?lang=${lang}&type=${mediaScope}`,
    signal,
  );

  if (data && data.configured !== false && Array.isArray(data.items) && data.items.length > 0) {
    return data.items;
  }

  const snapshot = await loadStaticSnapshot();
  if (signal?.aborted) return null;
  const snapshotItems = snapshot?.trending?.[lang]?.[mediaScope];
  return Array.isArray(snapshotItems) && snapshotItems.length > 0 ? snapshotItems : null;
}

export async function searchTmdbCatalog(
  query: string,
  lang: Language,
  signal?: AbortSignal,
): Promise<TrendingItem[] | null> {
  const data = await fetchJsonEndpoint<{configured?: boolean; items?: TrendingItem[]}>(
    `/api/tmdb/search?q=${encodeURIComponent(query)}&lang=${lang}`,
    signal,
  );

  if (data && data.configured !== false && Array.isArray(data.items)) {
    return data.items;
  }

  const snapshot = await loadStaticSnapshot();
  if (signal?.aborted || !snapshot) return null;

  const qNorm = normalizeText(query);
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

  return pool
    .filter((item) => {
      const haystack = normalizeText(`${item.title} ${item.genre} ${item.synopsis}`);
      return haystack.includes(qNorm);
    })
    .slice(0, 10)
    .map((item, idx) => ({...item, rank: idx + 1}));
}

export async function fetchTmdbDetails(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: Language,
  signal?: AbortSignal,
): Promise<TmdbDetailsPayload | null> {
  const data = await fetchJsonEndpoint<TmdbDetailsPayload>(
    `/api/tmdb/details/${mediaType}/${tmdbId}?lang=${lang}`,
    signal,
  );

  if (data && data.configured !== false) {
    return data;
  }

  const snapshot = await loadStaticSnapshot();
  if (signal?.aborted) return null;
  return snapshot?.details?.[`${mediaType}-${tmdbId}`]?.[lang] ?? null;
}
