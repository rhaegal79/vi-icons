import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FIGMA_URL,
  GITHUB_REPO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { SPRING_SNAPPY, TRANSITION_FAST } from '../lib/motion';
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
  GlassTabs
} from '@/components/liquid-glass';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import type { IconItem, IconSizeOption, IconStyleMode, StrokeWidthOption } from '../types/icon';

const HERO_MOSAIC_IDS = [
  'navigation/home',
  'navigation/search',
  'communication/bell',
  'interface/heart',
  'system/lock',
  'communication/mail',
  'media/camera',
  'system/fingerprint',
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
const STROKE_TAB_OPTIONS = [
  { value: '1', label: '1' },
  { value: '1.5', label: '1.5' },
  { value: '2', label: '2' }
] as const;
const SIZE_TAB_OPTIONS = [
  { value: '16', label: '16' },
  { value: '20', label: '20' },
  { value: '24', label: '24' },
  { value: '32', label: '32' }
] as const;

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
    downloadAllZip,
    showToast
  } = useIconExplorer();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (e.key === '/' && activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
        const anyOpenDialog = document.querySelector('[role="dialog"]');
        if (!anyOpenDialog) {
          e.preventDefault();
          searchWrapRef.current?.querySelector('input')?.focus();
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

  const featuredIcon = heroMosaicIcons[7] ?? allIcons[0];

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
      {/* 2-Column Hero with Live Liquid Glass Showcase over Monochrome Editorial Backdrop */}
      <section className="hero">
        <div>
          <span className="hero-badge">
            {allIcons.length} icons · {categories.length} categories
          </span>
          <h1 className="hero-title">Vi Icons</h1>
          <p className="hero-desc">
            {allIcons.length} icons in {categories.length} categories, drawn on a 24px grid with one consistent
            stroke. Copy or download any icon as SVG, or sync them straight into Figma.
          </p>
          <div className="hero-actions gap-2.5">
            <GlassButton
              size="lg"
              material="tinted"
              asChild
              className="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
              icon={
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14m-7-7 7 7-7 7" />
                </svg>
              }
              iconPosition="end"
            >
              <a href={FIGMA_URL} target="_blank" rel="noreferrer">
                Open Figma Library
              </a>
            </GlassButton>

            <GlassButton
              size="lg"
              material="tinted"
              asChild
              className="bg-white text-[#0A0A0A] dark:bg-[#161616] dark:text-[#F5F5F5]"
            >
              <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
                View on GitHub
              </a>
            </GlassButton>

            <GlassActionButton
              size="lg"
              material="tinted"
              className="bg-white text-[#0A0A0A] dark:bg-[#161616] dark:text-[#F5F5F5]"
              pendingLabel="Bundling"
              successLabel="Downloaded"
              resetAfter={2200}
              onAction={downloadAllZip}
            >
              Download all
            </GlassActionButton>
          </div>
          <p className="hero-license">Free for personal and commercial work under the MIT License.</p>
        </div>

        {/* Hero Right: Monochrome Engraving Backdrop + Live WebGL2 GlassCard */}
        <div className="hero-mosaic-wrap">
          <div className="hero-glass-stage">
            <svg
              className="hero-engraving-bg"
              viewBox="0 0 420 280"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="vi-glow" cx="50%" cy="50%" r="52%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                  <stop offset="60%" stopColor="currentColor" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="420" height="280" fill="url(#vi-glow)" />
              <g className="hero-engraving-rings" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1">
                <circle cx="210" cy="140" r="46" />
                <circle cx="210" cy="140" r="78" strokeDasharray="4 5" />
                <circle cx="210" cy="140" r="110" />
                <circle cx="210" cy="140" r="144" strokeDasharray="2 6" />
                <circle cx="210" cy="140" r="182" />
                <line x1="20" y1="140" x2="400" y2="140" strokeOpacity="0.12" />
                <line x1="210" y1="12" x2="210" y2="268" strokeOpacity="0.12" />
              </g>
            </svg>

            <div className="hero-mosaic" aria-hidden="true">
              {heroMosaicIcons.map((ic, idx) => (
                <button
                  key={ic.id}
                  type="button"
                  className={`mosaic-tile${idx === 7 ? ' opacity-0 pointer-events-none' : ''}`}
                  tabIndex={-1}
                  onClick={() => setActiveIcon(ic)}
                  title={ic.label}
                >
                  <MorphableIcon icon={ic} controls={controls} displaySize={22} />
                </button>
              ))}
            </div>

            {featuredIcon && (
              <GlassCard
                live
                blur={2.5}
                className="hero-live-glass-card rounded-[24px] p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                onClick={() => setActiveIcon(featuredIcon)}
                role="button"
                tabIndex={0}
                aria-label={`Inspect featured ${featuredIcon.label} icon`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIcon(featuredIcon);
                  }
                }}
              >
                <MorphableIcon icon={featuredIcon} controls={controls} displaySize={30} />
                <span className="text-[11px] font-semibold tracking-tight opacity-85">
                  {featuredIcon.label}
                </span>
              </GlassCard>
            )}
          </div>
        </div>
      </section>

      {/* Sticky 40px Floating Controls Toolbar + Category Pills */}
      <section className="toolbar-sticky" id="library" aria-label="Search and filter icons">
        <div className="toolbar-row">
          <div className="search-box" ref={searchWrapRef}>
            <GlassInput
              size="md"
              material="tinted"
              className="w-full bg-white text-[#0A0A0A] dark:bg-[#141414] dark:text-[#F5F5F5]"
              placeholder={`Search ${allIcons.length} icons…`}
              value={query}
              onValueChange={setQuery}
              clearable
              clearLabel="Clear search"
              aria-label="Search icons"
              start={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              }
            />
          </div>

          <div className="toolbar-controls">
            <span className="toolbar-count">{filteredIcons.length} icons</span>

            <div className="seg-group">
              <span>Style</span>
              <GlassTabs
                size="md"
                aria-label="Icon style"
                value={controls.styleMode}
                onValueChange={(val) => setControls({ styleMode: val })}
                options={STYLE_OPTIONS}
                highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
              />
            </div>

            <div className="seg-group">
              <span>Stroke</span>
              <GlassTabs
                size="md"
                aria-label="Stroke width"
                value={String(controls.strokeWidth)}
                onValueChange={(val) => setControls({ strokeWidth: Number(val) as StrokeWidthOption })}
                options={STROKE_TAB_OPTIONS}
                highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
              />
            </div>

            <div className="seg-group">
              <span>Size</span>
              <GlassTabs
                size="md"
                aria-label="Icon size"
                value={String(controls.size)}
                onValueChange={(val) => setControls({ size: Number(val) as IconSizeOption })}
                options={SIZE_TAB_OPTIONS}
                highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
              />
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

      {/* Lightweight Pure-CSS Icon Grid Grouped by Category (Zero per-card WebGL canvases) */}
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
            <div className="mt-4 flex justify-center">
              <GlassButton
                size="md"
                material="tinted"
                className="bg-white text-[#0A0A0A] dark:bg-[#161616] dark:text-[#F5F5F5]"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                }}
              >
                Reset search
              </GlassButton>
            </div>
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
