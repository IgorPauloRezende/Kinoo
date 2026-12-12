import avatarCobalt from '../assets/images/avatar_cobalt_scifi_1797082164889.jpg';
import avatarCrimson from '../assets/images/avatar_crimson_icon_1797082162664.jpg';
import avatarEmerald from '../assets/images/avatar_emerald_popcorn_1797082164651.jpg';
import avatarNoir from '../assets/images/avatar_obsidian_noir_1797082163279.jpg';
import profileIconsCatalog from './profileIconsCatalog.json';

export interface ProfileIconOption {
  id: string;
  label: string;
  src: string;
  zoomClass?: string;
}

const CATALOG_ENTRIES = profileIconsCatalog as ReadonlyArray<{
  id: string;
  file: string;
  width: number;
}>;

function buildPublicAvatarUrl(file: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}avatars/${file}`;
}

export const ALL_SITE_PROFILE_ICONS: ReadonlyArray<ProfileIconOption> = CATALOG_ENTRIES.map(
  (entry, index) => ({
    id: `icon:${entry.id}`,
    label: `Ícone ${index + 1}`,
    src: buildPublicAvatarUrl(entry.file),
  }),
);

// Featured quick-access strip shown on Edit Profile and Register screens
export const PRESET_AVATARS: ReadonlyArray<ProfileIconOption> = ALL_SITE_PROFILE_ICONS.slice(0, 6);

const LEGACY_PRESETS: Record<string, {src: string; zoomClass?: string}> = {
  'preset:crimson': {src: avatarCrimson, zoomClass: 'scale-[1.36]'},
  'preset:noir': {src: avatarNoir},
  'preset:cobalt': {src: avatarCobalt},
  'preset:emerald': {src: avatarEmerald},
};

const ICON_MAP = new Map<string, ProfileIconOption>(
  ALL_SITE_PROFILE_ICONS.map((icon) => [icon.id, icon]),
);

export function resolveAvatarSource(avatarUrl?: string | null): {
  src: string;
  zoomClass?: string;
} | null {
  if (!avatarUrl || typeof avatarUrl !== 'string') return null;
  const trimmed = avatarUrl.trim();
  if (!trimmed) return null;

  const siteIcon = ICON_MAP.get(trimmed);
  if (siteIcon) {
    return {src: siteIcon.src};
  }

  const legacyPreset = LEGACY_PRESETS[trimmed];
  if (legacyPreset) {
    return legacyPreset;
  }

  // Allow user-uploaded custom square photos saved as base64 data URLs
  if (
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return {src: trimmed};
  }

  // Never render external third-party URLs (such as Google photoURL)
  return null;
}

export async function compressProfileImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_IMAGE_FILE');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
      el.src = bitmapUrl;
    });

    const targetSize = 256;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }

    const side = Math.min(img.naturalWidth || targetSize, img.naturalHeight || targetSize);
    const sx = Math.max(0, ((img.naturalWidth || side) - side) / 2);
    const sy = Math.max(0, ((img.naturalHeight || side) - side) / 2);

    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    if (dataUrl.length > 220_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    if (dataUrl.length > 250_000) {
      throw new Error('IMAGE_TOO_LARGE');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
