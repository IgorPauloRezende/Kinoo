const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export type TmdbLang = 'pt' | 'en' | 'es';
export type TmdbMediaScope = 'all' | 'movie' | 'tv';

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

interface TmdbLogoItem {
  file_path?: string;
  iso_639_1?: string | null;
  aspect_ratio?: number;
  vote_average?: number;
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
  synopsis: string;
  poster: string;
  backdrop?: string;
  titleLogo?: string;
}

export interface TmdbSeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
}

export interface TmdbEpisodeItem {
  episodeNumber: number;
  name: string;
  overview: string;
  runtime?: number;
  stillUrl?: string;
  airDate?: string;
}

export interface TmdbSeasonPayload {
  configured: boolean;
  seasonNumber: number;
  name?: string;
  overview?: string;
  episodes: TmdbEpisodeItem[];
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
  backdrop?: string;
  poster?: string;
  titleLogo?: string;
  trailerKey?: string;
  cast: string[];
  directors?: string[];
  producers?: string[];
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
  trending: Record<TmdbLang, Record<TmdbMediaScope, TmdbMappedItem[]>>;
  catalog: Record<TmdbLang, TmdbMappedItem[]>;
  details: Record<string, Partial<Record<TmdbLang, TmdbTitleDetails>>>;
}

export function resolveLang(raw: unknown): TmdbLang {
  if (raw === 'en' || raw === 'es') return raw;
  return 'pt';
}

export function sanitizeImagePath(
  rawPath: unknown,
  size: 'w500' | 'w780' | 'w1280' | 'original',
): string | undefined {
  if (typeof rawPath !== 'string') return undefined;
  if (!/^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(rawPath)) return undefined;
  const resolvedSize = rawPath.toLowerCase().endsWith('.svg') ? 'original' : size;
  return `${TMDB_IMAGE_BASE}/${resolvedSize}${rawPath}`;
}

function pickTitleLogo(
  logos: TmdbLogoItem[] | undefined,
  lang: TmdbLang,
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

const TITLE_LOGO_CACHE_TTL_MS = 30 * 60 * 1000;
const titleLogoCache = new Map<string, {logo?: string; expiresAt: number}>();

async function fetchTitleLogoCached(
  apiKey: string,
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  lang: TmdbLang,
): Promise<string | undefined> {
  const cacheKey = `${mediaType}:${tmdbId}:${lang}`;
  const now = Date.now();
  const cached = titleLogoCache.get(cacheKey);
  if (cached && now < cached.expiresAt) {
    return cached.logo;
  }

  try {
    const includeImageLang = lang === 'en' ? 'en,null' : `${lang},en,null`;
    const data = await fetchTmdbJson<{logos?: TmdbLogoItem[]}>(
      `/${mediaType}/${tmdbId}/images`,
      {include_image_language: includeImageLang},
      apiKey,
    );
    const logo = pickTitleLogo(data.logos, lang);
    titleLogoCache.set(cacheKey, {logo, expiresAt: now + TITLE_LOGO_CACHE_TTL_MS});
    return logo;
  } catch {
    titleLogoCache.set(cacheKey, {logo: undefined, expiresAt: now + 60 * 1000});
    return undefined;
  }
}

async function enrichItemsWithTitleLogos(
  apiKey: string,
  items: TmdbMappedItem[],
  lang: TmdbLang,
): Promise<TmdbMappedItem[]> {
  if (items.length === 0) return items;

  const uniqueKeys = new Map<string, {mediaType: 'movie' | 'tv'; tmdbId: number}>();
  for (const item of items) {
    if (!uniqueKeys.has(item.id)) {
      uniqueKeys.set(item.id, {mediaType: item.mediaType, tmdbId: item.tmdbId});
    }
  }

  const resolvedMap = new Map<string, string | undefined>();
  const entries = Array.from(uniqueKeys.entries());
  const BATCH_SIZE = 12;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ([id, meta]) => {
        const logo = await fetchTitleLogoCached(apiKey, meta.mediaType, meta.tmdbId, lang);
        resolvedMap.set(id, logo);
      }),
    );
  }

  return items.map((item) => {
    const logo = resolvedMap.get(item.id) ?? item.titleLogo;
    return logo ? {...item, titleLogo: logo} : item;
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

function mapRawItem(
  item: TmdbRawItem,
  rank: number,
  forcedType: 'movie' | 'tv' | undefined,
  lang: TmdbLang,
): TmdbMappedItem | null {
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
      ? 'Title available in the Kinoo catalog.'
      : lang === 'es'
        ? 'Título disponible en el catálogo de Kinoo.'
        : 'Título disponível no catálogo da Kinoo.';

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
): Promise<TmdbMappedItem[]> {
  const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
    `/trending/${mediaScope}/week`,
    {language: LANG_MAP[lang]},
    apiKey,
  );

  return (data.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv' || mediaScope !== 'all')
    .map((r, idx) =>
      mapRawItem(r, idx + 1, mediaScope === 'all' ? undefined : mediaScope, lang),
    )
    .filter((mapped): mapped is TmdbMappedItem => Boolean(mapped))
    .slice(0, 10)
    .map((item, idx) => ({...item, rank: idx + 1}));
}

function mapRawList(
  results: TmdbRawItem[] | undefined,
  mediaType: 'movie' | 'tv',
  lang: TmdbLang,
  limit = 16,
): TmdbMappedItem[] {
  const seen = new Set<string>();
  const mappedList: TmdbMappedItem[] = [];

  for (const raw of results ?? []) {
    const mapped = mapRawItem(raw, mappedList.length + 1, mediaType, lang);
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
    fetchTrendingItems(apiKey, lang, 'all'),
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
    ...mapRawList(popTv.results, 'tv', lang, 12),
    ...mapRawList(topTv.results, 'tv', lang, 12),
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
      items: mapRawList(popMovies.results, 'movie', lang, 16),
    },
    {
      id: 'acclaimed_series',
      kind: 'landscape',
      items: acclaimedSeries,
    },
    {
      id: 'action_scifi',
      kind: 'landscape',
      items: mapRawList(actionScifiMovies.results, 'movie', lang, 16),
    },
    {
      id: 'thriller_mystery',
      kind: 'landscape',
      items: mapRawList(thrillerMovies.results, 'movie', lang, 16),
    },
    {
      id: 'animation_family',
      kind: 'landscape',
      items: mapRawList(animationMovies.results, 'movie', lang, 16),
    },
    {
      id: 'critics_choice',
      kind: 'landscape',
      items: mapRawList(topMovies.results, 'movie', lang, 16),
    },
  ];
  const rawShelves = unfilteredShelves.filter((shelf) => shelf.items.length > 0);

  const allShelfItems = rawShelves.flatMap((shelf) => shelf.items);
  const enrichedAll = await enrichItemsWithTitleLogos(apiKey, allShelfItems, lang);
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
    const mapped = mapRawItem(entry.raw, items.length + 1, entry.mediaType, lang);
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

  const mapped = (data.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r, idx) => mapRawItem(r, idx + 1, undefined, lang))
    .filter((item): item is TmdbMappedItem => Boolean(item))
    .slice(0, 18)
    .map((item, idx) => ({...item, rank: idx + 1}));

  return enrichItemsWithTitleLogos(apiKey, mapped, lang);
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
  const includeImageLang = lang === 'en' ? 'en,null' : `${lang},en,null`;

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
    number_of_episodes?: number;
    original_language?: string;
    status?: string;
    spoken_languages?: Array<{english_name?: string; name?: string; iso_639_1?: string}>;
    production_countries?: Array<{name?: string; iso_3166_1?: string}>;
    genres?: Array<{id: number; name: string}>;
    vote_average?: number;
    tagline?: string;
    created_by?: Array<{name?: string}>;
    production_companies?: Array<{name?: string}>;
    seasons?: Array<{season_number?: number; name?: string; episode_count?: number}>;
    videos?: {
      results?: Array<{key?: string; site?: string; type?: string; official?: boolean}>;
    };
    credits?: {
      cast?: Array<{name?: string}>;
      crew?: Array<{name?: string; job?: string}>;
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
    recommendations?: {
      results?: TmdbRawItem[];
    };
  }>(
    `/${mediaType}/${id}`,
    {
      language: LANG_MAP[lang],
      append_to_response: appendToResponse,
      include_image_language: includeImageLang,
      include_video_language: includeImageLang,
    },
    apiKey,
  );

  let rating = '';
  if (mediaType === 'movie') {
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
    .slice(0, 8);

  const rawDirectors =
    mediaType === 'tv' && Array.isArray(details.created_by) && details.created_by.length > 0
      ? details.created_by.map((c) => c.name?.trim())
      : (details.credits?.crew ?? [])
          .filter((member) => member.job === 'Director')
          .map((member) => member.name?.trim());
  const directors = Array.from(
    new Set(rawDirectors.filter((name): name is string => Boolean(name))),
  ).slice(0, 4);

  const producers = Array.from(
    new Set(
      (details.credits?.crew ?? [])
        .filter((member) => member.job === 'Producer' || member.job === 'Executive Producer')
        .map((member) => member.name?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  ).slice(0, 6);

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
            (s): s is {season_number: number; name?: string; episode_count?: number} =>
              typeof s.season_number === 'number' && s.season_number > 0,
          )
          .map((s) => ({
            seasonNumber: s.season_number,
            name:
              s.name?.trim() ||
              (lang === 'en'
                ? `Season ${s.season_number}`
                : `Temporada ${s.season_number}`),
            episodeCount: typeof s.episode_count === 'number' ? s.episode_count : 0,
          }))
      : [];

  const rawRecs = (details.recommendations?.results ?? [])
    .map((r, idx) =>
      mapRawItem(
        r,
        idx + 1,
        r.media_type === 'movie' || r.media_type === 'tv' ? r.media_type : mediaType,
        lang,
      ),
    )
    .filter((item): item is TmdbMappedItem => Boolean(item && item.backdrop && item.id !== `${mediaType}-${details.id}`))
    .slice(0, 12);
  const recommendations = await enrichItemsWithTitleLogos(apiKey, rawRecs, lang);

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

  return {
    configured: true,
    title: (details.title || details.name || '').trim() || undefined,
    synopsis: (details.overview || '').trim() || undefined,
    tagline: (details.tagline || '').trim() || undefined,
    year,
    rating: rating || undefined,
    duration: formatRuntime(details.runtime, details.number_of_seasons, mediaType, lang),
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
    directors,
    producers,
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
  const data = await fetchTmdbJson<{
    season_number?: number;
    name?: string;
    overview?: string;
    episodes?: Array<{
      episode_number?: number;
      name?: string;
      overview?: string;
      runtime?: number | null;
      still_path?: string | null;
      air_date?: string;
    }>;
  }>(`/tv/${tvId}/season/${seasonNumber}`, {language: LANG_MAP[lang]}, apiKey);

  const fallbackEpPrefix = lang === 'en' ? 'Episode' : lang === 'es' ? 'Episodio' : 'Episódio';
  const fallbackOverview =
    lang === 'en'
      ? 'Available to stream in high definition on Kinoo.'
      : lang === 'es'
        ? 'Disponible para ver en alta definición en Kinoo.'
        : 'Disponível para assistir em alta definição na Kinoo.';

  const episodes: TmdbEpisodeItem[] = (data.episodes ?? [])
    .filter((ep) => typeof ep.episode_number === 'number' && ep.episode_number > 0)
    .map((ep) => ({
      episodeNumber: ep.episode_number as number,
      name: (ep.name || '').trim() || `${fallbackEpPrefix} ${ep.episode_number}`,
      overview: (ep.overview || '').trim() || fallbackOverview,
      runtime: typeof ep.runtime === 'number' && ep.runtime > 0 ? ep.runtime : undefined,
      stillUrl: sanitizeImagePath(ep.still_path, 'w780'),
      airDate: ep.air_date || undefined,
    }));

  return {
    configured: true,
    seasonNumber:
      typeof data.season_number === 'number' ? data.season_number : Number(seasonNumber) || 1,
    name: (data.name || '').trim() || undefined,
    overview: (data.overview || '').trim() || undefined,
    episodes,
  };
}
