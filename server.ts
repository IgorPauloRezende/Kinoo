import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

const LANG_MAP: Record<string, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
};

const MOVIE_GENRES_PT: Record<number, string> = {
  28: 'Ação',
  12: 'Aventura',
  16: 'Animação',
  35: 'Comédia',
  80: 'Crime',
  99: 'Documentário',
  18: 'Drama',
  10751: 'Família',
  14: 'Fantasia',
  36: 'História',
  27: 'Terror',
  10402: 'Música',
  9648: 'Mistério',
  10749: 'Romance',
  878: 'Ficção Científica',
  10770: 'Cinema TV',
  53: 'Suspense',
  10752: 'Guerra',
  37: 'Faroeste',
  10759: 'Ação e Aventura',
  10762: 'Kids',
  10765: 'Sci-Fi e Fantasia',
  10768: 'Guerra e Política',
};

const MOVIE_GENRES_EN: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10765: 'Sci-Fi & Fantasy',
  10768: 'War & Politics',
};

const MOVIE_GENRES_ES: Record<number, string> = {
  28: 'Acción',
  12: 'Aventura',
  16: 'Animación',
  35: 'Comedia',
  80: 'Crimen',
  99: 'Documental',
  18: 'Drama',
  10751: 'Familia',
  14: 'Fantasía',
  36: 'Historia',
  27: 'Terror',
  10402: 'Música',
  9648: 'Misterio',
  10749: 'Romance',
  878: 'Ciencia ficción',
  10770: 'Película de TV',
  53: 'Suspenso',
  10752: 'Bélica',
  37: 'Western',
  10759: 'Acción y Aventura',
  10762: 'Infantil',
  10765: 'Sci-Fi y Fantasía',
  10768: 'Guerra y Política',
};

interface TmdbRawItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  vote_average?: number;
  adult?: boolean;
}

function getApiKey(): string | null {
  const key = process.env.TMDB_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

function sanitizeImagePath(
  rawPath: unknown,
  size: 'w500' | 'w780' | 'w1280' | 'original',
): string | undefined {
  if (typeof rawPath !== 'string') return undefined;
  if (!/^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(rawPath)) return undefined;
  const resolvedSize = rawPath.toLowerCase().endsWith('.svg') ? 'original' : size;
  return `${TMDB_IMAGE_BASE}/${resolvedSize}${rawPath}`;
}

interface TmdbLogoItem {
  file_path?: string;
  iso_639_1?: string | null;
  aspect_ratio?: number;
  vote_average?: number;
}

function pickTitleLogo(
  logos: TmdbLogoItem[] | undefined,
  lang: 'pt' | 'en' | 'es',
): string | undefined {
  if (!Array.isArray(logos) || logos.length === 0) return undefined;

  let bestUrl: string | undefined;
  let bestScore = -Infinity;

  for (const logo of logos) {
    const url = sanitizeImagePath(logo.file_path, 'w500');
    if (!url) continue;

    let score = 0;
    if (logo.iso_639_1 === lang) score += 100;
    else if (logo.iso_639_1 === 'en') score += 50;
    else if (logo.iso_639_1 === null || logo.iso_639_1 === '') score += 30;
    else score += 10;

    const lowerPath = logo.file_path?.toLowerCase() ?? '';
    if (lowerPath.endsWith('.png') || lowerPath.endsWith('.webp')) {
      score += 20;
    }

    if (typeof logo.aspect_ratio === 'number' && logo.aspect_ratio >= 1.2 && logo.aspect_ratio <= 6) {
      score += 15;
    }

    if (typeof logo.vote_average === 'number') {
      score += logo.vote_average;
    }

    if (score > bestScore) {
      bestScore = score;
      bestUrl = url;
    }
  }

  return bestUrl;
}

function resolveLang(raw: unknown): 'pt' | 'en' | 'es' {
  if (raw === 'en' || raw === 'es') return raw;
  return 'pt';
}

function formatGenreLabel(
  genreIds: number[] | undefined,
  mediaType: 'movie' | 'tv',
  lang: 'pt' | 'en' | 'es',
): string {
  const dict =
    lang === 'en' ? MOVIE_GENRES_EN : lang === 'es' ? MOVIE_GENRES_ES : MOVIE_GENRES_PT;
  const typeLabel =
    lang === 'en'
      ? mediaType === 'tv'
        ? 'Series'
        : 'Movie'
      : lang === 'es'
        ? mediaType === 'tv'
          ? 'Serie'
          : 'Película'
        : mediaType === 'tv'
          ? 'Série'
          : 'Filme';

  const firstGenre = Array.isArray(genreIds)
    ? genreIds.map((id) => dict[id]).find((name): name is string => Boolean(name))
    : undefined;

  return firstGenre ? `${firstGenre} · ${typeLabel}` : typeLabel;
}

function formatRuntime(minutes: number | undefined, seasons: number | undefined, mediaType: 'movie' | 'tv', lang: 'pt' | 'en' | 'es'): string {
  if (mediaType === 'tv') {
    const count = typeof seasons === 'number' && seasons > 0 ? seasons : 1;
    if (lang === 'en') return `${count} ${count === 1 ? 'Season' : 'Seasons'}`;
    return `${count} ${count === 1 ? 'Temporada' : 'Temporadas'}`;
  }
  if (typeof minutes === 'number' && minutes > 0) {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}min`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}min`;
  }
  return lang === 'en' ? 'Feature' : lang === 'es' ? 'Película' : 'Filme';
}

async function fetchTmdbJson<T>(
  endpoint: string,
  params: Record<string, string>,
  apiKey: string,
): Promise<T> {
  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', apiKey);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {Accept: 'application/json'},
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`TMDB upstream status ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function mapRawItem(
  item: TmdbRawItem,
  rank: number,
  forcedType: 'movie' | 'tv' | undefined,
  lang: 'pt' | 'en' | 'es',
) {
  if (typeof item.id !== 'number' || !Number.isInteger(item.id) || item.id <= 0) return null;
  const mediaType: 'movie' | 'tv' =
    forcedType ?? (item.media_type === 'tv' ? 'tv' : 'movie');
  const title = (item.title || item.name || '').trim();
  const dateStr = item.release_date || item.first_air_date || '';
  const year = /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : '';
  const poster = sanitizeImagePath(item.poster_path, 'w780');
  const backdrop = sanitizeImagePath(item.backdrop_path, 'w1280');

  if (!poster || !title) return null;

  const fallbackSynopsis =
    lang === 'en'
      ? 'Available to stream in high definition and 4K HDR on Kinoo.'
      : lang === 'es'
        ? 'Disponible para ver en alta definición y 4K HDR en Kinoo.'
        : 'Disponível para assistir em alta definição e 4K HDR na Kinoo.';

  return {
    id: `${mediaType}-${item.id}`,
    tmdbId: item.id,
    mediaType,
    rank,
    title,
    genre: formatGenreLabel(item.genre_ids, mediaType, lang),
    year,
    rating: item.adult ? '18+' : '',
    duration: '',
    voteAverage: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : undefined,
    synopsis: (item.overview || '').trim() || fallbackSynopsis,
    poster,
    backdrop,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, tmdbConfigured: Boolean(getApiKey())});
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
      const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
        `/trending/${mediaScope}/week`,
        {language: LANG_MAP[lang]},
        apiKey,
      );

      const items = (data.results ?? [])
        .filter((r) => (r.media_type === 'movie' || r.media_type === 'tv' || mediaScope !== 'all'))
        .map((r, idx) =>
          mapRawItem(r, idx + 1, mediaScope === 'all' ? undefined : mediaScope, lang),
        )
        .filter((mapped): mapped is NonNullable<typeof mapped> => Boolean(mapped))
        .slice(0, 10)
        .map((item, idx) => ({...item, rank: idx + 1}));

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
      const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
        '/search/multi',
        {
          query: safeQuery,
          language: LANG_MAP[lang],
          include_adult: 'false',
          page: '1',
        },
        apiKey,
      );

      const items = (data.results ?? [])
        .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
        .map((r, idx) => mapRawItem(r, idx + 1, undefined, lang))
        .filter((mapped): mapped is NonNullable<typeof mapped> => Boolean(mapped))
        .slice(0, 10)
        .map((item, idx) => ({...item, rank: idx + 1}));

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
    const appendToResponse =
      rawMediaType === 'movie'
        ? 'videos,credits,images,release_dates'
        : 'videos,credits,images,content_ratings';
    const includeImageLang = lang === 'en' ? 'en,null' : `${lang},en,null`;

    try {
      const details = await fetchTmdbJson<{
        id: number;
        title?: string;
        name?: string;
        overview?: string;
        backdrop_path?: string | null;
        poster_path?: string | null;
        release_date?: string;
        first_air_date?: string;
        runtime?: number;
        number_of_seasons?: number;
        genres?: Array<{id: number; name: string}>;
        vote_average?: number;
        tagline?: string;
        videos?: {
          results?: Array<{key?: string; site?: string; type?: string; official?: boolean}>;
        };
        credits?: {
          cast?: Array<{name?: string}>;
        };
        images?: {
          logos?: TmdbLogoItem[];
        };
        release_dates?: {
          results?: Array<{
            iso_3166_1?: string;
            release_dates?: Array<{certification?: string}>;
          }>;
        };
        content_ratings?: {
          results?: Array<{iso_3166_1?: string; rating?: string}>;
        };
      }>(
        `/${rawMediaType}/${rawId}`,
        {
          language: LANG_MAP[lang],
          append_to_response: appendToResponse,
          include_image_language: includeImageLang,
          include_video_language: includeImageLang,
        },
        apiKey,
      );

      let rating = '';
      if (rawMediaType === 'movie') {
        const regions = details.release_dates?.results ?? [];
        const preferred =
          regions.find((r) => r.iso_3166_1 === 'BR') ??
          regions.find((r) => r.iso_3166_1 === 'US');
        const cert = preferred?.release_dates?.find((d) => d.certification?.trim())?.certification?.trim();
        if (cert) {
          rating = /^\d+$/.test(cert) ? `${cert}+` : cert === 'L' ? 'Livre' : cert;
        }
      } else {
        const regions = details.content_ratings?.results ?? [];
        const preferred =
          regions.find((r) => r.iso_3166_1 === 'BR') ??
          regions.find((r) => r.iso_3166_1 === 'US');
        const cert = preferred?.rating?.trim();
        if (cert) {
          rating = /^\d+$/.test(cert) ? `${cert}+` : cert === 'L' ? 'Livre' : cert;
        }
      }

      const videos = details.videos?.results ?? [];
      const trailer =
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
        videos.find((v) => v.site === 'YouTube');
      const trailerKey =
        trailer?.key && /^[a-zA-Z0-9_-]{6,20}$/.test(trailer.key) ? trailer.key : undefined;

      const cast = (details.credits?.cast ?? [])
        .map((c) => c.name?.trim())
        .filter((name): name is string => Boolean(name))
        .slice(0, 4);

      const typeLabel =
        lang === 'en'
          ? rawMediaType === 'tv'
            ? 'Series'
            : 'Movie'
          : lang === 'es'
            ? rawMediaType === 'tv'
              ? 'Serie'
              : 'Película'
            : rawMediaType === 'tv'
              ? 'Série'
              : 'Filme';

      const genreNames = (details.genres ?? [])
        .map((g) => g.name.trim())
        .filter(Boolean)
        .slice(0, 2);

      const dateStr = details.release_date || details.first_air_date || '';
      const year = /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : undefined;

      res.json({
        configured: true,
        title: (details.title || details.name || '').trim() || undefined,
        synopsis: (details.overview || '').trim() || undefined,
        tagline: (details.tagline || '').trim() || undefined,
        year,
        rating: rating || undefined,
        duration: formatRuntime(details.runtime, details.number_of_seasons, rawMediaType, lang),
        genre: [...genreNames, typeLabel].join(' · '),
        voteAverage:
          typeof details.vote_average === 'number'
            ? Number(details.vote_average.toFixed(1))
            : undefined,
        backdrop: sanitizeImagePath(details.backdrop_path, 'w1280'),
        poster: sanitizeImagePath(details.poster_path, 'w500'),
        titleLogo: pickTitleLogo(details.images?.logos, lang),
        trailerKey,
        cast,
      });
    } catch (err) {
      console.error('TMDB details fetch failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({configured: true, error: 'TMDB_DETAILS_FAILED'});
    }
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
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kinoo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
