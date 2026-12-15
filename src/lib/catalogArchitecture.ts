import type {Language, Translations, TrendingItem} from '../i18n';
import {
  MOVIE_CATEGORY_ORDER,
  SERIES_CATEGORY_ORDER,
  SPECIAL_FUNCTIONAL_CATEGORY_ORDER,
  type MovieCategoryId,
  type RecommendationAnchorPayload,
  type SeriesCategoryId,
  type SpecialFunctionalCategoryId,
  type TmdbCatalogShelf,
} from './tmdbClient';
import {
  getActiveContinueWatching,
  selectBecauseWatchedAnchors,
  type TitleReactionValue,
  type WatchHistoryEntry,
} from './watchHistory';

export type CatalogNavFilter = 'home' | 'series' | 'movies' | 'trending' | 'myList';
export type CatalogGenreKey =
  | 'all'
  | 'action'
  | 'drama'
  | 'comedy'
  | 'scifi'
  | 'thriller'
  | 'animation';

export type ShelfDataSource =
  | 'watch_history'
  | 'user_list'
  | 'tmdb_catalog'
  | 'tmdb_personalized_movies'
  | 'tmdb_personalized_series'
  | 'tmdb_because_watched'
  | 'tmdb_series_category'
  | 'tmdb_movie_category'
  | 'tmdb_special_category';

export type ShelfLoadingStrategy = 'immediate' | 'eager' | 'lazy_viewport';
export type ShelfEmptyBehavior = 'hide' | 'show_empty';

export interface CatalogCategoryDefinition {
  id: string;
  title: string;
  subtitle?: string;
  mediaType: 'all' | 'movie' | 'tv';
  dataSource: ShelfDataSource;
  kind: 'continue' | 'ranked' | 'landscape';
  filters: {
    navSection: CatalogNavFilter;
    genre: CatalogGenreKey;
  };
  loadingStrategy: ShelfLoadingStrategy;
  pagination: {
    enabled: boolean;
    pageSize: number;
    maxPages: number;
  };
  emptyBehavior: ShelfEmptyBehavior;
  cacheKey: string;
  initialItems: TrendingItem[];
  anchorItem?: TrendingItem;
  seriesCategoryId?: SeriesCategoryId;
  movieCategoryId?: MovieCategoryId;
  specialCategoryId?: SpecialFunctionalCategoryId;
}

export interface PersonalizationSignals {
  hasSignals: boolean;
  anchors: RecommendationAnchorPayload[];
  preferredGenreIds: number[];
  excludeIds: string[];
  dislikedIds: string[];
  becauseWatchedAnchors: TrendingItem[];
}

const GENRE_MATCHERS: Record<Exclude<CatalogGenreKey, 'all'>, string[]> = {
  action: ['acao', 'action', 'accion', 'aventura', 'adventure'],
  drama: ['drama'],
  comedy: ['comedia', 'comedy'],
  scifi: ['ficcao', 'sci-fi', 'ciencia ficcion', 'ciencia-ficcao', 'fantasia', 'fantasy'],
  thriller: ['suspense', 'thriller', 'misterio', 'mystery', 'crime', 'crimen', 'terror', 'horror'],
  animation: ['animacao', 'animation', 'animacion', 'familia', 'family'],
};

function normalizeMatchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function matchesCatalogGenreFilter(item: TrendingItem, genre: CatalogGenreKey): boolean {
  if (genre === 'all') return true;
  const hay = normalizeMatchText(item.genre || '');
  return GENRE_MATCHERS[genre].some((token) => hay.includes(token));
}

export function applyCategoryFilters(
  items: TrendingItem[],
  navSection: CatalogNavFilter,
  genre: CatalogGenreKey,
): TrendingItem[] {
  return items.filter((item) => {
    if (navSection === 'movies' && item.mediaType !== 'movie') return false;
    if (navSection === 'series' && item.mediaType !== 'tv') return false;
    return matchesCatalogGenreFilter(item, genre);
  });
}

export function buildPersonalizationSignals(
  watchHistory: WatchHistoryEntry[],
  myList: TrendingItem[],
  reactions: Record<string, TitleReactionValue>,
): PersonalizationSignals {
  const dislikedIds = Object.entries(reactions)
    .filter(([, reaction]) => reaction === 'dislike')
    .map(([id]) => id);
  const dislikedSet = new Set(dislikedIds);

  const likedIds = new Set(
    Object.entries(reactions)
      .filter(([, reaction]) => reaction === 'like')
      .map(([id]) => id),
  );

  const anchorScoreMap = new Map<string, RecommendationAnchorPayload>();
  const genreWeightMap = new Map<number, number>();
  const excludeIdsSet = new Set<string>();

  const registerAnchor = (item: TrendingItem, weight: number) => {
    if (!item.tmdbId || !item.mediaType || dislikedSet.has(item.id)) return;
    const prev = anchorScoreMap.get(item.id);
    if (prev) {
      prev.weight = Math.max(prev.weight, weight);
      if (!prev.genreIds?.length && item.genreIds?.length) {
        prev.genreIds = item.genreIds;
      }
    } else {
      anchorScoreMap.set(item.id, {
        tmdbId: item.tmdbId,
        mediaType: item.mediaType,
        weight,
        genreIds: item.genreIds,
      });
    }
    for (const gid of item.genreIds ?? []) {
      genreWeightMap.set(gid, (genreWeightMap.get(gid) ?? 0) + weight);
    }
  };

  for (const entry of watchHistory) {
    excludeIdsSet.add(entry.item.id);
    if (dislikedSet.has(entry.item.id)) continue;
    const baseWeight = entry.completed ? 95 : 70;
    const likeBonus = likedIds.has(entry.item.id) ? 45 : 0;
    registerAnchor(entry.item, baseWeight + likeBonus);
  }

  for (const listItem of myList) {
    excludeIdsSet.add(listItem.id);
    if (dislikedSet.has(listItem.id)) continue;
    const likeBonus = likedIds.has(listItem.id) ? 35 : 0;
    registerAnchor(listItem, 55 + likeBonus);
  }

  const anchors = Array.from(anchorScoreMap.values())
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6);

  const preferredGenreIds = Array.from(genreWeightMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([gid]) => gid)
    .slice(0, 5);

  const becauseWatchedAnchors = selectBecauseWatchedAnchors(watchHistory, reactions, 4);
  const hasSignals = anchors.length > 0 || preferredGenreIds.length > 0;

  return {
    hasSignals,
    anchors,
    preferredGenreIds,
    excludeIds: Array.from(excludeIdsSet),
    dislikedIds,
    becauseWatchedAnchors,
  };
}

export function buildCatalogCategoryDefinitions(params: {
  language: Language;
  copy: Translations['catalog'];
  navSection: CatalogNavFilter;
  activeGenre: CatalogGenreKey;
  watchHistory: WatchHistoryEntry[];
  myList: TrendingItem[];
  reactions: Record<string, TitleReactionValue>;
  tmdbShelves: TmdbCatalogShelf[];
}): {
  categories: CatalogCategoryDefinition[];
  signals: PersonalizationSignals;
} {
  const {language, copy, navSection, activeGenre, watchHistory, myList, reactions, tmdbShelves} =
    params;

  const signals = buildPersonalizationSignals(watchHistory, myList, reactions);
  const signalsKey = [
    ...signals.anchors.map((a) => `${a.mediaType}-${a.tmdbId}`),
    ...signals.dislikedIds,
  ].join('|');

  const categories: CatalogCategoryDefinition[] = [];

  if (navSection === 'myList') {
    categories.push({
      id: 'my_list',
      title: copy.shelves.myList,
      mediaType: 'all',
      dataSource: 'user_list',
      kind: 'landscape',
      filters: {navSection, genre: activeGenre},
      loadingStrategy: 'immediate',
      pagination: {enabled: false, pageSize: 24, maxPages: 1},
      emptyBehavior: 'show_empty',
      cacheKey: `user_list:${myList.map((i) => i.id).join(',')}`,
      initialItems: applyCategoryFilters(myList, navSection, activeGenre),
    });
    return {categories, signals};
  }

  // 1. Continuar assistindo (strictly real & incomplete entries only)
  const activeContinueItems = applyCategoryFilters(
    getActiveContinueWatching(watchHistory).map((entry) => entry.item),
    navSection,
    activeGenre,
  );
  if (activeContinueItems.length > 0) {
    categories.push({
      id: 'continue_watching',
      title: copy.shelves.continueWatching,
      mediaType: navSection === 'movies' ? 'movie' : navSection === 'series' ? 'tv' : 'all',
      dataSource: 'watch_history',
      kind: 'continue',
      filters: {navSection, genre: activeGenre},
      loadingStrategy: 'immediate',
      pagination: {enabled: false, pageSize: 20, maxPages: 1},
      emptyBehavior: 'hide',
      cacheKey: `continue:${language}:${activeContinueItems.map((i) => i.id).join(',')}`,
      initialItems: activeContinueItems,
    });
  }

  // 2 & 3. Personalized Movie & Series shelves (ONLY when real user signals exist!)
  if (signals.hasSignals && navSection !== 'trending') {
    if (navSection === 'home' || navSection === 'movies') {
      categories.push({
        id: 'recommended_movies',
        title: copy.shelves.recommended_movies,
        mediaType: 'movie',
        dataSource: 'tmdb_personalized_movies',
        kind: 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: 'eager',
        pagination: {enabled: true, pageSize: 14, maxPages: 3},
        emptyBehavior: 'hide',
        cacheKey: `rec-movies:${language}:${signalsKey}`,
        initialItems: [],
      });
    }

    if (navSection === 'home' || navSection === 'series') {
      categories.push({
        id: 'recommended_series',
        title: copy.shelves.recommended_series,
        mediaType: 'tv',
        dataSource: 'tmdb_personalized_series',
        kind: 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: 'eager',
        pagination: {enabled: true, pageSize: 14, maxPages: 3},
        emptyBehavior: 'hide',
        cacheKey: `rec-series:${language}:${signalsKey}`,
        initialItems: [],
      });
    }
  }

  // 4. Up to 4 dynamic "Porque você assistiu a <Título>" rows from individual history
  if (navSection === 'home' && signals.becauseWatchedAnchors.length > 0) {
    signals.becauseWatchedAnchors.forEach((anchor) => {
      categories.push({
        id: `because_watched_${anchor.id}`,
        title: `${copy.shelves.becauseWatchedPrefix} "${anchor.title}"`,
        mediaType: anchor.mediaType ?? 'all',
        dataSource: 'tmdb_because_watched',
        kind: 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: 'lazy_viewport',
        pagination: {enabled: true, pageSize: 14, maxPages: 3},
        emptyBehavior: 'hide',
        cacheKey: `because:${anchor.id}:${language}`,
        initialItems: [],
        anchorItem: anchor,
      });
    });
  }

  // 5. My List inline shelf on Home / Movies / Series
  const filteredMyList = applyCategoryFilters(myList, navSection, activeGenre);
  if (filteredMyList.length > 0 && navSection !== 'trending') {
    categories.push({
      id: 'my_list',
      title: copy.shelves.myList,
      mediaType: navSection === 'movies' ? 'movie' : navSection === 'series' ? 'tv' : 'all',
      dataSource: 'user_list',
      kind: 'landscape',
      filters: {navSection, genre: activeGenre},
      loadingStrategy: 'immediate',
      pagination: {enabled: false, pageSize: 20, maxPages: 1},
      emptyBehavior: 'hide',
      cacheKey: `mylist:${language}:${filteredMyList.map((i) => i.id).join(',')}`,
      initialItems: filteredMyList,
    });
  }

  // 6. Curated TMDB Editorial Shelves
  for (const shelf of tmdbShelves) {
    if (
      navSection === 'trending' &&
      shelf.id !== 'trending' &&
      shelf.id !== 'popular_movies' &&
      shelf.id !== 'acclaimed_series'
    ) {
      continue;
    }

    const filteredItems = applyCategoryFilters(shelf.items, navSection, activeGenre);
    if (filteredItems.length === 0) continue;

    const shelfKind =
      shelf.kind === 'ranked' &&
      activeGenre === 'all' &&
      navSection !== 'series' &&
      navSection !== 'movies'
        ? 'ranked'
        : 'landscape';

    categories.push({
      id: shelf.id,
      title: copy.shelves[shelf.id],
      mediaType:
        shelf.id === 'popular_movies' ||
        shelf.id === 'action_scifi' ||
        shelf.id === 'thriller_mystery' ||
        shelf.id === 'animation_family' ||
        shelf.id === 'critics_choice'
          ? 'movie'
          : shelf.id === 'acclaimed_series'
            ? 'tv'
            : 'all',
      dataSource: 'tmdb_catalog',
      kind: shelfKind,
      filters: {navSection, genre: activeGenre},
      loadingStrategy: 'immediate',
      pagination: {enabled: false, pageSize: filteredItems.length, maxPages: 1},
      emptyBehavior: 'hide',
      cacheKey: `tmdb_catalog:${shelf.id}:${language}`,
      initialItems: filteredItems,
    });
  }

  // 7. Specialized Series Categories (8–26) powered by real TMDB & IMDb data queries
  if ((navSection === 'home' || navSection === 'series') && activeGenre === 'all') {
    SERIES_CATEGORY_ORDER.forEach((seriesCategoryId, idx) => {
      categories.push({
        id: seriesCategoryId,
        title: copy.shelves[seriesCategoryId],
        mediaType: 'tv',
        dataSource: 'tmdb_series_category',
        seriesCategoryId,
        kind: 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: navSection === 'series' && idx < 2 ? 'eager' : 'lazy_viewport',
        pagination: {enabled: true, pageSize: 14, maxPages: 3},
        emptyBehavior: 'hide',
        cacheKey: `series_cat:${seriesCategoryId}:${language}`,
        initialItems: [],
      });
    });
  }

  // 8. Specialized Movie Categories (27–47) powered by real TMDB & IMDb data queries
  if ((navSection === 'home' || navSection === 'movies') && activeGenre === 'all') {
    MOVIE_CATEGORY_ORDER.forEach((movieCategoryId, idx) => {
      categories.push({
        id: movieCategoryId,
        title: copy.shelves[movieCategoryId],
        mediaType: 'movie',
        dataSource: 'tmdb_movie_category',
        movieCategoryId,
        kind: 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: navSection === 'movies' && idx < 2 ? 'eager' : 'lazy_viewport',
        pagination: {enabled: true, pageSize: 14, maxPages: 3},
        emptyBehavior: 'hide',
        cacheKey: `movie_cat:${movieCategoryId}:${language}`,
        initialItems: [],
      });
    });
  }

  // 9. Verified Special Collections & Editorial Spotlights (48–50, 52, 54–55, 57–61)
  if (navSection === 'home' && activeGenre === 'all') {
    SPECIAL_FUNCTIONAL_CATEGORY_ORDER.forEach((specialCategoryId) => {
      const subtitle =
        specialCategoryId === 'special_prime_yearend'
          ? copy.shelfAttributions.special_prime_yearend
          : specialCategoryId === 'special_top10_brazil'
            ? copy.shelfAttributions.special_top10_brazil
            : specialCategoryId === 'special_originals_exclusives'
              ? copy.shelfAttributions.special_originals_exclusives
              : undefined;

      const isRanked = specialCategoryId === 'special_top10_brazil';

      categories.push({
        id: specialCategoryId,
        title: copy.shelves[specialCategoryId],
        subtitle,
        mediaType: specialCategoryId === 'special_originals_exclusives' ? 'tv' : 'all',
        dataSource: 'tmdb_special_category',
        specialCategoryId,
        kind: isRanked ? 'ranked' : 'landscape',
        filters: {navSection, genre: activeGenre},
        loadingStrategy: 'lazy_viewport',
        pagination: {
          enabled: !isRanked,
          pageSize: isRanked ? 10 : 14,
          maxPages: isRanked ? 1 : 3,
        },
        emptyBehavior: 'hide',
        cacheKey: `special_cat:${specialCategoryId}:${language}`,
        initialItems: [],
      });
    });
  }

  return {categories, signals};
}

export interface UnintegratedCatalogCategory {
  id:
    | 'special_live_events'
    | 'special_live_now'
    | 'special_top10_subscriptions'
    | 'special_playkids_learning'
    | 'buy_series_mystery_thriller'
    | 'buy_series_documentary'
    | 'buy_series_comedy'
    | 'buy_series_action_adventure'
    | 'buy_series_kids_family'
    | 'buy_series_scifi'
    | 'buy_series_war_military'
    | 'buy_movies_drama'
    | 'buy_movies_thriller_mystery'
    | 'buy_movies_action_adventure'
    | 'buy_movies_comedy';
  dependencyType:
    | 'live_events_epg'
    | 'live_stream_feed'
    | 'addon_subscription_channels'
    | 'licensed_partner_feed'
    | 'transactional_storefront';
  functional: false;
}

export const EXTERNAL_UNAVAILABLE_CATALOG_CATEGORIES: ReadonlyArray<UnintegratedCatalogCategory> = [
  {id: 'special_live_events', dependencyType: 'live_events_epg', functional: false},
  {id: 'special_live_now', dependencyType: 'live_stream_feed', functional: false},
  {id: 'special_top10_subscriptions', dependencyType: 'addon_subscription_channels', functional: false},
  {id: 'special_playkids_learning', dependencyType: 'licensed_partner_feed', functional: false},
  {id: 'buy_series_mystery_thriller', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_documentary', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_comedy', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_action_adventure', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_kids_family', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_scifi', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_series_war_military', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_movies_drama', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_movies_thriller_mystery', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_movies_action_adventure', dependencyType: 'transactional_storefront', functional: false},
  {id: 'buy_movies_comedy', dependencyType: 'transactional_storefront', functional: false},
];

