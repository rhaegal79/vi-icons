import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FIGMA_URL,
  GITHUB_REPO_URL,
  useIconExplorer
} from '../context/IconExplorerContext';
import { VI_DURATION_ENTER, VI_DURATION_EXIT, VI_EASE, createViLayerVariants } from '../lib/motion';

const ACCESS_BACKDROP = createViLayerVariants('backdrop');
const ACCESS_CONTAINER = createViLayerVariants('container', { y: 10, scale: 0.98 });
const ACCESS_CONTENT = createViLayerVariants('content', { y: 6 });

const DS_BASE_URL = 'http://localhost:5174';
const FIGMA_SYSTEM_URL =
  'https://www.figma.com/design/bvsUSCCHjHugSou93igOWZ/TC-%7C--Design-System?node-id=0-1';

const PRODUCT_ITEMS = [
  {
    id: 'developers',
    title: 'Vi for Developers',
    description: 'React, Vue, Angular, Tailwind & CSS packages',
    href: `${DS_BASE_URL}/#developers`,
    current: false
  },
  {
    id: 'vibe-coders',
    title: 'Vi for Vibe Coders',
    description: 'Copyable AI prompts, token rules & snippets',
    href: `${DS_BASE_URL}/#vibe-coders`,
    current: false
  },
  {
    id: 'designers',
    title: 'Vi for Designers',
    description: 'Token-bound Figma library, grids & squircles',
    href: `${DS_BASE_URL}/#designers`,
    current: false
  },
  {
    id: 'icons',
    title: 'Vi Icon Pack',
    description: '1,495 UI icons + 1,224 brand, flag & file assets',
    href: '#library',
    current: true
  }
];

const MIDDLE_LINKS = [
  { id: 'features', label: 'Features', href: `${DS_BASE_URL}/#features` },
  { id: 'components', label: 'Design System', href: `${DS_BASE_URL}/#buttons` },
  { id: 'docs', label: 'Docs', href: `${DS_BASE_URL}/#docs` },
  { id: 'contact', label: 'Contact', href: `${DS_BASE_URL}/#contact` }
];

export function TopHeader() {
  const { scheme, toggleTheme } = useIconExplorer();
  const [freeAccessOpen, setFreeAccessOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuListRef = useRef<HTMLUListElement>(null);
  const dropdownItemRef = useRef<HTMLLIElement>(null);
  const dropdownBtnRef = useRef<HTMLButtonElement>(null);
  const submenuRef = useRef<HTMLUListElement>(null);
  const accessDialogRef = useRef<HTMLDialogElement>(null);

  const [isWide, setIsWide] = useState(true);
  const [submenuOpen, setSubmenuOpen] = useState(false);

  const isWideRef = useRef(true);
  const lastHeaderWidthRef = useRef(0);
  const hoverPreviewRef = useRef(false);
  const menuId = `vi-icons-menu-${useId().replace(/:/g, '')}`;
  const submenuId = `vi-icons-products-${useId().replace(/:/g, '')}`;

  const openRef = useRef(freeAccessOpen);
  openRef.current = freeAccessOpen;

  useEffect(() => {
    const dialog = accessDialogRef.current;
    if (!dialog) return;
    if (freeAccessOpen && !dialog.open) dialog.showModal();
  }, [freeAccessOpen]);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menuList = menuListRef.current;
    const submenu = submenuRef.current;
    const trigger = dropdownBtnRef.current;
    if (!header || !inner || !menuList || !submenu || !trigger) return;

    const applyMode = (wide: boolean) => {
      const wasMenuOpen = menuList.matches(':popover-open');
      isWideRef.current = wide;
      setIsWide(wide);
      header.classList.toggle('is-wide', wide);

      if (wide) {
        menuList.removeAttribute('popover');
        submenu.setAttribute('popover', 'auto');
        submenu.hidden = false;
      } else {
        menuList.setAttribute('popover', 'auto');
        submenu.removeAttribute('popover');
        submenu.hidden = true;
        setSubmenuOpen(false);
        trigger.setAttribute('aria-expanded', 'false');
        if (wasMenuOpen) {
          try {
            (menuList as HTMLElement & { showPopover?: () => void }).showPopover?.();
          } catch {
            // ignore
          }
        }
      }
    };

    const measure = (force = false) => {
      const w = header.clientWidth;
      if (!force && !isWideRef.current && w <= lastHeaderWidthRef.current) return;
      lastHeaderWidthRef.current = w;

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menuList.removeAttribute('popover');
      submenu.removeAttribute('popover');
      submenu.hidden = true;

      const fits = inner.scrollWidth <= inner.clientWidth + 1;
      applyMode(fits);

      window.requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    measure(true);
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(header);
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const submenu = submenuRef.current;
    const trigger = dropdownBtnRef.current;
    if (!submenu || !trigger) return;

    const positionFallback = () => {
      if (CSS.supports('position-area', 'block-end')) return;
      const tRect = trigger.getBoundingClientRect();
      const sRect = submenu.getBoundingClientRect();
      let top = tRect.bottom + 10;
      if (top + sRect.height > window.innerHeight - 12) {
        top = Math.max(12, tRect.top - sRect.height - 10);
      }
      const left = Math.max(
        12,
        Math.min(window.innerWidth - sRect.width - 12, tRect.left + tRect.width / 2 - sRect.width / 2)
      );
      submenu.style.top = `${top}px`;
      submenu.style.left = `${left}px`;
    };

    const onToggle = (ev: Event) => {
      const e = ev as Event & { newState?: string };
      const open = e.newState === 'open';
      setSubmenuOpen(open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) hoverPreviewRef.current = false;
      else if (isWideRef.current) window.requestAnimationFrame(positionFallback);
    };

    submenu.addEventListener('toggle', onToggle);
    return () => submenu.removeEventListener('toggle', onToggle);
  }, []);

  const hideWideSubmenu = () => {
    const submenu = submenuRef.current;
    if (!submenu || !isWideRef.current) return;
    try {
      if (submenu.matches(':popover-open')) {
        (submenu as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
      }
    } catch {
      // ignore
    }
  };

  const hideMobileMenu = () => {
    const menuList = menuListRef.current;
    if (!menuList || isWideRef.current) return;
    try {
      if (menuList.matches(':popover-open')) {
        (menuList as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
      }
    } catch {
      // ignore
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLLIElement>) => {
    if (!isWideRef.current) return;
    if (!window.matchMedia('(hover: hover)').matches || e.pointerType === 'touch') return;
    const submenu = submenuRef.current;
    const trigger = dropdownBtnRef.current;
    if (!submenu || !trigger) return;
    try {
      if (!submenu.matches(':popover-open')) {
        hoverPreviewRef.current = true;
        (submenu as HTMLElement & { showPopover?: (opts?: { source?: HTMLElement }) => void }).showPopover?.({
          source: trigger
        });
      }
    } catch {
      try {
        (submenu as HTMLElement & { showPopover?: () => void }).showPopover?.();
      } catch {
        // ignore
      }
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLLIElement>) => {
    if (!isWideRef.current || e.pointerType === 'touch') return;
    if (hoverPreviewRef.current) {
      hideWideSubmenu();
      hoverPreviewRef.current = false;
    }
  };

  const handleDropdownClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const submenu = submenuRef.current;
    const trigger = dropdownBtnRef.current;
    if (!submenu || !trigger) return;

    if (isWideRef.current) {
      if (hoverPreviewRef.current && submenu.matches(':popover-open')) {
        e.preventDefault();
        hoverPreviewRef.current = false;
      }
      return;
    }

    e.preventDefault();
    const nextOpen = submenu.hidden;
    submenu.hidden = !nextOpen;
    setSubmenuOpen(nextOpen);
    trigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  };

  const handleDropdownFocusOut = (e: React.FocusEvent<HTMLLIElement>) => {
    if (!isWideRef.current) return;
    const next = e.relatedTarget as Node | null;
    if (next && dropdownItemRef.current?.contains(next)) return;
    hideWideSubmenu();
  };

  return (
    <>
      <header ref={headerRef} className="site-topbar is-wide">
        <div ref={innerRef} className="site-topbar-inner">
          {/* Left: Logo + Brand Name -> Landing */}
          <a href={`${DS_BASE_URL}/#home`} className="site-brand" id="top">
            <span className="site-brand-dot" aria-hidden="true">Vi</span>
            <span className="site-brand-name">Vi Design</span>
          </a>

          {/* Middle: Floating Pill Capsule (zero icons inside pill items) */}
          <nav ref={navRef} className="site-nav" aria-label="Primary">
            <button
              className="site-menu-button"
              type="button"
              {...({
                popovertarget: menuId,
                popovertargetaction: 'toggle'
              } as Record<string, string>)}
              aria-controls={menuId}
              aria-label="Open navigation menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <span>Menu</span>
            </button>

            <ul ref={menuListRef} id={menuId} className="site-nav-pill">
              <li
                ref={dropdownItemRef}
                className="site-nav-dropdown"
                onPointerEnter={handlePointerEnter}
                onPointerLeave={handlePointerLeave}
                onBlur={handleDropdownFocusOut}
              >
                <button
                  ref={dropdownBtnRef}
                  type="button"
                  className="site-nav-item site-nav-trigger is-current"
                  aria-expanded={submenuOpen}
                  aria-controls={submenuId}
                  {...(isWide ? ({ popovertarget: submenuId } as Record<string, string>) : {})}
                  onClick={handleDropdownClick}
                >
                  <span>Products</span>
                  <svg
                    className="site-nav-chevron"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                <ul ref={submenuRef} id={submenuId} className="site-dropdown-list">
                  {PRODUCT_ITEMS.map((item) => (
                    <li key={item.id}>
                      <a
                        href={item.href}
                        className="site-dropdown-link"
                        aria-current={item.current ? 'page' : undefined}
                        onClick={() => {
                          hideWideSubmenu();
                          hideMobileMenu();
                        }}
                      >
                        <span className="site-dropdown-title">{item.title}</span>
                        <span className="site-dropdown-desc">{item.description}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </li>

              {MIDDLE_LINKS.map((link) => (
                <li key={link.id}>
                  <a href={link.href} className="site-nav-item">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right: Theme Toggle + Get Free Access */}
          <div className="site-topbar-right">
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

            <button
              type="button"
              className={`site-access-cta${user ? ' is-signed-in' : ''}`}
              onClick={() => setFreeAccessOpen(true)}
              aria-label={user ? `Account menu for ${user.name}` : 'Jump in — Sign in or create account'}
            >
              {user ? (
                <>
                  <span className="site-enter-avatar" aria-hidden="true">
                    {user.name.trim().charAt(0).toUpperCase() || 'V'}
                  </span>
                  <span className="site-enter-user">{user.name.trim().split(/\s+/)[0]}</span>
                </>
              ) : (
                'Jump in'
              )}
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={accessDialogRef}
        className="access-dialog access-dialog-animated"
        aria-labelledby="vi-icons-access-title"
        onCancel={(e) => {
          e.preventDefault();
          setFreeAccessOpen(false);
        }}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!openRef.current && accessDialogRef.current?.open) {
              accessDialogRef.current.close();
            }
          }}
        >
          {freeAccessOpen && (
            <div key="vi-icons-access-layers" className="access-modal-viewport">
              <motion.div
                className="access-modal-backdrop"
                aria-hidden="true"
                onClick={() => setFreeAccessOpen(false)}
                variants={ACCESS_BACKDROP}
                initial="hidden"
                animate="visible"
                exit="exit"
              />
              <motion.div
                className="access-dialog-card"
                variants={ACCESS_CONTAINER}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <motion.div
                  className="access-dialog-inner"
                  variants={ACCESS_CONTENT}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <div className="access-dialog-head">
                    <div>
                      <span className="access-eyebrow">
                        {user ? 'Vi Pass · Active' : 'Vi Pass · Open Access'}
                      </span>
                      <h2 id="vi-icons-access-title">
                        {user
                          ? `Welcome back, ${user.name.split(/\s+/)[0]}`
                          : mode === 'signin'
                            ? 'Sign in to Vi'
                            : 'Create your Vi pass'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="access-close-btn"
                      onClick={() => setFreeAccessOpen(false)}
                      aria-label="Close modal"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {user ? (
                    <>
                      <div className="auth-pass-card">
                        <div className="auth-pass-identity">
                          <span className="auth-pass-avatar" aria-hidden="true">
                            {user.name.trim().charAt(0).toUpperCase() || 'V'}
                          </span>
                          <div>
                            <strong>{user.name}</strong>
                            <small>{user.email}</small>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="auth-signout-btn"
                          onClick={() => {
                            setUser(null);
                            setFreeAccessOpen(false);
                          }}
                        >
                          Sign out
                        </button>
                      </div>

                      <div className="access-dialog-links">
                        <a href={FIGMA_SYSTEM_URL} target="_blank" rel="noreferrer" className="access-link-row">
                          <span>
                            <strong>Figma Design System</strong>
                            <small>Variables, grids, squircles &amp; all component masters</small>
                          </span>
                          <span aria-hidden="true">↗</span>
                        </a>
                        <a href={`${DS_BASE_URL}/#buttons`} className="access-link-row">
                          <span>
                            <strong>Interactive Component Studios</strong>
                            <small>13 live component sandboxes with 6 code targets</small>
                          </span>
                          <span aria-hidden="true">→</span>
                        </a>
                        <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="access-link-row">
                          <span>
                            <strong>Vi Icon Pack in Figma</strong>
                            <small>1,495 UI icons + File Types, Apps, Flags, Payments &amp; Cursors</small>
                          </span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mode === 'signin'}
                          className={`auth-mode-tab${mode === 'signin' ? ' is-active' : ''}`}
                          onClick={() => setMode('signin')}
                        >
                          Sign in
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mode === 'signup'}
                          className={`auth-mode-tab${mode === 'signup' ? ' is-active' : ''}`}
                          onClick={() => setMode('signup')}
                        >
                          Create account
                        </button>
                      </div>

                      <form
                        className="auth-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const cleanEmail = email.trim();
                          if (!cleanEmail || !password) return;
                          const derivedName =
                            mode === 'signup' && name.trim()
                              ? name.trim()
                              : cleanEmail.split('@')[0] || 'Maker';
                          setUser({ name: derivedName, email: cleanEmail });
                          setPassword('');
                          setShowPw(false);
                          setFreeAccessOpen(false);
                        }}
                      >
                        {mode === 'signup' && (
                          <div className="auth-field">
                            <label htmlFor="vi-icons-auth-name">Name</label>
                            <input
                              id="vi-icons-auth-name"
                              name="fullname"
                              type="text"
                              autoComplete="name"
                              enterKeyHint="next"
                              placeholder="Your name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className="auth-input"
                              required
                            />
                          </div>
                        )}

                        <div className="auth-field">
                          <label htmlFor="vi-icons-auth-email">Email</label>
                          <input
                            id="vi-icons-auth-email"
                            name="email"
                            type="email"
                            autoComplete="username"
                            spellCheck={false}
                            enterKeyHint="next"
                            placeholder="you@domain.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="auth-input"
                            required
                          />
                        </div>

                        <div className="auth-field">
                          <div className="auth-label-row">
                            <label htmlFor="vi-icons-auth-password">Password</label>
                            {mode === 'signin' && (
                              <span className="auth-hint">Forgot password?</span>
                            )}
                          </div>
                          <div className="auth-pw-wrap">
                            <input
                              id="vi-icons-auth-password"
                              name="password"
                              type={showPw ? 'text' : 'password'}
                              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                              enterKeyHint="done"
                              placeholder={mode === 'signin' ? 'Enter your password' : 'Create a strong password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="auth-input auth-pw-input"
                              required
                            />
                            <button
                              type="button"
                              className="auth-pw-toggle"
                              aria-pressed={showPw}
                              aria-label={showPw ? 'Hide password' : 'Show password'}
                              onClick={() => setShowPw((v) => !v)}
                            >
                              {showPw ? 'Hide' : 'Show'}
                            </button>
                          </div>
                        </div>

                        <button type="submit" className="auth-submit-btn">
                          {mode === 'signin' ? 'Sign in' : 'Create account'}
                        </button>
                      </form>

                      <div className="auth-divider" aria-hidden="true">
                        <span>or continue with</span>
                      </div>

                      <div className="auth-oauth-row">
                        <button
                          type="button"
                          className="auth-oauth-btn"
                          onClick={() => {
                            setUser({ name: 'GitHub Guest', email: 'guest@github.local' });
                            setFreeAccessOpen(false);
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                          </svg>
                          <span>GitHub</span>
                        </button>
                        <button
                          type="button"
                          className="auth-oauth-btn"
                          onClick={() => {
                            setUser({ name: 'Google Guest', email: 'guest@google.local' });
                            setFreeAccessOpen(false);
                          }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
                          </svg>
                          <span>Google</span>
                        </button>
                      </div>

                      <div className="auth-quick-row">
                        <a href={FIGMA_SYSTEM_URL} target="_blank" rel="noreferrer">
                          Figma Library ↗
                        </a>
                        <a href={`${DS_BASE_URL}/#buttons`}>Design System →</a>
                        <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
                          GitHub ↗
                        </a>
                      </div>
                    </>
                  )}
                </motion.div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </dialog>
    </>
  );
}
