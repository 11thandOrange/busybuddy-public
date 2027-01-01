import { Link, NavLink } from 'react-router-dom';
import { useState } from 'react';
import { SHOPIFY_APP_STORE_URL } from '../lib/constants';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/widgets', label: 'Widgets' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/blog', label: 'Blog' },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-20 mx-auto flex h-20 max-w-[1200px] items-center justify-between gap-4 px-6">
      <Link to="/" className="font-display text-2xl font-bold">
        🐝 BusyBuddy
      </Link>

      <nav className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            {l.label}
          </NavLink>
        ))}
        <a
          href={SHOPIFY_APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="button ml-3 !px-5 !py-2.5"
        >
          Get Started
        </a>
      </nav>

      <button
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-button bg-ink p-3 text-cream md:hidden"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {open ? <path d="M6 6l12 12M6 18L18 6" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
        </svg>
      </button>

      {open && (
        <div className="absolute left-4 right-4 top-[76px] z-30 rounded-card bg-card p-4 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {l.label}
              </NavLink>
            ))}
            <a
              href={SHOPIFY_APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="button mt-2"
            >
              Get Started
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
