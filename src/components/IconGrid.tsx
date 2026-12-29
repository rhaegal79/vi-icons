import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FIGMA_URL,
  GITHUB_REPO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import {
  getOtherAssetCategory,
  LIBRARY_TABS,
  OTHER_COLLECTION_CATEGORIES,
  OTHER_COLLECTION_CONFIGS,
  preloadCollection,
  scheduleIdlePrefetchAll,
  TOTAL_OTHER_VARIANTS
} from '../data/collections';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { DraggableSegmented } from './DraggableSegmented';
import { OtherIconsView, useOtherCollection } from './OtherIconsView';
import { VI_ENTER } from '../lib/motion';
import type {
  IconControlsState,
  IconItem,
  IconSizeOption,
  IconStyleMode,
  IconTabId,
  OtherIconTabId,
  StrokeWidthOption
} from '../types/icon';

const HERO_RIBBON_IDS = [
  'navigation/home',
  'navigation/search',
  'communication/mail',
  'interface/calendar',
  'system/settings',
  'security/fingerprint',
  'security/shield',
  'navigation/globe',
  'communication/send',
  'interface/heart',
  'development/code-square'
];

const STYLE_OPTIONS: { value: IconStyleMode; label: string }[] = [
  { value: 'stroke', label: 'Stroke' },
  { value: 'fill', label: 'Fill' }
];
const STROKE_OPTIONS: { value: StrokeWidthOption; label: string }[] = [
  { value: 1, label: '1' },
  { value: 1.5, label: '1.5' },
  { value: 2, label: '2' }
];
const SIZE_OPTIONS: { value: IconSizeOption; label: string }[] = [
  { value: 16, label: '16' },
  { value: 20, label: '20' },
  { value: 24, label: '24' },
  { value: 32, label: '32' }
];

const DEFAULT_OTHER_VARIANTS: Record<OtherIconTabId, string> = {
  'file-types': OTHER_COLLECTION_CONFIGS['file-types'].defaultVariant,
  'social-ai': OTHER_COLLECTION_CONFIGS['social-ai'].defaultVariant,
  'app-icons': OTHER_COLLECTION_CONFIGS['app-icons'].defaultVariant,
  payments: OTHER_COLLECTION_CONFIGS.payments.defaultVariant,
  flags: OTHER_COLLECTION_CONFIGS.flags.defaultVariant,
  cursors: OTHER_COLLECTION_CONFIGS.cursors.defaultVariant
};

interface UiIconsGridProps {
  groupedIcons: { slug: string; title: string; items: IconItem[] }[];
  controls: IconControlsState;
  copiedId: string | null;
  query: string;
  onSelectIcon: (ic: IconItem) => void;
  onQuickCopy: (e: React.MouseEvent, ic: IconItem) => void;
  onResetSearch: () => void;
}

const UiIconsGrid = memo(function UiIconsGrid({
  groupedIcons,
  controls,
  copiedId,
  query,
  onSelectIcon,
  onQuickCopy,
  onResetSearch
}: UiIconsGridProps) {
  if (groupedIcons.length === 0) {
    return (
      <div className="empty-state">
        <p>
          No icons matched <strong>“{query}”</strong>.
        </p>
        <button type="button" className="btn btn-secondary" onClick={onResetSearch}>
          Reset search
        </button>
      </div>
    );
  }

  return (
    <>
      {groupedIcons.map((group, groupIdx) => (
        <section
          id={`cat-section-${group.slug}`}
          className={`cat-section${groupIdx >= 2 ? ' cat-section--deferred' : ''}`}
          key={group.slug}
          aria-labelledby={`cat-${group.slug}`}
        >
          <div className="cat-section-head">
            <h2 className="cat-title" id={`cat-${group.slug}`}>
              {group.title}
            </h2>
            <span className="cat-count">{group.items.length}</span>
          </div>

          <div className="icon-grid">
            {group.items.map((ic) => {
              const isCopied = copiedId === ic.id;
              return (
                <div
                  key={ic.id}
                  role="button"
                  tabIndex={0}
                  className="icon-card"
                  onClick={() => onSelectIcon(ic)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectIcon(ic);
                    }
                  }}
                >
                  <button
                    type="button"
                    className={`card-copy-btn${isCopied ? ' copied' : ''}`}
                    onClick={(e) => onQuickCopy(e, ic)}
                    aria-label={`Copy ${ic.label} SVG`}
                    title="Copy SVG"
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {isCopied ? (
                        <path d="M20 6 9 17l-5-5" />
                      ) : (
                        <>
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </>
                      )}
                    </svg>
                  </button>

                  <div className="icon-stage-box">
                    <MorphableIcon icon={ic} controls={controls} />
                  </div>
                  <span className="icon-card-label">{ic.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
});

interface CachedOtherPanelProps {
  tabId: OtherIconTabId;
  active: boolean;
  variant: string;
  selectedCategory: string;
  query: string;
  onResetAll: () => void;
}

const CachedOtherPanel = memo(function CachedOtherPanel({
  tabId,
  active,
  variant,
  selectedCategory,
  query,
  onResetAll
}: CachedOtherPanelProps) {
  const { assets, loading, loadError } = useOtherCollection(tabId);

  const filtered = useMemo(() => {
    if (!assets) return [];
    const q = query.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((item) => {
      if (item.label.toLowerCase().includes(q)) return true;
      if (item.slug.toLowerCase().includes(q)) return true;
      if (getOtherAssetCategory(tabId, item).title.toLowerCase().includes(q)) return true;
      return item.tags.some((t) => t.toLowerCase().includes(q));
    });
  }, [assets, query, tabId]);

  return (
    <div
      className={`collection-panel${active ? ' is-active' : ' is-inactive'}`}
      aria-hidden={!active}
      {...(!active ? ({ inert: '' } as Record<string, string>) : {})}
    >
      <OtherIconsView
        tabId={tabId}
        variant={variant}
        selectedCategory={selectedCategory}
        filtered={filtered}
        loading={loading}
        loadError={loadError}
        localQuery={query}
        onResetAll={onResetAll}
      />
    </div>
  );
});

export function IconGrid() {
  const prefersReduced = useReducedMotion();
  const {
    allIcons,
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
    setActiveIcon,
    downloadingAll,
    downloadAllZip,
    downloadOtherSetZip,
    showToast
  } = useIconExplorer();

  // Keep every visited tab mounted & cached via content-visibility: hidden (instant switch-back)
  const [visitedTabs, setVisitedTabs] = useState<IconTabId[]>(() => ['ui']);
  const [otherVariants, setOtherVariants] = useState<Record<OtherIconTabId, string>>(
    DEFAULT_OTHER_VARIANTS
  );
  const [otherQueries, setOtherQueries] = useState<Record<OtherIconTabId, string>>({
    'file-types': '',
    'social-ai': '',
    'app-icons': '',
    payments: '',
    flags: '',
    cursors: ''
  });
  const [otherCategories, setOtherCategories] = useState<Record<OtherIconTabId, string>>({
    'file-types': 'all',
    'social-ai': 'all',
    'app-icons': 'all',
    payments: 'all',
    flags: 'all',
    cursors: 'all'
  });
  const [bundlingOther, setBundlingOther] = useState(false);

  // Schedule gentle background prefetch of all other collection chunks after initial paint
  useEffect(() => {
    scheduleIdlePrefetchAll();
  }, []);

  const otherTabId: OtherIconTabId | null = activeTab === 'ui' ? null : activeTab;
  const otherCfg = otherTabId ? OTHER_COLLECTION_CONFIGS[otherTabId] : null;
  const { assets: activeOtherAssets, loading: activeOtherLoading } =
    useOtherCollection(otherTabId);

  const effectiveOtherVariant = otherTabId
    ? otherVariants[otherTabId] ?? OTHER_COLLECTION_CONFIGS[otherTabId].defaultVariant
    : '';
  const activeOtherQuery = otherTabId ? otherQueries[otherTabId] : '';
  const activeOtherCategory = otherTabId ? otherCategories[otherTabId] : 'all';

  const activeOtherSearchFiltered = useMemo(() => {
    if (!otherTabId || !activeOtherAssets) return [];
    const q = activeOtherQuery.trim().toLowerCase();
    if (!q) return activeOtherAssets;
    return activeOtherAssets.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        getOtherAssetCategory(otherTabId, item).title.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [otherTabId, activeOtherAssets, activeOtherQuery]);

  const activeOtherAvailableSlugs = useMemo(() => {
    const set = new Set<string>();
    if (!otherTabId) return set;
    for (const item of activeOtherSearchFiltered) {
      set.add(getOtherAssetCategory(otherTabId, item).slug);
    }
    return set;
  }, [otherTabId, activeOtherSearchFiltered]);

  const activeOtherResultCount = useMemo(() => {
    if (!otherTabId) return 0;
    if (activeOtherCategory === 'all') return activeOtherSearchFiltered.length;
    return activeOtherSearchFiltered.filter(
      (item) => getOtherAssetCategory(otherTabId, item).slug === activeOtherCategory
    ).length;
  }, [otherTabId, activeOtherSearchFiltered, activeOtherCategory]);

  const otherRailRef = useRef<HTMLDivElement>(null);
  const otherTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Center active filter tab horizontally inside other collection's .cat-rail (never shifts vertical scroll)
  useEffect(() => {
    if (!otherTabId) return;
    const rail = otherRailRef.current;
    const btn = otherTabRefs.current[`${otherTabId}-${activeOtherCategory}`];
    if (!rail || !btn) return;
    const targetLeft = btn.offsetLeft - rail.clientWidth / 2 + btn.offsetWidth / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? 'auto' : 'smooth'
    });
  }, [otherTabId, activeOtherCategory, prefersReduced]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const otherSearchRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const dockWrapRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const collectionTrackRef = useRef<HTMLDivElement>(null);
  const collectionBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [collectionPill, setCollectionPill] = useState<{ x: number; width: number } | null>(null);
  const [tabDragging, setTabDragging] = useState(false);
  const [previewTab, setPreviewTab] = useState<IconTabId | null>(null);
  const tabDragMeta = useRef<{
    pointerId: number;
    startX: number;
    moved: boolean;
    pillW: number;
    rects: { id: IconTabId; left: number; width: number; center: number }[];
    minX: number;
    lastX: number;
  } | null>(null);
  const suppressTabClickRef = useRef(false);

  const programmaticScrollUntilRef = useRef<number>(0);
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;

  const availableSlugs = useMemo(
    () => new Set(groupedIcons.map((g) => g.slug)),
    [groupedIcons]
  );

  // Smoothly measure & glide the single persistent pill across all 7 collection tabs
  const syncCollectionPill = useCallback(() => {
    const btn = collectionBtnRefs.current[activeTab];
    if (!btn) return;
    setCollectionPill({ x: btn.offsetLeft, width: btn.offsetWidth });
  }, [activeTab]);

  useLayoutEffect(() => {
    if (!tabDragging) syncCollectionPill();
  }, [tabDragging, syncCollectionPill]);

  useEffect(() => {
    const track = collectionTrackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => {
      if (!tabDragging) syncCollectionPill();
    });
    ro.observe(track);
    const onResize = () => {
      if (!tabDragging) syncCollectionPill();
    };
    window.addEventListener('resize', onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [tabDragging, syncCollectionPill]);

  const onTabTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = collectionTrackRef.current;
    if (e.button !== 0 || !track) return;
    // Let native horizontal scroll work on narrow screens
    if (track.scrollWidth > track.clientWidth + 2) return;
    const tRect = track.getBoundingClientRect();
    const borderL = track.clientLeft || 0;
    const rects: { id: IconTabId; left: number; width: number; center: number }[] = [];
    for (const tab of LIBRARY_TABS) {
      const el = collectionBtnRefs.current[tab.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const left = r.left - tRect.left - borderL;
      rects.push({ id: tab.id, left, width: r.width, center: left + r.width / 2 });
    }
    if (!rects.length) return;
    const activeRect = rects.find((r) => r.id === activeTab) ?? rects[0];
    tabDragMeta.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
      pillW: activeRect.width,
      rects,
      minX: rects[0].left,
      lastX: activeRect.left
    };
  };

  const findNearestTab = (
    centerX: number,
    rects: { id: IconTabId; left: number; width: number; center: number }[]
  ) => {
    let best = rects[0];
    let bestDist = Infinity;
    for (const r of rects) {
      const d = Math.abs(r.center - centerX);
      if (d < bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  };

  const onTabTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = tabDragMeta.current;
    const track = collectionTrackRef.current;
    if (!meta || !track) return;

    if (!meta.moved && Math.abs(e.clientX - meta.startX) > 3) {
      meta.moved = true;
      setTabDragging(true);
      track.setPointerCapture(meta.pointerId);
    }
    if (!meta.moved) return;

    const tRect = track.getBoundingClientRect();
    const localX = e.clientX - tRect.left - (track.clientLeft || 0);
    const nearest = findNearestTab(localX, meta.rects);
    const w = nearest ? nearest.width : meta.pillW;
    const last = meta.rects[meta.rects.length - 1];
    const maxX = Math.max(meta.minX, last.left + last.width - w);
    const clampedX = Math.max(meta.minX, Math.min(maxX, localX - w / 2));

    meta.lastX = clampedX;
    meta.pillW = w;
    setCollectionPill({ x: clampedX, width: w });
    if (nearest) {
      setPreviewTab(nearest.id);
      if (nearest.id !== 'ui') preloadCollection(nearest.id).catch(() => {});
    }
  };

  const finishTabDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = tabDragMeta.current;
    const track = collectionTrackRef.current;
    if (!meta) return;

    if (meta.moved) {
      if (track && track.hasPointerCapture(meta.pointerId)) {
        track.releasePointerCapture(meta.pointerId);
      }
      const nearest = findNearestTab(meta.lastX + meta.pillW / 2, meta.rects);
      setTabDragging(false);
      setPreviewTab(null);
      tabDragMeta.current = null;
      suppressTabClickRef.current = true;
      window.setTimeout(() => {
        suppressTabClickRef.current = false;
      }, 60);

      if (nearest) {
        setCollectionPill({ x: nearest.left, width: nearest.width });
        handleCollectionTabClick(nearest.id);
      } else {
        syncCollectionPill();
      }
      e.preventDefault();
    } else {
      tabDragMeta.current = null;
    }
  };

  useEffect(() => {
    const track = collectionTrackRef.current;
    const btn = collectionBtnRefs.current[activeTab];
    if (!track || !btn) return;
    if (track.scrollWidth > track.clientWidth + 2) {
      const targetLeft = btn.offsetLeft - track.clientWidth / 2 + btn.offsetWidth / 2;
      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: prefersReduced ? 'auto' : 'smooth'
      });
    }
  }, [activeTab, prefersReduced]);

  const getStuckDockBottom = useCallback(() => {
    const dock = dockWrapRef.current;
    if (!dock) return 180;
    const stuckTop = parseFloat(window.getComputedStyle(dock).top) || 76;
    return stuckTop + dock.offsetHeight;
  }, []);

  useEffect(() => {
    if (activeTab !== 'ui') return;
    const rail = railRef.current;
    const activeCatTab = tabRefs.current[selectedCategory];
    if (!rail || !activeCatTab) return;
    const targetLeft =
      activeCatTab.offsetLeft - rail.clientWidth / 2 + activeCatTab.offsetWidth / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? 'auto' : 'smooth'
    });
  }, [selectedCategory, activeTab, prefersReduced]);

  useEffect(() => {
    if (activeTab !== 'ui' || groupedIcons.length === 0) return;

    let rafId = 0;
    const updateActiveFromScroll = () => {
      rafId = 0;
      if (performance.now() < programmaticScrollUntilRef.current) return;

      const stuckBottom = getStuckDockBottom();
      const triggerY = stuckBottom + 32;

      const firstEl = document.getElementById(`cat-section-${groupedIcons[0].slug}`);
      if (!firstEl) return;

      const firstRect = firstEl.getBoundingClientRect();
      let nextCat = 'all';

      if (window.scrollY >= 40 && firstRect.top <= triggerY) {
        const atPageBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 10;

        if (atPageBottom) {
          nextCat = groupedIcons[groupedIcons.length - 1].slug;
        } else {
          nextCat = groupedIcons[0].slug;
          for (const group of groupedIcons) {
            const el = document.getElementById(`cat-section-${group.slug}`);
            if (!el) continue;
            if (el.getBoundingClientRect().top <= triggerY) {
              nextCat = group.slug;
            } else {
              break;
            }
          }
        }
      }

      if (nextCat !== selectedCategoryRef.current) {
        setSelectedCategory(nextCat);
      }
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateActiveFromScroll);
      }
    };

    const unlockProgrammatic = () => {
      programmaticScrollUntilRef.current = 0;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('wheel', unlockProgrammatic, { passive: true });
    window.addEventListener('touchmove', unlockProgrammatic, { passive: true });
    window.addEventListener('scrollend', unlockProgrammatic, { passive: true });

    updateActiveFromScroll();

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', unlockProgrammatic);
      window.removeEventListener('touchmove', unlockProgrammatic);
      window.removeEventListener('scrollend', unlockProgrammatic);
    };
  }, [activeTab, groupedIcons, getStuckDockBottom, setSelectedCategory]);

  const handleCategoryTabClick = (slug: string) => {
    setSelectedCategory(slug);
    programmaticScrollUntilRef.current = performance.now() + 700;

    if (slug === 'all') {
      const sentinel = sentinelRef.current;
      if (sentinel) {
        const sentinelDocTop = sentinel.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: Math.max(0, sentinelDocTop - 92),
          behavior: prefersReduced ? 'auto' : 'smooth'
        });
      } else {
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
      return;
    }

    const sectionEl = document.getElementById(`cat-section-${slug}`);
    if (!sectionEl) return;
    const stuckBottom = getStuckDockBottom();
    const sectionDocTop = sectionEl.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, sectionDocTop - stuckBottom - 16),
      behavior: prefersReduced ? 'auto' : 'smooth'
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetInput = activeTab === 'ui' ? searchRef.current : otherSearchRef.current;
      if (e.key === '/' && document.activeElement !== targetInput) {
        const anyOpenDialog = document.querySelector('dialog[open]');
        if (!anyOpenDialog) {
          e.preventDefault();
          targetInput?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab]);

  const heroRibbonIcons = useMemo(() => {
    const byId = new Map(allIcons.map((i) => [i.id, i]));
    return HERO_RIBBON_IDS.map((id) => byId.get(id)).filter((x): x is IconItem => Boolean(x));
  }, [allIcons]);

  const handleQuickCopy = useCallback(
    async (e: React.MouseEvent, ic: IconItem) => {
      e.stopPropagation();
      const svg = buildIconSvgMarkup(ic, controls);
      await navigator.clipboard.writeText(svg);
      setCopiedId(ic.id);
      showToast(`Copied ${ic.label} SVG`);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === ic.id ? null : curr));
      }, 1400);
    },
    [controls, showToast]
  );

  const handleResetUiSearch = useCallback(() => {
    setQuery('');
    setSelectedCategory('all');
  }, [setQuery, setSelectedCategory]);

  const handleDownloadOtherSet = async () => {
    if (!otherTabId || !activeOtherAssets || activeOtherAssets.length === 0) return;
    setBundlingOther(true);
    try {
      await downloadOtherSetZip(otherTabId, activeOtherAssets, effectiveOtherVariant);
    } finally {
      setBundlingOther(false);
    }
  };

  const handleCollectionTabClick = (nextTab: IconTabId) => {
    if (nextTab === activeTab) return;
    // Update tab immediately so pill glides on frame 0; mount new panel without blocking
    setActiveTab(nextTab);
    if (nextTab !== 'ui') {
      preloadCollection(nextTab).catch(() => {
        // handled inside panel
      });
    }
    startTransition(() => {
      setVisitedTabs((prev) => (prev.includes(nextTab) ? prev : [...prev, nextTab]));
    });
  };

  const setActiveOtherQuery = (val: string) => {
    if (!otherTabId) return;
    setOtherQueries((prev) => ({ ...prev, [otherTabId]: val }));
  };

  const setActiveOtherVariant = (val: string) => {
    if (!otherTabId) return;
    setOtherVariants((prev) => ({ ...prev, [otherTabId]: val }));
  };

  const otherVisitedIds = visitedTabs.filter((id): id is OtherIconTabId => id !== 'ui');

  return (
    <main className="page-shell">
      {/* Centered Editorial Architectural Hero */}
      <section className="hero-centered">
        <span className="hero-anchor-line" aria-hidden="true" />

        <h1 className="hero-centered-title">
          <strong>Vi Icons</strong> precision{' '}
          <strong>live-stroke</strong> iconography crafted for modern interfaces.
        </h1>

        <p className="hero-centered-desc">
          {allIcons.length.toLocaleString()} UI icons across {categories.length} categories plus{' '}
          {TOTAL_OTHER_VARIANTS.toLocaleString()} file type, social, AI, app, payment, flag &amp;
          cursor assets. Copy, download, or sync straight into Figma.
        </p>

        <div className="hero-centered-actions">
          <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="btn btn-primary btn-with-arrow">
            <span className="btn-arrow-fill" aria-hidden="true" />
            <span className="btn-arrow-label">Open Figma Library</span>
            <span className="btn-arrow-circle" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14m-7-7 7 7-7 7" />
              </svg>
            </span>
          </a>

          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="btn btn-secondary">
            View on GitHub
          </a>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={downloadAllZip}
            disabled={downloadingAll}
          >
            <span>{downloadingAll ? 'Bundling…' : 'Download all UI'}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
          </button>
        </div>

        {/* Interactive Slow-Scrolling Specimen Carousel */}
        <div className="hero-ribbon-shell" aria-label="Featured icons carousel">
          <div className="hero-ribbon-track">
            {[0, 1].map((dup) => (
              <div className="hero-ribbon-group" key={dup} aria-hidden={dup === 1}>
                {heroRibbonIcons.map((ic) => (
                  <button
                    key={`${dup}-${ic.id}`}
                    type="button"
                    tabIndex={dup === 1 ? -1 : 0}
                    className="ribbon-tile"
                    onClick={() => setActiveIcon(ic)}
                    title={`Inspect ${ic.label}`}
                  >
                    <MorphableIcon icon={ic} controls={controls} displaySize={22} />
                    <span className="ribbon-tile-name">{ic.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Architectural Spec Telemetry Rail */}
        <div className="hero-spec-rail" aria-hidden="true">
          <span>{allIcons.length.toLocaleString()} UI Icons</span>
          <span>{TOTAL_OTHER_VARIANTS.toLocaleString()} Brand, Flag, File &amp; Cursor Assets</span>
          <span>{categories.length} Categories</span>
          <span>24×24 ViewBox</span>
          <span>MIT License</span>
        </div>
      </section>

      <div ref={sentinelRef} aria-hidden="true" />

      {/* SINGLE Persistent Unified Spotlight Command Dock */}
      <section ref={dockWrapRef} id="library" className="command-dock-wrap" aria-label="Search and filter icons">
        <div className="command-dock">
          {/* Row 0: Persistent Full-Width Draggable Collection Switcher Pill */}
          <div className="command-tabs-row">
            <div
              ref={collectionTrackRef}
              className={`library-tabs${tabDragging ? ' is-dragging' : ''}`}
              role="tablist"
              aria-label="Icon collections"
              onPointerDown={onTabTrackPointerDown}
              onPointerMove={onTabTrackPointerMove}
              onPointerUp={finishTabDrag}
              onPointerCancel={finishTabDrag}
            >
              {collectionPill && (
                <motion.span
                  aria-hidden="true"
                  className="library-tab-pill"
                  initial={false}
                  animate={{
                    x: collectionPill.x,
                    width: collectionPill.width,
                    scale: tabDragging ? 1.03 : 1
                  }}
                  transition={tabDragging || prefersReduced ? { duration: 0 } : VI_ENTER}
                />
              )}
              {LIBRARY_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const isHighlighted = tabDragging && previewTab ? previewTab === tab.id : isActive;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      collectionBtnRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`library-tab${isHighlighted ? ' active' : ''}`}
                    onPointerEnter={() => {
                      if (tab.id !== 'ui') preloadCollection(tab.id).catch(() => {});
                    }}
                    onFocus={() => {
                      if (tab.id !== 'ui') preloadCollection(tab.id).catch(() => {});
                    }}
                    onClick={() => {
                      if (suppressTabClickRef.current) return;
                      handleCollectionTabClick(tab.id);
                    }}
                  >
                    <span className="library-tab-label">{tab.label}</span>
                    <span className="library-tab-count">{tab.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 1 + Row 2: Instant swap with lightweight GPU fade */}
          {activeTab === 'ui' ? (
            <div key="dock-ui" className="command-dock-panel">
              <div className="command-top">
                <div className="command-search">
                  <svg className="command-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  <input
                    ref={searchRef}
                    type="search"
                    className="command-input"
                    placeholder={`Search ${allIcons.length} icons by name or synonym...`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search icons"
                  />
                  {query ? (
                    <button
                      type="button"
                      className="command-clear"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                    >
                      Clear
                    </button>
                  ) : (
                    <span className="command-shortcut" aria-hidden="true">/</span>
                  )}
                </div>

                <div className="command-divider" aria-hidden="true" />

                <div className="command-morphs">
                  <DraggableSegmented
                    ariaLabel="Icon style"
                    options={STYLE_OPTIONS}
                    value={controls.styleMode}
                    onChange={(val) => setControls({ styleMode: val })}
                  />
                  <DraggableSegmented
                    ariaLabel="Stroke width"
                    options={STROKE_OPTIONS}
                    value={controls.strokeWidth}
                    onChange={(val) => setControls({ strokeWidth: val })}
                  />
                  <DraggableSegmented
                    ariaLabel="Icon size"
                    options={SIZE_OPTIONS}
                    value={controls.size}
                    onChange={(val) => setControls({ size: val })}
                  />
                </div>
              </div>

              <div className="command-bottom">
                <div className="cat-rail-mask">
                  <div ref={railRef} className="cat-rail" role="tablist" aria-label="Browse by category">
                    <button
                      ref={(el) => {
                        tabRefs.current.all = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={selectedCategory === 'all'}
                      className={`cat-tab${selectedCategory === 'all' ? ' active' : ''}`}
                      onClick={() => handleCategoryTabClick('all')}
                    >
                      {selectedCategory === 'all' && (
                        <motion.span layoutId="category-active-tab" className="cat-tab-indicator" transition={VI_ENTER} />
                      )}
                      <span>All</span>
                    </button>

                    {categories.map((cat) => {
                      const hasItems = availableSlugs.has(cat.slug);
                      return (
                        <button
                          key={cat.slug}
                          ref={(el) => {
                            tabRefs.current[cat.slug] = el;
                          }}
                          type="button"
                          role="tab"
                          disabled={!hasItems}
                          aria-selected={selectedCategory === cat.slug}
                          className={`cat-tab${selectedCategory === cat.slug ? ' active' : ''}`}
                          onClick={() => handleCategoryTabClick(cat.slug)}
                        >
                          {selectedCategory === cat.slug && (
                            <motion.span layoutId="category-active-tab" className="cat-tab-indicator" transition={VI_ENTER} />
                          )}
                          <span>{cat.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <span className="command-count">{filteredIcons.length} results</span>
              </div>
            </div>
          ) : otherCfg ? (
            <div key={`dock-${otherCfg.id}`} className="command-dock-panel">
              <div className="command-top">
                <div className="command-search">
                  <svg className="command-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  <input
                    ref={otherSearchRef}
                    type="search"
                    className="command-input"
                    placeholder={`Search ${otherCfg.count} ${otherCfg.label.toLowerCase()}...`}
                    value={activeOtherQuery}
                    onChange={(e) => setActiveOtherQuery(e.target.value)}
                    aria-label={`Search ${otherCfg.label}`}
                  />
                  {activeOtherQuery ? (
                    <button
                      type="button"
                      className="command-clear"
                      onClick={() => setActiveOtherQuery('')}
                      aria-label="Clear search"
                    >
                      Clear
                    </button>
                  ) : (
                    <span className="command-shortcut" aria-hidden="true">/</span>
                  )}
                </div>

                <div className="command-divider" aria-hidden="true" />

                <div className="command-morphs">
                  <DraggableSegmented
                    ariaLabel={`${otherCfg.label} ${otherCfg.variantLabel.toLowerCase()}`}
                    options={otherCfg.variants.map((v) => ({ value: v, label: v }))}
                    value={effectiveOtherVariant}
                    onChange={setActiveOtherVariant}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary studio-btn-sm other-zip-btn"
                    onClick={handleDownloadOtherSet}
                    disabled={bundlingOther || activeOtherLoading || !activeOtherAssets}
                  >
                    <span>{bundlingOther ? 'Bundling…' : `Download ${effectiveOtherVariant} .zip`}</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="command-bottom">
                <div className="cat-rail-mask">
                  <div
                    ref={otherRailRef}
                    className="cat-rail"
                    role="tablist"
                    aria-label={`Filter ${otherCfg.label} by category`}
                  >
                    <button
                      ref={(el) => {
                        otherTabRefs.current[`${otherCfg.id}-all`] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={activeOtherCategory === 'all'}
                      className={`cat-tab${activeOtherCategory === 'all' ? ' active' : ''}`}
                      onClick={() =>
                        setOtherCategories((prev) => ({ ...prev, [otherCfg.id]: 'all' }))
                      }
                    >
                      {activeOtherCategory === 'all' && (
                        <motion.span
                          layoutId={`other-cat-${otherCfg.id}`}
                          className="cat-tab-indicator"
                          transition={VI_ENTER}
                        />
                      )}
                      <span>All</span>
                    </button>

                    {OTHER_COLLECTION_CATEGORIES[otherCfg.id].map((cat) => {
                      const hasItems =
                        activeOtherLoading || activeOtherAvailableSlugs.has(cat.slug);
                      const isActive = activeOtherCategory === cat.slug;
                      return (
                        <button
                          key={cat.slug}
                          ref={(el) => {
                            otherTabRefs.current[`${otherCfg.id}-${cat.slug}`] = el;
                          }}
                          type="button"
                          role="tab"
                          disabled={!hasItems}
                          aria-selected={isActive}
                          className={`cat-tab${isActive ? ' active' : ''}`}
                          onClick={() =>
                            setOtherCategories((prev) => ({ ...prev, [otherCfg.id]: cat.slug }))
                          }
                        >
                          {isActive && (
                            <motion.span
                              layoutId={`other-cat-${otherCfg.id}`}
                              className="cat-tab-indicator"
                              transition={VI_ENTER}
                            />
                          )}
                          <span>{cat.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <span className="command-count">
                  {activeOtherLoading ? 'Loading…' : `${activeOtherResultCount} results`}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Cached Tab Panels (content-visibility: hidden preserves rendered DOM for instant return) */}
      <div className="collection-panels">
        <div
          className={`collection-panel${activeTab === 'ui' ? ' is-active' : ' is-inactive'}`}
          aria-hidden={activeTab !== 'ui'}
          {...(activeTab !== 'ui' ? ({ inert: '' } as Record<string, string>) : {})}
        >
          <UiIconsGrid
            groupedIcons={groupedIcons}
            controls={controls}
            copiedId={copiedId}
            query={query}
            onSelectIcon={setActiveIcon}
            onQuickCopy={handleQuickCopy}
            onResetSearch={handleResetUiSearch}
          />
        </div>

        {otherVisitedIds.map((id) => (
          <CachedOtherPanel
            key={id}
            tabId={id}
            active={activeTab === id}
            variant={otherVariants[id]}
            selectedCategory={otherCategories[id]}
            query={otherQueries[id]}
            onResetAll={() => {
              setOtherQueries((prev) => ({ ...prev, [id]: '' }));
              setOtherCategories((prev) => ({ ...prev, [id]: 'all' }));
            }}
          />
        ))}
      </div>
    </main>
  );
}
