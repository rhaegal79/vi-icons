import type {
  LibraryTabMeta,
  OtherIconAsset,
  OtherIconTabConfig,
  OtherIconTabId
} from '../types/icon';

export const LIBRARY_TABS: LibraryTabMeta[] = [
  { id: 'ui', label: 'UI Icons', count: 1495 },
  { id: 'file-types', label: 'File Types', count: 56 },
  { id: 'social-ai', label: 'Social & AI', count: 52 },
  { id: 'app-icons', label: 'App Icons', count: 64 },
  { id: 'payments', label: 'Payments', count: 32 },
  { id: 'flags', label: 'Country Flags', count: 232 },
  { id: 'cursors', label: 'Cursors', count: 32 }
];

export const OTHER_COLLECTION_ORDER: OtherIconTabId[] = [
  'file-types',
  'social-ai',
  'app-icons',
  'payments',
  'flags',
  'cursors'
];

export const OTHER_COLLECTION_CONFIGS: Record<OtherIconTabId, OtherIconTabConfig> = {
  'file-types': {
    id: 'file-types',
    label: 'File Types',
    shortLabel: 'File Types',
    description: 'Document, code, media, archive, and design file format icons in Solid, Subtle, and Mono styles.',
    tokenPrefix: 'file-type',
    variantLabel: 'Style',
    variants: ['Solid', 'Subtle', 'Mono'],
    defaultVariant: 'Solid',
    count: 56,
    rawCount: 168,
    aspectRatio: 'square',
    load: async () => (await import('./file-types.json')).default as OtherIconAsset[]
  },
  'social-ai': {
    id: 'social-ai',
    label: 'Social & AI',
    shortLabel: 'Social & AI',
    description: 'Social networks, developer platforms, and AI model marks in Brand and Mono finishes.',
    tokenPrefix: 'social',
    variantLabel: 'Style',
    variants: ['Brand', 'Mono'],
    defaultVariant: 'Brand',
    count: 52,
    rawCount: 104,
    aspectRatio: 'square',
    monoVariants: ['Mono'],
    lightTileOnDarkVariants: ['Brand'],
    load: async () => (await import('./social-ai.json')).default as OtherIconAsset[]
  },
  'app-icons': {
    id: 'app-icons',
    label: 'App Icons',
    shortLabel: 'Apps',
    description: 'Browsers, productivity suites, design software, and developer tool marks in Brand and Mono styles.',
    tokenPrefix: 'app',
    variantLabel: 'Style',
    variants: ['Brand', 'Mono'],
    defaultVariant: 'Brand',
    count: 64,
    rawCount: 128,
    aspectRatio: 'square',
    monoVariants: ['Mono'],
    lightTileOnDarkVariants: ['Brand'],
    load: async () => (await import('./app-icons.json')).default as OtherIconAsset[]
  },
  payments: {
    id: 'payments',
    label: 'Payments',
    shortLabel: 'Payments',
    description: 'Credit cards, digital wallets, and checkout methods in crisp Light and Brand card badges.',
    tokenPrefix: 'payment',
    variantLabel: 'Style',
    variants: ['Light', 'Brand'],
    defaultVariant: 'Light',
    count: 32,
    rawCount: 64,
    aspectRatio: 'wide',
    load: async () => (await import('./payment-icons.json')).default as OtherIconAsset[]
  },
  flags: {
    id: 'flags',
    label: 'Country Flags',
    shortLabel: 'Flags',
    description: '232 minimal country and territory flags sorted A–Z in Rectangle, Square, and Circle crops.',
    tokenPrefix: 'flag',
    variantLabel: 'Shape',
    variants: ['Rectangle', 'Square', 'Circle'],
    defaultVariant: 'Rectangle',
    count: 232,
    rawCount: 696,
    aspectRatio: 'square',
    load: async () => (await import('./country-flags.json')).default as OtherIconAsset[]
  },
  cursors: {
    id: 'cursors',
    label: 'Cursors',
    shortLabel: 'Cursors',
    description: 'Interface pointer, resize, hand, zoom, and editing cursor icons in Filled and Outlined styles.',
    tokenPrefix: 'cursor',
    variantLabel: 'Style',
    variants: ['Filled', 'Outlined'],
    defaultVariant: 'Filled',
    count: 32,
    rawCount: 64,
    aspectRatio: 'square',
    monoVariants: ['Filled'],
    load: async () => (await import('./cursor-icons.json')).default as OtherIconAsset[]
  }
};

export const TOTAL_OTHER_VARIANTS = OTHER_COLLECTION_ORDER.reduce(
  (sum, id) => sum + OTHER_COLLECTION_CONFIGS[id].rawCount,
  0
);

/**
 * Safely namespaces all internal SVG IDs (clipPath, linearGradient, mask, filter, etc.)
 * and their url(#...) / href="#..." references so multiple inline SVGs never collide in the DOM.
 */
export function scopeSvgIds(svg: string, uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ids = new Set<string>();
  const idRegex = /\bid="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = idRegex.exec(svg)) !== null) {
    ids.add(m[1]);
  }
  if (ids.size === 0) return svg;

  let scoped = svg;
  for (const id of ids) {
    const nextId = `${id}__${safeUid}`;
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    scoped = scoped
      .replace(new RegExp(`\\bid="${esc}"`, 'g'), `id="${nextId}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${nextId})`)
      .replace(new RegExp(`((?:xlink:)?href="#)${esc}(")`, 'g'), `$1${nextId}$2`);
  }
  return scoped;
}

export function getAssetVariantSvg(asset: OtherIconAsset, variant: string): string {
  return asset.variants[variant] ?? Object.values(asset.variants)[0] ?? '';
}

export function isOtherTabId(tab: string): tab is OtherIconTabId {
  return tab in OTHER_COLLECTION_CONFIGS;
}
