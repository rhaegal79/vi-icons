import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIconExplorer } from '../context/IconExplorerContext';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { SPRING_SNAPPY, TRANSITION_FAST } from '../lib/motion';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle
} from '@/components/liquid-glass/glass-dialog';
import type { IconStyleMode, StrokeWidthOption } from '../types/icon';

const PREVIEW_OPTIONS = [
  { value: 'grid', label: 'Grid' },
  { value: 'ui', label: 'In UI' }
] as const;

const STYLE_OPTIONS: { value: IconStyleMode; label: string }[] = [
  { value: 'stroke', label: 'Stroke' },
  { value: 'fill', label: 'Fill' }
];

const STROKE_OPTIONS = [
  { value: '1', label: '1' },
  { value: '1.5', label: '1.5' },
  { value: '2', label: '2' }
] as const;

export function IconPreviewModal() {
  const {
    activeIcon,
    setActiveIcon,
    controls,
    setControls,
    setQuery,
    setSelectedCategory,
    downloadSingleSvg,
    showToast
  } = useIconExplorer();

  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState<'grid' | 'ui'>('grid');

  const close = () => {
    setActiveIcon(null);
    setCopied(false);
    setPreviewMode('grid');
  };

  const handleCopySvg = async () => {
    if (!activeIcon) return;
    const svg = buildIconSvgMarkup(activeIcon, controls);
    await navigator.clipboard.writeText(svg);
    setCopied(true);
    showToast(`Copied ${activeIcon.label} SVG`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <GlassDialog
      open={Boolean(activeIcon)}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <GlassDialogContent
        dim={0.48}
        className="w-[min(760px,calc(100vw-32px))] max-w-none"
      >
        {activeIcon && (
          <div className="modal-inner modal-inner-glass">
            <GlassButton
              size="sm"
              material="tinted"
              className="modal-close-glass w-8 !px-0 bg-white/80 text-[#0A0A0A] dark:bg-[#1B1B1B] dark:text-[#F5F5F5]"
              onClick={close}
              aria-label="Close modal"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </GlassButton>

            <div className="modal-left-col">
              <div className="modal-preview-box">
                <div className="modal-preview-tabs">
                  <GlassTabs
                    size="sm"
                    aria-label="Preview mode"
                    value={previewMode}
                    onValueChange={(val) => setPreviewMode(val)}
                    options={PREVIEW_OPTIONS}
                    highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
                  />
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  {previewMode === 'grid' ? (
                    <motion.div
                      key="grid"
                      className="modal-pixel-grid"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={TRANSITION_FAST}
                    >
                      <MorphableIcon icon={activeIcon} controls={controls} displaySize={112} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="ui"
                      className="modal-in-ui"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={TRANSITION_FAST}
                      aria-label="Real-world UI context preview"
                    >
                      <div className="in-ui-btn-row">
                        <span className="in-ui-btn in-ui-btn-primary">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={15} />
                          <span>Continue</span>
                        </span>
                        <span className="in-ui-btn in-ui-btn-secondary">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={15} />
                          <span>Action</span>
                        </span>
                      </div>

                      <div className="in-ui-nav-item">
                        <span className="in-ui-nav-left">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={16} />
                          <span>{activeIcon.label}</span>
                        </span>
                        <span className="in-ui-kbd">⌘K</span>
                      </div>

                      <div className="in-ui-badge-row">
                        <span className="in-ui-badge">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={13} />
                          <span>{activeIcon.categoryTitle}</span>
                        </span>
                        <span className="in-ui-badge in-ui-badge-muted">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={13} />
                          <span>{controls.styleMode === 'fill' ? 'Fill' : `${controls.strokeWidth}px`}</span>
                        </span>
                      </div>

                      <div className="in-ui-input">
                        <MorphableIcon icon={activeIcon} controls={controls} displaySize={15} />
                        <span>Search {activeIcon.category}…</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="modal-meta">
              <span className="modal-cat-pill">{activeIcon.categoryTitle}</span>
              <GlassDialogTitle className="modal-title !text-[32px] !leading-[1.08] !tracking-[-0.03em] !font-bold">
                {activeIcon.label}
              </GlassDialogTitle>
              <p className="modal-desc">
                icon/{controls.styleMode === 'fill' ? 'filled' : 'outline'}/{activeIcon.id}
              </p>

              <div>
                <div className="modal-field-label">Use it for</div>
                <p className="modal-usage-text">{activeIcon.usage}</p>
              </div>

              <div>
                <div className="modal-field-label">Tags</div>
                <div className="tag-list">
                  {activeIcon.tags.slice(0, 8).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="tag-chip"
                      onClick={() => {
                        setQuery(tag);
                        setSelectedCategory('all');
                        close();
                      }}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="modal-controls-row">
                <div className="seg-group">
                  <span>Style</span>
                  <GlassTabs
                    size="sm"
                    aria-label="Modal icon style"
                    value={controls.styleMode}
                    onValueChange={(val) => setControls({ styleMode: val })}
                    options={STYLE_OPTIONS}
                    highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
                  />
                </div>

                <div className="seg-group">
                  <span>Stroke</span>
                  <GlassTabs
                    size="sm"
                    aria-label="Modal stroke width"
                    value={String(controls.strokeWidth)}
                    onValueChange={(val) => setControls({ strokeWidth: Number(val) as StrokeWidthOption })}
                    options={STROKE_OPTIONS}
                    highlightClassName="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
                  />
                </div>
              </div>

              <div className="modal-actions gap-2.5">
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-white text-[#0A0A0A] dark:bg-[#1B1B1B] dark:text-[#F5F5F5]"
                  onClick={handleCopySvg}
                  icon={
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.svg
                        key={copied ? 'check' : 'copy'}
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        transition={SPRING_SNAPPY}
                      >
                        {copied ? (
                          <path d="M20 6 9 17l-5-5" />
                        ) : (
                          <>
                            <rect x="9" y="9" width="13" height="13" rx="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </>
                        )}
                      </motion.svg>
                    </AnimatePresence>
                  }
                >
                  {copied ? 'Copied SVG' : 'Copy SVG'}
                </GlassButton>

                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
                  onClick={() => downloadSingleSvg(activeIcon)}
                  icon={
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                    </svg>
                  }
                >
                  Download SVG
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      </GlassDialogContent>
    </GlassDialog>
  );
}
