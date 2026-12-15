import {gunzipSync} from 'node:zlib';
import {
  enrichItemsWithTitleLogos,
  fetchTmdbImageConfiguration,
  fetchTmdbJson,
  LANG_MAP,
  mapRawItem,
  type PaginatedShelfResult,
  type TmdbImageConfig,
  type TmdbLang,
  type TmdbMappedItem,
  type TmdbRawItem,
} from './tmdbHelpers.ts';

export const SERIES_CATEGORY_IDS = [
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

export type SeriesCategoryId = (typeof SERIES_CATEGORY_IDS)[number];

export function isSeriesCategoryId(value: string): value is SeriesCategoryId {
  return (SERIES_CATEGORY_IDS as readonly string[]).includes(value);
}

const KEYWORD_TTL_MS = 24 * 60 * 60 * 1000;
const keywordCache = new Map<string, {ids: number[]; expiresAt: number}>();
const keywordInFlight = new Map<string, Promise<number[]>>();

async function resolveKeywordId(apiKey: string, query: string): Promise<number[]> {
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

async function resolveKeywordPool(apiKey: string, queries: string[]): Promise<number[]> {
  const results = await Promise.all(queries.map((q) => resolveKeywordId(apiKey, q)));
  return Array.from(new Set(results.flat()));
}

const EXTERNAL_ID_TTL_MS = 24 * 60 * 60 * 1000;
const tvExternalIdCache = new Map<number, {imdbId: string | null; expiresAt: number}>();
const tvExternalIdInFlight = new Map<number, Promise<string | null>>();

async function fetchTvImdbId(apiKey: string, tvId: number): Promise<string | null> {
  const cached = tvExternalIdCache.get(tvId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.imdbId;
  }
  const existing = tvExternalIdInFlight.get(tvId);
  if (existing) return existing;

  const req = (async () => {
    try {
      const data = await fetchTmdbJson<{imdb_id?: string | null}>(
        `/tv/${tvId}/external_ids`,
        {},
        apiKey,
      );
      const imdbId =
        typeof data.imdb_id === 'string' && /^tt\d{5,}$/.test(data.imdb_id.trim())
          ? data.imdb_id.trim()
          : null;
      if (tvExternalIdCache.size >= 1000) {
        const oldest = tvExternalIdCache.keys().next().value;
        if (oldest !== undefined) tvExternalIdCache.delete(oldest);
      }
      tvExternalIdCache.set(tvId, {imdbId, expiresAt: Date.now() + EXTERNAL_ID_TTL_MS});
      return imdbId;
    } catch {
      return null;
    } finally {
      tvExternalIdInFlight.delete(tvId);
    }
  })();

  tvExternalIdInFlight.set(tvId, req);
  return req;
}

interface TvSeasonStats {
  seasonsCount: number;
  episodesCount: number;
  status?: string;
}

const TV_STATS_TTL_MS = 24 * 60 * 60 * 1000;
const tvStatsCache = new Map<number, {stats: TvSeasonStats | null; expiresAt: number}>();
const tvStatsInFlight = new Map<number, Promise<TvSeasonStats | null>>();

async function fetchTvSeasonStats(apiKey: string, tvId: number): Promise<TvSeasonStats | null> {
  const cached = tvStatsCache.get(tvId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.stats;
  }
  const existing = tvStatsInFlight.get(tvId);
  if (existing) return existing;

  const req = (async () => {
    try {
      const data = await fetchTmdbJson<{
        number_of_seasons?: number;
        number_of_episodes?: number;
        status?: string;
      }>(`/tv/${tvId}`, {language: 'en-US'}, apiKey);
      const seasonsCount =
        typeof data.number_of_seasons === 'number' && data.number_of_seasons > 0
          ? data.number_of_seasons
          : 0;
      const episodesCount =
        typeof data.number_of_episodes === 'number' && data.number_of_episodes > 0
          ? data.number_of_episodes
          : 0;
      const stats: TvSeasonStats | null =
        seasonsCount > 0 || episodesCount > 0
          ? {seasonsCount, episodesCount, status: data.status}
          : null;
      if (tvStatsCache.size >= 600) {
        const oldest = tvStatsCache.keys().next().value;
        if (oldest !== undefined) tvStatsCache.delete(oldest);
      }
      tvStatsCache.set(tvId, {stats, expiresAt: Date.now() + TV_STATS_TTL_MS});
      return stats;
    } catch {
      return null;
    } finally {
      tvStatsInFlight.delete(tvId);
    }
  })();

  tvStatsInFlight.set(tvId, req);
  return req;
}

interface ImdbRatingRecord {
  rating: number;
  votes: number;
}

const IMDB_DATASET_TTL_MS = 12 * 60 * 60 * 1000;
const IMDB_DATASET_URL = 'https://datasets.imdbws.com/title.ratings.tsv.gz';
const IMDB_MIN_INDEXED_VOTES = 10000;
let imdbRatingsCache: {map: Map<string, ImdbRatingRecord>; expiresAt: number} | null = null;
let imdbRatingsInFlight: Promise<Map<string, ImdbRatingRecord>> | null = null;

async function getImdbRatingsMap(): Promise<Map<string, ImdbRatingRecord>> {
  if (imdbRatingsCache && imdbRatingsCache.expiresAt > Date.now()) {
    return imdbRatingsCache.map;
  }
  if (imdbRatingsInFlight) return imdbRatingsInFlight;

  imdbRatingsInFlight = (async () => {
    const map = new Map<string, ImdbRatingRecord>();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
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
        const res = await fetch('https://v3-cinemeta.strem.io/catalog/series/imdbRating.json', {
          signal: controller.signal,
        });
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

function dedupeAndMapTvItems(
  rawList: TmdbRawItem[],
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  pageOffset = 0,
): Array<{raw: TmdbRawItem; mapped: TmdbMappedItem}> {
  const seen = new Set<number>();
  const out: Array<{raw: TmdbRawItem; mapped: TmdbMappedItem}> = [];
  for (const raw of rawList) {
    if (!raw || typeof raw.id !== 'number' || seen.has(raw.id)) continue;
    const mapped = mapRawItem(raw, pageOffset + out.length + 1, 'tv', lang, imageConfig);
    if (!mapped || !mapped.backdrop) continue;
    seen.add(raw.id);
    out.push({raw, mapped});
  }
  return out;
}

async function discoverTvRaw(
  apiKey: string,
  params: Record<string, string>,
): Promise<TmdbRawItem[]> {
  const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>('/discover/tv', params, apiKey);
  return data.results ?? [];
}

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

async function fetchTopImdbSeries(
  apiKey: string,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  page: number,
): Promise<PaginatedShelfResult> {
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const ratingsMap = await getImdbRatingsMap();

  if (ratingsMap.size === 0) {
    // External IMDb dataset unavailable: never present TMDB scores as IMDb
    return {configured: true, items: [], page, hasMore: false};
  }

  // Pull broad pool of critically & popularly acclaimed series across top_rated + high-vote discover
  const [top1, top2, top3, disc1, disc2] = await Promise.all([
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/top_rated', {language: apiLang, page: '1'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/top_rated', {language: apiLang, page: '2'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/top_rated', {language: apiLang, page: '3'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    discoverTvRaw(apiKey, {
      language: apiLang,
      sort_by: 'vote_average.desc',
      'vote_count.gte': '2000',
      without_genres: '10763,10767',
      page: '1',
    }).catch(() => []),
    discoverTvRaw(apiKey, {
      language: apiLang,
      sort_by: 'vote_count.desc',
      'vote_count.gte': '2500',
      without_genres: '10763,10767',
      page: '1',
    }).catch(() => []),
  ]);

  const pool = dedupeAndMapTvItems(
    [...(top1.results ?? []), ...(top2.results ?? []), ...(top3.results ?? []), ...disc1, ...disc2],
    lang,
    imageConfig,
  ).slice(0, 56);

  // Resolve real IMDb IDs in batches of 14
  const resolvedRows: Array<{item: TmdbMappedItem; score: number}> = [];
  for (let i = 0; i < pool.length; i += 14) {
    const batch = pool.slice(i, i + 14);
    const enrichedBatch = await Promise.all(
      batch.map(async ({mapped}) => {
        const imdbId = await fetchTvImdbId(apiKey, mapped.tmdbId);
        if (!imdbId) return null;
        const imdb = ratingsMap.get(imdbId);
        if (!imdb || imdb.rating < 8.0 || imdb.votes < 25000) return null;

        // Weighted IMDb rank score (rating primary, log-votes tiebreak)
        const weightedImdbScore = imdb.rating * 100 + Math.log10(imdb.votes) * 4;
        return {
          item: {
            ...mapped,
            imdbRating: Number(imdb.rating.toFixed(1)),
            imdbVotes: imdb.votes,
          },
          score: weightedImdbScore,
        };
      }),
    );
    for (const row of enrichedBatch) {
      if (row) resolvedRows.push(row);
    }
  }

  resolvedRows.sort((a, b) => b.score - a.score);
  const start = (page - 1) * pageSize;
  const slice = resolvedRows
    .slice(start, start + pageSize)
    .map((entry, idx) => ({...entry.item, rank: start + idx + 1}));

  const items = await enrichItemsWithTitleLogos(apiKey, slice, lang, imageConfig);
  return {
    configured: true,
    items,
    page,
    hasMore: page < 3 && resolvedRows.length > start + pageSize,
  };
}

async function fetchBingeWorthySeries(
  apiKey: string,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  page: number,
): Promise<PaginatedShelfResult> {
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const seasonPrefix = lang === 'en' ? 'Seasons' : 'Temporadas';

  const [popPage, votePage, acclaimedPage] = await Promise.all([
    discoverTvRaw(apiKey, {
      language: apiLang,
      sort_by: 'popularity.desc',
      'vote_count.gte': '700',
      'vote_average.gte': '7.2',
      without_genres: '10762,10763,10764,10767',
      page: String(page),
    }).catch(() => []),
    discoverTvRaw(apiKey, {
      language: apiLang,
      sort_by: 'vote_count.desc',
      'vote_count.gte': '1200',
      'vote_average.gte': '7.4',
      without_genres: '10762,10763,10764,10767',
      page: String(page),
    }).catch(() => []),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      '/tv/popular',
      {language: apiLang, page: String(page)},
      apiKey,
    )
      .then((d) => d.results ?? [])
      .catch(() => []),
  ]);

  const candidates = dedupeAndMapTvItems([...popPage, ...votePage, ...acclaimedPage], lang, imageConfig).slice(
    0,
    36,
  );

  const verified: Array<{item: TmdbMappedItem; score: number}> = [];
  for (let i = 0; i < candidates.length; i += 12) {
    const batch = candidates.slice(i, i + 12);
    const inspected = await Promise.all(
      batch.map(async ({raw, mapped}) => {
        const stats = await fetchTvSeasonStats(apiKey, mapped.tmdbId);
        if (!stats) return null;
        // Verifiable binge criteria: multi-season (>= 3 seasons) OR deep episode run (>= 24 episodes)
        if (stats.seasonsCount < 3 && stats.episodesCount < 24) return null;

        const completedBonus = stats.status === 'Ended' ? 22 : 0;
        const voteAvg = raw.vote_average ?? 7.0;
        const voteCount = raw.vote_count ?? 100;
        const bingeScore =
          Math.min(stats.seasonsCount, 12) * 10 +
          Math.min(stats.episodesCount, 150) * 0.35 +
          voteAvg * 9 +
          Math.log10(Math.max(10, voteCount)) * 5 +
          completedBonus;

        return {
          item: {
            ...mapped,
            seasonsCount: stats.seasonsCount,
            episodesCount: stats.episodesCount,
            duration: `${stats.seasonsCount} ${stats.seasonsCount === 1 ? (lang === 'en' ? 'Season' : 'Temporada') : seasonPrefix}`,
          },
          score: bingeScore,
        };
      }),
    );
    for (const row of inspected) {
      if (row) verified.push(row);
    }
  }

  verified.sort((a, b) => b.score - a.score);
  const sliced = verified
    .slice(0, pageSize)
    .map((entry, idx) => ({...entry.item, rank: (page - 1) * pageSize + idx + 1}));

  const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);
  return {
    configured: true,
    items,
    page,
    hasMore: page < 3 && (verified.length > pageSize || sliced.length >= 10),
  };
}

export async function fetchSeriesCategoryItems(
  apiKey: string,
  categoryId: SeriesCategoryId,
  lang: TmdbLang,
  page = 1,
): Promise<PaginatedShelfResult> {
  const safePage = Math.max(1, Math.min(3, Math.floor(page)));
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);

  if (categoryId === 'series_top_imdb') {
    return fetchTopImdbSeries(apiKey, lang, imageConfig, safePage);
  }

  if (categoryId === 'series_binge') {
    return fetchBingeWorthySeries(apiKey, lang, imageConfig, safePage);
  }

  let rawCandidates: TmdbRawItem[] = [];

  switch (categoryId) {
    case 'series_comedy': {
      rawCandidates = await discoverTvRaw(apiKey, {
        language: apiLang,
        with_genres: '35',
        without_genres: '10762,10763,10764,10767',
        sort_by: 'popularity.desc',
        'vote_count.gte': '150',
        page: String(safePage),
      });
      break;
    }

    case 'series_mystery_thriller': {
      const thrillerKeywords = await resolveKeywordPool(apiKey, [
        'thriller',
        'suspense',
        'psychological thriller',
      ]);
      const [mysteryCrime, thrillerTagged] = await Promise.all([
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '9648,80',
          without_genres: '10762,10763,10767',
          sort_by: 'popularity.desc',
          'vote_count.gte': '150',
          page: String(safePage),
        }),
        thrillerKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '9648|18|80',
              with_keywords: thrillerKeywords.join('|'),
              without_genres: '10762,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '100',
              page: String(safePage),
            })
          : Promise.resolve([]),
      ]);
      rawCandidates = [...mysteryCrime, ...thrillerTagged];
      break;
    }

    case 'series_best': {
      // Bayesian weighted rank combining vote_average and vote_count
      const [topRated, highVoted] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/tv/top_rated',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        discoverTvRaw(apiKey, {
          language: apiLang,
          sort_by: 'vote_average.desc',
          'vote_count.gte': '1500',
          without_genres: '10763,10767',
          page: String(safePage),
        }),
      ]);
      const combined = dedupeAndMapTvItems([...topRated, ...highVoted], lang, imageConfig);
      const m = 1000;
      const c = 7.4;
      const scored = combined
        .filter(({raw}) => (raw.vote_count ?? 0) >= 500 && (raw.vote_average ?? 0) >= 7.5)
        .map(({raw, mapped}) => {
          const v = raw.vote_count ?? 0;
          const r = raw.vote_average ?? 0;
          const bayesian = (v / (v + m)) * r + (m / (v + m)) * c;
          return {mapped, bayesian};
        })
        .sort((a, b) => b.bayesian - a.bayesian)
        .slice(0, pageSize)
        .map((entry, idx) => ({...entry.mapped, rank: (safePage - 1) * pageSize + idx + 1}));

      const items = await enrichItemsWithTitleLogos(apiKey, scored, lang, imageConfig);
      return {
        configured: true,
        items,
        page: safePage,
        hasMore: safePage < 3 && items.length >= 10,
      };
    }

    case 'series_drama': {
      rawCandidates = await discoverTvRaw(apiKey, {
        language: apiLang,
        with_genres: '18',
        without_genres: '10762,10763,10764,10767',
        sort_by: 'popularity.desc',
        'vote_count.gte': '200',
        page: String(safePage),
      });
      break;
    }

    case 'series_kids_family': {
      rawCandidates = await discoverTvRaw(apiKey, {
        language: apiLang,
        with_genres: '10762|10751',
        sort_by: 'popularity.desc',
        'vote_count.gte': '40',
        page: String(safePage),
      });
      break;
    }

    case 'series_action': {
      const actionKeywords = await resolveKeywordPool(apiKey, [
        'espionage',
        'martial arts',
        'special forces',
        'revenge',
        'assassin',
        'superhero',
      ]);
      const [liveAction, generalAction] = await Promise.all([
        actionKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '10759|80',
              with_keywords: actionKeywords.join('|'),
              without_genres: '16,10762,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '80',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10759',
          without_genres: '16,10762,10763,10767',
          sort_by: 'popularity.desc',
          'vote_count.gte': '150',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...liveAction, ...generalAction];
      break;
    }

    case 'series_documentary': {
      rawCandidates = await discoverTvRaw(apiKey, {
        language: apiLang,
        with_genres: '99',
        without_genres: '10767',
        sort_by: 'popularity.desc',
        'vote_count.gte': '35',
        page: String(safePage),
      });
      break;
    }

    case 'series_romance': {
      const romanceKeywords = await resolveKeywordPool(apiKey, [
        'romance',
        'romantic comedy',
        'love triangle',
        'forbidden love',
        'romantic drama',
      ]);
      const [kwMatches, genreMatches] = await Promise.all([
        romanceKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '18|35',
              with_keywords: romanceKeywords.join('|'),
              without_genres: '10762,10763,10764,10767,27,80,9648',
              sort_by: 'popularity.desc',
              'vote_count.gte': '60',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10749',
          without_genres: '10762,10763,10764,10767',
          sort_by: 'popularity.desc',
          'vote_count.gte': '40',
          page: String(safePage),
        }).catch(() => []),
      ]);
      rawCandidates = [...kwMatches, ...genreMatches];
      break;
    }

    case 'series_recently_added': {
      // Uses real TMDB recent release/episode air dates (first_air_date & on_the_air/airing_today)
      const today = isoDateDaysAgo(0);
      const minFirstAirDate = isoDateDaysAgo(365);
      const minAirDate = isoDateDaysAgo(60);

      const [onAir, airingToday, recentPremieres] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/tv/on_the_air',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/tv/airing_today',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        discoverTvRaw(apiKey, {
          language: apiLang,
          'first_air_date.gte': minFirstAirDate,
          'first_air_date.lte': today,
          'air_date.gte': minAirDate,
          'air_date.lte': today,
          without_genres: '10763,10767',
          sort_by: 'first_air_date.desc',
          'vote_count.gte': '15',
          page: String(safePage),
        }),
      ]);

      const merged = dedupeAndMapTvItems(
        [...recentPremieres, ...onAir, ...airingToday],
        lang,
        imageConfig,
      )
        .filter(({raw}) => {
          const date = raw.first_air_date || '';
          return Boolean(date && date <= today && (raw.vote_count ?? 0) >= 10);
        })
        .sort((a, b) =>
          (b.raw.first_air_date || '').localeCompare(a.raw.first_air_date || ''),
        )
        .slice(0, pageSize)
        .map((entry, idx) => ({...entry.mapped, rank: (safePage - 1) * pageSize + idx + 1}));

      const items = await enrichItemsWithTitleLogos(apiKey, merged, lang, imageConfig);
      return {
        configured: true,
        items,
        page: safePage,
        hasMore: safePage < 3 && items.length >= 10,
      };
    }

    case 'series_action_adventure': {
      const adventureKeywords = await resolveKeywordPool(apiKey, [
        'adventure',
        'survival',
        'expedition',
        'quest',
        'treasure',
      ]);
      const [advDisc, actionAdv] = await Promise.all([
        adventureKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '10759',
              with_keywords: adventureKeywords.join('|'),
              without_genres: '10762,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '80',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10759,10765',
          without_genres: '10762,10763,10767',
          sort_by: 'popularity.desc',
          'vote_count.gte': '120',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...advDisc, ...actionAdv];
      break;
    }

    case 'series_fantasy': {
      const fantasyKeywords = await resolveKeywordPool(apiKey, [
        'magic',
        'fantasy',
        'wizard',
        'dragon',
        'mythology',
        'witch',
        'supernatural',
      ]);
      const [kwFantasy, fallbackFantasy] = await Promise.all([
        fantasyKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '10765',
              with_keywords: fantasyKeywords.join('|'),
              without_genres: '10762,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '60',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10765,18',
          without_genres: '10762,10763,10767',
          sort_by: 'vote_average.desc',
          'vote_count.gte': '350',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...kwFantasy, ...fallbackFantasy];
      break;
    }

    case 'series_young_adult': {
      const yaKeywords = await resolveKeywordPool(apiKey, [
        'teen',
        'teenager',
        'high school',
        'coming of age',
        'young adult',
        'teen drama',
      ]);
      rawCandidates =
        yaKeywords.length > 0
          ? await discoverTvRaw(apiKey, {
              language: apiLang,
              with_keywords: yaKeywords.join('|'),
              without_genres: '10762,10763,10764,10767,99,80',
              sort_by: 'popularity.desc',
              'vote_count.gte': '80',
              page: String(safePage),
            })
          : await discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '18,35',
              without_genres: '10762,10763,10764,10767,99,80',
              sort_by: 'popularity.desc',
              'vote_count.gte': '200',
              page: String(safePage),
            });
      break;
    }

    case 'series_historical': {
      const histKeywords = await resolveKeywordPool(apiKey, [
        'historical',
        'period drama',
        'historical fiction',
        'royalty',
        'monarchy',
        'middle ages',
        'world war ii',
      ]);
      const [kwHist, warPolHist] = await Promise.all([
        histKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '18|10768',
              with_keywords: histKeywords.join('|'),
              without_genres: '10762,10763,10767,10765',
              sort_by: 'popularity.desc',
              'vote_count.gte': '50',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10768,18',
          without_genres: '10762,10763,10767',
          sort_by: 'popularity.desc',
          'vote_count.gte': '120',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...kwHist, ...warPolHist];
      break;
    }

    case 'series_sports': {
      const sportsKeywords = await resolveKeywordPool(apiKey, [
        'sports',
        'sport',
        'soccer',
        'football',
        'basketball',
        'boxing',
        'formula 1',
        'baseball',
      ]);
      rawCandidates =
        sportsKeywords.length > 0
          ? await discoverTvRaw(apiKey, {
              language: apiLang,
              with_keywords: sportsKeywords.join('|'),
              without_genres: '80,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '20',
              page: String(safePage),
            })
          : [];
      break;
    }

    case 'series_horror': {
      const horrorKeywords = await resolveKeywordPool(apiKey, [
        'horror',
        'supernatural horror',
        'haunted house',
        'zombie',
        'vampire',
        'demon',
        'slasher',
      ]);
      rawCandidates =
        horrorKeywords.length > 0
          ? await discoverTvRaw(apiKey, {
              language: apiLang,
              with_keywords: horrorKeywords.join('|'),
              without_genres: '35,10762,10763,10764,10767,99',
              sort_by: 'popularity.desc',
              'vote_count.gte': '60',
              page: String(safePage),
            })
          : [];
      break;
    }

    case 'series_scifi': {
      const scifiKeywords = await resolveKeywordPool(apiKey, [
        'science fiction',
        'space',
        'time travel',
        'dystopia',
        'alien',
        'cyberpunk',
        'artificial intelligence',
      ]);
      const [kwScifi, fallbackScifi] = await Promise.all([
        scifiKeywords.length > 0
          ? discoverTvRaw(apiKey, {
              language: apiLang,
              with_genres: '10765',
              with_keywords: scifiKeywords.join('|'),
              without_genres: '10762,10763,10767',
              sort_by: 'popularity.desc',
              'vote_count.gte': '80',
              page: String(safePage),
            })
          : Promise.resolve([]),
        discoverTvRaw(apiKey, {
          language: apiLang,
          with_genres: '10765',
          without_genres: '10762,10763,10767',
          sort_by: 'vote_count.desc',
          'vote_count.gte': '500',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...kwScifi, ...fallbackScifi];
      break;
    }

    case 'series_brazilian': {
      const brRaw = await discoverTvRaw(apiKey, {
        language: apiLang,
        with_origin_country: 'BR',
        without_genres: '10763,10767',
        sort_by: 'popularity.desc',
        'vote_count.gte': '5',
        page: String(safePage),
      });
      rawCandidates = brRaw.filter(
        (item) =>
          !item.origin_country?.length ||
          item.origin_country.includes('BR') ||
          item.original_language === 'pt',
      );
      break;
    }
  }

  const mapped = dedupeAndMapTvItems(rawCandidates, lang, imageConfig, (safePage - 1) * pageSize);
  const sliced = mapped
    .slice(0, pageSize)
    .map((entry, idx) => ({...entry.mapped, rank: (safePage - 1) * pageSize + idx + 1}));

  const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);
  return {
    configured: true,
    items,
    page: safePage,
    hasMore: safePage < 3 && (mapped.length > pageSize || sliced.length >= 10),
  };
}
