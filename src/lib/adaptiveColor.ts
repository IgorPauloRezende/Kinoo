export interface AdaptiveThemePalette {
  /** Base deep color covering the entire catalog canvas (top to bottom) */
  base: string;
  /** Rich top/hero-surround jewel color */
  top: string;
  /** Radiant upper atmospheric bloom behind navbar & hero */
  glow: string;
  /** Lower ambient bloom weaving color across the shelves as the user scrolls */
  lowerGlow: string;
  /** Tinted translucent background for scrolled sticky glass header */
  headerGlass: string;
  /** Subtle border tint harmonizing with the active title */
  borderTint: string;
  /** Rich bottom under-glow shadow color reinforcing the active cover bottom */
  bottomShadow: string;
  /** Soft bottom highlight glow hugging the lower edge of curved/framed heroes */
  bottomRim: string;
  /** Spatial Ambilight zone glows sampled directly from each region of the cover */
  topLeftGlow: string;
  topRightGlow: string;
  bottomLeftShadow: string;
  bottomCenterShadow: string;
  bottomRightShadow: string;
}

const API_BASE = (
  import.meta.env?.VITE_API_BASE_URL ||
  import.meta.env?.VITE_TMDB_PROXY_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hslToCss(h: number, s: number, l: number): string {
  const hh = ((Math.round(h) % 360) + 360) % 360;
  const ss = clamp(Math.round(s), 0, 100);
  const ll = clamp(Math.round(l), 0, 100);
  return `hsl(${hh} ${ss}% ${ll}%)`;
}

function hslToRgba(h: number, s: number, l: number, alpha: number): string {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;

  let r: number;
  let g: number;
  let b: number;

  if (ss === 0) {
    r = g = b = ll;
  } else {
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue2rgb = (t: number) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    r = hue2rgb(hh + 1 / 3);
    g = hue2rgb(hh);
    b = hue2rgb(hh - 1 / 3);
  }

  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}

export function buildAdaptiveThemeFromHsl(hue: number, saturation: number): AdaptiveThemePalette {
  const h = ((hue % 360) + 360) % 360;
  // Preserve neutral charcoal/slate when source saturation is low instead of inflating into muddy brown
  const satScale = clamp(saturation, 8, 86);
  const baseSat = clamp(satScale * 0.62, 8, 56);
  const topSat = clamp(satScale * 0.86, 12, 74);
  const glowSat = clamp(satScale * 0.96, 14, 82);
  const lowerSat = clamp(satScale * 0.72, 10, 64);

  const shadowColor = hslToRgba(h, clamp(glowSat + 6, 16, 88), 42, 0.56);
  const topGlowColor = hslToRgba(h, topSat, 28, 0.42);

  return {
    base: hslToCss(h, baseSat, 9),
    top: hslToCss(h, topSat, 17),
    glow: hslToCss(h, glowSat, 25),
    lowerGlow: hslToCss(h, lowerSat, 15),
    headerGlass: hslToRgba(h, topSat * 0.75, 11, 0.84),
    borderTint: hslToRgba(h, glowSat, 62, 0.22),
    bottomShadow: shadowColor,
    bottomRim: hslToRgba(h, clamp(glowSat + 8, 18, 92), 56, 0.34),
    topLeftGlow: topGlowColor,
    topRightGlow: topGlowColor,
    bottomLeftShadow: shadowColor,
    bottomCenterShadow: shadowColor,
    bottomRightShadow: shadowColor,
  };
}

/** Neutral obsidian-slate default palette used only while loading or for pure B&W covers */
export const DEFAULT_ADAPTIVE_THEME: AdaptiveThemePalette = buildAdaptiveThemeFromHsl(220, 14);

function rgbToHslChroma(r: number, g: number, b: number): [number, number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;

  if (d === 0) {
    return [0, 0, l * 100, 0];
  }

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  h *= 60;

  return [h, s * 100, l * 100, d * 100];
}

const paletteCache = new Map<string, AdaptiveThemePalette>();
const paletteInFlight = new Map<string, Promise<AdaptiveThemePalette>>();

export function getCachedAdaptiveTheme(imageUrl: string | undefined): AdaptiveThemePalette | null {
  if (!imageUrl) return null;
  return paletteCache.get(imageUrl) ?? null;
}

function toCompactTmdbSampleUrl(imageUrl: string): string {
  if (!imageUrl.startsWith('https://image.tmdb.org/t/p/')) return imageUrl;
  return imageUrl.replace(
    /^https:\/\/image\.tmdb\.org\/t\/p\/(?:original|w\d+)\//,
    'https://image.tmdb.org/t/p/w300/',
  );
}

function buildSampleCandidateUrls(imageUrl: string): string[] {
  const sampleUrl = toCompactTmdbSampleUrl(imageUrl);
  const isTmdb = sampleUrl.startsWith('https://image.tmdb.org/');
  if (!isTmdb) {
    return [sampleUrl];
  }

  const encoded = encodeURIComponent(sampleUrl);
  const corsCdnProxy = `https://wsrv.nl/?url=${encoded}&w=64&output=jpg`;
  const isKnownStaticHost =
    typeof window !== 'undefined' &&
    (window.location.hostname.endsWith('.github.io') || window.location.protocol === 'file:');

  const candidates: string[] = [];

  if (API_BASE) {
    candidates.push(`${API_BASE}/api/tmdb/image-proxy?url=${encoded}`);
  } else if (!isKnownStaticHost) {
    candidates.push(`/api/tmdb/image-proxy?url=${encoded}`);
  }

  candidates.push(corsCdnProxy);
  return candidates;
}

async function loadImagePixels(
  src: string,
  sampleW: number,
  sampleH: number,
): Promise<Uint8ClampedArray | null> {
  const img = new Image();
  img.decoding = 'async';
  if (!src.startsWith('/')) {
    img.crossOrigin = 'anonymous';
  }

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('Image load timeout'));
    }, 5500);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Image load failed'));
    };
    img.src = src;
  });

  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  return ctx.getImageData(0, 0, sampleW, sampleH).data;
}

interface ColorSample {
  h: number;
  s: number;
  l: number;
}

function findFocalAccent(data: Uint8ClampedArray, w: number, hPx: number): ColorSample {
  const BIN_COUNT = 36;
  const bins = new Float64Array(BIN_COUNT);
  const cos = new Float64Array(BIN_COUNT);
  const sin = new Float64Array(BIN_COUNT);
  const satSum = new Float64Array(BIN_COUNT);
  let totalW = 0;

  for (let y = 0; y < hPx; y++) {
    const ny = y / Math.max(1, hPx - 1);
    for (let x = 0; x < w; x++) {
      const nx = x / Math.max(1, w - 1);
      const idx = (y * w + x) * 4;
      if (data[idx + 3] < 128) continue;

      const [h, s, l, chroma] = rgbToHslChroma(data[idx], data[idx + 1], data[idx + 2]);
      // Reject low-chroma concrete/grey shadows so neutral stone never becomes muddy brown
      if (chroma < 13 || l < 6 || l > 92) continue;

      const isCenter = nx >= 0.24 && nx <= 0.76 && ny >= 0.14 && ny <= 0.78;
      // Suppress human portrait skin tones while preserving high-chroma costumes (e.g. Spider-Man red)
      const isLikelySkin =
        isCenter && (h >= 346 || h <= 28) && chroma < 46 && s < 68 && l >= 26 && l <= 80;

      const chromaScore = Math.pow(chroma / 100, 1.65);
      const valBalance = 0.45 + 0.55 * (1 - Math.abs(l - 46) / 56);
      const weight = chromaScore * valBalance * (isLikelySkin ? 0.18 : 1.0);

      const bin = Math.floor((((h % 360) + 360) % 360) / 10) % BIN_COUNT;
      const rad = (h * Math.PI) / 180;
      bins[bin] += weight;
      cos[bin] += Math.cos(rad) * weight;
      sin[bin] += Math.sin(rad) * weight;
      satSum[bin] += s * weight;
      totalW += weight;
    }
  }

  if (totalW < 0.04) {
    return {h: 220, s: 14, l: 42};
  }

  let best = 0;
  let bestScore = -1;
  for (let i = 0; i < BIN_COUNT; i++) {
    const p1 = (i - 1 + BIN_COUNT) % BIN_COUNT;
    const n1 = (i + 1) % BIN_COUNT;
    const sc = bins[i] + (bins[p1] + bins[n1]) * 0.55;
    if (sc > bestScore) {
      bestScore = sc;
      best = i;
    }
  }

  const p = (best - 1 + BIN_COUNT) % BIN_COUNT;
  const n = (best + 1) % BIN_COUNT;
  const cw = bins[best] + bins[p] * 0.6 + bins[n] * 0.6;
  if (cw <= 0) {
    return {h: 220, s: 14, l: 42};
  }

  const avgH =
    ((Math.atan2(sin[best] + sin[p] * 0.6 + sin[n] * 0.6, cos[best] + cos[p] * 0.6 + cos[n] * 0.6) *
      180) /
      Math.PI +
      360) %
    360;
  const avgS = (satSum[best] + satSum[p] * 0.6 + satSum[n] * 0.6) / cw;

  return {h: avgH, s: clamp(avgS, 14, 86), l: 44};
}

function sampleEdgeZone(
  data: Uint8ClampedArray,
  w: number,
  hPx: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  focal: ColorSample,
): ColorSample {
  let rs = 0;
  let gs = 0;
  let bs = 0;
  let ws = 0;

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * w + x) * 4;
      if (data[idx + 3] < 128) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const [, , l, chroma] = rgbToHslChroma(r, g, b);

      const lFactor = l < 6 ? 0.12 : l > 92 ? 0.3 : 1.0;
      const cFactor = 0.2 + Math.pow(chroma / 100, 1.45) * 4.0;
      const weight = lFactor * cFactor;

      rs += r * weight;
      gs += g * weight;
      bs += b * weight;
      ws += weight;
    }
  }

  if (ws <= 0) {
    return focal;
  }

  const r = Math.round(rs / ws);
  const g = Math.round(gs / ws);
  const b = Math.round(bs / ws);
  const [h, s, l, chroma] = rgbToHslChroma(r, g, b);

  // Neutral grey/concrete edges defer gently to the poster's true hero focal color instead of turning brown
  if (chroma < 12) {
    return {
      h: focal.h,
      s: clamp(focal.s * 0.65, 14, 62),
      l: 42,
    };
  }

  return {
    h,
    s: clamp(s * 1.15, Math.min(s, 22), 78),
    l: clamp(Math.max(l, 40), 40, 54),
  };
}

export async function extractAdaptiveTheme(imageUrl: string): Promise<AdaptiveThemePalette> {
  if (!imageUrl || typeof window === 'undefined' || typeof document === 'undefined') {
    return DEFAULT_ADAPTIVE_THEME;
  }

  const cached = paletteCache.get(imageUrl);
  if (cached) return cached;

  const existing = paletteInFlight.get(imageUrl);
  if (existing) return existing;

  const task = (async (): Promise<AdaptiveThemePalette> => {
    try {
      const sampleW = 48;
      const sampleH = 27;
      const candidates = buildSampleCandidateUrls(imageUrl);

      let data: Uint8ClampedArray | null = null;
      for (const candidateSrc of candidates) {
        try {
          data = await loadImagePixels(candidateSrc, sampleW, sampleH);
          if (data) break;
        } catch {
          // Try next CORS-safe candidate URL
        }
      }

      if (!data) {
        return DEFAULT_ADAPTIVE_THEME;
      }

      const focal = findFocalAccent(data, sampleW, sampleH);
      const topLeft = sampleEdgeZone(
        data,
        sampleW,
        sampleH,
        0,
        Math.floor(sampleW * 0.5),
        0,
        Math.floor(sampleH * 0.3),
        focal,
      );
      const topRight = sampleEdgeZone(
        data,
        sampleW,
        sampleH,
        Math.floor(sampleW * 0.5),
        sampleW,
        0,
        Math.floor(sampleH * 0.3),
        focal,
      );
      const bottomLeft = sampleEdgeZone(
        data,
        sampleW,
        sampleH,
        0,
        Math.floor(sampleW * 0.38),
        Math.floor(sampleH * 0.66),
        sampleH,
        focal,
      );
      const bottomCenter = sampleEdgeZone(
        data,
        sampleW,
        sampleH,
        Math.floor(sampleW * 0.31),
        Math.floor(sampleW * 0.69),
        Math.floor(sampleH * 0.66),
        sampleH,
        focal,
      );
      const bottomRight = sampleEdgeZone(
        data,
        sampleW,
        sampleH,
        Math.floor(sampleW * 0.62),
        sampleW,
        Math.floor(sampleH * 0.66),
        sampleH,
        focal,
      );

      // Anchor global canvas colors to the dominant atmosphere (focal accent balanced with upper sky edges)
      const baseTheme = buildAdaptiveThemeFromHsl(focal.h, focal.s);

      const theme: AdaptiveThemePalette = {
        ...baseTheme,
        bottomShadow: hslToRgba(bottomCenter.h, bottomCenter.s, bottomCenter.l, 0.58),
        bottomRim: hslToRgba(
          bottomCenter.h,
          clamp(bottomCenter.s + 8, 18, 86),
          clamp(bottomCenter.l + 10, 48, 62),
          0.36,
        ),
        topLeftGlow: hslToRgba(topLeft.h, clamp(topLeft.s, 14, 76), 28, 0.44),
        topRightGlow: hslToRgba(topRight.h, clamp(topRight.s, 14, 76), 28, 0.44),
        bottomLeftShadow: hslToRgba(bottomLeft.h, bottomLeft.s, bottomLeft.l, 0.58),
        bottomCenterShadow: hslToRgba(bottomCenter.h, bottomCenter.s, bottomCenter.l, 0.62),
        bottomRightShadow: hslToRgba(bottomRight.h, bottomRight.s, bottomRight.l, 0.58),
      };

      if (paletteCache.size >= 80) {
        const oldestKey = paletteCache.keys().next().value;
        if (oldestKey !== undefined) paletteCache.delete(oldestKey);
      }
      paletteCache.set(imageUrl, theme);
      return theme;
    } catch {
      return DEFAULT_ADAPTIVE_THEME;
    } finally {
      paletteInFlight.delete(imageUrl);
    }
  })();

  paletteInFlight.set(imageUrl, task);
  return task;
}
