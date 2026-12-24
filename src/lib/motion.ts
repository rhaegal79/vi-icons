import type { Transition, Variants } from 'framer-motion';

/**
 * Vi Motion System
 * 1. Enter in 220ms, exit faster in 140ms
 * 2. Snappy ease-out cubic-bezier(0.2, 0.8, 0.2, 1) — zero default ease
 * 3. Stagger order: backdrop (0ms) -> container (+40ms) -> content (+80ms)
 */
export const VI_EASE = [0.2, 0.8, 0.2, 1] as const;
export const VI_EASE_CSS = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export const VI_DURATION_ENTER = 0.22;
export const VI_DURATION_EXIT = 0.14;
export const VI_STAGGER_STEP = 0.04;

export const VI_STAGGER = {
  backdrop: 0,
  container: 0.04,
  content: 0.08
} as const;

export type ViMotionLayer = keyof typeof VI_STAGGER;

export const VI_ENTER: Transition = {
  duration: VI_DURATION_ENTER,
  ease: VI_EASE
};

export const VI_EXIT: Transition = {
  duration: VI_DURATION_EXIT,
  ease: VI_EASE
};

export function createViLayerVariants(
  layer: ViMotionLayer,
  options: { y?: number; scale?: number } = {}
): Variants {
  const { y = 0, scale = 1 } = options;

  return {
    hidden: {
      opacity: 0,
      ...(y !== 0 ? { y } : {}),
      ...(scale !== 1 ? { scale } : {})
    },
    visible: {
      opacity: 1,
      ...(y !== 0 ? { y: 0 } : {}),
      ...(scale !== 1 ? { scale: 1 } : {}),
      transition: {
        duration: VI_DURATION_ENTER,
        delay: VI_STAGGER[layer],
        ease: VI_EASE
      }
    },
    exit: {
      opacity: 0,
      ...(y !== 0 ? { y: Math.round(y * 0.5) } : {}),
      ...(scale !== 1 ? { scale } : {}),
      transition: {
        duration: VI_DURATION_EXIT,
        delay: 0,
        ease: VI_EASE
      }
    }
  };
}

// Backwards-compatible exports mapped to the unified Vi Motion contract
export const EASE_SMOOTH = VI_EASE;
export const SPRING_SNAPPY = VI_ENTER;
export const SPRING_SMOOTH = VI_ENTER;
export const TRANSITION_FAST = VI_ENTER;
export const TRANSITION_MEDIUM = VI_ENTER;
