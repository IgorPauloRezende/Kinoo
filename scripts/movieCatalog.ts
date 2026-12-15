import {
  fetchTmdbImdbId,
  getImdbRatingsMap,
  isoDateDaysAgo,
  resolveKeywordPool,
} from './catalogShared.ts';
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

export const MOVIE_CATEGORY_IDS = [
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

export type MovieCategoryId = (typeof MOVIE_CATEGORY_IDS)[number];

export function isMovieCategoryId(value: string): value is MovieCategoryId {
  return (MOVIE_CATEGORY_IDS as readonly string[]).includes(value);
}

function dedupeAndMapMovieItems(
  rawList: TmdbRawItem[],
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  pageOffset = 0,
): Array<{raw: TmdbRawItem; mapped: TmdbMappedItem}> {
  const seen = new Set<number>();
  const out: Array<{raw: TmdbRawItem; mapped: TmdbMappedItem}> = [];
  for (const raw of rawList) {
    if (!raw || typeof raw.id !== 'number' || seen.has(raw.id) || raw.adult) continue;
    const mapped = mapRawItem(raw, pageOffset + out.length + 1, 'movie', lang, imageConfig);
    if (!mapped || !mapped.backdrop) continue;
    seen.add(raw.id);
    out.push({raw, mapped});
  }
  return out;
}

async function discoverMoviesRaw(
  apiKey: string,
  params: Record<string, string>,
): Promise<TmdbRawItem[]> {
  const data = await fetchTmdbJson<{results?: TmdbRawItem[]}>(
    '/discover/movie',
    {include_adult: 'false', include_video: 'false', ...params},
    apiKey,
  );
  return data.results ?? [];
}

async function fetchTopImdbMovies(
  apiKey: string,
  lang: TmdbLang,
  imageConfig: TmdbImageConfig,
  page: number,
): Promise<PaginatedShelfResult> {
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const ratingsMap = await getImdbRatingsMap('movie');

  if (ratingsMap.size === 0) {
    // External IMDb dataset unavailable: never substitute TMDB scores
    return {configured: true, items: [], page, hasMore: false};
  }

  const [top1, top2, top3, disc1, disc2] = await Promise.all([
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/top_rated', {language: apiLang, page: '1'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/top_rated', {language: apiLang, page: '2'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    fetchTmdbJson<{results?: TmdbRawItem[]}>('/movie/top_rated', {language: apiLang, page: '3'}, apiKey).catch(
      () => ({results: [] as TmdbRawItem[]}),
    ),
    discoverMoviesRaw(apiKey, {
      language: apiLang,
      sort_by: 'vote_average.desc',
      'vote_count.gte': '4000',
      without_genres: '99,10402,10770',
      page: '1',
    }).catch(() => []),
    discoverMoviesRaw(apiKey, {
      language: apiLang,
      sort_by: 'vote_count.desc',
      'vote_count.gte': '6000',
      without_genres: '99,10402,10770',
      page: '1',
    }).catch(() => []),
  ]);

  const pool = dedupeAndMapMovieItems(
    [...(top1.results ?? []), ...(top2.results ?? []), ...(top3.results ?? []), ...disc1, ...disc2],
    lang,
    imageConfig,
  ).slice(0, 60);

  const resolvedRows: Array<{item: TmdbMappedItem; score: number}> = [];
  for (let i = 0; i < pool.length; i += 15) {
    const batch = pool.slice(i, i + 15);
    const enrichedBatch = await Promise.all(
      batch.map(async ({mapped}) => {
        const imdbId = await fetchTmdbImdbId(apiKey, 'movie', mapped.tmdbId);
        if (!imdbId) return null;
        const imdb = ratingsMap.get(imdbId);
        if (!imdb || imdb.rating < 8.0 || imdb.votes < 50000) return null;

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

export async function fetchMovieCategoryItems(
  apiKey: string,
  categoryId: MovieCategoryId,
  lang: TmdbLang,
  page = 1,
): Promise<PaginatedShelfResult> {
  const safePage = Math.max(1, Math.min(3, Math.floor(page)));
  const pageSize = 14;
  const apiLang = LANG_MAP[lang];
  const imageConfig = await fetchTmdbImageConfiguration(apiKey);

  if (categoryId === 'movies_top_imdb') {
    return fetchTopImdbMovies(apiKey, lang, imageConfig, safePage);
  }

  let rawCandidates: TmdbRawItem[] = [];

  switch (categoryId) {
    case 'movies_action': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '28',
        without_genres: '16,10751,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '400',
        page: String(safePage),
      });
      break;
    }

    case 'movies_best': {
      // Bayesian weighted score combining vote_average and vote_count
      const [topRated, highVoted] = await Promise.all([
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/movie/top_rated',
          {language: apiLang, page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          sort_by: 'vote_average.desc',
          'vote_count.gte': '4000',
          without_genres: '99,10402,10770',
          page: String(safePage),
        }),
      ]);
      const combined = dedupeAndMapMovieItems([...topRated, ...highVoted], lang, imageConfig);
      const m = 2500;
      const c = 7.4;
      const scored = combined
        .filter(({raw}) => (raw.vote_count ?? 0) >= 1500 && (raw.vote_average ?? 0) >= 7.6)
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

    case 'movies_fantasy': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '14',
        without_genres: '27,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '250',
        page: String(safePage),
      });
      break;
    }

    case 'movies_comedy': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '35',
        without_genres: '27,53,80,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '350',
        page: String(safePage),
      });
      break;
    }

    case 'movies_thriller': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '53',
        without_genres: '16,10751,14,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '350',
        page: String(safePage),
      });
      break;
    }

    case 'movies_kids_family': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '10751',
        without_genres: '27,53,80,10752,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '250',
        page: String(safePage),
      });
      break;
    }

    case 'movies_action_adventure': {
      // Comma enforces Action AND Adventure together for epic blockbuster adventures
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '28,12',
        without_genres: '99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '400',
        page: String(safePage),
      });
      break;
    }

    case 'movies_thriller_mystery': {
      const [mysteryThriller, mysteryLead] = await Promise.all([
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          with_genres: '53,9648',
          without_genres: '16,10751,99,10770',
          sort_by: 'popularity.desc',
          'vote_count.gte': '250',
          page: String(safePage),
        }),
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          with_genres: '9648',
          without_genres: '16,10751,99,35,10770',
          sort_by: 'popularity.desc',
          'vote_count.gte': '300',
          page: String(safePage),
        }),
      ]);
      rawCandidates = [...mysteryThriller, ...mysteryLead];
      break;
    }

    case 'movies_horror': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '27',
        without_genres: '10751,35,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '250',
        page: String(safePage),
      });
      break;
    }

    case 'movies_drama': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '18',
        without_genres: '16,10751,27,28,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '400',
        page: String(safePage),
      });
      break;
    }

    case 'movies_historical': {
      const historyKeywords = await resolveKeywordPool(apiKey, [
        'historical drama',
        'ancient rome',
        'middle ages',
        'world war ii',
        'biography',
        'period drama',
      ]);
      const [historyGenre, kwHistory] = await Promise.all([
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          with_genres: '36',
          without_genres: '99,16,10770',
          sort_by: 'popularity.desc',
          'vote_count.gte': '200',
          page: String(safePage),
        }),
        historyKeywords.length > 0
          ? discoverMoviesRaw(apiKey, {
              language: apiLang,
              with_genres: '36|18',
              with_keywords: historyKeywords.join('|'),
              without_genres: '99,16,878,14,10770',
              sort_by: 'popularity.desc',
              'vote_count.gte': '250',
              page: String(safePage),
            })
          : Promise.resolve([]),
      ]);
      rawCandidates = [...historyGenre, ...kwHistory];
      break;
    }

    case 'movies_romance': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '10749',
        without_genres: '27,80,53,10752,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '250',
        page: String(safePage),
      });
      break;
    }

    case 'movies_scifi': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '878',
        without_genres: '10751,99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '350',
        page: String(safePage),
      });
      break;
    }

    case 'movies_recently_added': {
      // Prioritize actually released/digital-available recent titles (never upcoming trailers)
      const today = isoDateDaysAgo(0);
      const minDate = isoDateDaysAgo(180);

      const [digitalRecent, nowPlaying] = await Promise.all([
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          'primary_release_date.gte': minDate,
          'primary_release_date.lte': today,
          'release_date.lte': today,
          with_release_type: '4|3',
          without_genres: '99,10770',
          sort_by: 'primary_release_date.desc',
          'vote_count.gte': '35',
          page: String(safePage),
        }),
        fetchTmdbJson<{results?: TmdbRawItem[]}>(
          '/movie/now_playing',
          {language: apiLang, region: lang === 'pt' ? 'BR' : 'US', page: String(safePage)},
          apiKey,
        )
          .then((d) => d.results ?? [])
          .catch(() => []),
      ]);

      const merged = dedupeAndMapMovieItems(
        [...digitalRecent, ...nowPlaying],
        lang,
        imageConfig,
      )
        .filter(({raw}) => {
          const date = raw.release_date || '';
          return Boolean(date && date <= today && date >= isoDateDaysAgo(365) && (raw.vote_count ?? 0) >= 20);
        })
        .sort((a, b) =>
          (b.raw.release_date || '').localeCompare(a.raw.release_date || ''),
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

    case 'movies_young_adult': {
      const yaKeywords = await resolveKeywordPool(apiKey, [
        'young adult',
        'teenager',
        'high school',
        'coming of age',
        'teen romance',
        'teen comedy',
      ]);
      rawCandidates =
        yaKeywords.length > 0
          ? await discoverMoviesRaw(apiKey, {
              language: apiLang,
              with_keywords: yaKeywords.join('|'),
              without_genres: '27,80,99,16,10752,10770',
              sort_by: 'popularity.desc',
              'vote_count.gte': '200',
              page: String(safePage),
            })
          : await discoverMoviesRaw(apiKey, {
              language: apiLang,
              with_genres: '18,10749',
              without_genres: '27,80,99,16,10770',
              sort_by: 'popularity.desc',
              'vote_count.gte': '350',
              page: String(safePage),
            });
      break;
    }

    case 'movies_war_military': {
      const militaryKeywords = await resolveKeywordPool(apiKey, [
        'soldier',
        'army',
        'military',
        'special forces',
        'warfare',
        'navy',
      ]);
      const [warGenre, kwMilitary] = await Promise.all([
        discoverMoviesRaw(apiKey, {
          language: apiLang,
          with_genres: '10752',
          without_genres: '99,16,35,10770',
          sort_by: 'popularity.desc',
          'vote_count.gte': '200',
          page: String(safePage),
        }),
        militaryKeywords.length > 0
          ? discoverMoviesRaw(apiKey, {
              language: apiLang,
              with_genres: '10752|28',
              with_keywords: militaryKeywords.join('|'),
              without_genres: '99,16,35,14,10770',
              sort_by: 'popularity.desc',
              'vote_count.gte': '250',
              page: String(safePage),
            })
          : Promise.resolve([]),
      ]);
      rawCandidates = [...warGenre, ...kwMilitary];
      break;
    }

    case 'movies_sports': {
      const sportsKeywords = await resolveKeywordPool(apiKey, [
        'sports',
        'sport',
        'boxing',
        'soccer',
        'football',
        'basketball',
        'baseball',
        'auto racing',
      ]);
      rawCandidates =
        sportsKeywords.length > 0
          ? await discoverMoviesRaw(apiKey, {
              language: apiLang,
              with_keywords: sportsKeywords.join('|'),
              without_genres: '27,80,99,16,10770',
              sort_by: 'popularity.desc',
              'vote_count.gte': '120',
              page: String(safePage),
            })
          : [];
      break;
    }

    case 'movies_western': {
      rawCandidates = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '37',
        without_genres: '99,10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '120',
        page: String(safePage),
      });
      break;
    }

    case 'movies_anime': {
      // Strictly Japanese animated films (Animation genre + ja original language + JP origin country)
      const animeRaw = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_genres: '16',
        with_original_language: 'ja',
        with_origin_country: 'JP',
        without_genres: '99',
        sort_by: 'popularity.desc',
        'vote_count.gte': '100',
        page: String(safePage),
      });
      rawCandidates = animeRaw.filter(
        (item) =>
          item.original_language === 'ja' &&
          (!item.origin_country?.length || item.origin_country.includes('JP')),
      );
      break;
    }

    case 'movies_national': {
      // Strictly Brazilian production (with_origin_country=BR)
      const brRaw = await discoverMoviesRaw(apiKey, {
        language: apiLang,
        with_origin_country: 'BR',
        without_genres: '10770',
        sort_by: 'popularity.desc',
        'vote_count.gte': '20',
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

  const mapped = dedupeAndMapMovieItems(rawCandidates, lang, imageConfig, (safePage - 1) * pageSize);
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
