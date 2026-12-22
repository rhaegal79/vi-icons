import { useState } from 'react';
import { motion } from 'framer-motion';

const TICKER_MODES = ['VI', '450', 'SVG', 'MIT'] as const;

export function ViTickerBadge() {
  const [modeIdx, setModeIdx] = useState(0);
  const [reversed, setReversed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const word = TICKER_MODES[modeIdx];
  const repeated = `${word}  •  ${word}  •  ${word}  •  ${word}  •  `;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setModeIdx((i) => (i + 1) % TICKER_MODES.length);
    setReversed((r) => !r);
  };

  return (
    <motion.button
      type="button"
      className={`vi-ticker-badge${reversed ? ' is-reversed' : ''}${hovered ? ' is-hovered' : ''}`}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.93 }}
      transition={{ type: 'spring', stiffness: 520, damping: 28 }}
      aria-label={`VI interactive badge: ${word}. Click to cycle.`}
      title="Click to flip & cycle"
    >
      <span className="vi-ticker-viewport" aria-hidden="true">
        <span className="vi-ticker-track">
          <span className="vi-ticker-run">{repeated}</span>
          <span className="vi-ticker-run">{repeated}</span>
        </span>
      </span>
    </motion.button>
  );
}
