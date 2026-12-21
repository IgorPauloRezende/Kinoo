import {
  buildTmdbImageUrl,
  DEFAULT_TMDB_IMAGE_CONFIG,
  normalizeTmdbFilePath,
  type TmdbImageConfig,
  type TmdbImagePurpose,
} from '../src/lib/tmdbImages.ts';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export type TmdbLang = 'pt' | 'en' | 'es';
export type TmdbMediaScope = 'all' | 'movie' | 'tv';
export type {TmdbImageConfig};

export const LANG_MAP: Record<TmdbLang, string> = {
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

export interface TmdbRawItem {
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
  vote_count?: number;
  popularity?: number;
  origin_country?: string[];
  original_language?: string;
  adult?: boolean;
}

interface TmdbLogoItem {
  file_path?: string;
  iso_639_1?: string | null;
  iso_3166_1?: string | null;
  aspect_ratio?: number;
  vote_average?: number;
  vote_count?: number;
  width?: number;
  height?: number;
}

interface TmdbPosterItem {
  file_path?: string;
  iso_639_1?: string | null;
  iso_3166_1?: string | null;
  aspect_ratio?: number;
  vote_average?: number;
  vote_count?: number;
  width?: number;
  height?: number;
}

interface TmdbBackdropItem {
  file_path?: string;
  iso_639_1?: string | null;
  iso_3166_1?: string | null;
  aspect_ratio?: number;
  vote_average?: number;
  vote_count?: number;
  width?: number;
  height?: number;
}

export interface TmdbMappedItem {
  id: string;
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  rank: number;
  title: string;
  genre: string;
  year: string;
  rating: string;
  duration: string;
  voteAverage?: number;
  imdbRating?: number;
  imdbVotes?: number;
  seasonsCount?: number;
  episodesCount?: number;
  genreIds?: number[];
  runtimeMinutes?: number;
  synopsis: string;
  poster: string;
  posterThumb?: string;
  posterClean?: string;
  backdrop?: string;
  backdropCard?: string;
  titleLogo?: string;
  titleLogoHigh?: string;
}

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
  configured: boolean;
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

export interface TmdbPersonCreditsResult {
  configured: boolean;
  person?: {
    id: number;
    name: string;
    profileUrl?: string;
    department?: string;
  };
  items: TmdbMappedItem[];
}

export interface TmdbPersonImageItem {
  url: string;
  thumbUrl: string;
  aspectRatio?: number;
  width?: number;
  height?: number;
}

export interface TmdbPersonFullDetails {
  configured: boolean;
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
  knownFor: TmdbMappedItem[];
  images: TmdbPersonImageItem[];
}

export interface TmdbTitleDetails {
  configured: boolean;
  title?: string;
  synopsis?: string;
  tagline?: string;
  year?: string;
  rating?: string;
  duration: string;
  genre: string;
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
  cast: string[];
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
  recommendations?: TmdbMappedItem[];
}

export interface TmdbSnapshot {
  generatedAt: string;
  configuration?: TmdbImageConfig;
  trending: Record<TmdbLang, Record<TmdbMediaScope, TmdbMappedItem[]>>;
  catalog: Record<TmdbLang, TmdbMappedItem[]>;
  details: Record<string, Partial<Record<TmdbLang, TmdbTitleDetails>>>;
}

export function resolveLang(raw: unknown): TmdbLang {
  if (raw === 'en' || raw === 'es') return raw;
  return 'pt';
}

const IMAGE_CONFIG_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
let cachedImageConfig: {config: TmdbImageConfig; expiresAt: number} | null = null;
let imageConfigInFlight: Promise<TmdbImageConfig> | null = null;

function sanitizeSizeList(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => /^(w\d+|h\d+|original)$/i.test(entry));
  return cleaned.length > 0 ? cleaned : fallback;
}

export async function fetchTmdbImageConfiguration(apiKey: string): Promise<TmdbImageConfig> {
  const now = Date.now();
  if (cachedImageConfig && now < cachedImageConfig.expiresAt) {
    return cachedImageConfig.config;
  }

  if (imageConfigInFlight) {
    return imageConfigInFlight;
  }

  imageConfigInFlight = (async () => {
    try {
      const data = await fetchTmdbJson<{
        images?: {
          secure_base_url?: string;
          base_url?: string;
          backdrop_sizes?: unknown;
          poster_sizes?: unknown;
          still_sizes?: unknown;
          profile_sizes?: unknown;
          logo_sizes?: unknown;
        };
      }>('/configuration', {}, apiKey);

      const rawBase = data.images?.secure_base_url || data.images?.base_url || DEFAULT_TMDB_IMAGE_CONFIG.secureBaseUrl;
      const secureBaseUrl = rawBase.replace(/^http:\/\//i, 'https://');
      const normalizedBase = secureBaseUrl.endsWith('/') ? secureBaseUrl : `${secureBaseUrl}/`;

      const config: TmdbImageConfig = {
        secureBaseUrl: normalizedBase,
        backdropSizes: sanitizeSizeList(data.images?.backdrop_sizes, DEFAULT_TMDB_IMAGE_CONFIG.backdropSizes),
        posterSizes: sanitizeSizeList(data.images?.poster_sizes, DEFAULT_TMDB_IMAGE_CONFIG.posterSizes),
        stillSizes: sanitizeSizeList(data.images?.still_sizes, DEFAULT_TMDB_IMAGE_CONFIG.stillSizes),
        profileSizes: sanitizeSizeList(data.images?.profile_sizes, DEFAULT_TMDB_IMAGE_CONFIG.profileSizes),
        logoSizes: sanitizeSizeList(data.images?.logo_sizes, DEFAULT_TMDB_IMAGE_CONFIG.logoSizes),
        source: 'api',
        fetchedAt: Date.now(),
      };

      cachedImageConfig = {
        config,
        expiresAt: Date.now() + IMAGE_CONFIG_CACHE_TTL_MS,
      };
      return config;
    } catch {
      return cachedImageConfig?.config ?? DEFAULT_TMDB_IMAGE_CONFIG;
    } finally {
      imageConfigInFlight = null;
    }
  })();

  return imageConfigInFlight;
}

export function sanitizeImagePath(
  rawPath: unknown,
  purposeOrSize: TmdbImagePurpose | 'w500' | 'w780' | 'w1280' | 'original',
  category: 'poster' | 'backdrop' | 'still' | 'profile' | 'logo' = 'backdrop',
  config: TmdbImageConfig = DEFAULT_TMDB_IMAGE_CONFIG,
): string | undefined {
  const filePath = normalizeTmdbFilePath(rawPath);
  if (!filePath) return undefined;
  if (
    purposeOrSize === 'w500' ||
    purposeOrSize === 'w780' ||
    purposeOrSize === 'w1280' ||
    purposeOrSize === 'original'
  ) {
    const inferredPurpose: TmdbImagePurpose =
      purposeOrSize === 'original'
        ? 'hero'
        : purposeOrSize === 'w1280'
          ? 'card-landscape'
          : purposeOrSize === 'w780'
            ? 'card-poster'
            : 'logo-card';
    return buildTmdbImageUrl(filePath, category, inferredPurpose, config);
  }
  return buildTmdbImageUrl(filePath, category, purposeOrSize, config);
}

const PREFERRED_IMAGE_REGIONS: Record<TmdbLang, readonly string[]> = {
  pt: ['BR', 'PT'],
  en: ['US', 'GB', 'CA', 'AU'],
  es: ['ES', 'MX', 'AR', 'CO'],
};

function isTextlessImageLang(code: string | null | undefined): boolean {
  if (code === null || code === undefined) return true;
  const normalized = code.trim().toLowerCase();
  return normalized === '' || normalized === 'xx' || normalized === 'null';
}

function getRegionPreferenceScore(
  iso3166: string | null | undefined,
  lang: TmdbLang,
): number {
  const region = (iso3166 || '').trim().toUpperCase();
  if (!region) return 0;
  const preferred = PREFERRED_IMAGE_REGIONS[lang];
  const idx = preferred.indexOf(region);
  if (idx === 0) return 20;
  if (idx > 0) return Math.max(6, 14 - idx * 3);
  return 0;
}

function selectBestLogoFilePath(
  logos: TmdbLogoItem[] | undefined,
  lang: TmdbLang,
): string | undefined {
  if (!Array.isArray(logos) || logos.length === 0) return undefined;

  let bestPath: string | undefined;
  let bestScore = -Infinity;

  for (const logo of logos) {
    const filePath = normalizeTmdbFilePath(logo.file_path);
    if (!filePath) continue;

    const logoLang = (logo.iso_639_1 || '').trim().toLowerCase();
    let score = 0;
    if (logoLang === lang) {
      score += 120 + getRegionPreferenceScore(logo.iso_3166_1, lang);
    } else if (logoLang === 'en') {
      score += 52 + getRegionPreferenceScore(logo.iso_3166_1, 'en') * 0.4;
    } else if (isTextlessImageLang(logo.iso_639_1)) {
      score += 34;
    } else {
      score += 8;
    }

    const lowerPath = filePath.toLowerCase();
    if (lowerPath.endsWith('.png') || lowerPath.endsWith('.webp')) {
      score += 26;
    } else if (lowerPath.endsWith('.svg')) {
      score += 20;
    }

    if (typeof logo.aspect_ratio === 'number') {
      if (logo.aspect_ratio >= 1.3 && logo.aspect_ratio <= 5.2) score += 16;
      else if (logo.aspect_ratio >= 0.9 && logo.aspect_ratio <= 6.8) score += 8;
    }

    if (typeof logo.width === 'number') {
      if (logo.width >= 800) score += 8;
      else if (logo.width >= 400) score += 4;
    }

    if (typeof logo.vote_average === 'number') {
      score += logo.vote_average * 1.4;
    }
    if (typeof logo.vote_count === 'number') {
      score += Math.min(logo.vote_count, 40) * 0.2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestPath = filePath;
    }
  }

  return bestPath;
}

function selectBestCleanPosterFilePath(
  posters: TmdbPosterItem[] | undefined,
): string | undefined {
  if (!Array.isArray(posters) || posters.length === 0) return undefined;

  let bestPath: string | undefined;
  let bestScore = -Infinity;

  for (const poster of posters) {
    // Strictly select textless artwork (null/empty/xx) so localized title logos never collide with baked-in poster text
    if (!isTextlessImageLang(poster.iso_639_1)) {
      continue;
    }
    const filePath = normalizeTmdbFilePath(poster.file_path);
    if (!filePath) continue;

    let score = 0;
    if (typeof poster.aspect_ratio === 'number') {
      if (poster.aspect_ratio >= 0.64 && poster.aspect_ratio <= 0.7) score += 28;
      else if (poster.aspect_ratio >= 0.58 && poster.aspect_ratio <= 0.74) score += 16;
      else if (poster.aspect_ratio >= 0.5 && poster.aspect_ratio <= 0.8) score += 6;
    }
    if (typeof poster.width === 'number') {
      if (poster.width >= 1000) score += 14;
      else if (poster.width >= 600) score += 8;
      else if (poster.width >= 400) score += 4;
    }
    if (typeof poster.vote_average === 'number') {
      score += poster.vote_average * 1.6;
    }
    if (typeof poster.vote_count === 'number') {
      score += Math.min(poster.vote_count, 60) * 0.15;
    }

    if (score > bestScore) {
      bestScore = score;
      bestPath = filePath;
    }
  }

  return bestPath;
}

function selectBestLocalizedPosterFilePath(
  posters: TmdbPosterItem[] | undefined,
  lang: TmdbLang,
): string | undefined {
  if (!Array.isArray(posters) || posters.length === 0) return undefined;

  let bestPath: string | undefined;
  let bestScore = -Infinity;

  for (const poster of posters) {
    const posterLang = (poster.iso_639_1 || '').trim().toLowerCase();
    if (posterLang !== lang) continue;

    const filePath = normalizeTmdbFilePath(poster.file_path);
    if (!filePath) continue;

    let score = getRegionPreferenceScore(poster.iso_3166_1, lang);
    if (typeof poster.aspect_ratio === 'number') {
      if (poster.aspect_ratio >= 0.64 && poster.aspect_ratio <= 0.7) score += 24;
      else if (poster.aspect_ratio >= 0.55 && poster.aspect_ratio <= 0.78) score += 12;
    }
    if (typeof poster.width === 'number') {
      if (poster.width >= 1000) score += 10;
      else if (poster.width >= 500) score += 6;
    }
    if (typeof poster.vote_average === 'number') {
      score += poster.vote_average * 1.4;
    }
    if (typeof poster.vote_count === 'number') {
      score += Math.min(poster.vote_count, 50) * 0.15;
    }

    if (score > bestScore) {
      bestScore = score;
      bestPath = filePath;
    }
  }

  return bestPath;
}

function selectBestCleanBackdropFilePath(
  backdrops: TmdbBackdropItem[] | undefined,
  fallbackPath?: string | null,
): string | undefined {
  const normalizedFallback = normalizeTmdbFilePath(fallbackPath) ?? undefined;
  if (!backdrops || backdrops.length === 0) return normalizedFallback;

  let bestCleanPath: string | undefined;
  let bestCleanScore = -Infinity;

  for (const backdrop of backdrops) {
    // Strictly select textless widescreen artwork (null/empty/xx) for hero banners
    if (!isTextlessImageLang(backdrop.iso_639_1)) {
      continue;
    }
    const filePath = normalizeTmdbFilePath(backdrop.file_path);
    if (!filePath) continue;

    let score = 0;
    if (typeof backdrop.aspect_ratio === 'number') {
      if (backdrop.aspect_ratio >= 1.7 && backdrop.aspect_ratio <= 1.85) score += 20;
      else if (backdrop.aspect_ratio >= 1.5 && backdrop.aspect_ratio <= 2.1) score += 8;
    }
    if (typeof backdrop.width === 'number') {
      if (backdrop.width >= 1920) score += 14;
      else if (backdrop.width >= 1280) score += 8;
    }
    if (typeof backdrop.vote_average === 'number') {
      score += backdrop.vote_average * 2;
    }
    if (typeof backdrop.vote_count === 'number') {
      score += Math.min(backdrop.vote_count, 50) * 0.2;
    }
    if (normalizedFallback && filePath === normalizedFallback) {
      score += 6;
    }

    if (score > bestCleanScore) {
      bestCleanScore = score;
      bestCleanPath = filePath;
    }
  }

  return bestCleanPath ?? normalizedFallback;
}

function pickTitleLogo(
  logos: TmdbLogoItem[] | undefined,
  lang: TmdbLang,
  purpose: 'logo-card' | 'logo-hero' = 'logo-card',
  config: TmdbImageConfig = DEFAULT_TMDB_IMAGE_CONFIG,
): string | undefined {
  const bestPath = selectBestLogoFilePath(logos, lang);
  if (!bestPath) return undefined;
  return buildTmdbImageUrl(bestPath, 'logo', purpose, config);
}

const TITLE_LOGO_CACHE_TTL_MS = 30 * 60 * 1000;
type CachedArtworkEntry = {
  cardLogo?: string;
  heroLogo?: string;
  posterClean?: string;
  localizedPoster?: string;
  localizedPosterThumb?: string;
  backdropClean?: string;
  backdropCardClean?: string;
  expiresAt: number;
};
type ResolvedArtwork = {
  cardLogo?: string;
  heroLogo?: string;
  posterClean?: string;
  localizedPoster?: string;
  localizedPosterThumb?: string;
  backdropClean?: string;
  backdropCardClean?: string;
};
const titleLogoCache = new Map<string, CachedArtworkEntry>();
const titleLogoInFlight = new Map<string, Promise<ResolvedArtwork>>();

async function fetchTitleLogoCached(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
): Promise<ResolvedArtwork> {
  const cacheKey = `${mediaType}:${tmdbId}:${lang}`;
  const now = Date.now();
  const cached = titleLogoCache.get(cacheKey);
  if (cached && now < cached.expiresAt) {
    return {
      cardLogo: cached.cardLogo,
      heroLogo: cached.heroLogo,
      posterClean: cached.posterClean,
      localizedPoster: cached.localizedPoster,
      localizedPosterThumb: cached.localizedPosterThumb,
      backdropClean: cached.backdropClean,
      backdropCardClean: cached.backdropCardClean,
    };
  }

  const existing = titleLogoInFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const request = (async (): Promise<ResolvedArtwork> => {
    try {
      const includeImageLang = lang === 'en' ? 'en,null,xx' : `${lang},en,null,xx`;
      const data = await fetchTmdbJson<{
        logos?: TmdbLogoItem[];
        posters?: TmdbPosterItem[];
        backdrops?: TmdbBackdropItem[];
      }>(
        `/${mediaType}/${tmdbId}/images`,
        {include_image_language: includeImageLang},
        apiKey,
      );
      const bestLogoPath = selectBestLogoFilePath(data.logos, lang);
      const bestCleanPosterPath = selectBestCleanPosterFilePath(data.posters);
      const bestLocalizedPosterPath = selectBestLocalizedPosterFilePath(data.posters, lang);
      const bestCleanBackdropPath = selectBestCleanBackdropFilePath(data.backdrops, null);
      const cardLogo = bestLogoPath
        ? buildTmdbImageUrl(bestLogoPath, 'logo', 'logo-card', imageConfig)
        : undefined;
      const heroLogo = bestLogoPath
        ? buildTmdbImageUrl(bestLogoPath, 'logo', 'logo-hero', imageConfig)
        : undefined;
      const posterClean = bestCleanPosterPath
        ? buildTmdbImageUrl(bestCleanPosterPath, 'poster', 'card-poster', imageConfig)
        : undefined;
      const localizedPoster = bestLocalizedPosterPath
        ? buildTmdbImageUrl(bestLocalizedPosterPath, 'poster', 'card-poster', imageConfig)
        : undefined;
      const localizedPosterThumb = bestLocalizedPosterPath
        ? buildTmdbImageUrl(bestLocalizedPosterPath, 'poster', 'thumb', imageConfig)
        : undefined;
      const backdropClean = bestCleanBackdropPath
        ? buildTmdbImageUrl(bestCleanBackdropPath, 'backdrop', 'hero', imageConfig)
        : undefined;
      const backdropCardClean = bestCleanBackdropPath
        ? buildTmdbImageUrl(bestCleanBackdropPath, 'backdrop', 'card-landscape', imageConfig)
        : undefined;
      titleLogoCache.set(cacheKey, {
        cardLogo,
        heroLogo,
        posterClean,
        localizedPoster,
        localizedPosterThumb,
        backdropClean,
        backdropCardClean,
        expiresAt: Date.now() + TITLE_LOGO_CACHE_TTL_MS,
      });
      return {
        cardLogo,
        heroLogo,
        posterClean,
        localizedPoster,
        localizedPosterThumb,
        backdropClean,
        backdropCardClean,
      };
    } catch {
      titleLogoCache.set(cacheKey, {
        cardLogo: undefined,
        heroLogo: undefined,
        posterClean: undefined,
        localizedPoster: undefined,
        localizedPosterThumb: undefined,
        backdropClean: undefined,
        backdropCardClean: undefined,
        expiresAt: Date.now() + 60 * 1000,
      });
      return {};
    } finally {
      titleLogoInFlight.delete(cacheKey);
    }
  })();

  titleLogoInFlight.set(cacheKey, request);
  return request;
}

export async function enrichItemsWithTitleLogos(
  apiKey: string,
  items: TmdbMappedItem[],
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
): Promise<TmdbMappedItem[]> {
  if (items.length === 0) return items;

  const uniqueKeys = new Map<string, {mediaType: 'movie' | 'tv'; tmdbId: number}>();
  for (const item of items) {
    if (!uniqueKeys.has(item.id)) {
      uniqueKeys.set(item.id, {mediaType: item.mediaType, tmdbId: item.tmdbId});
    }
  }

  const resolvedMap = new Map<string, ResolvedArtwork>();
  const entries = Array.from(uniqueKeys.entries());
  const BATCH_SIZE = 12;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ([id, meta]) => {
        const artwork = await fetchTitleLogoCached(
          apiKey,
          meta.mediaType,
          meta.tmdbId,
          lang,
          imageConfig,
        );
        resolvedMap.set(id, artwork);
      }),
    );
  }

  return items.map((item) => {
    const resolved = resolvedMap.get(item.id);
    const titleLogo = resolved?.cardLogo ?? item.titleLogo;
    const titleLogoHigh = resolved?.heroLogo ?? item.titleLogoHigh;
    const posterClean = resolved?.posterClean ?? item.posterClean;
    const localizedPoster = !posterClean ? resolved?.localizedPoster : undefined;
    const localizedPosterThumb = !posterClean ? resolved?.localizedPosterThumb : undefined;
    const backdrop = resolved?.backdropClean ?? item.backdrop;
    const backdropCard = resolved?.backdropCardClean ?? item.backdropCard;
    if (
      !titleLogo &&
      !titleLogoHigh &&
      !posterClean &&
      !localizedPoster &&
      !resolved?.backdropClean
    ) {
      return item;
    }
    return {
      ...item,
      ...(titleLogo ? {titleLogo} : {}),
      ...(titleLogoHigh ? {titleLogoHigh} : {}),
      ...(posterClean ? {posterClean} : {}),
      ...(localizedPoster ? {poster: localizedPoster} : {}),
      ...(localizedPosterThumb ? {posterThumb: localizedPosterThumb} : {}),
      ...(resolved?.backdropClean ? {backdrop} : {}),
      ...(resolved?.backdropCardClean ? {backdropCard} : {}),
    };
  });
}

function formatGenreLabel(
  genreIds: number[] | undefined,
  mediaType: 'movie' | 'tv',
  lang: TmdbLang,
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

function formatRuntime(
  minutes: number | undefined,
  seasons: number | undefined,
  mediaType: 'movie' | 'tv',
  lang: TmdbLang,
): string {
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

export async function fetchTmdbJson<T>(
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

export function mapRawItem(
  item: TmdbRawItem,
  rank: number,
  forcedType: 'movie' | 'tv' | undefined,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
): TmdbMappedItem | null {
  if (typeof item.id !== 'number' || !Number.isInteger(item.id) || item.id <= 0) return null;
  const mediaType: 'movie' | 'tv' =
    forcedType ?? (item.media_type === 'tv' ? 'tv' : 'movie');
  const title = (item.title || item.name || '').trim();
  const dateStr = item.release_date || item.first_air_date || '';
  const year = /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : '';
  const poster = buildTmdbImageUrl(item.poster_path, 'poster', 'card-poster', imageConfig);
  const posterThumb = buildTmdbImageUrl(item.poster_path, 'poster', 'thumb', imageConfig);
  const backdrop = buildTmdbImageUrl(item.backdrop_path, 'backdrop', 'hero', imageConfig);
  const backdropCard = buildTmdbImageUrl(item.backdrop_path, 'backdrop', 'card-landscape', imageConfig);

  if (!poster || !title) return null;

  const genreIds = Array.isArray(item.genre_ids)
    ? item.genre_ids.filter((gid): gid is number => typeof gid === 'number' && Number.isInteger(gid))
    : undefined;

  return {
    id: `${mediaType}-${item.id}`,
    tmdbId: item.id,
    mediaType,
    rank,
    title,
    genre: formatGenreLabel(genreIds, mediaType, lang),
    year,
    rating: item.adult ? '18+' : '',
    duration: '',
    voteAverage: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : undefined,
    ...(genreIds && genreIds.length > 0 ? {genreIds} : {}),
    synopsis: (item.overview || '').trim(),
    poster,
    posterThumb,
    backdrop,
    backdropCard,
  };
}

export interface TmdbCatalogShelf {
  id:
    | 'trending'
    | 'popular_movies'
    | 'acclaimed_series'
    | 'critics_choice'
    | 'action_scifi'
    | 'thriller_mystery'
    | 'animation_family';
  kind: 'ranked' | 'landscape';
  items: TmdbMappedItem[];
}

export async function fetchTrendingItems(
  apiKey: string,
  lang: TmdbLang,
  mediaScope: TmdbMediaScope,
  providedConfig?: TmdbImageConfig,
): Promise<TmdbMappedItem[]> {
  const [imageConfig, data] = await Promise.all([
    providedConfig ? Promise.resolve(providedConfig) : fetchTmdbImageConfiguration(apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      `/trending/${mediaScope}/week`,
      {language: LANG_MAP[lang]},
      apiKey,
    ),
  ]);

  const items = (data.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv' || mediaScope !== 'all')
    .map((r, idx) =>
      mapRawItem(r, idx + 1, mediaScope === 'all' ? undefined : mediaScope, lang, imageConfig),
    )
    .filter((mapped): mapped is TmdbMappedItem => Boolean(mapped))
    .slice(0, 10)
    .map((item, idx) => ({...item, rank: idx + 1}));

  return enrichItemsWithTitleLogos(apiKey, items, lang, imageConfig);
}

function mapRawList(
  results: TmdbRawItem[] | undefined,
  mediaType: 'movie' | 'tv',
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  limit = 16,
): TmdbMappedItem[] {
  const seen = new Set<string>();
  const mappedList: TmdbMappedItem[] = [];

  for (const raw of results ?? []) {
    const mapped = mapRawItem(raw, mappedList.length + 1, mediaType, lang, imageConfig);
    if (!mapped || seen.has(mapped.id)) continue;
    // Prefer items with backdrops for crisp landscape catalog rows
    if (!mapped.backdrop) continue;
    seen.add(mapped.id);
    mappedList.push(mapped);
    if (mappedList.length >= limit) break;
  }

  return mappedList;
}

export async function fetchCatalogShelves(
  apiKey: string,
  lang: TmdbLang,
): Promise<TmdbCatalogShelf[]> {
  const apiLang = LANG_MAP[lang];
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);
  const [
    trendingAll,
    popMovies,
    popTv,
    topMovies,
    topTv,
    actionScifiMovies,
    thrillerMovies,
    animationMovies,
  ] = await Promise.all([
    fetchTrendingItems(apiKey, lang, 'all', imageConfig),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/popular', {language: apiLang, page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/popular', {language: apiLang, page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/top_rated', {language: apiLang, page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/top_rated', {language: apiLang, page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      '/discover/movie',
      {language: apiLang, with_genres: '28|878', sort_by: 'popularity.desc', page: '1'},
      apiKey,
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      '/discover/movie',
      {language: apiLang, with_genres: '53,9648,80', sort_by: 'popularity.desc', page: '1'},
      apiKey,
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      '/discover/movie',
      {language: apiLang, with_genres: '16,10751', sort_by: 'popularity.desc', page: '1'},
      apiKey,
    ),
  ]);

  const seriesCombined = [
    ...mapRawList(popTv.results, 'tv', lang, imageConfig, 12),
    ...mapRawList(topTv.results, 'tv', lang, imageConfig, 12),
  ];
  const seenSeries = new Set<string>();
  const acclaimedSeries: TmdbMappedItem[] = [];
  for (const item of seriesCombined) {
    if (seenSeries.has(item.id)) continue;
    seenSeries.add(item.id);
    acclaimedSeries.push({...item, rank: acclaimedSeries.length + 1});
    if (acclaimedSeries.length >= 16) break;
  }

  const unfilteredShelves: TmdbCatalogShelf[] = [
    {
      id: 'trending',
      kind: 'ranked',
      items: trendingAll,
    },
    {
      id: 'popular_movies',
      kind: 'landscape',
      items: mapRawList(popMovies.results, 'movie', lang, imageConfig, 16),
    },
    {
      id: 'acclaimed_series',
      kind: 'landscape',
      items: acclaimedSeries,
    },
    {
      id: 'action_scifi',
      kind: 'landscape',
      items: mapRawList(actionScifiMovies.results, 'movie', lang, imageConfig, 16),
    },
    {
      id: 'thriller_mystery',
      kind: 'landscape',
      items: mapRawList(thrillerMovies.results, 'movie', lang, imageConfig, 16),
    },
    {
      id: 'animation_family',
      kind: 'landscape',
      items: mapRawList(animationMovies.results, 'movie', lang, imageConfig, 16),
    },
    {
      id: 'critics_choice',
      kind: 'landscape',
      items: mapRawList(topMovies.results, 'movie', lang, imageConfig, 16),
    },
  ];
  const rawShelves = unfilteredShelves.filter((shelf) => shelf.items.length > 0);

  const allShelfItems = rawShelves.flatMap((shelf) => shelf.items);
  const enrichedAll = await enrichItemsWithTitleLogos(apiKey, allShelfItems, lang, imageConfig);
  const enrichedById = new Map(enrichedAll.map((item) => [item.id, item]));

  return rawShelves.map((shelf) => ({
    ...shelf,
    items: shelf.items.map((item) => enrichedById.get(item.id) ?? item),
  }));
}

export async function fetchPopularCatalogItems(
  apiKey: string,
  lang: TmdbLang,
): Promise<TmdbMappedItem[]> {
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);
  const [popMovies, popTv, topMovies, topTv] = await Promise.all([
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/popular', {language: LANG_MAP[lang], page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/popular', {language: LANG_MAP[lang], page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/top_rated', {language: LANG_MAP[lang], page: '1'}, apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/tv/top_rated', {language: LANG_MAP[lang], page: '1'}, apiKey),
  ]);

  const combined: Array<{raw: TmdbRawItem; mediaType: 'movie' | 'tv'}> = [
    ...(popMovies.results ?? []).map((raw) => ({raw, mediaType: 'movie' as const})),
    ...(popTv.results ?? []).map((raw) => ({raw, mediaType: 'tv' as const})),
    ...(topMovies.results ?? []).map((raw) => ({raw, mediaType: 'movie' as const})),
    ...(topTv.results ?? []).map((raw) => ({raw, mediaType: 'tv' as const})),
  ];

  const seen = new Set<string>();
  const items: TmdbMappedItem[] = [];

  for (const entry of combined) {
    const mapped = mapRawItem(entry.raw, items.length + 1, entry.mediaType, lang, imageConfig);
    if (!mapped || seen.has(mapped.id)) continue;
    seen.add(mapped.id);
    items.push(mapped);
  }

  return items;
}

export async function searchTmdbItems(
  apiKey: string,
  safeQuery: string,
  lang: TmdbLang,
): Promise<TmdbMappedItem[]> {
  const [imageConfig, data] = await Promise.all([
    fetchTmdbImageConfiguration(apiKey),
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      '/search/multi',
      {
        query: safeQuery,
        language: LANG_MAP[lang],
        include_adult: 'false',
        page: '1',
      },
      apiKey,
    ),
  ]);

  const mapped = (data.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r, idx) => mapRawItem(r, idx + 1, undefined, lang, imageConfig))
    .filter((item): item is TmdbMappedItem => Boolean(item))
    .slice(0, 18)
    .map((item, idx) => ({...item, rank: idx + 1}));

  return enrichItemsWithTitleLogos(apiKey, mapped, lang, imageConfig);
}

export async function fetchPersonCredits(
  apiKey: string,
  params: {id?: number; name?: string; lang: TmdbLang},
): Promise<TmdbPersonCreditsResult> {
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);
  const apiLang = LANG_MAP[params.lang];

  let personId =
    typeof params.id === 'number' && Number.isInteger(params.id) && params.id > 0
      ? params.id
      : 0;
  let fallbackName = (params.name || '').trim();
  let fallbackProfilePath: string | null = null;

  if (!personId && fallbackName) {
    const searchData = await fetchTmdbJson<{
      results?: Array<{id?: number; name?: string; profile_path?: string | null; known_for_department?: string}>;
    }>(
      '/search/person',
      {
        query: fallbackName,
        language: apiLang,
        include_adult: 'false',
        page: '1',
      },
      apiKey,
    );
    const exactMatch =
      (searchData.results ?? []).find(
        (r) => r.name?.trim().toLowerCase() === fallbackName.toLowerCase(),
      ) ?? searchData.results?.[0];
    if (exactMatch?.id && Number.isInteger(exactMatch.id)) {
      personId = exactMatch.id;
      fallbackName = exactMatch.name?.trim() || fallbackName;
      fallbackProfilePath = exactMatch.profile_path ?? null;
    }
  }

  if (!personId) {
    return {configured: true, items: []};
  }

  const [personDetails, combinedCredits] = await Promise.all([
    fetchTmdbJson<{
      id?: number;
      name?: string;
      profile_path?: string | null;
      known_for_department?: string;
    }>(`/person/${personId}`, {language: apiLang}, apiKey).catch(() => ({
      id: personId,
      name: fallbackName,
      profile_path: null,
      known_for_department: undefined,
    })),
    fetchTmdbJson<{
      cast?: Array<TmdbRawItem & {popularity?: number; vote_count?: number}>;
      crew?: Array<TmdbRawItem & {popularity?: number; vote_count?: number; job?: string}>;
    }>(`/person/${personId}/combined_credits`, {language: apiLang}, apiKey),
  ]);

  const seen = new Set<string>();
  const scored: Array<{item: TmdbMappedItem; score: number}> = [];

  const ingest = (raw: TmdbRawItem & {popularity?: number; vote_count?: number}, bonus: number) => {
    if (raw.media_type !== 'movie' && raw.media_type !== 'tv') return;
    const mapped = mapRawItem(raw, 1, raw.media_type, params.lang, imageConfig);
    if (!mapped || seen.has(mapped.id)) return;
    seen.add(mapped.id);
    const popularity = typeof raw.popularity === 'number' && Number.isFinite(raw.popularity) ? raw.popularity : 0;
    const voteCount = typeof raw.vote_count === 'number' && Number.isFinite(raw.vote_count) ? raw.vote_count : 0;
    scored.push({
      item: mapped,
      score: popularity * 1.4 + Math.min(voteCount, 12000) * 0.02 + bonus,
    });
  };

  for (const raw of combinedCredits.cast ?? []) {
    ingest(raw, 15);
  }
  for (const raw of combinedCredits.crew ?? []) {
    ingest(raw, 5);
  }

  const ordered = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((entry, idx) => ({...entry.item, rank: idx + 1}));

  const topWithLogos = await enrichItemsWithTitleLogos(apiKey, ordered.slice(0, 18), params.lang, imageConfig);
  const items = [...topWithLogos, ...ordered.slice(18)];

  let resolvedProfilePath = personDetails.profile_path || fallbackProfilePath;
  if (!resolvedProfilePath) {
    const imagesData = await fetchTmdbJson<{
      profiles?: Array<{file_path?: string | null}>;
    }>(`/person/${personId}/images`, {}, apiKey).catch(() => ({profiles: []}));
    resolvedProfilePath = imagesData.profiles?.find((img) => Boolean(img.file_path))?.file_path ?? null;
  }

  return {
    configured: true,
    person: {
      id: personId,
      name: personDetails.name?.trim() || fallbackName,
      profileUrl: buildTmdbImageUrl(
        resolvedProfilePath,
        'profile',
        'profile-avatar',
        imageConfig,
      ),
      department: personDetails.known_for_department?.trim() || undefined,
    },
    items,
  };
}

export async function fetchPersonDetails(
  apiKey: string,
  params: {id?: number; name?: string; lang: TmdbLang},
): Promise<TmdbPersonFullDetails> {
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);
  const apiLang = LANG_MAP[params.lang];

  let personId =
    typeof params.id === 'number' && Number.isInteger(params.id) && params.id > 0
      ? params.id
      : 0;
  let fallbackName = (params.name || '').trim();

  if (!personId && fallbackName) {
    const searchData = await fetchTmdbJson<{
      results?: Array<{id?: number; name?: string}>;
    }>(
      '/search/person',
      {
        query: fallbackName,
        language: apiLang,
        include_adult: 'false',
        page: '1',
      },
      apiKey,
    );
    const exactMatch =
      (searchData.results ?? []).find(
        (r) => r.name?.trim().toLowerCase() === fallbackName.toLowerCase(),
      ) ?? searchData.results?.[0];
    if (exactMatch?.id && Number.isInteger(exactMatch.id)) {
      personId = exactMatch.id;
      fallbackName = exactMatch.name?.trim() || fallbackName;
    }
  }

  if (!personId) {
    return {configured: true, knownFor: [], images: []};
  }

  const [personDetails, combinedCredits, imagesPayload] = await Promise.all([
    fetchTmdbJson<{
      id?: number;
      name?: string;
      biography?: string;
      birthday?: string | null;
      deathday?: string | null;
      place_of_birth?: string | null;
      known_for_department?: string;
      profile_path?: string | null;
    }>(`/person/${personId}`, {language: apiLang}, apiKey),
    fetchTmdbJson<{
      cast?: Array<TmdbRawItem & {popularity?: number; vote_count?: number}>;
      crew?: Array<TmdbRawItem & {popularity?: number; vote_count?: number}>;
    }>(`/person/${personId}/combined_credits`, {language: apiLang}, apiKey).catch(() => ({
      cast: [] as Array<TmdbRawItem & {popularity?: number; vote_count?: number}>,
      crew: [] as Array<TmdbRawItem & {popularity?: number; vote_count?: number}>,
    })),
    fetchTmdbJson<{
      profiles?: Array<{
        file_path?: string | null;
        aspect_ratio?: number;
        width?: number;
        height?: number;
      }>;
    }>(`/person/${personId}/images`, {}, apiKey).catch(() => ({
      profiles: [] as Array<{
        file_path?: string | null;
        aspect_ratio?: number;
        width?: number;
        height?: number;
      }>,
    })),
  ]);

  let biography = (personDetails.biography || '').trim();
  if (!biography && params.lang !== 'en') {
    try {
      const enPerson = await fetchTmdbJson<{biography?: string}>(
        `/person/${personId}`,
        {language: 'en-US'},
        apiKey,
      );
      biography = (enPerson.biography || '').trim();
    } catch {
      // Keep empty biography if English fallback fails
    }
  }

  const seenCredits = new Set<string>();
  const scoredCredits: Array<{item: TmdbMappedItem; score: number}> = [];
  const ingestCredit = (
    raw: TmdbRawItem & {popularity?: number; vote_count?: number},
    bonus: number,
  ) => {
    if (raw.media_type !== 'movie' && raw.media_type !== 'tv') return;
    const mapped = mapRawItem(raw, 1, raw.media_type, params.lang, imageConfig);
    if (!mapped || seenCredits.has(mapped.id)) return;
    seenCredits.add(mapped.id);
    const popularity =
      typeof raw.popularity === 'number' && Number.isFinite(raw.popularity) ? raw.popularity : 0;
    const voteCount =
      typeof raw.vote_count === 'number' && Number.isFinite(raw.vote_count) ? raw.vote_count : 0;
    scoredCredits.push({
      item: mapped,
      score: popularity * 1.4 + Math.min(voteCount, 12000) * 0.02 + bonus,
    });
  };

  for (const raw of combinedCredits.cast ?? []) ingestCredit(raw, 15);
  for (const raw of combinedCredits.crew ?? []) ingestCredit(raw, 5);

  const knownFor = scoredCredits
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((entry, idx) => ({...entry.item, rank: idx + 1}));

  const secureBase = imageConfig.secureBaseUrl || 'https://image.tmdb.org/t/p/';
  const images: TmdbPersonImageItem[] = (imagesPayload.profiles ?? [])
    .filter((img): img is typeof img & {file_path: string} => Boolean(img.file_path?.trim()))
    .slice(0, 18)
    .map((img) => ({
      url: `${secureBase}original${img.file_path}`,
      thumbUrl:
        buildTmdbImageUrl(img.file_path, 'profile', 'profile-avatar', imageConfig) ||
        `${secureBase}w185${img.file_path}`,
      aspectRatio: img.aspect_ratio,
      width: img.width,
      height: img.height,
    }));

  return {
    configured: true,
    person: {
      id: personId,
      name: personDetails.name?.trim() || fallbackName,
      biography: biography || undefined,
      birthday: personDetails.birthday?.trim() || undefined,
      deathday: personDetails.deathday?.trim() || undefined,
      placeOfBirth: personDetails.place_of_birth?.trim() || undefined,
      department: personDetails.known_for_department?.trim() || undefined,
      profileUrl: buildTmdbImageUrl(
        personDetails.profile_path,
        'profile',
        'profile-avatar',
        imageConfig,
      ),
    },
    knownFor,
    images,
  };
}

export async function fetchTitleDetails(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  id: number | string,
  lang: TmdbLang,
): Promise<TmdbTitleDetails> {
  const appendToResponse =
    mediaType === 'movie'
      ? 'videos,credits,images,release_dates,recommendations'
      : 'videos,credits,images,content_ratings,recommendations';
  const includeImageLang = lang === 'en' ? 'en,null,xx' : `${lang},en,null,xx`;
  const includeVideoLang = lang === 'en' ? 'en,null' : `${lang},en,null`;

  const [imageConfig, details] = await Promise.all([
    fetchTmdbImageConfiguration(apiKey),
    fetchTmdbJson<{
      id: number;
      title?: string;
      name?: string;
      overview?: string;
      backdrop_path?: string | null;
      poster_path?: string | null;
      release_date?: string;
      first_air_date?: string;
      runtime?: number;
      episode_run_time?: number[];
      last_episode_to_air?: {runtime?: number | null};
      number_of_seasons?: number;
      number_of_episodes?: number;
      original_language?: string;
      status?: string;
      spoken_languages?: Array<{english_name?: string; name?: string; iso_639_1?: string}>;
      production_countries?: Array<{name?: string; iso_3166_1?: string}>;
      genres?: Array<{id: number; name: string}>;
      vote_average?: number;
      tagline?: string;
      created_by?: Array<{id?: number; name?: string; profile_path?: string | null}>;
      production_companies?: Array<{name?: string}>;
      seasons?: Array<{
        season_number?: number;
        name?: string;
        episode_count?: number;
        poster_path?: string | null;
        air_date?: string;
      }>;
      videos?: {
        results?: Array<{
          key?: string;
          site?: string;
          type?: string;
          official?: boolean;
          iso_639_1?: string;
          iso_3166_1?: string;
          name?: string;
          published_at?: string;
        }>;
      };
      credits?: {
        cast?: Array<{id?: number; name?: string; character?: string; profile_path?: string | null}>;
        crew?: Array<{id?: number; name?: string; job?: string; profile_path?: string | null}>;
      };
      images?: {
        logos?: TmdbLogoItem[];
        backdrops?: TmdbBackdropItem[];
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
      recommendations?: {
        results?: TmdbRawItem[];
      };
    }>(
      `/${mediaType}/${id}`,
      {
        language: LANG_MAP[lang],
        append_to_response: appendToResponse,
        include_image_language: includeImageLang,
        include_video_language: includeVideoLang,
      },
      apiKey,
    ),
  ]);

  let rating = '';
  if (mediaType === 'movie') {
    const regions = details.release_dates?.results ?? [];
    const pickCert = (regionCode: string) =>
      regions
        .find((r) => r.iso_3166_1 === regionCode)
        ?.release_dates?.find((d) => d.certification?.trim())
        ?.certification?.trim() ?? '';
    const cert = pickCert('BR') || pickCert('US');
    if (cert) {
      rating = /^\d+$/.test(cert) ? `${cert}+` : cert === 'L' ? 'Livre' : cert;
    }
  } else {
    const regions = details.content_ratings?.results ?? [];
    const pickCert = (regionCode: string) =>
      regions.find((r) => r.iso_3166_1 === regionCode && r.rating?.trim())?.rating?.trim() ?? '';
    const cert = pickCert('BR') || pickCert('US');
    if (cert) {
      rating = /^\d+$/.test(cert) ? `${cert}+` : cert === 'L' ? 'Livre' : cert;
    }
  }

  const videos = details.videos?.results ?? [];
  const preferredRegions: Record<TmdbLang, readonly string[]> = {
    pt: ['BR', 'PT'],
    en: ['US', 'GB', 'CA', 'AU'],
    es: ['ES', 'MX', 'AR', 'CO', 'CL', 'US'],
  };
  const regionList = preferredRegions[lang];

  const scoredVideos = videos
    .filter(
      (v): v is typeof v & {key: string} =>
        v.site === 'YouTube' && Boolean(v.key && /^[a-zA-Z0-9_-]{6,20}$/.test(v.key)),
    )
    .map((v) => {
      const videoLang = (v.iso_639_1 || '').toLowerCase();
      const videoRegion = (v.iso_3166_1 || '').toUpperCase();
      const lowerName = (v.name || '').toLowerCase();
      let score = 0;

      // 1. Strict language priority (must always outweigh official flag on wrong language)
      if (videoLang === lang) {
        score += 10000;
      } else if (videoLang === 'en') {
        score += 2000;
      } else {
        score += 1000;
      }

      // 2. Regional priority inside the target language
      const regionIdx = regionList.indexOf(videoRegion);
      if (regionIdx >= 0) {
        score += 500 - regionIdx * 60;
      }

      // 3. Video type priority
      if (v.type === 'Trailer') {
        score += 600;
      } else if (v.type === 'Teaser') {
        score += 300;
      } else if (v.type === 'Clip') {
        score += 50;
      }

      // 4. Official preference
      if (v.official) {
        score += 150;
      }

      // 5. Dubbed tie-breaker strictly inside the matched non-English language
      if (lang === 'pt' && videoLang === 'pt') {
        if (lowerName.includes('dublado') || lowerName.includes('dub')) score += 45;
        if (lowerName.includes('legendado') || lowerName.includes('leg.')) score -= 20;
      } else if (lang === 'es' && videoLang === 'es') {
        if (
          lowerName.includes('español') ||
          lowerName.includes('castellano') ||
          lowerName.includes('doblado') ||
          lowerName.includes('latino')
        ) {
          score += 35;
        }
        if (lowerName.includes('subtitulado') || lowerName.includes('sub.')) score -= 20;
      }

      const publishedTs = v.published_at ? Date.parse(v.published_at) || 0 : 0;
      return {video: v, score, publishedTs};
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.publishedTs - a.publishedTs));

  const trailer = scoredVideos[0]?.video;
  const trailerKey = trailer?.key;
  const trailerLanguage = trailer?.iso_639_1?.toLowerCase() || undefined;

  const rawCastList = (details.credits?.cast ?? []).filter(
    (c): c is {id?: number; name: string; character?: string; profile_path?: string | null} =>
      Boolean(c.name?.trim()),
  );
  const cast = rawCastList.map((c) => c.name.trim()).slice(0, 8);
  const castProfiles: TmdbCastProfile[] = rawCastList.slice(0, 8).map((c) => ({
    id: typeof c.id === 'number' && Number.isInteger(c.id) ? c.id : undefined,
    name: c.name.trim(),
    character: c.character?.trim() || undefined,
    profileUrl: buildTmdbImageUrl(c.profile_path, 'profile', 'profile-avatar', imageConfig),
  }));

  const dedupePeople = (
    list: Array<{id?: number; name?: string; profile_path?: string | null}>,
    limit: number,
  ): TmdbPersonRef[] => {
    const seenNames = new Set<string>();
    const out: TmdbPersonRef[] = [];
    for (const entry of list) {
      const name = entry.name?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      out.push({
        id: typeof entry.id === 'number' && Number.isInteger(entry.id) ? entry.id : undefined,
        name,
        profileUrl: buildTmdbImageUrl(entry.profile_path, 'profile', 'profile-avatar', imageConfig),
      });
      if (out.length >= limit) break;
    }
    return out;
  };

  const rawDirectorEntries =
    mediaType === 'tv' && Array.isArray(details.created_by) && details.created_by.length > 0
      ? details.created_by
      : (details.credits?.crew ?? []).filter((member) => member.job === 'Director');
  const directorProfiles = dedupePeople(rawDirectorEntries, 4);
  const directors = directorProfiles.map((p) => p.name);

  const producerProfiles = dedupePeople(
    (details.credits?.crew ?? []).filter(
      (member) => member.job === 'Producer' || member.job === 'Executive Producer',
    ),
    6,
  );
  const producers = producerProfiles.map((p) => p.name);

  const studios = Array.from(
    new Set(
      (details.production_companies ?? [])
        .map((co) => co.name?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  ).slice(0, 4);

  const spokenLanguages = Array.from(
    new Set(
      (details.spoken_languages ?? [])
        .map((entry) => entry.name?.trim() || entry.english_name?.trim() || entry.iso_639_1?.toUpperCase())
        .filter((val): val is string => Boolean(val)),
    ),
  );

  const countries = Array.from(
    new Set(
      (details.production_countries ?? [])
        .map((entry) => entry.name?.trim() || entry.iso_3166_1?.toUpperCase())
        .filter((val): val is string => Boolean(val)),
    ),
  );

  const statusMap: Record<TmdbLang, Record<string, string>> = {
    pt: {
      'Returning Series': 'Em exibição',
      Ended: 'Finalizada',
      Canceled: 'Cancelada',
      Released: 'Lançado',
      'In Production': 'Em produção',
      'Post Production': 'Pós-produção',
      Planned: 'Planejado',
    },
    en: {
      'Returning Series': 'Returning Series',
      Ended: 'Ended',
      Canceled: 'Canceled',
      Released: 'Released',
      'In Production': 'In Production',
      'Post Production': 'Post Production',
      Planned: 'Planned',
    },
    es: {
      'Returning Series': 'En emisión',
      Ended: 'Finalizada',
      Canceled: 'Cancelada',
      Released: 'Estrenada',
      'In Production': 'En producción',
      'Post Production': 'Posproducción',
      Planned: 'Planeada',
    },
  };
  const localizedStatus = details.status
    ? (statusMap[lang][details.status] ?? details.status)
    : undefined;

  const seasons: TmdbSeasonSummary[] =
    mediaType === 'tv'
      ? (details.seasons ?? [])
          .filter(
            (s): s is {
              season_number: number;
              name?: string;
              episode_count?: number;
              poster_path?: string | null;
              air_date?: string;
            } => typeof s.season_number === 'number' && s.season_number > 0,
          )
          .map((s) => ({
            seasonNumber: s.season_number,
            name:
              s.name?.trim() ||
              (lang === 'en'
                ? `Season ${s.season_number}`
                : `Temporada ${s.season_number}`),
            episodeCount: typeof s.episode_count === 'number' ? s.episode_count : 0,
            posterUrl: buildTmdbImageUrl(s.poster_path, 'poster', 'season-poster', imageConfig),
            airDate: s.air_date || undefined,
          }))
      : [];

  const rawRecs = (details.recommendations?.results ?? [])
    .map((r, idx) =>
      mapRawItem(
        r,
        idx + 1,
        r.media_type === 'movie' || r.media_type === 'tv' ? r.media_type : mediaType,
        lang,
        imageConfig,
      ),
    )
    .filter((item): item is TmdbMappedItem => Boolean(item && item.backdrop && item.id !== `${mediaType}-${details.id}`))
    .slice(0, 12);
  const recommendations = await enrichItemsWithTitleLogos(apiKey, rawRecs, lang, imageConfig);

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

  const genreNames = (details.genres ?? [])
    .map((g) => g.name.trim())
    .filter(Boolean)
    .slice(0, 3);

  const dateStr = details.release_date || details.first_air_date || '';
  const year = /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : undefined;

  const genreIds = (details.genres ?? [])
    .map((g) => g.id)
    .filter((gid): gid is number => typeof gid === 'number' && Number.isInteger(gid));

  const runtimeMinutes =
    mediaType === 'movie'
      ? typeof details.runtime === 'number' && details.runtime > 0
        ? details.runtime
        : undefined
      : (details.episode_run_time?.find((m) => typeof m === 'number' && m > 0) ??
        (typeof details.last_episode_to_air?.runtime === 'number' &&
        details.last_episode_to_air.runtime > 0
          ? details.last_episode_to_air.runtime
          : undefined));

  let resolvedTitle = (details.title || details.name || '').trim();
  let resolvedSynopsis = (details.overview || '').trim();
  let resolvedTagline = (details.tagline || '').trim();

  // When TMDB lacks a localized overview/title/tagline (common for talk shows, reality TV, and older titles),
  // fall back to TMDB's original English (en-US) entry instead of showing a generic placeholder.
  if (lang !== 'en' && (!resolvedSynopsis || !resolvedTitle || !resolvedTagline)) {
    try {
      const enDetails = await fetchTmdbJson<{
        title?: string;
        name?: string;
        overview?: string;
        tagline?: string;
      }>(`/${mediaType}/${id}`, {language: 'en-US'}, apiKey);
      if (!resolvedTitle) {
        resolvedTitle = (enDetails.title || enDetails.name || '').trim();
      }
      if (!resolvedSynopsis) {
        resolvedSynopsis = (enDetails.overview || '').trim();
      }
      if (!resolvedTagline) {
        resolvedTagline = (enDetails.tagline || '').trim();
      }
    } catch {
      // Keep localized fields if English fallback request fails
    }
  }

  const bestHeroBackdropPath = selectBestCleanBackdropFilePath(
    details.images?.backdrops,
    details.backdrop_path,
  );

  return {
    configured: true,
    title: resolvedTitle || undefined,
    synopsis: resolvedSynopsis || undefined,
    tagline: resolvedTagline || undefined,
    year,
    rating: rating || undefined,
    duration: formatRuntime(details.runtime, details.number_of_seasons, mediaType, lang),
    genre: [...genreNames, typeLabel].join(' · '),
    voteAverage:
      typeof details.vote_average === 'number'
        ? Number(details.vote_average.toFixed(1))
        : undefined,
    ...(genreIds.length > 0 ? {genreIds} : {}),
    ...(typeof runtimeMinutes === 'number' ? {runtimeMinutes} : {}),
    backdrop: buildTmdbImageUrl(bestHeroBackdropPath, 'backdrop', 'details-banner', imageConfig),
    backdropCard: buildTmdbImageUrl(bestHeroBackdropPath, 'backdrop', 'card-landscape', imageConfig),
    poster: buildTmdbImageUrl(details.poster_path, 'poster', 'details-poster', imageConfig),
    posterOriginal: buildTmdbImageUrl(details.poster_path, 'poster', 'hero', imageConfig),
    titleLogo: pickTitleLogo(details.images?.logos, lang, 'logo-hero', imageConfig),
    trailerKey,
    trailerLanguage,
    cast,
    castProfiles,
    directors,
    directorProfiles,
    producers,
    producerProfiles,
    studios,
    originalLanguage: details.original_language?.toUpperCase(),
    spokenLanguages,
    countries,
    status: localizedStatus,
    releaseDate: dateStr || undefined,
    numberOfEpisodes:
      typeof details.number_of_episodes === 'number' && details.number_of_episodes > 0
        ? details.number_of_episodes
        : undefined,
    seasons,
    recommendations,
  };
}

export async function fetchTvSeasonEpisodes(
  apiKey: string,
  tvId: number | string,
  seasonNumber: number | string,
  lang: TmdbLang,
): Promise<TmdbSeasonPayload> {
  const [imageConfig, data] = await Promise.all([
    fetchTmdbImageConfiguration(apiKey),
    fetchTmdbJson<{
      season_number?: number;
      name?: string;
      overview?: string;
      poster_path?: string | null;
      episodes?: Array<{
        episode_number?: number;
        name?: string;
        overview?: string;
        runtime?: number | null;
        still_path?: string | null;
        air_date?: string;
      }>;
    }>(`/tv/${tvId}/season/${seasonNumber}`, {language: LANG_MAP[lang]}, apiKey),
  ]);

  const fallbackEpPrefix = lang === 'en' ? 'Episode' : lang === 'es' ? 'Episodio' : 'Episódio';

  const rawEpisodes = (data.episodes ?? []).filter(
    (ep): ep is typeof ep & {episode_number: number} =>
      typeof ep.episode_number === 'number' && ep.episode_number > 0,
  );

  // Fetch English season fallback only when localized season/episode titles or overviews are missing.
  const needsEnglishFallback =
    lang !== 'en' &&
    (!(data.overview || '').trim() ||
      rawEpisodes.some((ep) => !(ep.overview || '').trim() || !(ep.name || '').trim()));

  let enSeasonData: {
    name?: string;
    overview?: string;
    episodes?: Array<{episode_number?: number; name?: string; overview?: string}>;
  } | null = null;

  if (needsEnglishFallback) {
    try {
      enSeasonData = await fetchTmdbJson<{
        name?: string;
        overview?: string;
        episodes?: Array<{episode_number?: number; name?: string; overview?: string}>;
      }>(`/tv/${tvId}/season/${seasonNumber}`, {language: 'en-US'}, apiKey);
    } catch {
      enSeasonData = null;
    }
  }

  const enEpisodeMap = new Map<number, {name?: string; overview?: string}>();
  if (enSeasonData?.episodes) {
    for (const ep of enSeasonData.episodes) {
      if (typeof ep.episode_number === 'number' && ep.episode_number > 0) {
        enEpisodeMap.set(ep.episode_number, ep);
      }
    }
  }

  const seasonPosterUrl = buildTmdbImageUrl(
    data.poster_path,
    'poster',
    'season-poster',
    imageConfig,
  );

  const episodes: TmdbEpisodeItem[] = rawEpisodes.map((ep) => {
    const enEp = enEpisodeMap.get(ep.episode_number);
    return {
      episodeNumber: ep.episode_number,
      name:
        (ep.name || '').trim() ||
        (enEp?.name || '').trim() ||
        `${fallbackEpPrefix} ${ep.episode_number}`,
      overview: (ep.overview || '').trim() || (enEp?.overview || '').trim() || '',
      runtime: typeof ep.runtime === 'number' && ep.runtime > 0 ? ep.runtime : undefined,
      stillUrl: buildTmdbImageUrl(ep.still_path, 'still', 'episode-still', imageConfig),
      stillThumbUrl: buildTmdbImageUrl(ep.still_path, 'still', 'thumb', imageConfig),
      airDate: ep.air_date || undefined,
    };
  });

  return {
    configured: true,
    seasonNumber:
      typeof data.season_number === 'number' ? data.season_number : Number(seasonNumber) || 1,
    name: (data.name || '').trim() || (enSeasonData?.name || '').trim() || undefined,
    overview: (data.overview || '').trim() || (enSeasonData?.overview || '').trim() || undefined,
    posterUrl: seasonPosterUrl,
    episodes,
  };
}

export interface RecommendationAnchorInput {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  weight: number;
  genreIds?: number[];
}

export interface PersonalizedRecsParams {
  targetType: 'movie' | 'tv';
  anchors: RecommendationAnchorInput[];
  preferredGenreIds?: number[];
  excludeIds?: string[];
  dislikedIds?: string[];
  lang: TmdbLang;
  page?: number;
}

export interface PaginatedShelfResult {
  configured: boolean;
  items: TmdbMappedItem[];
  page: number;
  hasMore: boolean;
}

interface AnchorSignals {
  genreIds: number[];
  keywordIds: number[];
  recommendations: TmdbRawItem[];
  similar: TmdbRawItem[];
}

const ANCHOR_SIGNAL_TTL_MS = 15 * 60 * 1000;
const anchorSignalCache = new Map<string, {value: AnchorSignals; expiresAt: number}>();
const anchorSignalInFlight = new Map<string, Promise<AnchorSignals>>();

function mapGenreIdsForTargetType(genreIds: number[], targetType: 'movie' | 'tv'): number[] {
  const mapped = new Set<number>();
  for (const gid of genreIds) {
    if (targetType === 'tv') {
      if (gid === 28 || gid === 12) mapped.add(10759);
      else if (gid === 878 || gid === 14) mapped.add(10765);
      else if (gid === 10752) mapped.add(10768);
      else if (gid === 27) mapped.add(9648);
      else mapped.add(gid);
    } else {
      if (gid === 10759) {
        mapped.add(28);
        mapped.add(12);
      } else if (gid === 10765) {
        mapped.add(878);
        mapped.add(14);
      } else if (gid === 10768) {
        mapped.add(10752);
      } else {
        mapped.add(gid);
      }
    }
  }
  return Array.from(mapped);
}

async function fetchAnchorSignals(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: TmdbLang,
): Promise<AnchorSignals> {
  const cacheKey = `${mediaType}:${tmdbId}:${lang}`;
  const cached = anchorSignalCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const inFlight = anchorSignalInFlight.get(cacheKey);
  if (inFlight) return inFlight;

  const request = (async () => {
    try {
      const data = await fetchTmdbJson<{
        genres?: Array<{id?: number}>;
        keywords?: {
          keywords?: Array<{id?: number}>;
          results?: Array<{id?: number}>;
        };
        recommendations?: {results?: TmdbRawItem[]};
        similar?: {results?: TmdbRawItem[]};
      }>(
        `/${mediaType}/${tmdbId}`,
        {
          language: LANG_MAP[lang],
          append_to_response: 'keywords,recommendations,similar',
        },
        apiKey,
      );

      const genreIds = (data.genres ?? [])
        .map((g) => g.id)
        .filter((id): id is number => typeof id === 'number' && Number.isInteger(id));
      const rawKeywords =
        mediaType === 'movie' ? (data.keywords?.keywords ?? []) : (data.keywords?.results ?? []);
      const keywordIds = rawKeywords
        .map((k) => k.id)
        .filter((id): id is number => typeof id === 'number' && Number.isInteger(id))
        .slice(0, 10);

      const value: AnchorSignals = {
        genreIds,
        keywordIds,
        recommendations: data.recommendations?.results ?? [],
        similar: data.similar?.results ?? [],
      };
      if (anchorSignalCache.size >= 250) {
        const oldest = anchorSignalCache.keys().next().value;
        if (oldest !== undefined) anchorSignalCache.delete(oldest);
      }
      anchorSignalCache.set(cacheKey, {
        value,
        expiresAt: Date.now() + ANCHOR_SIGNAL_TTL_MS,
      });
      return value;
    } catch {
      return {genreIds: [], keywordIds: [], recommendations: [], similar: []};
    } finally {
      anchorSignalInFlight.delete(cacheKey);
    }
  })();

  anchorSignalInFlight.set(cacheKey, request);
  return request;
}

export async function fetchBecauseWatchedItems(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: TmdbLang,
  page = 1,
  excludeIds: string[] = [],
): Promise<PaginatedShelfResult> {
  const safePage = Math.max(1, Math.min(3, Math.floor(page)));
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const excludeSet = new Set(excludeIds);
  excludeSet.add(`${mediaType}-${tmdbId}`);

  const [imageConfig, anchor, pagedRecs, pagedSimilar] = await Promise.all([
    fetchTmdbImageConfiguration(apiKey),
    fetchAnchorSignals(apiKey, mediaType, tmdbId, lang),
    safePage > 1
      ? fetchTmdbJson<{results?: TmdbRawItem[]}>(
          `/${mediaType}/${tmdbId}/recommendations`,
          {language: apiLang, page: String(safePage)},
          apiKey,
        ).catch(() => ({results: [] as TmdbRawItem[]}))
      : Promise.resolve({results: [] as TmdbRawItem[]}),
    safePage > 1
      ? fetchTmdbJson<{results?: TmdbRawItem[]}>(
          `/${mediaType}/${tmdbId}/similar`,
          {language: apiLang, page: String(safePage)},
          apiKey,
        ).catch(() => ({results: [] as TmdbRawItem[]}))
      : Promise.resolve({results: [] as TmdbRawItem[]}),
  ]);

  const scoredCandidates = new Map<string, {item: TmdbMappedItem; score: number}>();
  const ingestList = (list: TmdbRawItem[] | undefined, baseBoost: number) => {
    (list ?? []).forEach((raw, idx) => {
      const candidateType: 'movie' | 'tv' =
        raw.media_type === 'movie' || raw.media_type === 'tv' ? raw.media_type : mediaType;
      const mapped = mapRawItem(raw, idx + 1, candidateType, lang, imageConfig);
      if (!mapped || !mapped.backdrop || excludeSet.has(mapped.id)) return;

      const anchorGenreOverlap = (mapped.genreIds ?? []).filter((gid) =>
        anchor.genreIds.includes(gid),
      ).length;
      const voteBoost = typeof mapped.voteAverage === 'number' ? mapped.voteAverage * 2 : 0;
      const positionScore = Math.max(0, 30 - idx);
      const score = baseBoost + positionScore + anchorGenreOverlap * 10 + voteBoost;
      const prev = scoredCandidates.get(mapped.id);
      if (prev) {
        prev.score += score * 0.45;
      } else {
        scoredCandidates.set(mapped.id, {item: mapped, score});
      }
    });
  };

  if (safePage === 1) {
    ingestList(anchor.recommendations, 80);
    ingestList(anchor.similar, 55);
  } else {
    ingestList(pagedRecs.results, 75);
    ingestList(pagedSimilar.results, 50);
  }

  // Enrich sparse results with TMDB /discover weighted by anchor genres & keywords
  if (scoredCandidates.size < pageSize && (anchor.genreIds.length > 0 || anchor.keywordIds.length > 0)) {
    const discoverParams: Record<string, string> = {
      language: apiLang,
      sort_by: 'popularity.desc',
      page: String(safePage),
      'vote_count.gte': '40',
    };
    if (anchor.genreIds.length > 0) {
      discoverParams.with_genres = anchor.genreIds.slice(0, 3).join('|');
    }
    if (anchor.keywordIds.length > 0) {
      discoverParams.with_keywords = anchor.keywordIds.slice(0, 4).join('|');
    }
    const discovered = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
      `/discover/${mediaType}`,
      discoverParams,
      apiKey,
    ).catch(() => ({results: [] as TmdbRawItem[]}));
    ingestList(discovered.results, 32);
  }

  const ranked = Array.from(scoredCandidates.values())
    .sort((a, b) => b.score - a.score)
    .map((entry, idx) => ({...entry.item, rank: (safePage - 1) * pageSize + idx + 1}));

  const sliced = ranked.slice(0, pageSize);
  const enriched = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

  return {
    configured: true,
    items: enriched,
    page: safePage,
    hasMore: safePage < 3 && (ranked.length > pageSize || sliced.length === pageSize),
  };
}

export async function fetchPersonalizedRecommendations(
  apiKey: string,
  params: PersonalizedRecsParams,
): Promise<PaginatedShelfResult> {
  const safePage = Math.max(1, Math.min(3, Math.floor(params.page ?? 1)));
  const pageSize = 14;
  const apiLang = LANG_MAP[params.lang];

  const validAnchors = (params.anchors ?? [])
    .filter(
      (anchor) =>
        Number.isInteger(anchor.tmdbId) &&
        anchor.tmdbId > 0 &&
        (anchor.mediaType === 'movie' || anchor.mediaType === 'tv'),
    )
    .slice(0, 4);

  const hasGenres = Array.isArray(params.preferredGenreIds) && params.preferredGenreIds.length > 0;
  if (validAnchors.length === 0 && !hasGenres) {
    return {configured: true, items: [], page: safePage, hasMore: false};
  }

  const excludeSet = new Set<string>([
    ...(params.excludeIds ?? []),
    ...(params.dislikedIds ?? []),
  ]);

  const [imageConfig, anchorSignals] = await Promise.all([
    fetchTmdbImageConfiguration(apiKey),
    Promise.all(
      validAnchors.map(async (anchor) => ({
        anchor,
        signals: await fetchAnchorSignals(apiKey, anchor.mediaType, anchor.tmdbId, params.lang),
      })),
    ),
  ]);

  const genreWeights = new Map<number, number>();
  const keywordWeights = new Map<number, number>();

  for (const gid of params.preferredGenreIds ?? []) {
    for (const mappedGid of mapGenreIdsForTargetType([gid], params.targetType)) {
      genreWeights.set(mappedGid, (genreWeights.get(mappedGid) ?? 0) + 12);
    }
  }

  for (const {anchor, signals} of anchorSignals) {
    const anchorGids =
      signals.genreIds.length > 0 ? signals.genreIds : (anchor.genreIds ?? []);
    for (const mappedGid of mapGenreIdsForTargetType(anchorGids, params.targetType)) {
      genreWeights.set(mappedGid, (genreWeights.get(mappedGid) ?? 0) + anchor.weight);
    }
    for (const kid of signals.keywordIds) {
      keywordWeights.set(kid, (keywordWeights.get(kid) ?? 0) + anchor.weight);
    }
  }

  const topGenreIds = Array.from(genreWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([gid]) => gid)
    .slice(0, 3);

  const topKeywordIds = Array.from(keywordWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([kid]) => kid)
    .slice(0, 5);

  const discoverParams: Record<string, string> = {
    language: apiLang,
    sort_by: 'popularity.desc',
    page: String(safePage),
    'vote_count.gte': '80',
  };
  if (topGenreIds.length > 0) {
    discoverParams.with_genres = topGenreIds.join('|');
  }
  if (topKeywordIds.length > 0) {
    discoverParams.with_keywords = topKeywordIds.join('|');
  }

  const [discoverPrimary, discoverAcclaimed] = await Promise.all([
    fetchTmdbJson<{results?: TmdbRawItem[]}>(
      `/discover/${params.targetType}`,
      discoverParams,
      apiKey,
    ).catch(() => ({results: [] as TmdbRawItem[]})),
    topGenreIds.length > 0
      ? fetchTmdbJson<{results?: TmdbRawItem[]}>(
          `/discover/${params.targetType}`,
          {
            language: apiLang,
            sort_by: 'vote_average.desc',
            'vote_count.gte': '250',
            with_genres: topGenreIds.slice(0, 2).join('|'),
            page: String(safePage),
          },
          apiKey,
        ).catch(() => ({results: [] as TmdbRawItem[]}))
      : Promise.resolve({results: [] as TmdbRawItem[]}),
  ]);

  const scoredPool = new Map<string, {item: TmdbMappedItem; score: number}>();
  const ingestCandidate = (
    raw: TmdbRawItem,
    forcedType: 'movie' | 'tv' | undefined,
    baseScore: number,
  ) => {
    const inferredType: 'movie' | 'tv' =
      raw.media_type === 'movie' || raw.media_type === 'tv'
        ? raw.media_type
        : (forcedType ?? params.targetType);
    if (inferredType !== params.targetType) return;

    const mapped = mapRawItem(raw, 1, params.targetType, params.lang, imageConfig);
    if (!mapped || !mapped.backdrop || excludeSet.has(mapped.id)) return;

    const genreAffinity = (mapped.genreIds ?? []).reduce(
      (sum, gid) => sum + (genreWeights.get(gid) ?? 0) * 0.45,
      0,
    );
    const voteScore = typeof mapped.voteAverage === 'number' ? mapped.voteAverage * 2.5 : 0;
    const totalScore = baseScore + genreAffinity + voteScore;

    const existing = scoredPool.get(mapped.id);
    if (existing) {
      existing.score += totalScore * 0.55;
    } else {
      scoredPool.set(mapped.id, {item: mapped, score: totalScore});
    }
  };

  for (const {anchor, signals} of anchorSignals) {
    if (anchor.mediaType === params.targetType) {
      signals.recommendations.forEach((raw, idx) =>
        ingestCandidate(raw, anchor.mediaType, anchor.weight + Math.max(0, 28 - idx)),
      );
      signals.similar.forEach((raw, idx) =>
        ingestCandidate(raw, anchor.mediaType, anchor.weight * 0.7 + Math.max(0, 22 - idx)),
      );
    }
  }

  (discoverPrimary.results ?? []).forEach((raw, idx) =>
    ingestCandidate(raw, params.targetType, 45 + Math.max(0, 25 - idx)),
  );
  (discoverAcclaimed.results ?? []).forEach((raw, idx) =>
    ingestCandidate(raw, params.targetType, 38 + Math.max(0, 20 - idx)),
  );

  const ranked = Array.from(scoredPool.values())
    .sort((a, b) => b.score - a.score)
    .map((entry, idx) => ({...entry.item, rank: idx + 1}));

  const start = (safePage - 1) * pageSize;
  const pageSlice = ranked.slice(start, start + pageSize);
  const enriched = await enrichItemsWithTitleLogos(apiKey, pageSlice, params.lang, imageConfig);

  return {
    configured: true,
    items: enriched,
    page: safePage,
    hasMore: safePage < 3 && (ranked.length > start + pageSize || pageSlice.length === pageSize),
  };
}
