import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  fetchCatalogShelves,
  fetchTitleDetails,
  fetchTrendingItems,
  fetchTvSeasonEpisodes,
  resolveLang,
  searchTmdbItems,
  type TmdbCatalogShelf,
  type TmdbLang,
  type TmdbSeasonPayload,
} from './scripts/tmdbHelpers.ts';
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

  const catalogCache = new Map<TmdbLang, {expiresAt: number; shelves: TmdbCatalogShelf[]}>();

  app.get('/api/tmdb/catalog', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({configured: false, shelves: []});
      return;
    }

    const lang = resolveLang(req.query.lang);
    const cached = catalogCache.get(lang);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({configured: true, shelves: cached.shelves});
      return;
    }

    try {
      const shelves = await fetchCatalogShelves(apiKey, lang);
      catalogCache.set(lang, {expiresAt: Date.now() + 5 * 60 * 1000, shelves});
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

    try {
      const items = await fetchTrendingItems(apiKey, lang, mediaScope);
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

    try {
      const items = await searchTmdbItems(apiKey, safeQuery, lang);
      res.json({configured: true, items});
    } catch (err) {
      console.error('TMDB search failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_SEARCH_FAILED', items: []});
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

    try {
      const payload = await fetchTitleDetails(apiKey, rawMediaType, rawId, lang);
      res.json(payload);
    } catch (err) {
      console.error('TMDB details fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_DETAILS_FAILED'});
    }
  });

  const seasonCache = new Map<string, {expiresAt: number; payload: TmdbSeasonPayload}>();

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
    const cached = seasonCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      const payload = await fetchTvSeasonEpisodes(apiKey, rawId, rawSeason, lang);
      seasonCache.set(cacheKey, {expiresAt: Date.now() + 10 * 60 * 1000, payload});
      res.json(payload);
    } catch (err) {
      console.error('TMDB season fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_SEASON_FAILED', episodes: []});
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
        res.json({ok: true, service: 'kinoo-api', health: '/api/health'});
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kinoo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
