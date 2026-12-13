import avatarCobalt from '../assets/images/avatar_cobalt_scifi_1797082164889.jpg';
import avatarCrimson from '../assets/images/avatar_crimson_icon_1797082162664.jpg';
import avatarEmerald from '../assets/images/avatar_emerald_popcorn_1797082164651.jpg';
import avatarNoir from '../assets/images/avatar_obsidian_noir_1797082163279.jpg';
import profileIconsCatalog from './profileIconsCatalog.json';

export type ProfileIconCategoryId =
  | 'classicos'
  | 'stranger_things'
  | 'la_casa_de_papel'
  | 'the_witcher'
  | 'orange_is_the_new_black'
  | 'the_crown_drama'
  | 'ficcao_misterio'
  | 'animacao_adulta'
  | 'principe_dragao_shera'
  | 'voltron_carmen_skylanders'
  | 'arcadia_cristal'
  | 'infantil_familia'
  | 'comedia_jovem'
  | 'nosso_planeta_natureza'
  | 'reality_musica';

export interface ProfileIconOption {
  id: string;
  label: string;
  src: string;
  category: ProfileIconCategoryId;
  zoomClass?: string;
}

export interface ProfileIconCategory {
  id: ProfileIconCategoryId;
  title: string;
  icons: ReadonlyArray<ProfileIconOption>;
}

const CATALOG_ENTRIES = profileIconsCatalog as ReadonlyArray<{
  id: string;
  file: string;
  width: number;
}>;

interface CategorySpec {
  id: ProfileIconCategoryId;
  titles: {
    pt: string;
    en: string;
    es: string;
  };
  iconIds: ReadonlyArray<string>;
}

const CATEGORY_SPECS: ReadonlyArray<CategorySpec> = [
  {
    id: 'classicos',
    titles: {
      pt: 'Os Clássicos',
      en: 'The Classics',
      es: 'Los Clásicos',
    },
    iconIds: [
      'WK2idvp', 'APYSZGK', 'FyPs9Fv', 'QhKoEyB', 'NxgX1hO', 'pfNi87l',
      'aFRnBjW', '4CK4v6W', 'prnpovw', '8XisEz1', 'p19PL8P', 'WfPBb3K',
      'odfPpmC', 'wBbehpY', 'jWWmZ4o',
    ],
  },
  {
    id: 'stranger_things',
    titles: {
      pt: 'Stranger Things',
      en: 'Stranger Things',
      es: 'Stranger Things',
    },
    iconIds: [
      'VzyGtQt', 'CANzj7P', 'Lh1d2Iv', 'CjMherY', 'JdYIFkw', '4HP8NGK', '1SdlYmc',
      'RjZiWZr', 'GqJYXyv', 'h3TdDQk', 'j5Q83Ob', '2Xn9a1H', 'eLZuR79', 'zYfYlE7',
      'DAxiSyF', 'FZZGphW', 'HHddxKo',
    ],
  },
  {
    id: 'la_casa_de_papel',
    titles: {
      pt: 'La Casa de Papel',
      en: 'Money Heist',
      es: 'La Casa de Papel',
    },
    iconIds: ['ih6xvXa', 'siylyIN', 'Kkaeq84', 'R5tNjg0', '0tsTsw8', 'CwJgAqo', 'i9kgLpg'],
  },
  {
    id: 'the_witcher',
    titles: {
      pt: 'The Witcher',
      en: 'The Witcher',
      es: 'The Witcher',
    },
    iconIds: ['xyYlCNi', 'cxjXa7S', 'KclrcPw', 'fCO4I1B', 'SMyax2O'],
  },
  {
    id: 'orange_is_the_new_black',
    titles: {
      pt: 'Orange Is the New Black',
      en: 'Orange Is the New Black',
      es: 'Orange Is the New Black',
    },
    iconIds: [
      'GyGZmke', 'E4ady6r', 'RIpn14T', 'M3A4efp', '488zHsI', '6m9QQ3d', 'DTQqnbN',
      'XEQRNtc', 'fuMao0H', 'Jo6qKgc',
    ],
  },
  {
    id: 'the_crown_drama',
    titles: {
      pt: 'The Crown & Dramas',
      en: 'The Crown & Dramas',
      es: 'The Crown y Dramas',
    },
    iconIds: [
      'VoOgmDk', 'XTIFwVV', 'HumsssB', '3HTt894', 'CJ6xeX2', 't1CWBoj', 'tY3gDBM',
      'AEnnDzu', '4EpWE6H', 'vth7PBt', '5GW8AEy', 'F4E6L7c', 'EpNGsJr', 'IFhpAZQ',
      '9u7HoBe', '6xvQLJZ', 'PUnmtVf', 'xQmG5kx', 'JE2sDKh', 'ZvH6qpn', 'GULR8QP',
      'CVeu3Ry', 'HqpJk1t', 'P5xixqL', 'KGmPbzZ', 'ezKXO5r', 'BUhSCW8', 'roiEThv',
    ],
  },
  {
    id: 'ficcao_misterio',
    titles: {
      pt: 'Black Mirror, Ficção & Ação',
      en: 'Black Mirror, Sci-Fi & Action',
      es: 'Black Mirror, Ciencia Ficción y Acción',
    },
    iconIds: [
      'kq6ELXg', 'erqh144', 'KnlPrNg', 'ccR9oO2', 'v2GNog0', '57Q2qzE', '9XgJgw3',
      'Rh8hQPy', 'EUoIzxs', 'TIUUjEi', 'lfn5ppt', 'JpGzLyC', '5aI70l2', 'pdY1P5U',
      'pcqZiyO', 'jpCFhWV', 'HChqj4X', 'DcTxHgK', 'AiGQewT', 't3eZyH5', 'bKUIgZ7',
      'xKzGjFc', 'GJTw0i2',
    ],
  },
  {
    id: 'animacao_adulta',
    titles: {
      pt: 'Big Mouth, BoJack & Desencanto',
      en: 'Big Mouth, BoJack & Disenchantment',
      es: 'Big Mouth, BoJack y (Des)encanto',
    },
    iconIds: [
      '1r9b1v6', '2TDBDRJ', 'u1DJo5h', 'w8p0Arf', 'URztdiE', 'oJjjfDr', '8rVCbDp',
      'bq9INZJ', 's0eMiVe', 'sQtzYQV', 'xbNwu9t', 'PrlPHVI', 'WZMl9rm', '4EFiHC6',
      'QVhPEj1', 'P7olE25', 'veAxJmY', 'lvpwoXL',
    ],
  },
  {
    id: 'principe_dragao_shera',
    titles: {
      pt: 'O Príncipe Dragão & She-Ra',
      en: 'The Dragon Prince & She-Ra',
      es: 'Príncipe de los Dragones y She-Ra',
    },
    iconIds: [
      'ht2hiNi', '4aTOfLs', '9VX2XI5', 'tsBP63Y', 'DZvE7M5', 'stnadtw', 'QNCF9b9',
      '3SycIUM', 'u6zXLig', 'wkagqCj', 'dxixjKh', 'A1QCYys', 'UKMYSKj', '2HgkxGM',
      'QnhmfUC', 'FdP8OhZ', 'QkrPDpq', 'ay5uqWM', 'RGPayKA', 'dO1LjLs',
    ],
  },
  {
    id: 'voltron_carmen_skylanders',
    titles: {
      pt: 'Voltron, Carmen Sandiego & Skylanders',
      en: 'Voltron, Carmen Sandiego & Skylanders',
      es: 'Voltron, Carmen Sandiego y Skylanders',
    },
    iconIds: [
      'U5Aima9', 'xBGWBjQ', 'bBKeCVv', 'VCU74jG', 'r3XvUd6', '3ZtRl1h', 'NkseE8G',
      'NmdS8eT', 'WCUyEYj', 'oecmxZf', 'WKTGeaA', '6NDpYkk', 'f4O1czr', 'naOJbyA',
      'EoSjS2Y', 'SBxVcG2', 'v4jDMfG', 'tkhYPDU', 'njoEt8J', 'ACHEsdh', 'hYkzmZj',
      'o8KusRZ', '1AlInff', 'FmNA3Di', 'JNNQanR', 'hW5CKGC', 'xA7OId3', 'IosnqzG',
      'mf6WP4D',
    ],
  },
  {
    id: 'arcadia_cristal',
    titles: {
      pt: 'Caçadores de Trolls & O Cristal Encantado',
      en: 'Trollhunters & The Dark Crystal',
      es: 'Trollhunters y El Cristal Encantado',
    },
    iconIds: [
      'fPFQZP6', 'bQYJ3j2', 'Iki5qJq', 'JTlCoLo', 'E0WNa28', 'a8AZiRv', 'bdUPpjF',
      'Wj9O64i', 'TOkfbVh', 'P8qZD6Y', '6115Vh1', '6iIUarA', 'lViU8jk', 'nGrlseY',
      '2nusc60', 'xGVD1fh', 'ReuQyZ0', 'eQHooLm', 'AZBszLs', 'jKFveyk', 'y5Sk51I',
      'uRrq2YA', 'ujKKqFc',
    ],
  },
  {
    id: 'infantil_familia',
    titles: {
      pt: 'Família & Infantil',
      en: 'Kids & Family',
      es: 'Infantil y Familia',
    },
    iconIds: [
      'XSzYJIX', '9nWtdiZ', 'jcQ4tp7', '03Toblf', 'yhnwhe1', 'MLR0Ok2', 'hDczUXa',
      'zrs2LGz', 'gBbRCL2', 'b8eMrMs', 'QLAh0E5', '9e1vhoB', 'x1Nu4Vz', 'r868qLv',
      'Igqdb4Q', 'CzL4Sca', 'IkQ2XOi', '2DuaS2D', '9uic8GQ', 'BU2Bkjf', 'kE94yT1',
      'vJ6wC9G', 'eWutiu3', 'Nj9cuxa', '3CeW28U', '7042hRD', 'XRerDoH', '89MaCuQ',
      'XQ5uDGB', 'PWTu3Mh', '2mve2MK', 'IHnR5Fo', '2mcZOnB', '2HZX0Lu',
    ],
  },
  {
    id: 'comedia_jovem',
    titles: {
      pt: 'Comédia & Séries Jovens',
      en: 'Comedy & Teen',
      es: 'Comedia y Juveniles',
    },
    iconIds: [
      'lliiZRp', 'ZAyj3n2', '6ZIfuJG', '1bOMmJI', 'adBh2wl', '9Wp7txC', 'g1c0Dnd',
      'kz2ALK1', 'q439pdg', 'T9kO96O', 'q7aTU9q', 'n7EbguT', 'j7d4PaX', 'wYQRaaP',
      'AEZWoxn', '9EmGORl', 'xaCN943', '2XYml5r', 'jchcK6t', 'oDZG29e', 'PuAGCyG',
      'bIjfX6q', 'eB9PM6u', 'shFECfe', '5UxnQ4A', 'WmzsGXA', 'AVtM22g', 'JJ5Q3N9',
      'CIlcNgj', '2zxAhqx', 'yv2LihI', 'xwlBspT', 'l5cGCgZ', 'AmfRm1D', 'by709tO',
      'gkmgELj',
    ],
  },
  {
    id: 'nosso_planeta_natureza',
    titles: {
      pt: 'Nosso Planeta & Natureza',
      en: 'Our Planet & Nature',
      es: 'Nuestro Planeta y Naturaleza',
    },
    iconIds: [
      'IiRIWTB', 'sjM1iul', 'wx5phjr', 'C39AF1P', 'PJNXrDK', 'naDQ1w2', 'pDaRujD',
      'I9ns8dV', '2sIkxyH', 'HRL7WZB', 'lk6KMye', '4dIo1mc', 'VFVCfKq', 'Rezt0eb',
      'SiJbrKS', '2VdEdvj', 'M07YrRe', '3ANStMe', 'ouJt7tr',
    ],
  },
  {
    id: 'reality_musica',
    titles: {
      pt: 'Reality, Culinária & Música',
      en: 'Reality, Culinary & Music',
      es: 'Reality, Cocina y Música',
    },
    iconIds: [
      'anAMekG', 'ObgxjtI', 'OgA573Z', 'yqZo7bX', 'S1m2anG', 'adcsC09', 'mgCLKUO',
      'oW50nTa', 'cYLT6nN', 'ik6iajw', 'wY0naAa', 'fIfmkFI', 'FY2NkRM', '7ukdmbV',
      'HQMMwgh', 'fjB3rhK', 'TaKAofO', 'CEorPqU', 'Rchi9ja',
    ],
  },
];

function buildPublicAvatarUrl(file: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}avatars/${file}`;
}

const CATALOG_BY_ID = new Map(CATALOG_ENTRIES.map((entry) => [entry.id, entry]));

const CATEGORY_LOOKUP = new Map<string, ProfileIconCategoryId>();
for (const spec of CATEGORY_SPECS) {
  for (const rawId of spec.iconIds) {
    CATEGORY_LOOKUP.set(rawId, spec.id);
  }
}

export const ALL_SITE_PROFILE_ICONS: ReadonlyArray<ProfileIconOption> = CATALOG_ENTRIES.map(
  (entry, index) => ({
    id: `icon:${entry.id}`,
    label: `Ícone ${index + 1}`,
    src: buildPublicAvatarUrl(entry.file),
    category: CATEGORY_LOOKUP.get(entry.id) ?? 'classicos',
  }),
);

const ICON_MAP = new Map<string, ProfileIconOption>(
  ALL_SITE_PROFILE_ICONS.map((icon) => [icon.id, icon]),
);

const FEATURED_IDS = [
  'icon:CANzj7P',
  'icon:VzyGtQt',
  'icon:ih6xvXa',
  'icon:xyYlCNi',
  'icon:U5Aima9',
  'icon:XSzYJIX',
];

// Featured quick-access strip shown on Edit Profile, Add Profile, and Register screens
export const PRESET_AVATARS: ReadonlyArray<ProfileIconOption> = FEATURED_IDS.map((id) =>
  ICON_MAP.get(id),
).filter((item): item is ProfileIconOption => Boolean(item));

export function getProfileIconCategories(
  locale: 'pt' | 'en' | 'es',
): ReadonlyArray<ProfileIconCategory> {
  return CATEGORY_SPECS.map((spec) => {
    const icons = spec.iconIds
      .map((rawId) => {
        if (!CATALOG_BY_ID.has(rawId)) return null;
        return ICON_MAP.get(`icon:${rawId}`) ?? null;
      })
      .filter((item): item is ProfileIconOption => Boolean(item));

    return {
      id: spec.id,
      title: spec.titles[locale],
      icons,
    };
  }).filter((category) => category.icons.length > 0);
}

export type AnimatedAvatarVariantId =
  | null
  | 'animated:teal'
  | 'animated:yellow'
  | 'animated:blue'
  | 'animated:pink'
  | 'animated:purple'
  | 'animated:green';

export interface AnimatedAvatarVariant {
  id: AnimatedAvatarVariantId;
  bgClass: string;
  delayClass: string;
  stopTop: string;
  stopMid: string;
  stopBot: string;
  sheen: string;
  labels: {
    pt: string;
    en: string;
    es: string;
  };
}

export const ANIMATED_AVATAR_VARIANTS: ReadonlyArray<AnimatedAvatarVariant> = [
  {
    id: null,
    bgClass: 'bg-[#8D050C]',
    delayClass: 'kinoo-avatar-delay-0',
    stopTop: '#5C0106',
    stopMid: '#B80610',
    stopBot: '#E6525A',
    sheen: '#FF7A80',
    labels: {
      pt: 'Padrão animado (Vermelho)',
      en: 'Animated default (Red)',
      es: 'Animado predeterminado (Rojo)',
    },
  },
  {
    id: 'animated:teal',
    bgClass: 'bg-[#0C3340]',
    delayClass: 'kinoo-avatar-delay-1',
    stopTop: '#04242E',
    stopMid: '#124859',
    stopBot: '#4E737F',
    sheen: '#76C7DB',
    labels: {
      pt: 'Padrão animado (Petróleo)',
      en: 'Animated default (Teal)',
      es: 'Animado predeterminado (Petróleo)',
    },
  },
  {
    id: 'animated:yellow',
    bgClass: 'bg-[#B58400]',
    delayClass: 'kinoo-avatar-delay-2',
    stopTop: '#9E7100',
    stopMid: '#DFAA0A',
    stopBot: '#F2CF5E',
    sheen: '#FFF2A6',
    labels: {
      pt: 'Padrão animado (Amarelo)',
      en: 'Animated default (Yellow)',
      es: 'Animado predeterminado (Amarillo)',
    },
  },
  {
    id: 'animated:blue',
    bgClass: 'bg-[#064EB0]',
    delayClass: 'kinoo-avatar-delay-3',
    stopTop: '#04398A',
    stopMid: '#0B6CE0',
    stopBot: '#559CF0',
    sheen: '#8EC5FF',
    labels: {
      pt: 'Padrão animado (Azul)',
      en: 'Animated default (Blue)',
      es: 'Animado predeterminado (Azul)',
    },
  },
  {
    id: 'animated:pink',
    bgClass: 'bg-[#A8056E]',
    delayClass: 'kinoo-avatar-delay-4',
    stopTop: '#7A034F',
    stopMid: '#DF0D93',
    stopBot: '#F058BA',
    sheen: '#FF94D9',
    labels: {
      pt: 'Padrão animado (Rosa)',
      en: 'Animated default (Pink)',
      es: 'Animado predeterminado (Rosa)',
    },
  },
  {
    id: 'animated:purple',
    bgClass: 'bg-[#5E05AD]',
    delayClass: 'kinoo-avatar-delay-5',
    stopTop: '#41037D',
    stopMid: '#7E0EE0',
    stopBot: '#AC5CF0',
    sheen: '#CFA0FF',
    labels: {
      pt: 'Padrão animado (Roxo)',
      en: 'Animated default (Purple)',
      es: 'Animado predeterminado (Morado)',
    },
  },
  {
    id: 'animated:green',
    bgClass: 'bg-[#188551]',
    delayClass: 'kinoo-avatar-delay-6',
    stopTop: '#0E5E37',
    stopMid: '#28B872',
    stopBot: '#6BD1A0',
    sheen: '#9BF5C8',
    labels: {
      pt: 'Padrão animado (Verde)',
      en: 'Animated default (Green)',
      es: 'Animado predeterminado (Verde)',
    },
  },
];

const ANIMATED_VARIANT_BY_KEY = new Map<string, AnimatedAvatarVariant>(
  ANIMATED_AVATAR_VARIANTS.filter(
    (v): v is AnimatedAvatarVariant & {id: string} => v.id !== null,
  ).map((v) => [v.id, v]),
);

const LEGACY_ICON_TO_ANIMATED_ID: Record<string, AnimatedAvatarVariantId> = {
  'icon:LJ9dB0T': 'animated:teal',
  'icon:6FgZxbi': 'animated:yellow',
  'icon:OnOEIhZ': 'animated:blue',
  'icon:dk4Wyhp': 'animated:pink',
  'icon:AFN9X8K': 'animated:purple',
  'icon:WmB8jg2': 'animated:green',
  'icon:kDoJa0M': null,
  'icon:YkyLA3e': null,
};

export function resolveAnimatedAvatarVariant(avatarUrl?: string | null): AnimatedAvatarVariant {
  const defaultVariant = ANIMATED_AVATAR_VARIANTS[0];
  if (!avatarUrl || typeof avatarUrl !== 'string') return defaultVariant;
  const trimmed = avatarUrl.trim();
  if (!trimmed) return defaultVariant;

  const direct = ANIMATED_VARIANT_BY_KEY.get(trimmed);
  if (direct) return direct;

  if (trimmed in LEGACY_ICON_TO_ANIMATED_ID) {
    const mappedId = LEGACY_ICON_TO_ANIMATED_ID[trimmed];
    if (!mappedId) return defaultVariant;
    return ANIMATED_VARIANT_BY_KEY.get(mappedId) ?? defaultVariant;
  }

  return defaultVariant;
}

const LEGACY_PRESETS: Record<string, {src: string; zoomClass?: string}> = {
  'preset:crimson': {src: avatarCrimson, zoomClass: 'scale-[1.36]'},
  'preset:noir': {src: avatarNoir},
  'preset:cobalt': {src: avatarCobalt},
  'preset:emerald': {src: avatarEmerald},
};

export function resolveAvatarSource(avatarUrl?: string | null): {
  src: string;
  zoomClass?: string;
} | null {
  if (!avatarUrl || typeof avatarUrl !== 'string') return null;
  const trimmed = avatarUrl.trim();
  if (!trimmed) return null;

  if (ANIMATED_VARIANT_BY_KEY.has(trimmed) || trimmed in LEGACY_ICON_TO_ANIMATED_ID) {
    return null;
  }

  const siteIcon = ICON_MAP.get(trimmed);
  if (siteIcon) {
    return {src: siteIcon.src};
  }

  const legacyPreset = LEGACY_PRESETS[trimmed];
  if (legacyPreset) {
    return legacyPreset;
  }

  // Never render external third-party URLs or PC-uploaded files
  return null;
}
