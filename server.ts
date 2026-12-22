import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  fetchBecauseWatchedItems,
  fetchCatalogShelves,
  fetchPersonCredits,
  fetchPersonDetails,
  fetchPersonalizedRecommendations,
  fetchTitleDetails,
  fetchTmdbImageConfiguration,
  fetchTrendingItems,
  fetchTvSeasonEpisodes,
  resolveLang,
  searchTmdbItems,
  type PaginatedShelfResult,
  type RecommendationAnchorInput,
  type TmdbCatalogShelf,
  type TmdbImageConfig,
  type TmdbLang,
  type TmdbMappedItem,
  type TmdbPersonCreditsResult,
  type TmdbPersonFullDetails,
  type TmdbSeasonPayload,
  type TmdbTitleDetails,
} from './scripts/tmdbHelpers.ts';
import {
  fetchSeriesCategoryItems,
  isSeriesCategoryId,
} from './scripts/seriesCatalog.ts';
import {
  fetchMovieCategoryItems,
  isMovieCategoryId,
} from './scripts/movieCatalog.ts';
import {
  EXTERNAL_CATEGORY_SPECS,
  fetchSpecialCategoryItems,
  getExternalCategorySpec,
  isSpecialFunctionalId,
  type SpecialCategoryResult,
} from './scripts/specialCatalog.ts';
import {DEFAULT_TMDB_IMAGE_CONFIG} from './src/lib/tmdbImages.ts';
import {createAuthRouter} from './server/authRoutes.ts';
import {apiCorsMiddleware} from './server/cors.ts';
import {isResendConfigured} from './server/resendClient.ts';
import {isSupabaseAdminConfigured} from './server/supabaseAdmin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getApiKey(): string | null {
  const key = process.env.TMDB_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

function getCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setBoundedCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number,
  maxEntries = 200,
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

function coalesceInFlight<T>(
  inFlight: Map<string, Promise<T>>,
  key: string,
  factory: () => Promise<T>,
): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = factory().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({limit: '32kb'}));

  app.use('/api', apiCorsMiddleware);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      tmdbConfigured: Boolean(getApiKey()),
      supabaseConfigured: isSupabaseAdminConfigured(),
      resendConfigured: isResendConfigured(),
    });
  });

  app.use('/api', createAuthRouter());

  const catalogCache = new Map<string, CacheEntry<TmdbCatalogShelf[]>>();
  const trendingCache = new Map<string, CacheEntry<TmdbMappedItem[]>>();
  const searchCache = new Map<string, CacheEntry<TmdbMappedItem[]>>();
  const personCreditsCache = new Map<string, CacheEntry<TmdbPersonCreditsResult>>();
  const personDetailsCache = new Map<string, CacheEntry<TmdbPersonFullDetails>>();
  const detailsCache = new Map<string, CacheEntry<TmdbTitleDetails>>();
  const ytCaptionsCache = new Map<string, CacheEntry<boolean>>();
  const seasonCache = new Map<string, CacheEntry<TmdbSeasonPayload>>();
  const personalizedCache = new Map<string, CacheEntry<PaginatedShelfResult>>();
  const becauseWatchedCache = new Map<string, CacheEntry<PaginatedShelfResult>>();
  const seriesCategoryCache = new Map<string, CacheEntry<PaginatedShelfResult>>();
  const movieCategoryCache = new Map<string, CacheEntry<PaginatedShelfResult>>();
  const specialCategoryCache = new Map<string, CacheEntry<SpecialCategoryResult>>();

  const catalogInFlight = new Map<string, Promise<TmdbCatalogShelf[]>>();
  const trendingInFlight = new Map<string, Promise<TmdbMappedItem[]>>();
  const searchInFlight = new Map<string, Promise<TmdbMappedItem[]>>();
  const personCreditsInFlight = new Map<string, Promise<TmdbPersonCreditsResult>>();
  const personDetailsInFlight = new Map<string, Promise<TmdbPersonFullDetails>>();
  const detailsInFlight = new Map<string, Promise<TmdbTitleDetails>>();
  const ytCaptionsInFlight = new Map<string, Promise<boolean | undefined>>();
  const seasonInFlight = new Map<string, Promise<TmdbSeasonPayload>>();
  const personalizedInFlight = new Map<string, Promise<PaginatedShelfResult>>();
  const becauseWatchedInFlight = new Map<string, Promise<PaginatedShelfResult>>();
  const seriesCategoryInFlight = new Map<string, Promise<PaginatedShelfResult>>();
  const movieCategoryInFlight = new Map<string, Promise<PaginatedShelfResult>>();
  const specialCategoryInFlight = new Map<string, Promise<SpecialCategoryResult>>();

  const checkYouTubeCaptions = async (videoId: string): Promise<boolean | undefined> => {
    const ytApiKey = process.env.YOUTUBE_API_KEY?.trim();
    if (!ytApiKey || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return undefined;

    const cached = getCachedValue(ytCaptionsCache, videoId);
    if (typeof cached === 'boolean') return cached;

    return coalesceInFlight(ytCaptionsInFlight, videoId, async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      try {
        const url = new URL('https://www.googleapis.com/youtube/v3/videos');
        url.searchParams.set('part', 'contentDetails');
        url.searchParams.set('id', videoId);
        url.searchParams.set('key', ytApiKey);
        const response = await fetch(url.toString(), {signal: controller.signal});
        if (!response.ok) return undefined;
        const data = (await response.json()) as {
          items?: Array<{contentDetails?: {caption?: string}}>;
        };
        const rawCaption = data.items?.[0]?.contentDetails?.caption;
        if (rawCaption !== 'true' && rawCaption !== 'false') return undefined;
        const hasCaptions = rawCaption === 'true';
        setBoundedCache(ytCaptionsCache, videoId, hasCaptions, 60 * 60 * 1000, 300);
        return hasCaptions;
      } catch {
        return undefined;
      } finally {
        clearTimeout(timeout);
      }
    });
  };

  app.get('/api/tmdb/configuration', async (_req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json({configured: false, configuration: DEFAULT_TMDB_IMAGE_CONFIG});
      return;
    }

    try {
      const configuration: TmdbImageConfig = await fetchTmdbImageConfiguration(apiKey);
      res.setHeader('Cache-Control', 'public, max-age=43200, stale-while-revalidate=86400');
      res.json({configured: true, configuration});
    } catch (err) {
      console.error('TMDB configuration fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({
        configured: true,
        error: 'TMDB_CONFIG_FAILED',
        configuration: DEFAULT_TMDB_IMAGE_CONFIG,
      });
    }
  });

  app.get('/api/tmdb/image-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let targetPath: string | null = null;
    try {
      const parsed = new URL(rawUrl);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'image.tmdb.org' &&
        /^\/t\/p\/(?:w92|w154|w185|w300|w342|w500|w780|original)\/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp)$/i.test(
          parsed.pathname,
        )
      ) {
        const fileName = parsed.pathname.split('/').pop();
        if (fileName) {
          targetPath = `https://image.tmdb.org/t/p/w300/${fileName}`;
        }
      }
    } catch {
      targetPath = null;
    }

    if (!targetPath) {
      res.status(400).json({error: 'INVALID_TMDB_IMAGE_URL'});
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(targetPath, {signal: controller.signal});
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(415).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
      res.send(buffer);
    } catch {
      res.status(502).end();
    } finally {
      clearTimeout(timeout);
    }
  });

  app.get('/api/tmdb/catalog', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, shelves: []});
      return;
    }

    const lang: TmdbLang = resolveLang(req.query.lang);
    const cached = getCachedValue(catalogCache, lang);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json({configured: true, shelves: cached});
      return;
    }

    try {
      const shelves = await coalesceInFlight(catalogInFlight, lang, async () => {
        const result = await fetchCatalogShelves(apiKey, lang);
        setBoundedCache(catalogCache, lang, result, 5 * 60 * 1000, 12);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json({configured: true, shelves});
    } catch (err) {
      console.error('TMDB catalog fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_CATALOG_FAILED', shelves: []});
    }
  });

  app.get('/api/tmdb/trending', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: []});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const rawType = req.query.type;
    const mediaScope: 'all' | 'movie' | 'tv' =
      rawType === 'movie' || rawType === 'tv' ? rawType : 'all';
    const cacheKey = `${mediaScope}:${lang}`;

    const cached = getCachedValue(trendingCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json({configured: true, items: cached});
      return;
    }

    try {
      const items = await coalesceInFlight(trendingInFlight, cacheKey, async () => {
        const result = await fetchTrendingItems(apiKey, lang, mediaScope);
        setBoundedCache(trendingCache, cacheKey, result, 5 * 60 * 1000, 30);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json({configured: true, items});
    } catch (err) {
      console.error('TMDB trending fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_FETCH_FAILED', items: []});
    }
  });

  app.get('/api/tmdb/search', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: []});
      return;
    }

    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery) {
      res.json({configured: true, items: []});
      return;
    }

    const safeQuery = rawQuery.slice(0, 80);
    const lang = resolveLang(req.query.lang);
    const cacheKey = `${lang}:${safeQuery.toLowerCase()}`;

    const cached = getCachedValue(searchCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=300');
      res.json({configured: true, items: cached});
      return;
    }

    try {
      const items = await coalesceInFlight(searchInFlight, cacheKey, async () => {
        const result = await searchTmdbItems(apiKey, safeQuery, lang);
        setBoundedCache(searchCache, cacheKey, result, 3 * 60 * 1000, 120);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=300');
      res.json({configured: true, items});
    } catch (err) {
      console.error('TMDB search failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_SEARCH_FAILED', items: []});
    }
  });

  app.get('/api/tmdb/person/credits', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: []});
      return;
    }

    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    const parsedId = /^\d{1,10}$/.test(rawId) ? Number(rawId) : undefined;
    const rawName = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';
    if (!parsedId && !rawName) {
      res.status(400).json({error: 'INVALID_PARAMS', items: []});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const cacheKey = `${lang}:${parsedId ? `id-${parsedId}` : `name-${rawName.toLowerCase()}`}`;

    const cached = getCachedValue(personCreditsCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(personCreditsInFlight, cacheKey, async () => {
        const result = await fetchPersonCredits(apiKey, {id: parsedId, name: rawName, lang});
        setBoundedCache(personCreditsCache, cacheKey, result, 10 * 60 * 1000, 120);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json(payload);
    } catch (err) {
      console.error('TMDB person credits failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_PERSON_CREDITS_FAILED', items: []});
    }
  });

  app.get('/api/tmdb/person/details', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, knownFor: [], images: []});
      return;
    }

    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    const parsedId = /^\d{1,10}$/.test(rawId) ? Number(rawId) : undefined;
    const rawName = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';
    if (!parsedId && !rawName) {
      res.status(400).json({error: 'INVALID_PARAMS', knownFor: [], images: []});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const cacheKey = `${lang}:${parsedId ? `id-${parsedId}` : `name-${rawName.toLowerCase()}`}`;

    const cached = getCachedValue(personDetailsCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(personDetailsInFlight, cacheKey, async () => {
        const result = await fetchPersonDetails(apiKey, {id: parsedId, name: rawName, lang});
        setBoundedCache(personDetailsCache, cacheKey, result, 15 * 60 * 1000, 120);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error('TMDB person details failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_PERSON_DETAILS_FAILED', knownFor: [], images: []});
    }
  });

  app.get('/api/tmdb/details/:mediaType/:id', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false});
      return;
    }

    const rawMediaType = req.params.mediaType;
    const rawId = req.params.id;
    if ((rawMediaType !== 'movie' && rawMediaType !== 'tv') || !/^\d{1,10}$/.test(rawId)) {
      res.status(400).json({error: 'INVALID_PARAMS'});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const cacheKey = `${rawMediaType}:${rawId}:${lang}`;

    const cached = getCachedValue(detailsCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(detailsInFlight, cacheKey, async () => {
        const result = await fetchTitleDetails(apiKey, rawMediaType, rawId, lang);
        if (result.trailerKey) {
          const verifiedCaptions = await checkYouTubeCaptions(result.trailerKey);
          if (typeof verifiedCaptions === 'boolean') {
            result.hasCaptions = verifiedCaptions;
          }
        }
        setBoundedCache(detailsCache, cacheKey, result, 10 * 60 * 1000, 200);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error('TMDB details fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_DETAILS_FAILED'});
    }
  });

  app.get('/api/tmdb/tv/:id/season/:season', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, episodes: []});
      return;
    }

    const rawId = req.params.id;
    const rawSeason = req.params.season;
    if (!/^\d{1,10}$/.test(rawId) || !/^\d{1,3}$/.test(rawSeason)) {
      res.status(400).json({error: 'INVALID_PARAMS'});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const cacheKey = `${rawId}:${rawSeason}:${lang}`;
    const cached = getCachedValue(seasonCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(seasonInFlight, cacheKey, async () => {
        const result = await fetchTvSeasonEpisodes(apiKey, rawId, rawSeason, lang);
        setBoundedCache(seasonCache, cacheKey, result, 10 * 60 * 1000, 200);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error('TMDB season fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_SEASON_FAILED', episodes: []});
    }
  });

  app.post('/api/tmdb/recommendations', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: [], page: 1, hasMore: false});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const targetType: 'movie' | 'tv' = body.targetType === 'tv' ? 'tv' : 'movie';
    const lang = resolveLang(body.lang);
    const rawPage = Number(body.page);
    const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 3 ? rawPage : 1;

    const rawAnchors = Array.isArray(body.anchors) ? body.anchors : [];
    const anchors: RecommendationAnchorInput[] = rawAnchors
      .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
      .map((entry) => ({
        tmdbId: Number(entry.tmdbId),
        mediaType: (entry.mediaType === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv',
        weight:
          typeof entry.weight === 'number' && Number.isFinite(entry.weight)
            ? Math.max(1, Math.min(200, entry.weight))
            : 25,
        genreIds: Array.isArray(entry.genreIds)
          ? entry.genreIds.filter(
              (gid): gid is number => typeof gid === 'number' && Number.isInteger(gid),
            )
          : undefined,
      }))
      .filter((a) => Number.isInteger(a.tmdbId) && a.tmdbId > 0)
      .slice(0, 8);

    const preferredGenreIds = Array.isArray(body.preferredGenreIds)
      ? body.preferredGenreIds
          .filter((gid): gid is number => typeof gid === 'number' && Number.isInteger(gid))
          .slice(0, 8)
      : [];
    const excludeIds = Array.isArray(body.excludeIds)
      ? body.excludeIds
          .filter((id): id is string => typeof id === 'string' && /^(movie|tv)-\d{1,10}$/.test(id))
          .slice(0, 80)
      : [];
    const dislikedIds = Array.isArray(body.dislikedIds)
      ? body.dislikedIds
          .filter((id): id is string => typeof id === 'string' && /^(movie|tv)-\d{1,10}$/.test(id))
          .slice(0, 80)
      : [];

    if (anchors.length === 0 && preferredGenreIds.length === 0) {
      res.json({configured: true, items: [], page, hasMore: false});
      return;
    }

    const cacheKey = JSON.stringify({
      targetType,
      lang,
      page,
      anchors: anchors.map((a) => `${a.mediaType}:${a.tmdbId}:${Math.round(a.weight)}`),
      preferredGenreIds,
      excludeIds,
      dislikedIds,
    });

    const cached = getCachedValue(personalizedCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'private, max-age=180');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(personalizedInFlight, cacheKey, async () => {
        const result = await fetchPersonalizedRecommendations(apiKey, {
          targetType,
          anchors,
          preferredGenreIds,
          excludeIds,
          dislikedIds,
          lang,
          page,
        });
        setBoundedCache(personalizedCache, cacheKey, result, 5 * 60 * 1000, 120);
        return result;
      });
      res.setHeader('Cache-Control', 'private, max-age=180');
      res.json(payload);
    } catch (err) {
      console.error(
        'TMDB personalized recs failed:',
        err instanceof Error ? err.message : 'unknown',
      );
      res.status(502).json({
        configured: true,
        error: 'TMDB_RECOMMENDATIONS_FAILED',
        items: [],
        page,
        hasMore: false,
      });
    }
  });

  app.get('/api/tmdb/because-watched/:mediaType/:id', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: [], page: 1, hasMore: false});
      return;
    }

    const rawMediaType = req.params.mediaType;
    const rawId = req.params.id;
    if ((rawMediaType !== 'movie' && rawMediaType !== 'tv') || !/^\d{1,10}$/.test(rawId)) {
      res.status(400).json({error: 'INVALID_PARAMS'});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const rawPage = Number(req.query.page ?? 1);
    const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 3 ? rawPage : 1;
    const excludeRaw = typeof req.query.exclude === 'string' ? req.query.exclude : '';
    const excludeIds = excludeRaw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^(movie|tv)-\d{1,10}$/.test(s))
      .slice(0, 80);

    const cacheKey = `${rawMediaType}:${rawId}:${lang}:${page}:${excludeIds.join(',')}`;
    const cached = getCachedValue(becauseWatchedCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(becauseWatchedInFlight, cacheKey, async () => {
        const result = await fetchBecauseWatchedItems(
          apiKey,
          rawMediaType,
          Number(rawId),
          lang,
          page,
          excludeIds,
        );
        setBoundedCache(becauseWatchedCache, cacheKey, result, 8 * 60 * 1000, 160);
        return result;
      });
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.json(payload);
    } catch (err) {
      console.error(
        'TMDB because-watched fetch failed:',
        err instanceof Error ? err.message : 'unknown',
      );
      res.status(502).json({
        configured: true,
        error: 'TMDB_BECAUSE_WATCHED_FAILED',
        items: [],
        page,
        hasMore: false,
      });
    }
  });

  app.get('/api/tmdb/series-category/:categoryId', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: [], page: 1, hasMore: false});
      return;
    }

    const rawCategoryId = typeof req.params.categoryId === 'string' ? req.params.categoryId.trim() : '';
    if (!isSeriesCategoryId(rawCategoryId)) {
      res.status(400).json({error: 'INVALID_SERIES_CATEGORY', items: [], page: 1, hasMore: false});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const rawPage = Number(req.query.page ?? 1);
    const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 3 ? rawPage : 1;
    const cacheKey = `${rawCategoryId}:${lang}:${page}`;

    const cached = getCachedValue(seriesCategoryCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(seriesCategoryInFlight, cacheKey, async () => {
        const result = await fetchSeriesCategoryItems(apiKey, rawCategoryId, lang, page);
        const ttl = rawCategoryId === 'series_top_imdb' ? 30 * 60 * 1000 : 15 * 60 * 1000;
        setBoundedCache(seriesCategoryCache, cacheKey, result, ttl, 180);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error(
        `TMDB series category (${rawCategoryId}) failed:`,
        err instanceof Error ? err.message : 'unknown',
      );
      res.status(502).json({
        configured: true,
        error: 'TMDB_SERIES_CATEGORY_FAILED',
        items: [],
        page,
        hasMore: false,
      });
    }
  });

  app.get('/api/tmdb/movie-category/:categoryId', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, items: [], page: 1, hasMore: false});
      return;
    }

    const rawCategoryId = typeof req.params.categoryId === 'string' ? req.params.categoryId.trim() : '';
    if (!isMovieCategoryId(rawCategoryId)) {
      res.status(400).json({error: 'INVALID_MOVIE_CATEGORY', items: [], page: 1, hasMore: false});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const rawPage = Number(req.query.page ?? 1);
    const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 3 ? rawPage : 1;
    const cacheKey = `${rawCategoryId}:${lang}:${page}`;

    const cached = getCachedValue(movieCategoryCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(movieCategoryInFlight, cacheKey, async () => {
        const result = await fetchMovieCategoryItems(apiKey, rawCategoryId, lang, page);
        const ttl = rawCategoryId === 'movies_top_imdb' ? 30 * 60 * 1000 : 15 * 60 * 1000;
        setBoundedCache(movieCategoryCache, cacheKey, result, ttl, 200);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error(
        `TMDB movie category (${rawCategoryId}) failed:`,
        err instanceof Error ? err.message : 'unknown',
      );
      res.status(502).json({
        configured: true,
        error: 'TMDB_MOVIE_CATEGORY_FAILED',
        items: [],
        page,
        hasMore: false,
      });
    }
  });

  app.get('/api/tmdb/external-capabilities', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      categories: EXTERNAL_CATEGORY_SPECS,
    });
  });

  app.get('/api/tmdb/special-category/:categoryId', async (req: Request, res: Response) => {
    const rawCategoryId = typeof req.params.categoryId === 'string' ? req.params.categoryId.trim() : '';

    const externalSpec = getExternalCategorySpec(rawCategoryId);
    if (externalSpec) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json({
        configured: false,
        functional: false,
        dependencyType: externalSpec.dependencyType,
        requiredIntegration: externalSpec.requiredIntegration,
        items: [],
        page: 1,
        hasMore: false,
      });
      return;
    }

    if (!isSpecialFunctionalId(rawCategoryId)) {
      res.status(400).json({
        error: 'INVALID_SPECIAL_CATEGORY',
        configured: false,
        functional: false,
        items: [],
        page: 1,
        hasMore: false,
      });
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        configured: false,
        functional: false,
        items: [],
        page: 1,
        hasMore: false,
      });
      return;
    }

    const lang = resolveLang(req.query.lang);
    const rawPage = Number(req.query.page ?? 1);
    const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 3 ? rawPage : 1;
    const cacheKey = `${rawCategoryId}:${lang}:${page}`;

    const cached = getCachedValue(specialCategoryCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(cached);
      return;
    }

    try {
      const payload = await coalesceInFlight(specialCategoryInFlight, cacheKey, async () => {
        const result = await fetchSpecialCategoryItems(apiKey, rawCategoryId, lang, page);
        const ttl =
          rawCategoryId === 'special_top10_brazil' || rawCategoryId === 'special_james_bond'
            ? 30 * 60 * 1000
            : 15 * 60 * 1000;
        setBoundedCache(specialCategoryCache, cacheKey, result, ttl, 160);
        return result;
      });
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');
      res.json(payload);
    } catch (err) {
      console.error(
        `TMDB special category (${rawCategoryId}) failed:`,
        err instanceof Error ? err.message : 'unknown',
      );
      res.status(502).json({
        configured: true,
        functional: false,
        error: 'TMDB_SPECIAL_CATEGORY_FAILED',
        items: [],
        page,
        hasMore: false,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'NOT_FOUND'});
  });

  if (!IS_PRODUCTION) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.json({ok: true, service: 'kalifix-api', health: '/api/health'});
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kalifix server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
