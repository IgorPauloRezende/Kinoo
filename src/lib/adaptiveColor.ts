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
  /** Rich bottom under-glow shadow color reinforcing the top adaptive hue */
  bottomShadow: string;
  /** Soft bottom highlight glow hugging the lower edge of curved/framed heroes */
  bottomRim: string;
}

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
  // Normalize dull olive/khaki tones subtly toward warm amber or forest emerald for cleaner cinema mood
  let h = ((hue % 360) + 360) % 360;
  if (h >= 62 && h <= 88) {
    h = h < 75 ? 36 : 142;
  }

  const baseSat = clamp(saturation * 0.68, 34, 62);
  const topSat = clamp(saturation * 0.88, 42, 74);
  const glowSat = clamp(saturation * 0.96, 48, 84);
  const lowerSat = clamp(saturation * 0.74, 38, 66);

  return {
    base: hslToCss(h, baseSat, 10),
    top: hslToCss(h, topSat, 18),
    glow: hslToCss(h, glowSat, 27),
    lowerGlow: hslToCss(h, lowerSat, 16),
    headerGlass: hslToRgba(h, topSat * 0.8, 12, 0.84),
    borderTint: hslToRgba(h, glowSat, 62, 0.22),
    bottomShadow: hslToRgba(h, clamp(glowSat + 10, 58, 96), 44, 0.62),
    bottomRim: hslToRgba(h, clamp(glowSat + 12, 64, 98), 58, 0.36),
  };
}

/** Rich Netflix crimson default palette used while sampling or for monochrome titles */
export const DEFAULT_ADAPTIVE_THEME: AdaptiveThemePalette = buildAdaptiveThemeFromHsl(353, 74);

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return [0, 0, l * 100];
  }

  const d = max - min;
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

  return [h, s * 100, l * 100];
}

const paletteCache = new Map<string, AdaptiveThemePalette>();
const paletteInFlight = new Map<string, Promise<AdaptiveThemePalette>>();

export function getCachedAdaptiveTheme(imageUrl: string | undefined): AdaptiveThemePalette | null {
  if (!imageUrl) return null;
  return paletteCache.get(imageUrl) ?? null;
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
      const proxySrc = imageUrl.startsWith('https://image.tmdb.org/')
        ? `/api/tmdb/image-proxy?url=${encodeURIComponent(imageUrl)}`
        : imageUrl;

      const img = new Image();
      img.decoding = 'async';
      if (!proxySrc.startsWith('/')) {
        img.crossOrigin = 'anonymous';
      }

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = proxySrc;
      });

      const sampleW = 36;
      const sampleH = 20;
      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      if (!ctx) return DEFAULT_ADAPTIVE_THEME;

      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const {data} = ctx.getImageData(0, 0, sampleW, sampleH);

      const BIN_COUNT = 36;
      const binWeights = new Float64Array(BIN_COUNT);
      const binHueCos = new Float64Array(BIN_COUNT);
      const binHueSin = new Float64Array(BIN_COUNT);
      const binSatSum = new Float64Array(BIN_COUNT);
      let totalChromaticWeight = 0;

      for (let y = 0; y < sampleH; y++) {
        // Slightly favor upper & focal 75% of the key-art frame
        const rowBoost = y < sampleH * 0.78 ? 1.15 : 0.75;
        for (let x = 0; x < sampleW; x++) {
          const idx = (y * sampleW + x) * 4;
          const a = data[idx + 3];
          if (a < 128) continue;

          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const [h, s, l] = rgbToHsl(r, g, b);

          // Skip deep shadow blacks and white highlights
          if (l < 8 || l > 90 || s < 14) continue;

          const midtoneScore = 1 - Math.abs(l - 48) / 58;
          const satScore = Math.pow(s / 100, 1.35);
          const weight = rowBoost * (0.15 + satScore * 2.1) * Math.max(0.18, midtoneScore);

          const bin = Math.floor((((h % 360) + 360) % 360) / 10) % BIN_COUNT;
          const rad = (h * Math.PI) / 180;
          binWeights[bin] += weight;
          binHueCos[bin] += Math.cos(rad) * weight;
          binHueSin[bin] += Math.sin(rad) * weight;
          binSatSum[bin] += s * weight;
          totalChromaticWeight += weight;
        }
      }

      let theme = DEFAULT_ADAPTIVE_THEME;
      if (totalChromaticWeight > 0.5) {
        let bestBin = 0;
        let bestScore = -1;
        for (let i = 0; i < BIN_COUNT; i++) {
          // Include smooth neighbor contribution so split hues (e.g. orange-red) don't lose to noise
          const prev = (i - 1 + BIN_COUNT) % BIN_COUNT;
          const next = (i + 1) % BIN_COUNT;
          const smoothScore = binWeights[i] + (binWeights[prev] + binWeights[next]) * 0.45;
          if (smoothScore > bestScore) {
            bestScore = smoothScore;
            bestBin = i;
          }
        }

        const prev = (bestBin - 1 + BIN_COUNT) % BIN_COUNT;
        const next = (bestBin + 1) % BIN_COUNT;
        const clusterWeight = binWeights[bestBin] + binWeights[prev] * 0.5 + binWeights[next] * 0.5;
        if (clusterWeight > 0) {
          const cosSum = binHueCos[bestBin] + binHueCos[prev] * 0.5 + binHueCos[next] * 0.5;
          const sinSum = binHueSin[bestBin] + binHueSin[prev] * 0.5 + binHueSin[next] * 0.5;
          const avgHue = ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
          const avgSat =
            (binSatSum[bestBin] + binSatSum[prev] * 0.5 + binSatSum[next] * 0.5) / clusterWeight;
          theme = buildAdaptiveThemeFromHsl(avgHue, clamp(avgSat * 1.05, 36, 86));
        }
      }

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
