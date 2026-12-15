import {gunzipSync} from 'node:zlib';
import {fetchTmdbJson} from './tmdbHelpers.ts';

const KEYWORD_TTL_MS = 24 * 60 * 60 * 1000;
const keywordCache = new Map<string, {ids: number[]; expiresAt: number}>();
const keywordInFlight = new Map<string, Promise<number[]>>();

export async function resolveKeywordId(apiKey: string, query: string): Promise<number[]> {
  const norm = query.trim().toLowerCase();
  const cached = keywordCache.get(norm);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ids;
  }

  const pending = keywordInFlight.get(norm);
  if (pending) return pending;

  const req = (async () => {
    try {
      const data = await fetchTmdbJson<{results?: Array<{id?: number; name?: string}>}>(
        '/search/keyword',
        {query: norm, page: '1'},
        apiKey,
      );
      const rawEntries = (data.results ?? []).filter(
        (entry): entry is {id: number; name?: string} => typeof entry.id === 'number' && entry.id > 0,
      );
      const exact = rawEntries.filter((entry) => (entry.name || '').trim().toLowerCase() === norm);
      const escaped = norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordBoundary = new RegExp(`\\b${escaped}\\b`, 'i');
      const matched =
        exact.length > 0
          ? exact
          : rawEntries.filter((entry) => wordBoundary.test((entry.name || '').trim()));
      const ids = matched.slice(0, 2).map((entry) => entry.id);

      keywordCache.set(norm, {ids, expiresAt: Date.now() + KEYWORD_TTL_MS});
      return ids;
    } catch {
      return [];
    } finally {
      keywordInFlight.delete(norm);
    }
  })();

  keywordInFlight.set(norm, req);
  return req;
}

export async function resolveKeywordPool(apiKey: string, queries: string[]): Promise<number[]> {
  const results = await Promise.all(queries.map((q) => resolveKeywordId(apiKey, q)));
  return Array.from(new Set(results.flat()));
}

const EXTERNAL_ID_TTL_MS = 24 * 60 * 60 * 1000;
const externalIdCache = new Map<string, {imdbId: string | null; expiresAt: number}>();
const externalIdInFlight = new Map<string, Promise<string | null>>();

export async function fetchTmdbImdbId(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): Promise<string | null> {
  const key = `${mediaType}:${tmdbId}`;
  const cached = externalIdCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.imdbId;
  }
  const existing = externalIdInFlight.get(key);
  if (existing) return existing;

  const req = (async () => {
    try {
      const data = await fetchTmdbJson<{imdb_id?: string | null}>(
        `/${mediaType}/${tmdbId}/external_ids`,
        {},
        apiKey,
      );
      const imdbId =
        typeof data.imdb_id === 'string' && /^tt\d{5,}$/.test(data.imdb_id.trim())
          ? data.imdb_id.trim()
          : null;
      if (externalIdCache.size >= 2000) {
        const oldest = externalIdCache.keys().next().value;
        if (oldest !== undefined) externalIdCache.delete(oldest);
      }
      externalIdCache.set(key, {imdbId, expiresAt: Date.now() + EXTERNAL_ID_TTL_MS});
      return imdbId;
    } catch {
      return null;
    } finally {
      externalIdInFlight.delete(key);
    }
  })();

  externalIdInFlight.set(key, req);
  return req;
}

export interface ImdbRatingRecord {
  rating: number;
  votes: number;
}

const IMDB_DATASET_TTL_MS = 12 * 60 * 60 * 1000;
const IMDB_DATASET_URL = 'https://datasets.imdbws.com/title.ratings.tsv.gz';
const IMDB_MIN_INDEXED_VOTES = 10000;
let imdbRatingsCache: {map: Map<string, ImdbRatingRecord>; expiresAt: number} | null = null;
let imdbRatingsInFlight: Promise<Map<string, ImdbRatingRecord>> | null = null;

export async function getImdbRatingsMap(
  fallbackScope: 'series' | 'movie' = 'movie',
): Promise<Map<string, ImdbRatingRecord>> {
  if (imdbRatingsCache && imdbRatingsCache.expiresAt > Date.now()) {
    return imdbRatingsCache.map;
  }
  if (imdbRatingsInFlight) return imdbRatingsInFlight;

  imdbRatingsInFlight = (async () => {
    const map = new Map<string, ImdbRatingRecord>();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);
      try {
        const response = await fetch(IMDB_DATASET_URL, {signal: controller.signal});
        if (response.ok) {
          const compressed = Buffer.from(await response.arrayBuffer());
          const tsv = gunzipSync(compressed).toString('utf8');
          const lines = tsv.split('\n');
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            if (!line) continue;
            const tab1 = line.indexOf('\t');
            if (tab1 <= 0) continue;
            const tab2 = line.indexOf('\t', tab1 + 1);
            if (tab2 <= tab1) continue;

            const votes = Number(line.slice(tab2 + 1));
            if (!Number.isFinite(votes) || votes < IMDB_MIN_INDEXED_VOTES) continue;

            const rating = Number(line.slice(tab1 + 1, tab2));
            if (!Number.isFinite(rating) || rating <= 0) continue;

            const tconst = line.slice(0, tab1);
            map.set(tconst, {rating, votes});
          }
        }
      } finally {
        clearTimeout(timeout);
      }

      if (map.size > 0) {
        imdbRatingsCache = {map, expiresAt: Date.now() + IMDB_DATASET_TTL_MS};
        return map;
      }
    } catch {
      // Fallback below via secondary public IMDb catalog feed
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(
          `https://v3-cinemeta.strem.io/catalog/${fallbackScope}/imdbRating.json`,
          {signal: controller.signal},
        );
        if (res.ok) {
          const data = (await res.json()) as {
            metas?: Array<{imdb_id?: string; imdbRating?: string}>;
          };
          for (const meta of data.metas ?? []) {
            const id = meta.imdb_id?.trim();
            const rating = Number(meta.imdbRating);
            if (id && /^tt\d{5,}$/.test(id) && Number.isFinite(rating) && rating > 0) {
              map.set(id, {rating, votes: 25000});
            }
          }
        }
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // Return empty map if both IMDb sources are offline; never substitute TMDB scores
    } finally {
      imdbRatingsInFlight = null;
    }

    if (map.size > 0) {
      imdbRatingsCache = {map, expiresAt: Date.now() + 60 * 60 * 1000};
    }
    return map;
  })();

  return imdbRatingsInFlight;
}

export function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}
