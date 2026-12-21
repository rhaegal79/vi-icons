import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FIGMA_URL,
  GITHUB_REPO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { SPRING_SNAPPY, TRANSITION_FAST } from '../lib/motion';
import type { IconItem, IconSizeOption, IconStyleMode, StrokeWidthOption } from '../types/icon';

const HERO_MOSAIC_IDS = [
  'navigation/home',
  'navigation/search',
  'communication/bell',
  'interface/heart',
  'system/lock',
  'communication/mail',
  'media/camera',
  'system/settings',
  'interface/calendar',
  'system/user',
  'interface/bookmark',
  'communication/send',
  'nature/sun',
  'interface/sparkles',
  'development/code-square'
];

const STYLE_OPTIONS: { value: IconStyleMode; label: string }[] = [
  { value: 'stroke', label: 'Stroke' },
  { value: 'fill', label: 'Fill' }
];
const STROKE_OPTIONS: StrokeWidthOption[] = [1, 1.5, 2];
const SIZE_OPTIONS: IconSizeOption[] = [16, 20, 24, 32];

export function IconGrid() {
  const {
    allIcons,
    categories,
    filteredIcons,
    groupedIcons,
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

  useEffect(() => {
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
  }, []);

  const heroMosaicIcons = useMemo(() => {
    const byId = new Map(allIcons.map((i) => [i.id, i]));
    return HERO_MOSAIC_IDS.map((id) => byId.get(id)).filter((x): x is IconItem => Boolean(x));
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
      {/* 2-Column Hero Matching CORE Icons */}
      <section className="hero">
        <div>
          <span className="hero-badge">
            {allIcons.length} icons · {categories.length} categories
          </span>
          <h1 className="hero-title">Clear Icons</h1>
          <p className="hero-desc">
            {allIcons.length} icons in {categories.length} categories, drawn on a 24px grid with one consistent
            stroke. Copy or download any icon as SVG, or use them directly in Figma.
          </p>
          <div className="hero-actions">
            <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
              <span>Open Figma Library</span>
              <span className="btn-arrow-circle" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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
              <span>{downloadingAll ? 'Bundling…' : 'Download all'}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
            </button>
          </div>
          <p className="hero-license">Free for personal and commercial work under the MIT License.</p>
        </div>

        <div className="hero-mosaic-wrap" aria-hidden="true">
          <div className="hero-mosaic">
            {heroMosaicIcons.map((ic, idx) => (
              <button
                key={ic.id}
                type="button"
                className={`mosaic-tile${idx === 7 ? ' featured' : ''}`}
                tabIndex={-1}
                onClick={() => setActiveIcon(ic)}
                title={ic.label}
              >
                <MorphableIcon icon={ic} controls={controls} displaySize={22} />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Inline Toolbar Row + Category Pills */}
      <section className="toolbar-sticky" id="library" aria-label="Search and filter icons">
        <div className="toolbar-row">
          <div className="search-box">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              className="search-input"
              placeholder={`Search ${allIcons.length} icons`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search icons"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="toolbar-controls">
            <span className="toolbar-count">{filteredIcons.length} icons</span>

            <div className="seg-group">
              <span>Style</span>
              <div className="segmented" role="group" aria-label="Icon style">
                {STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`seg-btn${controls.styleMode === opt.value ? ' active' : ''}`}
                    onClick={() => setControls({ styleMode: opt.value })}
                  >
                    {controls.styleMode === opt.value && (
                      <motion.span layoutId="toolbar-style-pill" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                    )}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="seg-group">
              <span>Stroke</span>
              <div className="segmented" role="group" aria-label="Stroke width">
                {STROKE_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`seg-btn${controls.strokeWidth === w ? ' active' : ''}`}
                    onClick={() => setControls({ strokeWidth: w })}
                  >
                    {controls.strokeWidth === w && (
                      <motion.span layoutId="toolbar-stroke-pill" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                    )}
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="seg-group">
              <span>Size</span>
              <div className="segmented" role="group" aria-label="Icon size">
                {SIZE_OPTIONS.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`seg-btn${controls.size === sz ? ' active' : ''}`}
                    onClick={() => setControls({ size: sz })}
                  >
                    {controls.size === sz && (
                      <motion.span layoutId="toolbar-size-pill" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                    )}
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="category-pills" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            className={`cat-pill${selectedCategory === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedCategory('all')}
          >
            {selectedCategory === 'all' && (
              <motion.span layoutId="category-active-pill" className="cat-pill-bg" transition={SPRING_SNAPPY} />
            )}
            All
          </button>

          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.slug}
              className={`cat-pill${selectedCategory === cat.slug ? ' active' : ''}`}
              onClick={() => setSelectedCategory(cat.slug)}
            >
              {selectedCategory === cat.slug && (
                <motion.span layoutId="category-active-pill" className="cat-pill-bg" transition={SPRING_SNAPPY} />
              )}
              {cat.title}
            </button>
          ))}
        </div>
      </section>

      {/* Icon Grid Grouped by Category */}
      <AnimatePresence mode="popLayout">
        {groupedIcons.length === 0 ? (
          <motion.div
            key="empty"
            className="empty-state"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={TRANSITION_FAST}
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
              className="cat-section"
              key={group.slug}
              aria-labelledby={`cat-${group.slug}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={TRANSITION_FAST}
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
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.6, opacity: 0 }}
                            transition={SPRING_SNAPPY}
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
              </div>
            </motion.section>
          ))
        )}
      </AnimatePresence>
    </main>
  );
}
