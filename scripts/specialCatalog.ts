import {isoDateDaysAgo, resolveKeywordPool} from './catalogShared.ts';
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

export const SPECIAL_FUNCTIONAL_IDS = [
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

export type SpecialFunctionalCategoryId = (typeof SPECIAL_FUNCTIONAL_IDS)[number];

export const SPECIAL_EXTERNAL_IDS = [
  'special_live_events',
  'special_live_now',
  'special_top10_subscriptions',
  'special_playkids_learning',
] as const;

export type SpecialExternalCategoryId = (typeof SPECIAL_EXTERNAL_IDS)[number];

export const BUY_CATEGORY_IDS = [
  'buy_series_mystery_thriller',
  'buy_series_documentary',
  'buy_series_comedy',
  'buy_series_action_adventure',
  'buy_series_kids_family',
  'buy_series_scifi',
  'buy_series_war_military',
  'buy_movies_drama',
  'buy_movies_thriller_mystery',
  'buy_movies_action_adventure',
  'buy_movies_comedy',
] as const;

export type BuyCategoryId = (typeof BUY_CATEGORY_IDS)[number];

export type ExternalDependencyType =
  | 'live_events_epg'
  | 'live_stream_feed'
  | 'addon_subscription_channels'
  | 'licensed_partner_feed'
  | 'transactional_storefront';

export interface ExternalCategorySpec {
  id: SpecialExternalCategoryId | BuyCategoryId;
  mediaType: 'all' | 'movie' | 'tv';
  dependencyType: ExternalDependencyType;
  functional: false;
  genreIds?: number[];
  monetizationType?: 'buy';
  requiredIntegration: string;
}

export interface TransactionalProviderAdapter {
  readonly providerId: string;
  readonly supportedMonetization: ReadonlyArray<'buy' | 'rent'>;
  isConfigured(): boolean;
  queryCategoryOffers(params: {
    categoryId: BuyCategoryId;
    mediaType: 'movie' | 'tv';
    genreIds: number[];
    lang: TmdbLang;
    page: number;
  }): Promise<PaginatedShelfResult>;
}

export const UNCONFIGURED_TRANSACTIONAL_PROVIDER: TransactionalProviderAdapter = {
  providerId: 'unconfigured_tvod',
  supportedMonetization: ['buy', 'rent'],
  isConfigured: () => false,
  async queryCategoryOffers({page}) {
    return {configured: false, items: [], page, hasMore: false};
  },
};

export const EXTERNAL_CATEGORY_SPECS: ReadonlyArray<ExternalCategorySpec> = [
  {
    id: 'special_live_events',
    mediaType: 'all',
    dependencyType: 'live_events_epg',
    functional: false,
    requiredIntegration:
      'External live event rights & Electronic Program Guide (EPG) schedule API not integrated.',
  },
  {
    id: 'special_live_now',
    mediaType: 'all',
    dependencyType: 'live_stream_feed',
    functional: false,
    requiredIntegration:
      'Real-time linear broadcast / HLS live stream ingestion provider not integrated.',
  },
  {
    id: 'special_top10_subscriptions',
    mediaType: 'all',
    dependencyType: 'addon_subscription_channels',
    functional: false,
    requiredIntegration:
      'Third-party add-on channel subscription & billing provider not integrated.',
  },
  {
    id: 'special_playkids_learning',
    mediaType: 'tv',
    dependencyType: 'licensed_partner_feed',
    functional: false,
    requiredIntegration:
      'PlayKids Learning authorized partner catalog feed & licensing credentials not integrated.',
  },
  {
    id: 'buy_series_mystery_thriller',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [9648, 80],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_documentary',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [99],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_comedy',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [35],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_action_adventure',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [10759],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_kids_family',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [10762, 10751],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_scifi',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [10765],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_series_war_military',
    mediaType: 'tv',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [10768],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_movies_drama',
    mediaType: 'movie',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [18],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_movies_thriller_mystery',
    mediaType: 'movie',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [53, 9648],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_movies_action_adventure',
    mediaType: 'movie',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [28, 12],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
  {
    id: 'buy_movies_comedy',
    mediaType: 'movie',
    dependencyType: 'transactional_storefront',
    functional: false,
    genreIds: [35],
    monetizationType: 'buy',
    requiredIntegration: 'TVOD transactional storefront & entitlement provider not integrated.',
  },
];

const EXTERNAL_SPEC_MAP = new Map<string, ExternalCategorySpec>(
  EXTERNAL_CATEGORY_SPECS.map((spec) => [spec.id, spec]),
);

export function isSpecialFunctionalId(value: string): value is SpecialFunctionalCategoryId {
  return (SPECIAL_FUNCTIONAL_IDS as readonly string[]).includes(value);
}

export function getExternalCategorySpec(value: string): ExternalCategorySpec | undefined {
  return EXTERNAL_SPEC_MAP.get(value);
}

export interface SpecialCategoryResult extends PaginatedShelfResult {
  functional: boolean;
  sourceAttribution?: string;
  weekLabel?: string;
  dependencyType?: ExternalDependencyType;
  requiredIntegration?: string;
}

function dedupeMixedItems(
  entries: Array<{raw: TmdbRawItem; mediaType: 'movie' | 'tv'}>,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  pageOffset = 0,
): Array<{raw: TmdbRawItem; mediaType: 'movie' | 'tv'; mapped: TmdbMappedItem}> {
  const seen = new Set<string>();
  const out: Array<{raw: TmdbRawItem; mediaType: 'movie' | 'tv'; mapped: TmdbMappedItem}> = [];
  for (const entry of entries) {
    if (!entry.raw || typeof entry.raw.id !== 'number' || entry.raw.adult) continue;
    const id = `${entry.mediaType}-${entry.raw.id}`;
    if (seen.has(id)) continue;
    const mapped = mapRawItem(
      entry.raw,
      pageOffset + out.length + 1,
      entry.mediaType,
      lang,
      imageConfig,
    );
    if (!mapped || !mapped.backdrop) continue;
    seen.add(id);
    out.push({raw: entry.raw, mediaType: entry.mediaType, mapped});
  }
  return out;
}

function interleaveMixed<A, B>(movies: A[], series: B[]): Array<A | B> {
  const out: Array<A | B> = [];
  const maxLen = Math.max(movies.length, series.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < movies.length) out.push(movies[i]);
    if (i < series.length) out.push(series[i]);
  }
  return out;
}

// Resolve Prime Video Brazil provider ID dynamically via TMDB /watch/providers
let primeProviderCache: {id: number | null; expiresAt: number} | null = null;

async function resolvePrimeVideoBrazilProviderId(apiKey: string): Promise<number | null> {
  if (primeProviderCache && primeProviderCache.expiresAt > Date.now()) {
    return primeProviderCache.id;
  }
  try {
    const data = await fetchTmdbJson<{
      results?: Array<{provider_id?: number; provider_name?: string}>;
    }>('/watch/providers/movie', {watch_region: 'BR', language: 'pt-BR'}, apiKey);
    const match = (data.results ?? []).find((p) => {
      const name = (p.provider_name || '').toLowerCase();
      return name === 'amazon prime video' || (name.includes('amazon prime video') && !name.includes('ads'));
    });
    const resolvedId = typeof match?.provider_id === 'number' ? match.provider_id : null;
    primeProviderCache = {id: resolvedId, expiresAt: Date.now() + 24 * 60 * 60 * 1000};
    return resolvedId;
  } catch {
    return null;
  }
}

// Official public Netflix Tudum Brazil weekly Top 10 cache
interface BrazilChartEntry {
  rank: number;
  mediaType: 'movie' | 'tv';
  title: string;
  year?: string;
  weekEndDate?: string;
}

const BR_CHART_TTL_MS = 3 * 60 * 60 * 1000;
let brChartCache: {entries: BrazilChartEntry[]; weekEndDate?: string; expiresAt: number} | null = null;
let brChartInFlight: Promise<{entries: BrazilChartEntry[]; weekEndDate?: string}> | null = null;

function parseTudumBrazilEntries(
  html: string,
  mediaType: 'movie' | 'tv',
): {entries: BrazilChartEntry[]; weekEndDate?: string} {
  const unescaped = html.replace(/\\\\\"/g, '"').replace(/\\"/g, '"');
  const weekMatch = unescaped.match(/"weekEndDate":"(\d{4}-\d{2}-\d{2})"/);
  const weekEndDate = weekMatch?.[1];

  const entries: BrazilChartEntry[] = [];
  const seenRank = new Set<number>();

  if (mediaType === 'movie') {
    const matches = unescaped.matchAll(
      /"weeklyRank":(\d+),[\s\S]{0,2200}?"top10Video":\{[^}]*"title":"([^"]+)"[^}]*"releaseYear":(\d{4})/g,
    );
    for (const m of matches) {
      const rank = Number(m[1]);
      if (!Number.isInteger(rank) || rank < 1 || rank > 10 || seenRank.has(rank)) continue;
      seenRank.add(rank);
      entries.push({rank, mediaType: 'movie', title: m[2].trim(), year: m[3], weekEndDate});
    }
  } else {
    const matches = unescaped.matchAll(
      /"weeklyRank":(\d+),[\s\S]{0,2400}?"top10Video":\{[^}]*"title":"([^"]+)"[^}]*"releaseYear":(\d{4})[^}]*"parentShow":(\{[^}]+\}|null)/g,
    );
    for (const m of matches) {
      const rank = Number(m[1]);
      if (!Number.isInteger(rank) || rank < 1 || rank > 10 || seenRank.has(rank)) continue;
      let cleanTitle = m[2].trim();
      if (m[4] && m[4] !== 'null') {
        try {
          const parent = JSON.parse(m[4]) as {title?: string};
          if (parent.title?.trim()) cleanTitle = parent.title.trim();
        } catch {
          cleanTitle = cleanTitle.replace(/:\s*(Season|Temporada|Limited Series).*$/i, '').trim();
        }
      }
      seenRank.add(rank);
      entries.push({rank, mediaType: 'tv', title: cleanTitle, year: m[3], weekEndDate});
    }
  }

  return {entries, weekEndDate};
}

async function fetchRealBrazilTop10Entries(): Promise<{
  entries: BrazilChartEntry[];
  weekEndDate?: string;
}> {
  if (brChartCache && brChartCache.expiresAt > Date.now()) {
    return {entries: brChartCache.entries, weekEndDate: brChartCache.weekEndDate};
  }
  if (brChartInFlight) return brChartInFlight;

  brChartInFlight = (async () => {
    try {
      const [movieHtml, tvHtml] = await Promise.all([
        fetch('https://www.netflix.com/tudum/top10/brazil', {
          signal: AbortSignal.timeout(8000),
        }).then((r) => (r.ok ? r.text() : '')),
        fetch('https://www.netflix.com/tudum/top10/brazil/tv', {
          signal: AbortSignal.timeout(8000),
        }).then((r) => (r.ok ? r.text() : '')),
      ]);

      const movieParsed = movieHtml ? parseTudumBrazilEntries(movieHtml, 'movie') : {entries: []};
      const tvParsed = tvHtml ? parseTudumBrazilEntries(tvHtml, 'tv') : {entries: []};
      const combined = interleaveMixed(
        movieParsed.entries.sort((a, b) => a.rank - b.rank),
        tvParsed.entries.sort((a, b) => a.rank - b.rank),
      ).slice(0, 10);

      const weekEndDate = movieParsed.weekEndDate ?? tvParsed.weekEndDate;
      if (combined.length > 0) {
        brChartCache = {entries: combined, weekEndDate, expiresAt: Date.now() + BR_CHART_TTL_MS};
      }
      return {entries: combined, weekEndDate};
    } catch {
      return {entries: []};
    } finally {
      brChartInFlight = null;
    }
  })();

  return brChartInFlight;
}

// Verified streaming network IDs on TMDB (Netflix=213, Amazon=1024, Apple TV+=2552, Disney+=2739, HBO=49)
const VERIFIED_ORIGINAL_NETWORK_IDS = new Set([213, 1024, 2552, 2739, 49, 3186]);
const tvOriginVerifyCache = new Map<number, {verified: boolean; networkName?: string; expiresAt: number}>();

async function verifyTvStreamingOriginal(
  apiKey: string,
  tvId: number,
): Promise<{verified: boolean; networkName?: string}> {
  const cached = tvOriginVerifyCache.get(tvId);
  if (cached && cached.expiresAt > Date.now()) {
    return {verified: cached.verified, networkName: cached.networkName};
  }
  try {
    const data = await fetchTmdbJson<{
      networks?: Array<{id?: number; name?: string}>;
    }>(`/tv/${tvId}`, {language: 'en-US'}, apiKey);
    const hit = (data.networks ?? []).find(
      (net) => typeof net.id === 'number' && VERIFIED_ORIGINAL_NETWORK_IDS.has(net.id),
    );
    const verified = Boolean(hit);
    const networkName = hit?.name?.trim();
    if (tvOriginVerifyCache.size >= 500) {
      const oldest = tvOriginVerifyCache.keys().next().value;
      if (oldest !== undefined) tvOriginVerifyCache.delete(oldest);
    }
    tvOriginVerifyCache.set(tvId, {
      verified,
      networkName,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });
    return {verified, networkName};
  } catch {
    return {verified: false};
  }
}

export async function fetchSpecialCategoryItems(
  apiKey: string,
  categoryId: SpecialFunctionalCategoryId,
  lang: TmdbLang,
  page = 1,
): Promise<SpecialCategoryResult> {
  const safePage = Math.max(1, Math.min(3, Math.floor(page)));
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);

  switch (categoryId) {
    case 'special_best_mixed': {
      const [topMovies, topSeries, voteMovies, voteSeries] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/movie/top_rated',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/tv/top_rated',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            sort_by: 'vote_average.desc',
            'vote_count.gte': '4000',
            without_genres: '99,10402,10770',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            sort_by: 'vote_average.desc',
            'vote_count.gte': '1500',
            without_genres: '10763,10767',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        [
          ...[...topMovies, ...voteMovies].map((raw) => ({raw, mediaType: 'movie' as const})),
          ...[...topSeries, ...voteSeries].map((raw) => ({raw, mediaType: 'tv' as const})),
        ],
        lang,
        imageConfig,
      );

      const c = 7.4;
      const scored = mixed
        .filter(({raw, mediaType}) => {
          const minVotes = mediaType === 'movie' ? 1500 : 500;
          return (raw.vote_count ?? 0) >= minVotes && (raw.vote_average ?? 0) >= 7.6;
        })
        .map(({raw, mediaType, mapped}) => {
          const m = mediaType === 'movie' ? 2500 : 1000;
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
        functional: true,
        items,
        page: safePage,
        hasMore: safePage < 3 && items.length >= 10,
      };
    }

    case 'special_prime_yearend': {
      const primeId = await resolvePrimeVideoBrazilProviderId(apiKey);
      if (!primeId) {
        return {configured: true, functional: false, items: [], page: safePage, hasMore: false};
      }
      const today = isoDateDaysAgo(0);
      const minYearDate = `${new Date().getUTCFullYear() - 1}-01-01`;

      const [primeMoviesRecent, primeTvRecent, primeMoviesPop, primeTvPop] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            watch_region: 'BR',
            with_watch_providers: String(primeId),
            with_watch_monetization_types: 'flatrate',
            'primary_release_date.gte': minYearDate,
            'primary_release_date.lte': today,
            sort_by: 'popularity.desc',
            'vote_count.gte': '40',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            watch_region: 'BR',
            with_watch_providers: String(primeId),
            with_watch_monetization_types: 'flatrate',
            'air_date.gte': minYearDate,
            'air_date.lte': today,
            sort_by: 'popularity.desc',
            'vote_count.gte': '25',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            watch_region: 'BR',
            with_watch_providers: String(primeId),
            with_watch_monetization_types: 'flatrate',
            sort_by: 'popularity.desc',
            'vote_count.gte': '200',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            watch_region: 'BR',
            with_watch_providers: String(primeId),
            with_watch_monetization_types: 'flatrate',
            sort_by: 'popularity.desc',
            'vote_count.gte': '100',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          [...primeMoviesRecent, ...primeMoviesPop].map((raw) => ({raw, mediaType: 'movie' as const})),
          [...primeTvRecent, ...primeTvPop].map((raw) => ({raw, mediaType: 'tv' as const})),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );

      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      const sourceAttribution =
        lang === 'en'
          ? 'Public availability via TMDB / JustWatch Brazil · Not an official Kinoo partnership'
          : lang === 'es'
            ? 'Disponibilidad pública vía TMDB / JustWatch Brasil · Sin vínculo oficial con Kinoo'
            : 'Disponibilidade pública via TMDB / JustWatch Brasil · Sem vínculo oficial com o Kinoo';

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
        sourceAttribution,
      };
    }

    case 'special_top10_brazil': {
      // Ranked Top 10 has 1 page only (ranks 1..10)
      if (safePage > 1) {
        return {configured: true, functional: true, items: [], page: safePage, hasMore: false};
      }

      const {entries, weekEndDate} = await fetchRealBrazilTop10Entries();
      if (entries.length === 0) {
        return {
          configured: true,
          functional: false,
          items: [],
          page: 1,
          hasMore: false,
        };
      }

      const resolved = await Promise.all(
        entries.map(async (entry, idx) => {
          try {
            const search = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
              `/search/${entry.mediaType}`,
              {
                query: entry.title,
                language: apiLang,
                include_adult: 'false',
                page: '1',
              },
              apiKey,
            );
            const results = search.results ?? [];
            const exactYear = entry.year
              ? results.find((r) => (r.release_date || r.first_air_date || '').startsWith(entry.year!))
              : undefined;
            const pick = exactYear ?? results.find((r) => Boolean(r.poster_path && r.backdrop_path)) ?? results[0];
            if (!pick) return null;
            const mapped = mapRawItem(pick, idx + 1, entry.mediaType, lang, imageConfig);
            return mapped;
          } catch {
            return null;
          }
        }),
      );

      const deduped: TmdbMappedItem[] = [];
      const seen = new Set<string>();
      for (const item of resolved) {
        if (!item || seen.has(item.id) || !item.poster) continue;
        seen.add(item.id);
        deduped.push({...item, rank: deduped.length + 1});
      }

      const items = await enrichItemsWithTitleLogos(apiKey, deduped, lang, imageConfig);
      const sourceAttribution =
        lang === 'en'
          ? `Official public Brazil chart (Netflix Tudum${weekEndDate ? ` · week ${weekEndDate}` : ''})`
          : lang === 'es'
            ? `Ranking oficial público en Brasil (Netflix Tudum${weekEndDate ? ` · semana ${weekEndDate}` : ''})`
            : `Ranking oficial público no Brasil (Netflix Tudum${weekEndDate ? ` · semana ${weekEndDate}` : ''})`;

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: 1,
        hasMore: false,
        sourceAttribution,
        weekLabel: weekEndDate,
      };
    }

    case 'special_originals_exclusives': {
      // Strictly scripted/miniseries streaming-network originals verified via TMDB /tv/{id} networks field
      const rawTv = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
        '/discover/tv',
        {
          language: apiLang,
          with_networks: '213|1024|2552|2739|49',
          with_type: '4|2',
          without_genres: '10763,10767,10764',
          'first_air_date.gte': '1997-01-01',
          sort_by: 'popularity.desc',
          'vote_count.gte': '350',
          page: String(safePage),
        },
        apiKey,
      )
        .then((d) => d.results ?? [])
        .catch(() => []);

      const pool = dedupeMixedItems(
        rawTv.map((raw) => ({raw, mediaType: 'tv' as const})),
        lang,
        imageConfig,
      ).slice(0, 24);

      const verifiedList: TmdbMappedItem[] = [];
      for (let i = 0; i < pool.length; i += 11) {
        const batch = pool.slice(i, i + 11);
        const checked = await Promise.all(
          batch.map(async ({mapped}) => {
            const check = await verifyTvStreamingOriginal(apiKey, mapped.tmdbId);
            if (!check.verified) return null;
            return mapped;
          }),
        );
        for (const item of checked) {
          if (item) verifiedList.push(item);
        }
      }

      const sliced = verifiedList
        .slice(0, pageSize)
        .map((item, idx) => ({...item, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      const sourceAttribution =
        lang === 'en'
          ? 'Verified network originals (Prime Video, Netflix, Apple TV+, Disney+, HBO)'
          : lang === 'es'
            ? 'Originales verificados de plataformas (Prime Video, Netflix, Apple TV+, Disney+, HBO)'
            : 'Originais verificados de plataformas (Prime Video, Netflix, Apple TV+, Disney+, HBO)';

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && items.length >= 10,
        sourceAttribution,
      };
    }

    case 'special_trending_now': {
      const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
        '/trending/all/day',
        {language: apiLang, page: String(safePage)},
        apiKey,
      );
      const filtered = (data.results ?? [])
        .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
        .map((raw) => ({
          raw,
          mediaType: (raw.media_type === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv',
        }));

      const mixed = dedupeMixedItems(filtered, lang, imageConfig, (safePage - 1) * pageSize);
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && items.length >= 10,
      };
    }

    case 'special_yearend_favorites': {
      const kwIds = await resolveKeywordPool(apiKey, [
        'christmas',
        'holiday',
        'new year',
        'santa claus',
        'christmas eve',
      ]);
      if (kwIds.length === 0) {
        return {configured: true, functional: false, items: [], page: safePage, hasMore: false};
      }
      const kwParam = kwIds.join('|');
      const [movies, series] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            with_keywords: kwParam,
            without_genres: '27,99,10770',
            sort_by: 'popularity.desc',
            'vote_count.gte': '120',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_keywords: kwParam,
            without_genres: '10763,10767,27',
            sort_by: 'popularity.desc',
            'vote_count.gte': '40',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          movies.map((raw) => ({raw, mediaType: 'movie' as const})),
          series.map((raw) => ({raw, mediaType: 'tv' as const})),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
      };
    }

    case 'special_realities_docs': {
      const [realityTv, docMovies, docSeries] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_genres: '10764',
            without_genres: '10763,10767',
            sort_by: 'popularity.desc',
            'vote_count.gte': '35',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            with_genres: '99',
            sort_by: 'popularity.desc',
            'vote_count.gte': '80',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_genres: '99',
            without_genres: '10763,10767',
            sort_by: 'popularity.desc',
            'vote_count.gte': '40',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          docMovies.map((raw) => ({raw, mediaType: 'movie' as const})),
          interleaveMixed(
            realityTv.map((raw) => ({raw, mediaType: 'tv' as const})),
            docSeries.map((raw) => ({raw, mediaType: 'tv' as const})),
          ),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
      };
    }

    case 'special_documentaries': {
      const [docMovies, docSeries] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            with_genres: '99',
            sort_by: 'popularity.desc',
            'vote_count.gte': '100',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_genres: '99',
            without_genres: '10763,10767',
            sort_by: 'popularity.desc',
            'vote_count.gte': '50',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          docMovies.map((raw) => ({raw, mediaType: 'movie' as const})),
          docSeries.map((raw) => ({raw, mediaType: 'tv' as const})),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
      };
    }

    case 'special_black_voices': {
      const kwIds = await resolveKeywordPool(apiKey, [
        'black history',
        'black culture',
        'black power',
        'black cinema',
        'harlem',
        'malcolm x',
        'martin luther king',
        'nelson mandela',
        'afrofuturism',
        'blaxploitation',
        'african diaspora',
        'motown',
      ]);
      if (kwIds.length === 0) {
        return {configured: true, functional: false, items: [], page: safePage, hasMore: false};
      }
      const kwParam = kwIds.join('|');
      const [movies, series] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            with_keywords: kwParam,
            without_genres: '16,10770',
            sort_by: 'popularity.desc',
            'vote_count.gte': '120',
            'vote_average.gte': '6.8',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_keywords: kwParam,
            without_genres: '16,10763,10767',
            sort_by: 'popularity.desc',
            'vote_count.gte': '40',
            'vote_average.gte': '6.8',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          movies.map((raw) => ({raw, mediaType: 'movie' as const})),
          series.map((raw) => ({raw, mediaType: 'tv' as const})),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
      };
    }

    case 'special_james_bond': {
      // Discover official James Bond collection via TMDB /search/collection + /collection/{id}
      const search = await fetchTmdbJson<{
        results?: Array<{id?: number; name?: string}>;
      }>('/search/collection', {query: 'James Bond', language: apiLang}, apiKey);
      const bondCol =
        (search.results ?? []).find((c) => /james bond/i.test(c.name || '')) ??
        search.results?.[0];
      if (!bondCol?.id) {
        return {configured: true, functional: false, items: [], page: safePage, hasMore: false};
      }
      const colData = await fetchTmdbJson<{parts?: TmdbRawItem[]}>(
        `/collection/${bondCol.id}`,
        {language: apiLang},
        apiKey,
      );
      const sortedParts = [...(colData.parts ?? [])].sort((a, b) =>
        (b.release_date || '').localeCompare(a.release_date || ''),
      );
      const allMapped = dedupeMixedItems(
        sortedParts.map((raw) => ({raw, mediaType: 'movie' as const})),
        lang,
        imageConfig,
      );
      const start = (safePage - 1) * pageSize;
      const sliced = allMapped
        .slice(start, start + pageSize)
        .map((e, idx) => ({...e.mapped, rank: start + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: allMapped.length > start + pageSize,
      };
    }

    case 'special_superheroes_villains': {
      const kwIds = await resolveKeywordPool(apiKey, [
        'superhero',
        'supervillain',
        'based on comic',
        'marvel cinematic universe',
        'dc extended universe',
        'anti-hero',
      ]);
      if (kwIds.length === 0) {
        return {configured: true, functional: false, items: [], page: safePage, hasMore: false};
      }
      const kwParam = kwIds.join('|');
      const [movies, series] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/movie',
          {
            language: apiLang,
            with_genres: '28|878|14',
            with_keywords: kwParam,
            without_genres: '99,10770',
            sort_by: 'popularity.desc',
            'vote_count.gte': '400',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/discover/tv',
          {
            language: apiLang,
            with_genres: '10759|10765',
            with_keywords: kwParam,
            without_genres: '10763,10767',
            sort_by: 'popularity.desc',
            'vote_count.gte': '150',
            page: String(safePage),
          },
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const mixed = dedupeMixedItems(
        interleaveMixed(
          movies.map((raw) => ({raw, mediaType: 'movie' as const})),
          series.map((raw) => ({raw, mediaType: 'tv' as const})),
        ),
        lang,
        imageConfig,
        (safePage - 1) * pageSize,
      );
      const sliced = mixed
        .slice(0, pageSize)
        .map((e, idx) => ({...e.mapped, rank: (safePage - 1) * pageSize + idx + 1}));
      const items = await enrichItemsWithTitleLogos(apiKey, sliced, lang, imageConfig);

      return {
        configured: true,
        functional: items.length > 0,
        items,
        page: safePage,
        hasMore: safePage < 3 && mixed.length > pageSize,
      };
    }
  }
}
