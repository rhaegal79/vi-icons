import { useId } from 'react';
import type { IconControlsState, IconItem } from '../types/icon';

/**
 * Generates clean, self-contained SVG markup for Copy SVG / Download SVG / Download All.
 * - In Stroke mode: clean stroke-only SVG.
 * - In Fill mode (container icons): solid fill="currentColor" silhouette with SVG <mask>
 *   transparent cutouts for all inner details, plus external strokes at exact stroke-width.
 * - In Fill mode (open line-only icons): stays crisp stroke-only without thickening.
 */
export function buildIconSvgMarkup(icon: IconItem, controls: IconControlsState): string {
  const { size, strokeWidth, styleMode } = controls;
  const fm = icon.fillModel;

  if (styleMode !== 'fill' || !fm.hasContainer) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">\n  ${icon.svgInner}\n</svg>`;
  }

  const maskId = `cutout-${icon.name}`;
  const hasCutouts = fm.cutoutStrokes.length > 0 || fm.cutoutFills.length > 0;
  const cutoutStrokeW = Math.max(1.75, Number((strokeWidth + 0.25).toFixed(2)));

  const parts: string[] = [];
  if (hasCutouts) {
    parts.push(`  <defs>`);
    parts.push(`    <mask id="${maskId}">`);
    parts.push(`      <rect width="24" height="24" fill="black" />`);
    parts.push(`      <g fill="white" stroke="white" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round">${fm.fillShapes.join(' ')}</g>`);
    if (fm.cutoutStrokes.length > 0) {
      parts.push(`      <g fill="none" stroke="black" stroke-width="${cutoutStrokeW}" stroke-linecap="round" stroke-linejoin="round">${fm.cutoutStrokes.join(' ')}</g>`);
    }
    if (fm.cutoutFills.length > 0) {
      parts.push(`      <g fill="black" stroke="none">${fm.cutoutFills.join(' ')}</g>`);
    }
    parts.push(`    </mask>`);
    parts.push(`  </defs>`);
  }

  parts.push(
    `  <g fill="currentColor" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"${hasCutouts ? ` mask="url(#${maskId})"` : ''}>${fm.fillShapes.join(' ')}</g>`
  );

  if (fm.externalStrokes.length > 0) {
    parts.push(
      `  <g fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${fm.externalStrokes.join(' ')}</g>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" fill="none">\n${parts.join('\n')}\n</svg>`;
}

interface MorphableIconProps {
  icon: IconItem;
  controls: IconControlsState;
  displaySize?: number;
}

/**
 * Dual-layer cross-fade vector icon renderer:
 * - Stroke layer: live stroke-only paths
 * - Fill layer (container icons): solid 100% fill="currentColor" with SVG <mask> transparent cutouts
 * - Pure line-only icons stay crisp strokes without thickening in both modes
 */
export function MorphableIcon({ icon, controls, displaySize }: MorphableIconProps) {
  const uid = useId().replace(/:/g, '');
  const maskId = `cutout-${icon.name}-${uid}`;
  const px = displaySize ?? controls.size;
  const fm = icon.fillModel;
  const isFill = controls.styleMode === 'fill' && fm.hasContainer;
  const hasCutouts = fm.cutoutStrokes.length > 0 || fm.cutoutFills.length > 0;
  const cutoutStrokeW = Math.max(1.75, controls.strokeWidth + 0.25);

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      preserveAspectRatio="xMidYMid meet"
      className="vi-icon-svg"
      shapeRendering="geometricPrecision"
      fill="none"
      aria-hidden="true"
    >
      {fm.hasContainer && hasCutouts && (
        <defs>
          <mask id={maskId}>
            <rect width="24" height="24" fill="black" />
            <g
              fill="white"
              stroke="white"
              strokeWidth={0.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: fm.fillShapes.join(' ') }}
            />
            {fm.cutoutStrokes.length > 0 && (
              <g
                fill="none"
                stroke="black"
                strokeWidth={cutoutStrokeW}
                strokeLinecap="round"
                strokeLinejoin="round"
                dangerouslySetInnerHTML={{ __html: fm.cutoutStrokes.join(' ') }}
              />
            )}
            {fm.cutoutFills.length > 0 && (
              <g
                fill="black"
                stroke="none"
                dangerouslySetInnerHTML={{ __html: fm.cutoutFills.join(' ') }}
              />
            )}
          </mask>
        </defs>
      )}

      {/* Layer 1: Stroke State */}
      <g
        className={`vi-icon-layer ${isFill ? 'vi-icon-layer--inactive' : 'vi-icon-layer--active'}`}
        style={{ opacity: isFill ? 0 : 1 }}
        fill="none"
        stroke="currentColor"
        strokeWidth={controls.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: icon.svgInner }}
      />

      {/* Layer 2: Masked-Cutout Fill State (container icons only) */}
      {fm.hasContainer && (
        <g
          className={`vi-icon-layer ${isFill ? 'vi-icon-layer--active' : 'vi-icon-layer--inactive'}`}
          style={{ opacity: isFill ? 1 : 0 }}
        >
          <g
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={0.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            mask={hasCutouts ? `url(#${maskId})` : undefined}
            dangerouslySetInnerHTML={{ __html: fm.fillShapes.join(' ') }}
          />
          {fm.externalStrokes.length > 0 && (
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth={controls.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: fm.externalStrokes.join(' ') }}
            />
          )}
        </g>
      )}
    </svg>
  );
}
