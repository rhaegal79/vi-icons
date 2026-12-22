import { AnimatePresence, motion } from 'framer-motion';
import {
  BOOK_URL,
  FIGMA_URL,
  GITHUB_REPO_URL,
  PORTFOLIO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { SPRING_SNAPPY } from '../lib/motion';
import { GlassBadge, GlassButton } from '@/components/liquid-glass';

export function TopHeader() {
  const { scheme, toggleTheme } = useIconExplorer();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a href="#top" className="brand-link" id="top">
          <span className="brand-mark" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="8" />
            </svg>
          </span>
          <span>Vi Icons</span>
          <GlassBadge>VI</GlassBadge>
        </a>

        <nav className="header-nav" aria-label="Main navigation">
          <a href="#library" className="nav-link active">
            Icons
          </a>
          <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="nav-link">
            Figma
          </a>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="nav-link">
            GitHub
          </a>
          <a href={BOOK_URL} target="_blank" rel="noreferrer" className="nav-link">
            Book
          </a>
          <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="nav-link">
            itsarsham.com
          </a>
        </nav>

        <div className="header-actions gap-2">
          <GlassButton
            size="md"
            material="tinted"
            className="w-10 !px-0 bg-white text-[#0A0A0A] dark:bg-[#161616] dark:text-[#F5F5F5]"
            onClick={toggleTheme}
            aria-label={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={scheme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.svg
                key={scheme}
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 45, scale: 0.7, opacity: 0 }}
                transition={SPRING_SNAPPY}
              >
                {scheme === 'dark' ? (
                  <path d="M12 3v2m0 14v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M3 12h2m14 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
                ) : (
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
                )}
              </motion.svg>
            </AnimatePresence>
          </GlassButton>

          <GlassButton
            size="md"
            material="tinted"
            asChild
            className="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]"
          >
            <a href={FIGMA_URL} target="_blank" rel="noreferrer">
              Open in Figma
            </a>
          </GlassButton>
        </div>
      </div>
    </header>
  );
}
