export type TmdbImageCategory = 'poster' | 'backdrop' | 'still' | 'profile' | 'logo';

export type TmdbImagePurpose =
  | 'hero'
  | 'details-banner'
  | 'player-backdrop'
  | 'card-landscape'
  | 'card-poster'
  | 'details-poster'
  | 'season-poster'
  | 'episode-still'
  | 'profile-avatar'
  | 'logo-hero'
  | 'logo-card'
  | 'thumb';

export interface TmdbImageConfig {
  secureBaseUrl: string;
  backdropSizes: string[];
  posterSizes: string[];
  stillSizes: string[];
  profileSizes: string[];
  logoSizes: string[];
  source: 'api' | 'fallback';
  fetchedAt?: number;
}

export const DEFAULT_TMDB_IMAGE_CONFIG: TmdbImageConfig = {
  secureBaseUrl: 'https://image.tmdb.org/t/p/',
  backdropSizes: ['w300', 'w780', 'w1280', 'original'],
  posterSizes: ['w92', 'w154', 'w185', 'w342', 'w500', 'w780', 'original'],
  stillSizes: ['w92', 'w185', 'w300', 'original'],
  profileSizes: ['w45', 'w185', 'h632', 'original'],
  logoSizes: ['w45', 'w92', 'w154', 'w185', 'w300', 'w500', 'original'],
  source: 'fallback',
};

let activeClientConfig: TmdbImageConfig = DEFAULT_TMDB_IMAGE_CONFIG;

export function getClientTmdbImageConfig(): TmdbImageConfig {
  return activeClientConfig;
}

export function setClientTmdbImageConfig(config: TmdbImageConfig): void {
  if (!config || !config.secureBaseUrl) return;
  activeClientConfig = {
    ...DEFAULT_TMDB_IMAGE_CONFIG,
    ...config,
    secureBaseUrl: normalizeBaseUrl(config.secureBaseUrl),
  };
}

function normalizeBaseUrl(rawBase: unknown): string {
  if (typeof rawBase !== 'string' || !rawBase.trim()) {
    return DEFAULT_TMDB_IMAGE_CONFIG.secureBaseUrl;
  }
  const trimmed = rawBase.trim().replace(/^http:\/\//i, 'https://');
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

export function normalizeTmdbFilePath(rawPath: unknown): string | undefined {
  if (typeof rawPath !== 'string') return undefined;
  const trimmed = rawPath.trim();
  if (!/^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function extractTmdbFilePath(urlOrPath: unknown): string | undefined {
  const direct = normalizeTmdbFilePath(urlOrPath);
  if (direct) return direct;
  if (typeof urlOrPath !== 'string') return undefined;

  const match = urlOrPath.trim().match(/https?:\/\/image\.tmdb\.org\/t\/p\/[^/]+(\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg))$/i);
  return match?.[1] ? normalizeTmdbFilePath(match[1]) : undefined;
}

export function getAvailableSizesForCategory(
  category: TmdbImageCategory,
  config: TmdbImageConfig = activeClientConfig,
): string[] {
  switch (category) {
    case 'poster':
      return config.posterSizes.length > 0 ? config.posterSizes : DEFAULT_TMDB_IMAGE_CONFIG.posterSizes;
    case 'backdrop':
      return config.backdropSizes.length > 0 ? config.backdropSizes : DEFAULT_TMDB_IMAGE_CONFIG.backdropSizes;
    case 'still':
      return config.stillSizes.length > 0 ? config.stillSizes : DEFAULT_TMDB_IMAGE_CONFIG.stillSizes;
    case 'profile':
      return config.profileSizes.length > 0 ? config.profileSizes : DEFAULT_TMDB_IMAGE_CONFIG.profileSizes;
    case 'logo':
      return config.logoSizes.length > 0 ? config.logoSizes : DEFAULT_TMDB_IMAGE_CONFIG.logoSizes;
  }
}

const PURPOSE_SIZE_PREFERENCES: Record<TmdbImagePurpose, string[]> = {
  hero: ['original', 'w1280', 'w780'],
  'details-banner': ['original', 'w1280', 'w780'],
  'player-backdrop': ['original', 'w1280', 'w780'],
  'card-landscape': ['w780', 'w1280', 'original', 'w300'],
  'card-poster': ['w780', 'w500', 'original', 'w342'],
  'details-poster': ['w780', 'original', 'w500'],
  'season-poster': ['w500', 'w780', 'w342', 'original'],
  'episode-still': ['original', 'w300', 'w185'],
  'profile-avatar': ['h632', 'w185', 'original', 'w45'],
  'logo-hero': ['original', 'w500', 'w300'],
  'logo-card': ['w500', 'w300', 'original'],
  thumb: ['w342', 'w300', 'w185', 'w500'],
};

function parseWidthNumber(sizeToken: string): number | null {
  const match = sizeToken.match(/^w(\d+)$/i);
  return match ? Number(match[1]) : null;
}

export function selectBestTmdbSize(
  availableSizes: string[],
  preferredOrder: string[],
): string {
  const normalizedAvailable = availableSizes.filter(Boolean);
  if (normalizedAvailable.length === 0) {
    return preferredOrder[0] || 'original';
  }

  for (const candidate of preferredOrder) {
    if (normalizedAvailable.includes(candidate)) {
      return candidate;
    }
  }

  // Fallback to largest numeric width available, or 'original'
  const numericSizes = normalizedAvailable
    .map((s) => ({token: s, width: parseWidthNumber(s)}))
    .filter((entry): entry is {token: string; width: number} => entry.width !== null)
    .sort((a, b) => b.width - a.width);

  if (numericSizes.length > 0) {
    return numericSizes[0].token;
  }

  return normalizedAvailable.includes('original')
    ? 'original'
    : normalizedAvailable[normalizedAvailable.length - 1];
}

/**
 * Centralized, reusable TMDB image URL builder backed by `/configuration`.
 */
export function buildTmdbImageUrl(
  rawPathOrUrl: unknown,
  category: TmdbImageCategory,
  purpose: TmdbImagePurpose,
  config: TmdbImageConfig = activeClientConfig,
): string | undefined {
  const filePath = extractTmdbFilePath(rawPathOrUrl);
  if (!filePath) return undefined;

  const base = normalizeBaseUrl(config.secureBaseUrl);
  if (filePath.toLowerCase().endsWith('.svg')) {
    return `${base}original${filePath}`;
  }

  const availableSizes = getAvailableSizesForCategory(category, config);
  const preferredOrder = PURPOSE_SIZE_PREFERENCES[purpose];
  const chosenSize = selectBestTmdbSize(availableSizes, preferredOrder);
  return `${base}${chosenSize}${filePath}`;
}

export function buildTmdbImageUrlWithSize(
  rawPathOrUrl: unknown,
  category: TmdbImageCategory,
  requestedSize: string,
  config: TmdbImageConfig = activeClientConfig,
): string | undefined {
  const filePath = extractTmdbFilePath(rawPathOrUrl);
  if (!filePath) return undefined;
  const base = normalizeBaseUrl(config.secureBaseUrl);
  if (filePath.toLowerCase().endsWith('.svg')) {
    return `${base}original${filePath}`;
  }
  const availableSizes = getAvailableSizesForCategory(category, config);
  const resolvedSize = availableSizes.includes(requestedSize)
    ? requestedSize
    : selectBestTmdbSize(availableSizes, [requestedSize, 'original']);
  return `${base}${resolvedSize}${filePath}`;
}

/**
 * Builds a responsive `srcSet` string using real sizes from TMDB `/configuration`.
 */
export function buildTmdbSrcSet(
  urlOrPath: unknown,
  category: TmdbImageCategory,
  options?: {
    config?: TmdbImageConfig;
    includeOriginal?: boolean;
    maxWidth?: number;
  },
): string | undefined {
  const filePath = extractTmdbFilePath(urlOrPath);
  if (!filePath || filePath.toLowerCase().endsWith('.svg')) return undefined;

  const config = options?.config ?? activeClientConfig;
  const base = normalizeBaseUrl(config.secureBaseUrl);
  const available = getAvailableSizesForCategory(category, config);
  const maxWidth = options?.maxWidth ?? Infinity;

  const descriptors: string[] = [];
  const seenWidths = new Set<number>();

  for (const token of available) {
    const width = parseWidthNumber(token);
    if (width === null) continue;
    if (width < 180 || width > maxWidth || seenWidths.has(width)) continue;
    seenWidths.add(width);
    descriptors.push(`${base}${token}${filePath} ${width}w`);
  }

  if (options?.includeOriginal && available.includes('original')) {
    const originalNominalWidth =
      category === 'backdrop'
        ? 1920
        : category === 'still'
          ? 1280
          : category === 'poster'
            ? 1200
            : 1000;
    if (!seenWidths.has(originalNominalWidth)) {
      descriptors.push(`${base}original${filePath} ${originalNominalWidth}w`);
    }
  }

  return descriptors.length > 1 ? descriptors.join(', ') : undefined;
}

/**
 * Builds ordered fallback candidates when a high-res TMDB image fails to load.
 */
export function buildTmdbFallbackCandidates(
  primaryUrl: string | undefined,
  category: TmdbImageCategory,
  extraFallbacks: Array<string | undefined> = [],
  config: TmdbImageConfig = activeClientConfig,
): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  const push = (url: string | undefined) => {
    if (!url || !url.trim() || seen.has(url)) return;
    seen.add(url);
    candidates.push(url);
  };

  push(primaryUrl);

  const filePath = extractTmdbFilePath(primaryUrl);
  if (filePath && !filePath.toLowerCase().endsWith('.svg')) {
    const available = getAvailableSizesForCategory(category, config);
    const downgradePreference =
      category === 'backdrop'
        ? ['w1280', 'w780', 'w300']
        : category === 'poster'
          ? ['w780', 'w500', 'w342']
          : category === 'still'
            ? ['w300', 'w185']
            : category === 'logo'
              ? ['w500', 'w300']
              : ['h632', 'w185'];

    for (const size of downgradePreference) {
      if (available.includes(size)) {
        push(buildTmdbImageUrlWithSize(filePath, category, size, config));
      }
    }
  }

  for (const extra of extraFallbacks) {
    push(extra);
  }

  return candidates;
}

// Client-side image load/failure & deduplicated preload registry
const MAX_IMAGE_REGISTRY_ENTRIES = 1500;
const loadedImageUrls = new Set<string>();
const failedImageUrls = new Set<string>();
const inFlightPreloads = new Map<string, Promise<boolean>>();

function addBoundedUrl(set: Set<string>, url: string): void {
  if (set.has(url)) {
    set.delete(url);
  } else if (set.size >= MAX_IMAGE_REGISTRY_ENTRIES) {
    const oldest = set.keys().next().value;
    if (oldest !== undefined) set.delete(oldest);
  }
  set.add(url);
}

export function isImageUrlLoaded(url: string | undefined): boolean {
  return Boolean(url && loadedImageUrls.has(url));
}

export function isImageUrlFailed(url: string | undefined): boolean {
  return Boolean(url && failedImageUrls.has(url));
}

export function markImageUrlLoaded(url: string): void {
  if (!url) return;
  failedImageUrls.delete(url);
  addBoundedUrl(loadedImageUrls, url);
}

export function markImageUrlFailed(url: string): void {
  if (!url) return;
  loadedImageUrls.delete(url);
  addBoundedUrl(failedImageUrls, url);
}

/**
 * Shared, deduplicated image preloader preventing simultaneous duplicate image requests.
 */
export function preloadImageUrl(url: string | undefined): Promise<boolean> {
  if (!url) return Promise.resolve(false);
  if (loadedImageUrls.has(url)) return Promise.resolve(true);
  if (failedImageUrls.has(url)) return Promise.resolve(false);
  if (typeof window === 'undefined') return Promise.resolve(false);

  const existing = inFlightPreloads.get(url);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      inFlightPreloads.delete(url);
      if (ok) markImageUrlLoaded(url);
      else markImageUrlFailed(url);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), 6000);

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });

  inFlightPreloads.set(url, promise);
  return promise;
}
