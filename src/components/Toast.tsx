import { AnimatePresence, motion } from 'framer-motion';
import { createViLayerVariants } from '../lib/motion';

interface ToastProps {
  message: string | null;
}

// Staggered 3-layer Toast: Backdrop (0ms) -> Container (+40ms) -> Content (+80ms)
const TOAST_BACKDROP_VARIANTS = createViLayerVariants('backdrop', { scale: 0.95 });
const TOAST_CONTAINER_VARIANTS = createViLayerVariants('container', { y: 14, scale: 0.96 });
const TOAST_CONTENT_VARIANTS = createViLayerVariants('content', { y: 4 });

export function Toast({ message }: ToastProps) {
  return (
    <div className="toast-portal" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {message && (
          <motion.div key={message} className="toast-stack">
            <motion.span
              aria-hidden="true"
              className="toast-backdrop"
              variants={TOAST_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            />
            <motion.div
              className="toast-pill glass-surface"
              variants={TOAST_CONTAINER_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <motion.span
                className="toast-content"
                variants={TOAST_CONTENT_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>{message}</span>
              </motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
