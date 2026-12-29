import { memo, useEffect, useMemo, useState } from 'react';
import {
  DARK_MONO_SOCIAL_BRANDS,
  getAssetVariantSvg,
  getCachedCollection,
  getOtherAssetCategory,
  getScopedAssetSvg,
  OTHER_COLLECTION_CATEGORIES,
  OTHER_COLLECTION_CONFIGS,
  preloadCollection
} from '../data/collections';
import { useIconExplorer } from '../context/IconExplorerContext';
import type { OtherIconAsset, OtherIconTabId } from '../types/icon';

export function useOtherCollection(tabId: OtherIconTabId | null) {
  const [assets, setAssets] = useState<OtherIconAsset[] | null>(() =>
    tabId ? getCachedCollection(tabId) : null
  );
  const [loading, setLoading] = useState<boolean>(() =>
    tabId ? !getCachedCollection(tabId) : false
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!tabId) {
      setAssets(null);
      setLoading(false);
      setLoadError(null);
      return;
    }

    const cached = getCachedCollection(tabId);
    if (cached) {
      setAssets(cached);
      setLoading(false);
      setLoadError(null);
      return;
    }

    let alive = true;
    const cfg = OTHER_COLLECTION_CONFIGS[tabId];
    setAssets(null);
    setLoading(true);
    setLoadError(null);

    preloadCollection(tabId)
      .then((data) => {
        if (!alive) return;
        setAssets(data);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoadError(`Could not load ${cfg.label}.`);
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [tabId]);

  return { assets, loading, loadError };
}

interface OtherIconsViewProps {
  tabId: OtherIconTabId;
  variant: string;
  selectedCategory: string;
  filtered: OtherIconAsset[];
  loading: boolean;
  loadError: string | null;
  localQuery: string;
  onResetAll: () => void;
}

export const OtherIconsView = memo(function OtherIconsView({
  tabId,
  variant,
  selectedCategory,
  filtered,
  loading,
  loadError,
  localQuery,
  onResetAll
}: OtherIconsViewProps) {
  const cfg = OTHER_COLLECTION_CONFIGS[tabId];
  const { setActiveAsset, showToast } = useIconExplorer();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setCopiedId(null);
  }, [tabId, variant]);

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'all') return filtered;
    return filtered.filter((asset) => getOtherAssetCategory(tabId, asset).slug === selectedCategory);
  }, [filtered, selectedCategory, tabId]);

  const groups = useMemo(() => {
    const order = OTHER_COLLECTION_CATEGORIES[tabId];
    const map = new Map<string, { title: string; items: OtherIconAsset[] }>();
    for (const asset of visibleItems) {
      const cat = getOtherAssetCategory(tabId, asset);
      if (!map.has(cat.slug)) map.set(cat.slug, { title: cat.title, items: [] });
      map.get(cat.slug)!.items.push(asset);
    }
    return order
      .filter((def) => map.has(def.slug))
      .map((def) => ({ slug: def.slug, ...map.get(def.slug)! }));
  }, [visibleItems, tabId]);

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

  if (loading) {
    return (
      <div className="other-view">
        <div className="other-loading-grid" aria-label={`Loading ${cfg.label}`}>
          {Array.from({ length: 18 }).map((_, idx) => (
            <div key={idx} className="other-skeleton-card" aria-hidden="true" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="other-view">
        <div className="empty-state">
          <p>{loadError}</p>
        </div>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="other-view">
        <div className="empty-state">
          <p>
            No {cfg.label.toLowerCase()} matched{' '}
            {localQuery ? <strong>“{localQuery}”</strong> : 'the selected filter'}.
          </p>
          <button type="button" className="btn btn-secondary" onClick={onResetAll}>
            Reset filters
          </button>
        </div>
      </div>
    );
  }

  return (
    <div key={`${variant}-${selectedCategory}`} className="other-view other-grid-morph">
      {groups.map((group, groupIdx) => (
        <section
          key={group.slug}
          id={`other-section-${tabId}-${group.slug}`}
          className={`cat-section${groupIdx >= 2 ? ' cat-section--deferred' : ''}`}
          aria-labelledby={`other-head-${tabId}-${group.slug}`}
        >
          <div className="cat-section-head">
            <h2 className="cat-title" id={`other-head-${tabId}-${group.slug}`}>
              {group.title}
            </h2>
            <span className="cat-count">{group.items.length}</span>
          </div>

          <div className={`icon-grid${cfg.aspectRatio === 'wide' ? ' other-grid-wide' : ''}`}>
            {group.items.map((asset) => {
              const isCopied = copiedId === asset.id;
              const scopedSvg = getScopedAssetSvg(tabId, asset, variant);
              const isMonoStage =
                isMonoVariant ||
                (tabId === 'social-ai' &&
                  variant === 'Brand' &&
                  DARK_MONO_SOCIAL_BRANDS.has(asset.slug));
              const isTiktokBrand =
                tabId === 'social-ai' && variant === 'Brand' && asset.slug === 'tiktok';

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
                      list: visibleItems
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveAsset({
                        tabId,
                        asset,
                        variant,
                        list: visibleItems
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

                  <div
                    className={`other-icon-stage${isMonoStage ? ' is-mono' : ''}${
                      isTiktokBrand ? ' is-tiktok-brand' : ''
                    }${useLightTileOnDark ? ' has-light-tile' : ''}${
                      cfg.aspectRatio === 'wide' ? ' is-wide' : ''
                    }${tabId === 'file-types' ? ' is-file-type' : ''}`}
                    dangerouslySetInnerHTML={{ __html: scopedSvg }}
                  />
                  <span className="icon-card-label" title={asset.label}>
                    {asset.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
});
