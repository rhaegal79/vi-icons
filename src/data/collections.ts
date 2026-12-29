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

export const DARK_MONO_SOCIAL_BRANDS = new Set([
  'x',
  'threads',
  'tumblr',
  'github',
  'notion',
  'vercel',
  'medium',
  'apple',
  'openai',
  'midjourney',
  'grok'
]);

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

/* --------------------------------------------------------------------------
   Category Filter Metadata & Classifiers for All 6 Other Collections
   -------------------------------------------------------------------------- */
export interface OtherCategoryDef {
  slug: string;
  title: string;
}

export const OTHER_COLLECTION_CATEGORIES: Record<OtherIconTabId, OtherCategoryDef[]> = {
  'file-types': [
    { slug: 'general-system', title: 'General & System' },
    { slug: 'documents-publishing', title: 'Documents & Publishing' },
    { slug: 'spreadsheets-data', title: 'Spreadsheets & Data' },
    { slug: 'presentations', title: 'Presentations' },
    { slug: 'design-3d-vector', title: 'Design, 3D & Vector' },
    { slug: 'images-photography', title: 'Images & Photography' },
    { slug: 'audio-video', title: 'Audio & Video' },
    { slug: 'code-archives-executables', title: 'Code, Archives & Executables' }
  ],
  'social-ai': [
    { slug: 'ai-llms', title: 'AI & LLMs' },
    { slug: 'social-networks', title: 'Social Networks' },
    { slug: 'design-dev-publishing', title: 'Design, Dev & Publishing' },
    { slug: 'messaging-community', title: 'Messaging & Community' },
    { slug: 'video-audio', title: 'Video & Audio' },
    { slug: 'identity-payments', title: 'Identity & Payments' }
  ],
  'app-icons': [
    { slug: 'browsers', title: 'Browsers' },
    { slug: 'operating-systems', title: 'Operating Systems' },
    { slug: 'creative-adobe-suite', title: 'Creative & Adobe Suite' },
    { slug: 'productivity-workspace', title: 'Productivity & Workspace' },
    { slug: 'collaboration-automation', title: 'Collaboration & Automation' },
    { slug: 'languages-frameworks', title: 'Languages & Frameworks' },
    { slug: 'dev-tools-cloud', title: 'Dev Tools & Cloud' },
    { slug: 'entertainment-gaming-stores', title: 'Entertainment, Gaming & Stores' }
  ],
  payments: [
    { slug: 'card-networks', title: 'Card Networks' },
    { slug: 'digital-wallets', title: 'Digital Wallets' },
    { slug: 'bnpl-transfers-banking', title: 'BNPL, Transfers & Banking' },
    { slug: 'regional-crypto', title: 'Regional & Crypto' }
  ],
  flags: [
    { slug: 'europe', title: 'Europe' },
    { slug: 'north-central-america', title: 'North & Central America' },
    { slug: 'south-america', title: 'South America' },
    { slug: 'asia', title: 'Asia' },
    { slug: 'middle-east', title: 'Middle East' },
    { slug: 'africa', title: 'Africa' },
    { slug: 'oceania', title: 'Oceania' },
    { slug: 'historical-states', title: 'Historical States' }
  ],
  cursors: [
    { slug: 'pointers-selection', title: 'Pointers & Selection' },
    { slug: 'hands-canvas-tools', title: 'Hands & Canvas Tools' },
    { slug: 'resize-split-handles', title: 'Resize & Split Handles' },
    { slug: 'states-drag-modifiers', title: 'States & Drag Modifiers' }
  ]
};

const OTHER_CATEGORY_BY_LABEL: Record<Exclude<OtherIconTabId, 'flags'>, Record<string, string>> = {
  'file-types': {
    Empty: 'general-system', Document: 'general-system', Spreadsheet: 'general-system', Code: 'general-system',
    Image: 'general-system', Video: 'general-system', Audio: 'general-system', Folder: 'general-system',
    PDF: 'documents-publishing', DOC: 'documents-publishing', DOCX: 'documents-publishing', TXT: 'documents-publishing',
    MD: 'documents-publishing', RTF: 'documents-publishing', PAGES: 'documents-publishing', EPUB: 'documents-publishing',
    XLS: 'spreadsheets-data', XLSX: 'spreadsheets-data', CSV: 'spreadsheets-data', JSON: 'spreadsheets-data',
    XML: 'spreadsheets-data', YAML: 'spreadsheets-data', SQL: 'spreadsheets-data', PARQUET: 'spreadsheets-data',
    PPT: 'presentations', PPTX: 'presentations', KEY: 'presentations', ODP: 'presentations',
    FIG: 'design-3d-vector', SVG: 'design-3d-vector', AI: 'design-3d-vector', PSD: 'design-3d-vector',
    EPS: 'design-3d-vector', SKETCH: 'design-3d-vector', AEP: 'design-3d-vector', OBJ: 'design-3d-vector',
    PNG: 'images-photography', JPG: 'images-photography', WEBP: 'images-photography', GIF: 'images-photography',
    HEIC: 'images-photography', TIFF: 'images-photography',
    MP3: 'audio-video', WAV: 'audio-video', FLAC: 'audio-video', MP4: 'audio-video',
    MOV: 'audio-video', WEBM: 'audio-video',
    HTML: 'code-archives-executables', CSS: 'code-archives-executables', JS: 'code-archives-executables', TS: 'code-archives-executables',
    ZIP: 'code-archives-executables', RAR: 'code-archives-executables', DMG: 'code-archives-executables', EXE: 'code-archives-executables'
  },
  'social-ai': {
    OpenAI: 'ai-llms', Claude: 'ai-llms', Gemini: 'ai-llms', Perplexity: 'ai-llms',
    Midjourney: 'ai-llms', 'Hugging Face': 'ai-llms', DeepSeek: 'ai-llms', Grok: 'ai-llms',
    Mistral: 'ai-llms', Cursor: 'ai-llms', Copilot: 'ai-llms', 'Meta AI': 'ai-llms',
    X: 'social-networks', Instagram: 'social-networks', Facebook: 'social-networks', LinkedIn: 'social-networks',
    Threads: 'social-networks', Bluesky: 'social-networks', TikTok: 'social-networks', Snapchat: 'social-networks',
    Reddit: 'social-networks', Pinterest: 'social-networks', Tumblr: 'social-networks',
    Figma: 'design-dev-publishing', GitHub: 'design-dev-publishing', GitLab: 'design-dev-publishing', Dribbble: 'design-dev-publishing',
    Behance: 'design-dev-publishing', Framer: 'design-dev-publishing', Webflow: 'design-dev-publishing', Notion: 'design-dev-publishing',
    Linear: 'design-dev-publishing', Vercel: 'design-dev-publishing', Medium: 'design-dev-publishing',
    WhatsApp: 'messaging-community', Telegram: 'messaging-community', Discord: 'messaging-community', Slack: 'messaging-community',
    Messenger: 'messaging-community', Zoom: 'messaging-community', Signal: 'messaging-community',
    YouTube: 'video-audio', Twitch: 'video-audio', Spotify: 'video-audio', 'Apple Music': 'video-audio',
    SoundCloud: 'video-audio', Vimeo: 'video-audio',
    Google: 'identity-payments', Apple: 'identity-payments', PayPal: 'identity-payments', Stripe: 'identity-payments', Wise: 'identity-payments'
  },
  'app-icons': {
    Chrome: 'browsers', Safari: 'browsers', Firefox: 'browsers', Edge: 'browsers',
    Opera: 'browsers', Brave: 'browsers', Arc: 'browsers', Tor: 'browsers',
    Windows: 'operating-systems', macOS: 'operating-systems', iOS: 'operating-systems', Android: 'operating-systems',
    Linux: 'operating-systems', Ubuntu: 'operating-systems', Fedora: 'operating-systems', ChromeOS: 'operating-systems',
    Photoshop: 'creative-adobe-suite', Illustrator: 'creative-adobe-suite', 'After Effects': 'creative-adobe-suite', 'Premiere Pro': 'creative-adobe-suite',
    Lightroom: 'creative-adobe-suite', InDesign: 'creative-adobe-suite', Sketch: 'creative-adobe-suite', Blender: 'creative-adobe-suite',
    'Google Drive': 'productivity-workspace', Gmail: 'productivity-workspace', 'Google Calendar': 'productivity-workspace',
    'Google Meet': 'productivity-workspace', 'Google Maps': 'productivity-workspace', Dropbox: 'productivity-workspace',
    Jira: 'productivity-workspace', Trello: 'productivity-workspace',
    Asana: 'collaboration-automation', Miro: 'collaboration-automation', Zapier: 'collaboration-automation',
    Airtable: 'collaboration-automation', Obsidian: 'collaboration-automation', Raycast: 'collaboration-automation',
    ClickUp: 'collaboration-automation', Evernote: 'collaboration-automation',
    HTML5: 'languages-frameworks', CSS3: 'languages-frameworks', JavaScript: 'languages-frameworks', TypeScript: 'languages-frameworks',
    Python: 'languages-frameworks', React: 'languages-frameworks', Vue: 'languages-frameworks', Swift: 'languages-frameworks',
    'VS Code': 'dev-tools-cloud', Git: 'dev-tools-cloud', Docker: 'dev-tools-cloud', 'Node.js': 'dev-tools-cloud',
    'Next.js': 'dev-tools-cloud', Firebase: 'dev-tools-cloud', Supabase: 'dev-tools-cloud', Cloudflare: 'dev-tools-cloud',
    Netflix: 'entertainment-gaming-stores', PlayStation: 'entertainment-gaming-stores', Xbox: 'entertainment-gaming-stores', Steam: 'entertainment-gaming-stores',
    'App Store': 'entertainment-gaming-stores', 'Google Play': 'entertainment-gaming-stores', Shopify: 'entertainment-gaming-stores', Airbnb: 'entertainment-gaming-stores'
  },
  payments: {
    Visa: 'card-networks', Mastercard: 'card-networks', 'American Express': 'card-networks', Discover: 'card-networks',
    Maestro: 'card-networks', 'Diners Club': 'card-networks', JCB: 'card-networks', UnionPay: 'card-networks',
    'Apple Pay': 'digital-wallets', 'Google Pay': 'digital-wallets', PayPal: 'digital-wallets', 'Shop Pay': 'digital-wallets',
    'Amazon Pay': 'digital-wallets', 'Samsung Pay': 'digital-wallets', Alipay: 'digital-wallets', 'WeChat Pay': 'digital-wallets',
    Stripe: 'bnpl-transfers-banking', Klarna: 'bnpl-transfers-banking', Affirm: 'bnpl-transfers-banking', Afterpay: 'bnpl-transfers-banking',
    Wise: 'bnpl-transfers-banking', Revolut: 'bnpl-transfers-banking', Venmo: 'bnpl-transfers-banking', 'Cash App': 'bnpl-transfers-banking',
    SEPA: 'regional-crypto', iDEAL: 'regional-crypto', Giropay: 'regional-crypto', Bancontact: 'regional-crypto',
    Bitcoin: 'regional-crypto', Ethereum: 'regional-crypto', Tether: 'regional-crypto', 'USD Coin': 'regional-crypto'
  },
  cursors: {
    Default: 'pointers-selection', Pointer: 'pointers-selection', Text: 'pointers-selection', Caret: 'pointers-selection',
    Crosshair: 'pointers-selection', Cell: 'pointers-selection', 'Context Menu': 'pointers-selection', Help: 'pointers-selection',
    Grab: 'hands-canvas-tools', Grabbing: 'hands-canvas-tools', Move: 'hands-canvas-tools', 'Zoom In': 'hands-canvas-tools',
    'Zoom Out': 'hands-canvas-tools', Eyedropper: 'hands-canvas-tools', Pen: 'hands-canvas-tools', Comment: 'hands-canvas-tools',
    'Resize NS': 'resize-split-handles', 'Resize EW': 'resize-split-handles', 'Resize NESW': 'resize-split-handles', 'Resize NWSE': 'resize-split-handles',
    'Col Resize': 'resize-split-handles', 'Row Resize': 'resize-split-handles', 'Resize N': 'resize-split-handles', 'Resize S': 'resize-split-handles',
    'Resize E': 'resize-split-handles', 'Resize W': 'resize-split-handles',
    Loading: 'states-drag-modifiers', Progress: 'states-drag-modifiers', 'Not Allowed': 'states-drag-modifiers', Copy: 'states-drag-modifiers',
    Alias: 'states-drag-modifiers', 'No Drop': 'states-drag-modifiers'
  }
};

const FLAG_CATEGORY_BY_LABEL: Record<string, string> = {
  // Europe (45)
  Albania: 'europe', Andorra: 'europe', Austria: 'europe', Belarus: 'europe',
  Belgium: 'europe', 'Bosnia & Herzegovina': 'europe', Bulgaria: 'europe', Croatia: 'europe',
  Czechia: 'europe', Denmark: 'europe', Estonia: 'europe', Finland: 'europe',
  France: 'europe', Germany: 'europe', Greece: 'europe', Hungary: 'europe',
  Iceland: 'europe', Ireland: 'europe', Italy: 'europe', Kosovo: 'europe',
  Latvia: 'europe', Liechtenstein: 'europe', Lithuania: 'europe', Luxembourg: 'europe',
  Malta: 'europe', Moldova: 'europe', Monaco: 'europe', Montenegro: 'europe',
  Netherlands: 'europe', 'North Macedonia': 'europe', Norway: 'europe', Poland: 'europe',
  Portugal: 'europe', Romania: 'europe', Russia: 'europe', 'San Marino': 'europe',
  Serbia: 'europe', Slovakia: 'europe', Slovenia: 'europe', Spain: 'europe',
  Sweden: 'europe', Switzerland: 'europe', Ukraine: 'europe', 'United Kingdom': 'europe',
  'Vatican City': 'europe',
  // North & Central America (24)
  'Antigua & Barbuda': 'north-central-america', Bahamas: 'north-central-america', Barbados: 'north-central-america',
  Belize: 'north-central-america', Canada: 'north-central-america', 'Cayman Islands': 'north-central-america',
  'Costa Rica': 'north-central-america', Cuba: 'north-central-america', Dominica: 'north-central-america',
  'Dominican Republic': 'north-central-america', 'El Salvador': 'north-central-america', Grenada: 'north-central-america',
  Guatemala: 'north-central-america', Haiti: 'north-central-america', Honduras: 'north-central-america',
  Jamaica: 'north-central-america', Mexico: 'north-central-america', Nicaragua: 'north-central-america',
  Panama: 'north-central-america', 'Saint Kitts & Nevis': 'north-central-america', 'Saint Lucia': 'north-central-america',
  'Saint Vincent': 'north-central-america', 'Trinidad & Tobago': 'north-central-america', 'United States': 'north-central-america',
  // South America (12)
  Argentina: 'south-america', Bolivia: 'south-america', Brazil: 'south-america',
  Chile: 'south-america', Colombia: 'south-america', Ecuador: 'south-america',
  Guyana: 'south-america', Paraguay: 'south-america', Peru: 'south-america',
  Suriname: 'south-america', Uruguay: 'south-america', Venezuela: 'south-america',
  // Asia (32)
  Afghanistan: 'asia', Armenia: 'asia', Azerbaijan: 'asia', Bangladesh: 'asia',
  Bhutan: 'asia', Brunei: 'asia', Cambodia: 'asia', China: 'asia',
  Georgia: 'asia', India: 'asia', Indonesia: 'asia', Japan: 'asia',
  Kazakhstan: 'asia', Kyrgyzstan: 'asia', Laos: 'asia', Malaysia: 'asia',
  Maldives: 'asia', Mongolia: 'asia', Myanmar: 'asia', Nepal: 'asia',
  'North Korea': 'asia', Pakistan: 'asia', Philippines: 'asia', Singapore: 'asia',
  'South Korea': 'asia', 'Sri Lanka': 'asia', Tajikistan: 'asia', Thailand: 'asia',
  'Timor-Leste': 'asia', Turkmenistan: 'asia', Uzbekistan: 'asia', Vietnam: 'asia',
  // Middle East (16)
  Bahrain: 'middle-east', Cyprus: 'middle-east', Iran: 'middle-east', Iraq: 'middle-east',
  Israel: 'middle-east', Jordan: 'middle-east', Kuwait: 'middle-east', Lebanon: 'middle-east',
  Oman: 'middle-east', Palestine: 'middle-east', Qatar: 'middle-east', 'Saudi Arabia': 'middle-east',
  Syria: 'middle-east', Turkey: 'middle-east', UAE: 'middle-east', Yemen: 'middle-east',
  // Africa (54)
  Algeria: 'africa', Angola: 'africa', Benin: 'africa', Botswana: 'africa',
  'Burkina Faso': 'africa', Burundi: 'africa', 'Cabo Verde': 'africa', Cameroon: 'africa',
  'Central African Rep.': 'africa', Chad: 'africa', Comoros: 'africa', Congo: 'africa',
  'DR Congo': 'africa', Djibouti: 'africa', Egypt: 'africa', 'Equatorial Guinea': 'africa',
  Eritrea: 'africa', Eswatini: 'africa', Ethiopia: 'africa', Gabon: 'africa',
  Gambia: 'africa', Ghana: 'africa', Guinea: 'africa', 'Guinea-Bissau': 'africa',
  'Ivory Coast': 'africa', Kenya: 'africa', Lesotho: 'africa', Liberia: 'africa',
  Libya: 'africa', Madagascar: 'africa', Malawi: 'africa', Mali: 'africa',
  Mauritania: 'africa', Mauritius: 'africa', Morocco: 'africa', Mozambique: 'africa',
  Namibia: 'africa', Niger: 'africa', Nigeria: 'africa', Rwanda: 'africa',
  'Sao Tome & Principe': 'africa', Senegal: 'africa', Seychelles: 'africa', 'Sierra Leone': 'africa',
  Somalia: 'africa', 'South Africa': 'africa', 'South Sudan': 'africa', Sudan: 'africa',
  Tanzania: 'africa', Togo: 'africa', Tunisia: 'africa', Uganda: 'africa',
  Zambia: 'africa', Zimbabwe: 'africa',
  // Oceania (16)
  Australia: 'oceania', 'Cook Islands': 'oceania', Fiji: 'oceania', Kiribati: 'oceania',
  'Marshall Islands': 'oceania', Micronesia: 'oceania', Nauru: 'oceania', 'New Zealand': 'oceania',
  Niue: 'oceania', Palau: 'oceania', 'Papua New Guinea': 'oceania', Samoa: 'oceania',
  'Solomon Islands': 'oceania', Tonga: 'oceania', Tuvalu: 'oceania', Vanuatu: 'oceania',
  // Historical States (33)
  'Austrian Empire': 'historical-states', Baden: 'historical-states', Bavaria: 'historical-states',
  'Brunswick & Lüneburg': 'historical-states', 'Central American Fed.': 'historical-states',
  'Congo Free State': 'historical-states', Czechoslovakia: 'historical-states', 'Duchy of Parma': 'historical-states',
  'East Germany (GDR)': 'historical-states', 'Fed. Germany (1848)': 'historical-states',
  'Grand Duchy of Tuscany': 'historical-states', Hanover: 'historical-states',
  'Hanseatic Republics': 'historical-states', Hawaii: 'historical-states', Hesse: 'historical-states',
  'Kingdom of Yugoslavia': 'historical-states', 'Korea (Joseon)': 'historical-states',
  'Lew Chew (Ryukyu)': 'historical-states', 'Mecklenburg-Schwerin': 'historical-states',
  'Mecklenburg-Strelitz': 'historical-states', Nassau: 'historical-states',
  'North German Confed.': 'historical-states', 'North German Union': 'historical-states',
  Oldenburg: 'historical-states', 'Orange Free State': 'historical-states', 'Papal States': 'historical-states',
  'Piedmont-Sardinia': 'historical-states', 'Republic of Genoa': 'historical-states',
  'Schaumburg-Lippe': 'historical-states', Texas: 'historical-states', 'Two Sicilies': 'historical-states',
  USSR: 'historical-states', 'Württemberg': 'historical-states'
};

export function getOtherAssetCategory(
  tabId: OtherIconTabId,
  asset: OtherIconAsset
): OtherCategoryDef {
  const defs = OTHER_COLLECTION_CATEGORIES[tabId];
  const slug =
    tabId === 'flags'
      ? FLAG_CATEGORY_BY_LABEL[asset.label] ?? 'historical-states'
      : OTHER_CATEGORY_BY_LABEL[tabId][asset.label] ?? defs[0].slug;
  return defs.find((d) => d.slug === slug) ?? defs[0];
}

/* --------------------------------------------------------------------------
   Background Idle Prefetch & Pre-Scoped SVG Cache (Zero-Lag Tab Switching)
   -------------------------------------------------------------------------- */
const COLLECTION_CACHE = new Map<OtherIconTabId, OtherIconAsset[]>();
const COLLECTION_PROMISES = new Map<OtherIconTabId, Promise<OtherIconAsset[]>>();
const SCOPED_SVG_CACHE = new Map<string, string>();
let idlePrefetchScheduled = false;

export function getCachedCollection(tabId: OtherIconTabId): OtherIconAsset[] | null {
  return COLLECTION_CACHE.get(tabId) ?? null;
}

export function getScopedAssetSvg(
  tabId: OtherIconTabId,
  asset: OtherIconAsset,
  variant: string
): string {
  const key = `g_${tabId}_${asset.slug}_${variant}`;
  const hit = SCOPED_SVG_CACHE.get(key);
  if (hit !== undefined) return hit;
  const scoped = scopeSvgIds(getAssetVariantSvg(asset, variant), key);
  SCOPED_SVG_CACHE.set(key, scoped);
  return scoped;
}

export function preloadCollection(tabId: OtherIconTabId): Promise<OtherIconAsset[]> {
  const cached = COLLECTION_CACHE.get(tabId);
  if (cached) return Promise.resolve(cached);

  const pending = COLLECTION_PROMISES.get(tabId);
  if (pending) return pending;

  const cfg = OTHER_COLLECTION_CONFIGS[tabId];
  const promise = cfg
    .load()
    .then((data) => {
      COLLECTION_CACHE.set(tabId, data);
      // Warm default-variant scoped SVGs immediately during idle/preload
      for (const asset of data) {
        getScopedAssetSvg(tabId, asset, cfg.defaultVariant);
      }
      return data;
    })
    .finally(() => {
      COLLECTION_PROMISES.delete(tabId);
    });

  COLLECTION_PROMISES.set(tabId, promise);
  return promise;
}

function runIdle(fn: () => void, timeoutMs = 1500) {
  if (typeof window === 'undefined') return;
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof ric === 'function') {
    ric(fn, { timeout: timeoutMs });
  } else {
    window.setTimeout(fn, 180);
  }
}

const PREFETCH_ORDER: OtherIconTabId[] = [
  'file-types',
  'social-ai',
  'app-icons',
  'payments',
  'cursors',
  'flags'
];

export function scheduleIdlePrefetchAll(): void {
  if (idlePrefetchScheduled || typeof window === 'undefined') return;
  idlePrefetchScheduled = true;

  let idx = 0;
  const step = () => {
    if (idx >= PREFETCH_ORDER.length) return;
    const nextId = PREFETCH_ORDER[idx++];
    preloadCollection(nextId)
      .catch(() => {
        // non-blocking prefetch; tab click retries on demand
      })
      .finally(() => {
        runIdle(step, 1200);
      });
  };

  runIdle(step, 1500);
}
