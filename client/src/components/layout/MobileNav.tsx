import { useRef, useState } from 'react';
import { useLocation } from 'react-router';

import { NAV_LINKS } from '../../app/site';
import { useDismiss } from '../../lib/useDismiss';
import { Container } from './Container';
import { NavItem, AccountLink } from './NavItem';

/**
 * Phones and tablets: a menu button, and the pages in a sheet that drops from the header over
 * the page. Not modal: it closes on Escape (focus back on the button), a tap outside, focus
 * moving elsewhere, and on navigating.
 */
export function MobileNav() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  useDismiss(open, close, wrapperRef, buttonRef);

  // Any navigation (back included) closes it.
  const { key } = useLocation();
  const [openedAt, setOpenedAt] = useState(key);
  if (open && openedAt !== key) setOpen(false);

  return (
    <div ref={wrapperRef} className="wide:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen(!open);
          setOpenedAt(key);
        }}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="mobile-nav"
        className="-mr-2.5 grid size-11 place-items-center text-text"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
          <path
            d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 8h16M4 16h16'}
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <nav
        id="mobile-nav"
        aria-label="Mobile"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--spacing-header))] overflow-y-auto overscroll-contain border-b border-border bg-bg pb-5"
      >
        <Container as="ul" className="text-lede">
          {NAV_LINKS.map((link) => (
            <li key={link.to} className="border-b border-border">
              <NavItem {...link} onNavigate={close} className="w-full py-1.5" />
            </li>
          ))}
          <li className="border-b border-border">
            <AccountLink onNavigate={close} className="w-full py-1.5" />
          </li>
        </Container>
      </nav>
    </div>
  );
}
