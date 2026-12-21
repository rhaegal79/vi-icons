import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIconExplorer } from '../context/IconExplorerContext';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { SPRING_SNAPPY, TRANSITION_FAST } from '../lib/motion';
import type { IconStyleMode, StrokeWidthOption } from '../types/icon';

const STYLE_OPTIONS: { value: IconStyleMode; label: string }[] = [
  { value: 'stroke', label: 'Stroke' },
  { value: 'fill', label: 'Fill' }
];
const STROKE_OPTIONS: StrokeWidthOption[] = [1, 1.5, 2];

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
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIcon) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeIcon]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleCopySvg = async () => {
    if (!activeIcon) return;
    const svg = buildIconSvgMarkup(activeIcon, controls);
    await navigator.clipboard.writeText(svg);
    setCopied(true);
    showToast(`Copied ${activeIcon.label} SVG`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <dialog
      ref={dialogRef}
      className="icon-modal"
      aria-labelledby="icon-modal-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        setActiveIcon(null);
        setCopied(false);
        setPreviewMode('grid');
      }}
    >
      <AnimatePresence>
        {activeIcon && (
          <motion.div
            key={activeIcon.id}
            className="modal-inner"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={SPRING_SNAPPY}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close modal"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="modal-left-col">
              <div className="modal-preview-box">
                <div className="modal-preview-tabs">
                  <div className="segmented" role="tablist" aria-label="Preview mode">
                    {(['grid', 'ui'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={previewMode === mode}
                        className={`seg-btn${previewMode === mode ? ' active' : ''}`}
                        onClick={() => setPreviewMode(mode)}
                      >
                        {previewMode === mode && (
                          <motion.span layoutId="modal-preview-tab" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                        )}
                        {mode === 'grid' ? 'Grid' : 'In UI'}
                      </button>
                    ))}
                  </div>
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
                      {/* Locked Buttons */}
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

                      {/* Locked Nav Item */}
                      <div className="in-ui-nav-item">
                        <span className="in-ui-nav-left">
                          <MorphableIcon icon={activeIcon} controls={controls} displaySize={16} />
                          <span>{activeIcon.label}</span>
                        </span>
                        <span className="in-ui-kbd">⌘K</span>
                      </div>

                      {/* Locked Badge & Search Input */}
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
              <h1 className="modal-title" id="icon-modal-title">
                {activeIcon.label}
              </h1>
              <p className="modal-desc">icon/outline/{activeIcon.id}</p>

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
                        dialogRef.current?.close();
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
                  <div className="segmented" role="group" aria-label="Modal icon style">
                    {STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`seg-btn${controls.styleMode === opt.value ? ' active' : ''}`}
                        onClick={() => setControls({ styleMode: opt.value })}
                      >
                        {controls.styleMode === opt.value && (
                          <motion.span layoutId="modal-style-pill" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                        )}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="seg-group">
                  <span>Stroke</span>
                  <div className="segmented" role="group" aria-label="Modal stroke width">
                    {STROKE_OPTIONS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        className={`seg-btn${controls.strokeWidth === w ? ' active' : ''}`}
                        onClick={() => setControls({ strokeWidth: w })}
                      >
                        {controls.strokeWidth === w && (
                          <motion.span layoutId="modal-stroke-pill" className="seg-pill-bg" transition={SPRING_SNAPPY} />
                        )}
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCopySvg} autoFocus>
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
                  <span>{copied ? 'Copied SVG' : 'Copy SVG'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => downloadSingleSvg(activeIcon)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                  </svg>
                  <span>Download SVG</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
