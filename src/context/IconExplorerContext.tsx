import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import JSZip from 'jszip';
import iconsData from '../data/icons.json';
import { getAssetVariantSvg, OTHER_COLLECTION_CONFIGS } from '../data/collections';
import { buildIconSvgMarkup } from '../components/MorphableIcon';
import type {
  CategoryInfo,
  IconControlsState,
  IconItem,
  IconTabId,
  OtherIconAsset,
  OtherIconTabId
} from '../types/icon';

export const FIGMA_URL =
  'https://www.figma.com/design/bvsUSCCHjHugSou93igOWZ/TC-%7C--Design-System?node-id=0-1&t=Nzk0ymgWe93XDgQY-1';
export const GITHUB_REPO_URL = 'https://github.com/rhaegal79/vi-icons';
export const PORTFOLIO_URL = 'https://itsarsham.com';
export const BOOK_URL = 'https://itsarsham.com/book';

export const CATEGORY_ORDER = [
  'navigation',
  'arrows',
  'system',
  'media',
  'interface',
  'communication',
  'alerts',
  'time',
  'users',
  'charts',
  'layout',
  'files',
  'business',
  'nature',
  'editor',
  'development',
  'security',
  'shapes',
  'travel',
  'education',
  'misc'
];

const ALL_ICONS: IconItem[] = iconsData as IconItem[];

export const DEFAULT_CONTROLS: IconControlsState = {
  styleMode: 'stroke',
  strokeWidth: 1.5,
  size: 24
};

function getResolvedScheme(): 'light' | 'dark' {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta?.content === 'dark') return 'dark';
  if (meta?.content === 'light') return 'light';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export interface ActiveOtherAssetState {
  tabId: OtherIconTabId;
  asset: OtherIconAsset;
  variant: string;
  list: OtherIconAsset[];
}

interface IconExplorerContextValue {
  allIcons: IconItem[];
  categories: CategoryInfo[];
  filteredIcons: IconItem[];
  groupedIcons: { slug: string; title: string; items: IconItem[] }[];
  activeTab: IconTabId;
  setActiveTab: (tab: IconTabId) => void;
  query: string;
  setQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  controls: IconControlsState;
  setControls: (patch: Partial<IconControlsState>) => void;
  activeIcon: IconItem | null;
  setActiveIcon: (icon: IconItem | null) => void;
  activeAsset: ActiveOtherAssetState | null;
  setActiveAsset: (state: ActiveOtherAssetState | null) => void;
  scheme: 'light' | 'dark';
  toggleTheme: () => void;
  downloadingAll: boolean;
  downloadAllZip: () => Promise<void>;
  downloadSingleSvg: (icon: IconItem) => void;
  downloadOtherSvg: (asset: OtherIconAsset, variant: string, tabId: OtherIconTabId) => void;
  downloadOtherSetZip: (tabId: OtherIconTabId, assets: OtherIconAsset[], variant: string) => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const IconExplorerContext = createContext<IconExplorerContextValue | null>(null);

export function IconExplorerProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<IconTabId>('ui');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [controls, setControlsState] = useState<IconControlsState>(DEFAULT_CONTROLS);
  const [activeIcon, setActiveIcon] = useState<IconItem | null>(null);
  const [activeAsset, setActiveAsset] = useState<ActiveOtherAssetState | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [scheme, setScheme] = useState<'light' | 'dark'>(() => getResolvedScheme());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', scheme);
  }, [scheme]);

  useEffect(() => {
    const sync = () => setScheme(getResolvedScheme());
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 1800);
  }, []);

  const toggleTheme = () => {
    const current = getResolvedScheme();
    const target: 'light' | 'dark' = current === 'dark' ? 'light' : 'dark';
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    try {
      localStorage.setItem('color-scheme', target);
    } catch {
      // ignore storage restrictions
    }
    if (meta) meta.content = target;
    setScheme(target);
  };

  const setControls = (patch: Partial<IconControlsState>) => {
    setControlsState((prev) => ({ ...prev, ...patch }));
  };

  const categories = useMemo<CategoryInfo[]>(() => {
    const counts = new Map<string, { title: string; count: number }>();
    for (const ic of ALL_ICONS) {
      const entry = counts.get(ic.category);
      if (entry) entry.count += 1;
      else counts.set(ic.category, { title: ic.categoryTitle, count: 1 });
    }
    return CATEGORY_ORDER.filter((slug) => counts.has(slug)).map((slug) => ({
      slug,
      ...counts.get(slug)!
    }));
  }, []);

  const filteredIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_ICONS;
    return ALL_ICONS.filter((ic) => {
      if (ic.name.toLowerCase().includes(q)) return true;
      if (ic.label.toLowerCase().includes(q)) return true;
      if (ic.categoryTitle.toLowerCase().includes(q)) return true;
      return ic.tags.some((t) => t.toLowerCase().includes(q));
    });
  }, [query]);

  const groupedIcons = useMemo(() => {
    const map = new Map<string, { title: string; items: IconItem[] }>();
    for (const ic of filteredIcons) {
      if (!map.has(ic.category)) map.set(ic.category, { title: ic.categoryTitle, items: [] });
      map.get(ic.category)!.items.push(ic);
    }
    return CATEGORY_ORDER.filter((slug) => map.has(slug)).map((slug) => ({
      slug,
      ...map.get(slug)!
    }));
  }, [filteredIcons]);

  const downloadSingleSvg = (icon: IconItem) => {
    const svg = buildIconSvgMarkup(icon, controls);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${icon.name}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${icon.name}.svg`);
  };

  const downloadOtherSvg = (asset: OtherIconAsset, variant: string, tabId: OtherIconTabId) => {
    const svg = getAssetVariantSvg(asset, variant);
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tabId}-${asset.slug}-${variant.toLowerCase()}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${asset.label} (${variant}).svg`);
  };

  const downloadOtherSetZip = async (
    tabId: OtherIconTabId,
    assets: OtherIconAsset[],
    variant: string
  ) => {
    const cfg = OTHER_COLLECTION_CONFIGS[tabId];
    const zip = new JSZip();
    for (const asset of assets) {
      const svg = getAssetVariantSvg(asset, variant);
      if (svg) zip.file(`${tabId}/${variant.toLowerCase()}/${asset.slug}.svg`, svg);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vi-${tabId}-${variant.toLowerCase()}-${assets.length}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${assets.length} ${cfg.shortLabel} (${variant})`);
  };

  const downloadAllZip = async () => {
    setDownloadingAll(true);
    try {
      const zip = new JSZip();
      for (const ic of ALL_ICONS) {
        zip.file(`${ic.category}/${ic.name}.svg`, buildIconSvgMarkup(ic, controls));
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vi-icons-${ALL_ICONS.length}-${controls.styleMode}-${controls.strokeWidth}px.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${ALL_ICONS.length} SVGs (.zip)`);
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <IconExplorerContext.Provider
      value={{
        allIcons: ALL_ICONS,
        categories,
        filteredIcons,
        groupedIcons,
        activeTab,
        setActiveTab,
        query,
        setQuery,
        selectedCategory,
        setSelectedCategory,
        controls,
        setControls,
        activeIcon,
        setActiveIcon,
        activeAsset,
        setActiveAsset,
        scheme,
        toggleTheme,
        downloadingAll,
        downloadAllZip,
        downloadSingleSvg,
        downloadOtherSvg,
        downloadOtherSetZip,
        toastMessage,
        showToast
      }}
    >
      {children}
    </IconExplorerContext.Provider>
  );
}

export function useIconExplorer() {
  const ctx = useContext(IconExplorerContext);
  if (!ctx) throw new Error('useIconExplorer must be used inside IconExplorerProvider');
  return ctx;
}
