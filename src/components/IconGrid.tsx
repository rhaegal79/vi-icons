import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FIGMA_URL,
  GITHUB_REPO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { LIBRARY_TABS, TOTAL_OTHER_VARIANTS } from '../data/collections';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { DraggableSegmented } from './DraggableSegmented';
import { OtherIconsView } from './OtherIconsView';
import {
  VI_DURATION_ENTER,
  VI_DURATION_EXIT,
  VI_EASE,
  VI_ENTER,
  createViLayerVariants
} from '../lib/motion';
import type { IconItem, IconSizeOption, IconStyleMode, StrokeWidthOption } from '../types/icon';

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

const GRID_CONTAINER_VARIANTS = createViLayerVariants('container', { y: 8 });
const GRID_CONTENT_VARIANTS = createViLayerVariants('content', { y: 6 });

export function IconGrid() {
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
    showToast
  } = useIconExplorer();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const dockWrapRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const programmaticScrollUntilRef = useRef<number>(0);
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;

  const availableSlugs = useMemo(
    () => new Set(groupedIcons.map((g) => g.slug)),
    [groupedIcons]
  );

  const getStuckDockBottom = useCallback(() => {
    const dock = dockWrapRef.current;
    if (!dock) return 180;
    const stuckTop = parseFloat(window.getComputedStyle(dock).top) || 76;
    return stuckTop + dock.offsetHeight;
  }, []);

  // Keep active category tab centered horizontally inside .cat-rail without affecting vertical window scroll
  useEffect(() => {
    if (activeTab !== 'ui') return;
    const rail = railRef.current;
    const activeCatTab = tabRefs.current[selectedCategory];
    if (!rail || !activeCatTab) return;
    const targetLeft =
      activeCatTab.offsetLeft - rail.clientWidth / 2 + activeCatTab.offsetWidth / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth'
    });
  }, [selectedCategory, activeTab]);

  // Scroll-spy: update active category tab continuously as user scrolls through category sections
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
          behavior: 'smooth'
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const sectionEl = document.getElementById(`cat-section-${slug}`);
    if (!sectionEl) return;
    const stuckBottom = getStuckDockBottom();
    const sectionDocTop = sectionEl.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, sectionDocTop - stuckBottom - 16),
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    if (activeTab !== 'ui') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchRef.current) {
        const anyOpenDialog = document.querySelector('dialog[open]');
        if (!anyOpenDialog) {
          e.preventDefault();
          searchRef.current?.focus();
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

  const handleQuickCopy = async (e: React.MouseEvent, ic: IconItem) => {
    e.stopPropagation();
    const svg = buildIconSvgMarkup(ic, controls);
    await navigator.clipboard.writeText(svg);
    setCopiedId(ic.id);
    showToast(`Copied ${ic.label} SVG`);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === ic.id ? null : curr));
    }, 1400);
  };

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

        {/* Interactive Slow-Scrolling Specimen Carousel (pauses on hover) */}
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

      {/* Library Collection Switcher Tabs */}
      <div ref={sentinelRef} id="library" className="library-tabs-wrap">
        <div className="library-tabs" role="tablist" aria-label="Icon collections">
          {LIBRARY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`library-tab${isActive ? ' active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {isActive && (
                  <motion.span
                    layoutId="library-active-tab"
                    className="library-tab-pill"
                    transition={VI_ENTER}
                  />
                )}
                <span className="library-tab-label">{tab.label}</span>
                <span className="library-tab-count">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'ui' ? (
        <>
          {/* Unified Spotlight Command Dock */}
          <section ref={dockWrapRef} className="command-dock-wrap" aria-label="Search and filter icons">
            <div className="command-dock">
              {/* Row 1: Command Search + Inline Morph Controls */}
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

              {/* Row 2: Single-Line Horizontal Category Rail + Live Count */}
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
          </section>

          {/* Icon Grid Grouped by Category */}
          <AnimatePresence mode="popLayout">
            {groupedIcons.length === 0 ? (
              <motion.div
                key="empty"
                className="empty-state"
                variants={GRID_CONTAINER_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <p>
                  No icons matched <strong>“{query}”</strong>.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                  }}
                >
                  Reset search
                </button>
              </motion.div>
            ) : (
              groupedIcons.map((group) => (
                <motion.section
                  layout="position"
                  id={`cat-section-${group.slug}`}
                  className="cat-section"
                  key={group.slug}
                  aria-labelledby={`cat-${group.slug}`}
                  variants={GRID_CONTAINER_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  transition={VI_ENTER}
                >
                  <div className="cat-section-head">
                    <h2 className="cat-title" id={`cat-${group.slug}`}>
                      {group.title}
                    </h2>
                    <span className="cat-count">{group.items.length}</span>
                  </div>

                  <motion.div
                    className="icon-grid"
                    variants={GRID_CONTENT_VARIANTS}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    {group.items.map((ic) => {
                      const isCopied = copiedId === ic.id;
                      return (
                        <div
                          key={ic.id}
                          role="button"
                          tabIndex={0}
                          className="icon-card"
                          onClick={() => setActiveIcon(ic)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActiveIcon(ic);
                            }
                          }}
                        >
                          <button
                            type="button"
                            className={`card-copy-btn${isCopied ? ' copied' : ''}`}
                            onClick={(e) => handleQuickCopy(e, ic)}
                            aria-label={`Copy ${ic.label} SVG`}
                            title="Copy SVG"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.svg
                                key={isCopied ? 'check' : 'copy'}
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ scale: 0.6, opacity: 0 }}
                                animate={{
                                  scale: 1,
                                  opacity: 1,
                                  transition: { duration: VI_DURATION_ENTER, ease: VI_EASE }
                                }}
                                exit={{
                                  scale: 0.6,
                                  opacity: 0,
                                  transition: { duration: VI_DURATION_EXIT, ease: VI_EASE }
                                }}
                              >
                                {isCopied ? (
                                  <path d="M20 6 9 17l-5-5" />
                                ) : (
                                  <>
                                    <rect x="9" y="9" width="13" height="13" rx="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                  </>
                                )}
                              </motion.svg>
                            </AnimatePresence>
                          </button>

                          <div className="icon-stage-box">
                            <MorphableIcon icon={ic} controls={controls} />
                          </div>
                          <span className="icon-card-label">{ic.label}</span>
                        </div>
                      );
                    })}
                  </motion.div>
                </motion.section>
              ))
            )}
          </AnimatePresence>
        </>
      ) : (
        <OtherIconsView tabId={activeTab} />
      )}
    </main>
  );
}
