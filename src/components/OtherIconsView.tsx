import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getAssetVariantSvg,
  OTHER_COLLECTION_CONFIGS,
  scopeSvgIds
} from '../data/collections';
import { useIconExplorer } from '../context/IconExplorerContext';
import { DraggableSegmented } from './DraggableSegmented';
import {
  VI_DURATION_ENTER,
  VI_DURATION_EXIT,
  VI_EASE,
  VI_ENTER,
  createViLayerVariants
} from '../lib/motion';
import type { OtherIconAsset, OtherIconTabId } from '../types/icon';

const GRID_CONTAINER_VARIANTS = createViLayerVariants('container', { y: 8 });
const GRID_CONTENT_VARIANTS = createViLayerVariants('content', { y: 6 });

interface OtherIconsViewProps {
  tabId: OtherIconTabId;
}

export function OtherIconsView({ tabId }: OtherIconsViewProps) {
  const cfg = OTHER_COLLECTION_CONFIGS[tabId];
  const { setActiveAsset, downloadOtherSetZip, showToast } = useIconExplorer();

  const [assets, setAssets] = useState<OtherIconAsset[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [variant, setVariant] = useState<string>(cfg.defaultVariant);
  const [localQuery, setLocalQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bundling, setBundling] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Reset per-tab state & lazy-load JSON chunk on tab change
  useEffect(() => {
    let alive = true;
    const nextCfg = OTHER_COLLECTION_CONFIGS[tabId];
    setVariant(nextCfg.defaultVariant);
    setLocalQuery('');
    setCopiedId(null);
    setLoading(true);
    setLoadError(null);

    nextCfg
      .load()
      .then((data) => {
        if (!alive) return;
        setAssets(data);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoadError(`Could not load ${nextCfg.label}.`);
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [tabId]);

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

  const variantOptions = useMemo(
    () => cfg.variants.map((v) => ({ value: v, label: v })),
    [cfg.variants]
  );

  const filtered = useMemo(() => {
    if (!assets) return [];
    const q = localQuery.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((item) => {
      if (item.label.toLowerCase().includes(q)) return true;
      if (item.slug.toLowerCase().includes(q)) return true;
      return item.tags.some((t) => t.toLowerCase().includes(q));
    });
  }, [assets, localQuery]);

  const isMonoVariant = Boolean(cfg.monoVariants?.includes(variant));
  const useLightTileOnDark = Boolean(cfg.lightTileOnDarkVariants?.includes(variant));

  const handleQuickCopy = async (e: React.MouseEvent, asset: OtherIconAsset) => {
    e.stopPropagation();
    const rawSvg = getAssetVariantSvg(asset, variant);
    if (!rawSvg) return;
    await navigator.clipboard.writeText(rawSvg);
    setCopiedId(asset.id);
    showToast(`Copied ${asset.label} (${variant}) SVG`);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === asset.id ? null : curr));
    }, 1400);
  };

  const handleDownloadSet = async () => {
    if (!assets || assets.length === 0) return;
    setBundling(true);
    try {
      await downloadOtherSetZip(tabId, assets, variant);
    } finally {
      setBundling(false);
    }
  };

  return (
    <div className="other-view">
      {/* Sticky Command Dock tailored for this asset collection */}
      <section className="command-dock-wrap other-dock-wrap" aria-label={`Search and filter ${cfg.label}`}>
        <div className="command-dock">
          <div className="command-top">
            <div className="command-search">
              <svg
                className="command-search-icon"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                className="command-input"
                placeholder={`Search ${cfg.count} ${cfg.label.toLowerCase()}...`}
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                aria-label={`Search ${cfg.label}`}
              />
              {localQuery ? (
                <button
                  type="button"
                  className="command-clear"
                  onClick={() => setLocalQuery('')}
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
                ariaLabel={`${cfg.label} ${cfg.variantLabel.toLowerCase()}`}
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
              <button
                type="button"
                className="btn btn-secondary studio-btn-sm other-zip-btn"
                onClick={handleDownloadSet}
                disabled={bundling || loading || !assets}
              >
                <span>{bundling ? 'Bundling…' : `Download ${variant} .zip`}</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                </svg>
              </button>
            </div>
          </div>

          <div className="command-bottom other-command-bottom">
            <p className="other-collection-desc">{cfg.description}</p>
            <span className="command-count">
              {loading ? 'Loading…' : `${filtered.length} results`}
            </span>
          </div>
        </div>
      </section>

      {/* Grid Content */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key={`loading-${tabId}`}
            className="other-loading-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: VI_ENTER }}
            exit={{ opacity: 0, transition: { duration: VI_DURATION_EXIT, ease: VI_EASE } }}
            aria-label={`Loading ${cfg.label}`}
          >
            {Array.from({ length: 18 }).map((_, idx) => (
              <div key={idx} className="other-skeleton-card" aria-hidden="true" />
            ))}
          </motion.div>
        ) : loadError ? (
          <motion.div
            key="error"
            className="empty-state"
            variants={GRID_CONTAINER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <p>{loadError}</p>
          </motion.div>
        ) : filtered.length === 0 ? (
          <motion.div
            key="empty"
            className="empty-state"
            variants={GRID_CONTAINER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <p>
              No {cfg.label.toLowerCase()} matched <strong>“{localQuery}”</strong>.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setLocalQuery('')}
            >
              Reset search
            </button>
          </motion.div>
        ) : (
          <motion.section
            key={`grid-${tabId}`}
            className="cat-section"
            aria-labelledby={`other-head-${tabId}`}
            variants={GRID_CONTAINER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={VI_ENTER}
          >
            <div className="cat-section-head">
              <h2 className="cat-title" id={`other-head-${tabId}`}>
                {cfg.label}
              </h2>
              <span className="cat-count">
                {filtered.length} assets · {cfg.rawCount} variants
              </span>
            </div>

            <motion.div
              className={`icon-grid${cfg.aspectRatio === 'wide' ? ' other-grid-wide' : ''}`}
              variants={GRID_CONTENT_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {filtered.map((asset) => {
                const isCopied = copiedId === asset.id;
                const scopedSvg = scopeSvgIds(
                  getAssetVariantSvg(asset, variant),
                  `g_${tabId}_${asset.slug}_${variant}`
                );

                return (
                  <div
                    key={asset.id}
                    role="button"
                    tabIndex={0}
                    className={`icon-card other-asset-card${cfg.aspectRatio === 'wide' ? ' is-wide' : ''}`}
                    onClick={() =>
                      setActiveAsset({
                        tabId,
                        asset,
                        variant,
                        list: filtered
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveAsset({
                          tabId,
                          asset,
                          variant,
                          list: filtered
                        });
                      }
                    }}
                  >
                    <button
                      type="button"
                      className={`card-copy-btn${isCopied ? ' copied' : ''}`}
                      onClick={(e) => handleQuickCopy(e, asset)}
                      aria-label={`Copy ${asset.label} (${variant}) SVG`}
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

                    <div
                      className={`other-icon-stage${isMonoVariant ? ' is-mono' : ''}${
                        useLightTileOnDark ? ' has-light-tile' : ''
                      }${cfg.aspectRatio === 'wide' ? ' is-wide' : ''}${
                        tabId === 'file-types' ? ' is-file-type' : ''
                      }`}
                      dangerouslySetInnerHTML={{ __html: scopedSvg }}
                    />
                    <span className="icon-card-label" title={asset.label}>
                      {asset.label}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
