export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.8
};

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 30,
  mass: 0.9
};

export const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

export const TRANSITION_FAST = {
  duration: 0.2,
  ease: EASE_SMOOTH
};

export const TRANSITION_MEDIUM = {
  duration: 0.28,
  ease: EASE_SMOOTH
};
