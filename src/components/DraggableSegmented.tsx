import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SPRING_SNAPPY } from '../lib/motion';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface DraggableSegmentedProps<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  role?: 'group' | 'tablist';
}

interface PillRect {
  left: number;
  width: number;
}

/**
 * Lightweight, zero-WebGL draggable segmented control.
 * - Click any option for an instant spring glide.
 * - Press & drag horizontally across the track to scrub the pill thumb smoothly
 *   with a tactile glass-like lift & shadow, snapping cleanly on release.
 */
export function DraggableSegmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  role = 'group'
}: DraggableSegmentedProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [rects, setRects] = useState<PillRect[]>([]);
  const [dragging, setDragging] = useState(false);
  const [dragLeft, setDragLeft] = useState<number | null>(null);
  const dragMeta = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    offsetInThumb: number;
    thumbWidth: number;
    maxLeft: number;
  }>({ active: false, moved: false, startX: 0, offsetInThumb: 0, thumbWidth: 0, maxLeft: 0 });

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const measured: PillRect[] = options.map((_, i) => {
      const el = btnRefs.current[i];
      if (!el) return { left: 3, width: 44 };
      return { left: el.offsetLeft, width: el.offsetWidth };
    });
    setRects(measured);
  }, [options]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const activeRect = rects[activeIndex] ?? { left: 3, width: 44 };

  const pickIndexForCenter = (centerX: number): number => {
    if (rects.length === 0) return activeIndex;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rects.length; i++) {
      const mid = rects[i].left + rects[i].width / 2;
      const dist = Math.abs(centerX - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !trackRef.current || rects.length === 0) return;
    const trackBox = trackRef.current.getBoundingClientRect();
    const relX = e.clientX - trackBox.left;
    const thumb = rects[activeIndex] ?? rects[0];
    const insideThumb = relX >= thumb.left && relX <= thumb.left + thumb.width;

    // Allow dragging from anywhere on the track
    const thumbWidth = thumb.width;
    const maxLeft = Math.max(3, trackBox.width - thumbWidth - 3);
    dragMeta.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      offsetInThumb: insideThumb ? relX - thumb.left : thumbWidth / 2,
      thumbWidth,
      maxLeft
    };
    trackRef.current.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const m = dragMeta.current;
    if (!m.active || !trackRef.current) return;
    if (!m.moved && Math.abs(e.clientX - m.startX) > 4) {
      m.moved = true;
      setDragging(true);
    }
    if (!m.moved) return;

    const trackBox = trackRef.current.getBoundingClientRect();
    const relX = e.clientX - trackBox.left;
    const clampedLeft = Math.max(3, Math.min(m.maxLeft, relX - m.offsetInThumb));
    setDragLeft(clampedLeft);

    const idx = pickIndexForCenter(clampedLeft + m.thumbWidth / 2);
    if (options[idx] && options[idx].value !== value) {
      onChange(options[idx].value);
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const m = dragMeta.current;
    if (!m.active) return;
    const wasMoved = m.moved;
    m.active = false;
    m.moved = false;
    setDragging(false);
    setDragLeft(null);
    try {
      trackRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (!wasMoved && trackRef.current) {
      const trackBox = trackRef.current.getBoundingClientRect();
      const idx = pickIndexForCenter(e.clientX - trackBox.left);
      if (options[idx] && options[idx].value !== value) {
        onChange(options[idx].value);
      }
    }
  };

  const thumbLeft = dragging && dragLeft !== null ? dragLeft : activeRect.left;

  return (
    <div
      ref={trackRef}
      className={`segmented segmented-draggable${dragging ? ' is-dragging' : ''}`}
      role={role}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {rects.length > 0 && (
        <motion.span
          aria-hidden="true"
          className={`seg-thumb${dragging ? ' dragging' : ''}`}
          animate={{
            x: thumbLeft,
            width: activeRect.width
          }}
          transition={
            dragging
              ? { type: 'spring', stiffness: 620, damping: 46, mass: 0.35 }
              : { type: 'spring', stiffness: 380, damping: 34, mass: 0.75 }
          }
        />
      )}

      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role={role === 'tablist' ? 'tab' : undefined}
            aria-selected={role === 'tablist' ? isActive : undefined}
            className={`seg-btn${isActive ? ' active' : ''}`}
            onClick={() => {
              if (!dragMeta.current.moved) onChange(opt.value);
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
