import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIconExplorer } from '../context/IconExplorerContext';
import { buildIconSvgMarkup, MorphableIcon } from './MorphableIcon';
import { DraggableSegmented } from './DraggableSegmented';
import {
  VI_DURATION_ENTER,
  VI_DURATION_EXIT,
  VI_EASE,
  createViLayerVariants
} from '../lib/motion';
import type { IconStyleMode, StrokeWidthOption } from '../types/icon';

type StageTab = 'blueprint' | 'scale' | 'ui';
type CodeTab = 'svg' | 'react' | 'mcp';

const STAGE_OPTIONS: { value: StageTab; label: string }[] = [
  { value: 'blueprint', label: 'Blueprint' },
  { value: 'scale', label: 'Scale' },
  { value: 'ui', label: 'In UI' }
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
const CODE_OPTIONS: { value: CodeTab; label: string }[] = [
  { value: 'svg', label: 'SVG' },
  { value: 'react', label: 'React' },
  { value: 'mcp', label: 'MCP' }
];
const SCALE_RAMP: { size: number; stroke: number }[] = [
  { size: 16, stroke: 1 },
  { size: 20, stroke: 1.25 },
  { size: 24, stroke: 1.5 },
  { size: 32, stroke: 2 },
  { size: 40, stroke: 2.5 }
];

// Staggered 3-layer modal motion: Backdrop (0ms) -> Container (+40ms) -> Content (+80ms)
const MODAL_BACKDROP_VARIANTS = createViLayerVariants('backdrop');
const MODAL_CONTAINER_VARIANTS = createViLayerVariants('container', { y: 10, scale: 0.985 });
const MODAL_CONTENT_VARIANTS = createViLayerVariants('content', { y: 6 });

const STAGE_VIEW_ENTER = { duration: VI_DURATION_ENTER, ease: VI_EASE };
const STAGE_VIEW_EXIT = { duration: VI_DURATION_EXIT, ease: VI_EASE };

function toPascalCase(name: string) {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

export function IconPreviewModal() {
  const {
    activeIcon,
    setActiveIcon,
    filteredIcons,
    controls,
    setControls,
    setQuery,
    setSelectedCategory,
    downloadSingleSvg,
    showToast
  } = useIconExplorer();

  const [copied, setCopied] = useState(false);
  const [stageTab, setStageTab] = useState<StageTab>('blueprint');
  const [codeTab, setCodeTab] = useState<CodeTab>('svg');
  const [invertStage, setInvertStage] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeIconRef = useRef(activeIcon);
  activeIconRef.current = activeIcon;

  const requestClose = useCallback(() => {
    setActiveIcon(null);
  }, [setActiveIcon]);

  const activeIndex = useMemo(() => {
    if (!activeIcon) return -1;
    return filteredIcons.findIndex((ic) => ic.id === activeIcon.id);
  }, [activeIcon, filteredIcons]);

  const stepIcon = useCallback(
    (delta: number) => {
      if (filteredIcons.length === 0 || activeIndex < 0) return;
      const nextIdx = (activeIndex + delta + filteredIcons.length) % filteredIcons.length;
      setActiveIcon(filteredIcons[nextIdx]);
      setCopied(false);
    },
    [activeIndex, filteredIcons, setActiveIcon]
  );

  // Open <dialog> immediately when activeIcon arrives; defer dialog.close() to AnimatePresence onExitComplete so the 140ms exit plays cleanly
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIcon && !dialog.open) {
      dialog.showModal();
    }
  }, [activeIcon]);

  // ArrowLeft / ArrowRight navigation while modal is open
  useEffect(() => {
    if (!activeIcon) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepIcon(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepIcon(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIcon, stepIcon]);

  const codeSnippet = useMemo(() => {
    if (!activeIcon) return '';
    if (codeTab === 'svg') {
      return buildIconSvgMarkup(activeIcon, controls);
    }
    if (codeTab === 'react') {
      const compName = `${toPascalCase(activeIcon.name)}Icon`;
      return `import { ${compName} } from '@vi/icons';\n\n<${compName}\n  size={${controls.size}}\n  strokeWidth={${controls.strokeWidth}}\n  variant="${controls.styleMode}"\n/>`;
    }
    return `get_icon("${activeIcon.id}", {\n  style: "${controls.styleMode}",\n  strokeWidth: ${controls.strokeWidth},\n  size: ${controls.size}\n})`;
  }, [activeIcon, controls, codeTab]);

  const handleCopyCode = async () => {
    if (!activeIcon) return;
    await navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    const labelMap: Record<CodeTab, string> = { svg: 'SVG', react: 'React JSX', mcp: 'MCP call' };
    showToast(`Copied ${activeIcon.label} ${labelMap[codeTab]}`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <dialog
      ref={dialogRef}
      className="icon-modal studio-modal"
      aria-labelledby="icon-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        if (activeIconRef.current) setActiveIcon(null);
        setCopied(false);
        setStageTab('blueprint');
        setInvertStage(false);
      }}
    >
      <AnimatePresence
        onExitComplete={() => {
          if (!activeIconRef.current && dialogRef.current?.open) {
            dialogRef.current.close();
          }
        }}
      >
        {activeIcon && (
          <div key="studio-modal-layers" className="studio-modal-viewport">
            {/* Layer 1 (0ms): Modal Backdrop */}
            <motion.div
              className="studio-modal-backdrop"
              aria-hidden="true"
              onClick={requestClose}
              variants={MODAL_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            />

            {/* Layer 2 (+40ms): Modal Container */}
            <motion.div
              className="studio-modal-container"
              variants={MODAL_CONTAINER_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* Layer 3 (+80ms): Modal Content */}
              <motion.div
                className="studio-shell"
                variants={MODAL_CONTENT_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {/* Top Architectural Bar */}
                <header className="studio-topbar">
                  <div className="studio-title-group">
                    <span className="modal-cat-pill">{activeIcon.categoryTitle}</span>
                    <h1 className="studio-title" id="icon-modal-title">
                      {activeIcon.label}
                    </h1>
                    <code className="studio-token-path">
                      icon/{controls.styleMode === 'fill' ? 'filled' : 'outline'}/{activeIcon.id}
                    </code>
                  </div>

                  <div className="studio-nav-actions">
                    {filteredIcons.length > 1 && (
                      <div className="studio-stepper" role="group" aria-label="Browse icons">
                        <button
                          type="button"
                          className="studio-icon-btn"
                          onClick={() => stepIcon(-1)}
                          aria-label="Previous icon"
                          title="Previous (←)"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m15 18-6-6 6-6" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="studio-icon-btn"
                          onClick={() => stepIcon(1)}
                          aria-label="Next icon"
                          title="Next (→)"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      className="studio-icon-btn"
                      onClick={requestClose}
                      aria-label="Close modal"
                      title="Close (Esc)"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </header>

                {/* Full-Width Interactive Studio Stage */}
                <section className={`studio-stage${invertStage ? ' inverted' : ''}`} aria-label="Icon preview stage">
                  <div className="studio-stage-bar">
                    <DraggableSegmented
                      role="tablist"
                      ariaLabel="Stage view"
                      options={STAGE_OPTIONS}
                      value={stageTab}
                      onChange={setStageTab}
                    />

                    <div className="studio-stage-controls">
                      <DraggableSegmented
                        ariaLabel="Modal icon style"
                        options={STYLE_OPTIONS}
                        value={controls.styleMode}
                        onChange={(val) => setControls({ styleMode: val })}
                      />
                      <DraggableSegmented
                        ariaLabel="Modal stroke width"
                        options={STROKE_OPTIONS}
                        value={controls.strokeWidth}
                        onChange={(val) => setControls({ strokeWidth: val })}
                      />
                      <button
                        type="button"
                        className={`studio-invert-btn${invertStage ? ' active' : ''}`}
                        onClick={() => setInvertStage((v) => !v)}
                        aria-pressed={invertStage}
                        title="Invert preview surface"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 3v18" />
                        </svg>
                        <span>Surface</span>
                      </button>
                    </div>
                  </div>

                  <div className="studio-stage-canvas">
                    <AnimatePresence mode="wait" initial={false}>
                      {stageTab === 'blueprint' && (
                        <motion.div
                          key="blueprint"
                          className="studio-blueprint"
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1, transition: STAGE_VIEW_ENTER }}
                          exit={{ opacity: 0, scale: 0.96, transition: STAGE_VIEW_EXIT }}
                        >
                          <div className="blueprint-frame">
                            <svg className="blueprint-guides" viewBox="0 0 192 192" fill="none" aria-hidden="true">
                              <rect x="16" y="16" width="160" height="160" stroke="currentColor" strokeDasharray="3 3" opacity="0.22" />
                              <circle cx="96" cy="96" r="80" stroke="currentColor" opacity="0.14" />
                              <rect x="24" y="24" width="144" height="144" rx="12" stroke="currentColor" opacity="0.12" />
                              <line x1="16" y1="16" x2="176" y2="176" stroke="currentColor" opacity="0.10" />
                              <line x1="176" y1="16" x2="16" y2="176" stroke="currentColor" opacity="0.10" />
                            </svg>
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.div
                                key={activeIcon.id}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1, transition: STAGE_VIEW_ENTER }}
                                exit={{ opacity: 0, scale: 0.94, transition: STAGE_VIEW_EXIT }}
                              >
                                <MorphableIcon icon={activeIcon} controls={controls} displaySize={112} />
                              </motion.div>
                            </AnimatePresence>
                          </div>
                          <div className="blueprint-meta">
                            <span>24×24 viewBox</span>
                            <span>2px trim</span>
                            <span>{controls.styleMode === 'fill' ? 'SVG <mask> fill' : `${controls.strokeWidth}px live stroke`}</span>
                          </div>
                        </motion.div>
                      )}

                      {stageTab === 'scale' && (
                        <motion.div
                          key="scale"
                          className="studio-scale-ramp"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0, transition: STAGE_VIEW_ENTER }}
                          exit={{ opacity: 0, y: -4, transition: STAGE_VIEW_EXIT }}
                        >
                          {SCALE_RAMP.map((step) => (
                            <div key={step.size} className="scale-card">
                              <div className="scale-glyph">
                                <MorphableIcon
                                  icon={activeIcon}
                                  controls={{ ...controls, strokeWidth: step.stroke as StrokeWidthOption }}
                                  displaySize={step.size}
                                />
                              </div>
                              <span className="scale-size">{step.size}px</span>
                              <span className="scale-stroke">{controls.styleMode === 'fill' ? 'Fill' : `${step.stroke}px`}</span>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {stageTab === 'ui' && (
                        <motion.div
                          key="ui"
                          className="studio-in-ui"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0, transition: STAGE_VIEW_ENTER }}
                          exit={{ opacity: 0, y: -4, transition: STAGE_VIEW_EXIT }}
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
                          <div className="in-ui-input">
                            <MorphableIcon icon={activeIcon} controls={controls} displaySize={15} />
                            <span>Search {activeIcon.category}…</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </section>

                {/* Bottom 2-Column Workbench Dock */}
                <footer className="studio-dock">
                  <div className="studio-dock-info">
                    <div>
                      <div className="modal-field-label">Use it for</div>
                      <p className="modal-usage-text">{activeIcon.usage}</p>
                    </div>

                    <div>
                      <div className="modal-field-label">Related tags</div>
                      <div className="tag-list">
                        {activeIcon.tags.slice(0, 8).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className="tag-chip"
                            onClick={() => {
                              setQuery(tag);
                              setSelectedCategory('all');
                              requestClose();
                            }}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="studio-dock-export">
                    <div className="studio-code-head">
                      <DraggableSegmented
                        ariaLabel="Code format"
                        options={CODE_OPTIONS}
                        value={codeTab}
                        onChange={(val) => {
                          setCodeTab(val);
                          setCopied(false);
                        }}
                      />
                      <div className="studio-export-btns">
                        <button type="button" className="btn btn-primary studio-btn-sm" onClick={handleCopyCode} autoFocus>
                          <span>{copied ? 'Copied' : `Copy ${codeTab.toUpperCase()}`}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary studio-btn-sm"
                          onClick={() => downloadSingleSvg(activeIcon)}
                        >
                          <span>Download .svg</span>
                        </button>
                      </div>
                    </div>
                    <pre className="studio-code-box">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.code
                          key={`${codeTab}-${activeIcon.id}-${controls.styleMode}-${controls.strokeWidth}-${controls.size}`}
                          style={{ display: 'block' }}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0, transition: STAGE_VIEW_ENTER }}
                          exit={{ opacity: 0, y: -3, transition: STAGE_VIEW_EXIT }}
                        >
                          {codeSnippet}
                        </motion.code>
                      </AnimatePresence>
                    </pre>
                  </div>
                </footer>
              </motion.div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
