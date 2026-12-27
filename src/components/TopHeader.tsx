import { AnimatePresence, motion } from 'framer-motion';
import {
  BOOK_URL,
  FIGMA_URL,
  GITHUB_REPO_URL,
  PORTFOLIO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { VI_DURATION_ENTER, VI_DURATION_EXIT, VI_EASE } from '../lib/motion';
import type { IconTabId } from '../types/icon';

export function TopHeader() {
  const { scheme, toggleTheme, activeTab, setActiveTab } = useIconExplorer();

  const jumpToTab = (tab: IconTabId) => {
    setActiveTab(tab);
    const el = document.getElementById('library');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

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
        </a>

        <nav className="header-nav" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-link nav-link-btn${activeTab === 'ui' ? ' active' : ''}`}
            onClick={() => jumpToTab('ui')}
          >
            UI Icons
          </button>
          <button
            type="button"
            className={`nav-link nav-link-btn${activeTab !== 'ui' ? ' active' : ''}`}
            onClick={() => jumpToTab(activeTab === 'ui' ? 'file-types' : activeTab)}
          >
            Other Sets
          </button>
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

        <div className="header-actions">
          <button
            type="button"
            className="theme-btn"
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
                animate={{
                  rotate: 0,
                  scale: 1,
                  opacity: 1,
                  transition: { duration: VI_DURATION_ENTER, ease: VI_EASE }
                }}
                exit={{
                  rotate: 45,
                  scale: 0.7,
                  opacity: 0,
                  transition: { duration: VI_DURATION_EXIT, ease: VI_EASE }
                }}
              >
                {scheme === 'dark' ? (
                  <path d="M12 3v2m0 14v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M3 12h2m14 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
                ) : (
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
                )}
              </motion.svg>
            </AnimatePresence>
          </button>

          <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="header-cta">
            Open in Figma
          </a>
        </div>
      </div>
    </header>
  );
}
