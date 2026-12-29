import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DARK_MONO_SOCIAL_BRANDS,
  getAssetVariantSvg,
  OTHER_COLLECTION_CONFIGS,
  scopeSvgIds
} from '../data/collections';
import { useIconExplorer } from '../context/IconExplorerContext';
import { DraggableSegmented } from './DraggableSegmented';
import { VI_DURATION_ENTER, VI_DURATION_EXIT, VI_EASE, createViLayerVariants } from '../lib/motion';

type AssetCodeTab = 'svg' | 'react';

const STAGE_MORPH_ENTER = { duration: VI_DURATION_ENTER, ease: VI_EASE };
const STAGE_MORPH_EXIT = { duration: VI_DURATION_EXIT, ease: VI_EASE };

const CODE_OPTIONS: { value: AssetCodeTab; label: string }[] = [
  { value: 'svg', label: 'SVG' },
  { value: 'react', label: 'React' }
];

const MODAL_BACKDROP_VARIANTS = createViLayerVariants('backdrop');
const MODAL_CONTAINER_VARIANTS = createViLayerVariants('container', { y: 10, scale: 0.985 });
const MODAL_CONTENT_VARIANTS = createViLayerVariants('content', { y: 6 });

function toPascalCase(name: string) {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

export function OtherAssetModal() {
  const { activeAsset, setActiveAsset, downloadOtherSvg, showToast } = useIconExplorer();

  const [copied, setCopied] = useState(false);
  const [codeTab, setCodeTab] = useState<AssetCodeTab>('svg');
  const [invertStage, setInvertStage] = useState(false);
  const [variant, setVariant] = useState<string>('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeAssetRef = useRef(activeAsset);
  activeAssetRef.current = activeAsset;

  useEffect(() => {
    if (activeAsset) {
      setVariant(activeAsset.variant);
      setCopied(false);
    }
  }, [activeAsset?.asset.id, activeAsset?.tabId]);

  const requestClose = useCallback(() => {
    setActiveAsset(null);
  }, [setActiveAsset]);

  const activeIndex = useMemo(() => {
    if (!activeAsset) return -1;
    return activeAsset.list.findIndex((a) => a.id === activeAsset.asset.id);
  }, [activeAsset]);

  const stepAsset = useCallback(
    (delta: number) => {
      if (!activeAsset || activeAsset.list.length <= 1 || activeIndex < 0) return;
      const nextIdx = (activeIndex + delta + activeAsset.list.length) % activeAsset.list.length;
      const nextItem = activeAsset.list[nextIdx];
      setActiveAsset({
        ...activeAsset,
        asset: nextItem,
        variant: variant || activeAsset.variant
      });
      setCopied(false);
    },
    [activeAsset, activeIndex, setActiveAsset, variant]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeAsset && !dialog.open) {
      dialog.showModal();
    }
  }, [activeAsset]);

  useEffect(() => {
    if (!activeAsset) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepAsset(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepAsset(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeAsset, stepAsset]);

  const cfg = activeAsset ? OTHER_COLLECTION_CONFIGS[activeAsset.tabId] : null;
  const currentVariant = variant || activeAsset?.variant || cfg?.defaultVariant || '';

  const rawSvg = useMemo(() => {
    if (!activeAsset) return '';
    return getAssetVariantSvg(activeAsset.asset, currentVariant);
  }, [activeAsset, currentVariant]);

  const scopedStageSvg = useMemo(() => {
    if (!activeAsset || !rawSvg) return '';
    return scopeSvgIds(rawSvg, `m_${activeAsset.tabId}_${activeAsset.asset.slug}_${currentVariant}`);
  }, [activeAsset, rawSvg, currentVariant]);

  const codeSnippet = useMemo(() => {
    if (!activeAsset || !cfg) return '';
    if (codeTab === 'svg') return rawSvg;
    const compName = `${toPascalCase(activeAsset.asset.slug)}${toPascalCase(cfg.tokenPrefix)}`;
    return `import { ${compName} } from '@vi/icons/${activeAsset.tabId}';\n\n<${compName} ${cfg.variantLabel.toLowerCase()}="${currentVariant}" />`;
  }, [activeAsset, cfg, codeTab, currentVariant, rawSvg]);

  const handleCopyCode = async () => {
    if (!activeAsset) return;
    await navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    showToast(`Copied ${activeAsset.asset.label} ${codeTab === 'svg' ? 'SVG' : 'React JSX'}`);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const isMonoVariant = Boolean(cfg?.monoVariants?.includes(currentVariant));
  const isMonoStage =
    isMonoVariant ||
    Boolean(
      activeAsset &&
        activeAsset.tabId === 'social-ai' &&
        currentVariant === 'Brand' &&
        DARK_MONO_SOCIAL_BRANDS.has(activeAsset.asset.slug)
    );
  const isTiktokBrand = Boolean(
    activeAsset &&
      activeAsset.tabId === 'social-ai' &&
      currentVariant === 'Brand' &&
      activeAsset.asset.slug === 'tiktok'
  );
  const useLightTileOnDark = Boolean(cfg?.lightTileOnDarkVariants?.includes(currentVariant));

  return (
    <dialog
      ref={dialogRef}
      className="icon-modal studio-modal"
      aria-labelledby="other-asset-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        if (activeAssetRef.current) setActiveAsset(null);
        setCopied(false);
        setInvertStage(false);
      }}
    >
      <AnimatePresence
        onExitComplete={() => {
          if (!activeAssetRef.current && dialogRef.current?.open) {
            dialogRef.current.close();
          }
        }}
      >
        {activeAsset && cfg && (
          <div key="other-modal-layers" className="studio-modal-viewport">
            <motion.div
              className="studio-modal-backdrop"
              aria-hidden="true"
              onClick={requestClose}
              variants={MODAL_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            />

            <motion.div
              className="studio-modal-container"
              variants={MODAL_CONTAINER_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <motion.div
                className="studio-shell"
                variants={MODAL_CONTENT_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {/* Top Bar */}
                <header className="studio-topbar">
                  <div className="studio-title-group">
                    <span className="modal-cat-pill">{cfg.label}</span>
                    <h1 className="studio-title" id="other-asset-modal-title">
                      {activeAsset.asset.label}
                    </h1>
                    <code className="studio-token-path">
                      {cfg.tokenPrefix}/{activeAsset.asset.slug}/{currentVariant.toLowerCase()}
                    </code>
                  </div>

                  <div className="studio-nav-actions">
                    {activeAsset.list.length > 1 && (
                      <div className="studio-stepper" role="group" aria-label="Browse assets">
                        <button
                          type="button"
                          className="studio-icon-btn"
                          onClick={() => stepAsset(-1)}
                          aria-label="Previous asset"
                          title="Previous (←)"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m15 18-6-6 6-6" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="studio-icon-btn"
                          onClick={() => stepAsset(1)}
                          aria-label="Next asset"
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

                {/* Preview Stage */}
                <section
                  className={`studio-stage${invertStage ? ' inverted' : ''}`}
                  aria-label="Asset preview stage"
                >
                  <div className="studio-stage-bar">
                    <DraggableSegmented
                      ariaLabel={`${cfg.label} ${cfg.variantLabel.toLowerCase()}`}
                      options={cfg.variants.map((v) => ({ value: v, label: v }))}
                      value={currentVariant}
                      onChange={(v) => {
                        setVariant(v);
                        setCopied(false);
                      }}
                    />

                    <div className="studio-stage-controls">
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
                    <div className="studio-blueprint">
                      <div className={`blueprint-frame other-modal-frame${cfg.aspectRatio === 'wide' ? ' is-wide' : ''}`}>
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={`${activeAsset.asset.id}-${currentVariant}`}
                            className={`other-modal-svg${isMonoStage ? ' is-mono' : ''}${
                              isTiktokBrand ? ' is-tiktok-brand' : ''
                            }${useLightTileOnDark ? ' has-light-tile' : ''}${
                              cfg.aspectRatio === 'wide' ? ' is-wide' : ''
                            }`}
                            initial={{ opacity: 0, scale: 0.9, filter: 'blur(3px)' }}
                            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transition: STAGE_MORPH_ENTER }}
                            exit={{ opacity: 0, scale: 0.94, filter: 'blur(2px)', transition: STAGE_MORPH_EXIT }}
                            dangerouslySetInnerHTML={{ __html: scopedStageSvg }}
                          />
                        </AnimatePresence>
                      </div>
                      <div className="blueprint-meta">
                        <span>{activeAsset.asset.width}×{activeAsset.asset.height} viewBox</span>
                        <span>{cfg.variantLabel}: {currentVariant}</span>
                        <span>{cfg.variants.length} variants</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Bottom Dock */}
                <footer className="studio-dock">
                  <div className="studio-dock-info">
                    <div>
                      <div className="modal-field-label">Collection</div>
                      <p className="modal-usage-text">{cfg.description}</p>
                    </div>

                    <div>
                      <div className="modal-field-label">All variants</div>
                      <div className="tag-list">
                        {cfg.variants.map((v) => (
                          <button
                            key={v}
                            type="button"
                            className={`tag-chip${currentVariant === v ? ' is-selected' : ''}`}
                            onClick={() => {
                              setVariant(v);
                              setCopied(false);
                            }}
                          >
                            {v}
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
                        <button
                          type="button"
                          className="btn btn-primary studio-btn-sm"
                          onClick={handleCopyCode}
                          autoFocus
                        >
                          <span>{copied ? 'Copied' : `Copy ${codeTab.toUpperCase()}`}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary studio-btn-sm"
                          onClick={() =>
                            downloadOtherSvg(activeAsset.asset, currentVariant, activeAsset.tabId)
                          }
                        >
                          <span>Download .svg</span>
                        </button>
                      </div>
                    </div>
                    <pre className="studio-code-box">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.code
                          key={`${codeTab}-${currentVariant}`}
                          style={{ display: 'block' }}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0, transition: STAGE_MORPH_ENTER }}
                          exit={{ opacity: 0, y: -3, transition: STAGE_MORPH_EXIT }}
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
