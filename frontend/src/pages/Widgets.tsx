import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { WIDGETS } from '@busybuddy/shared';
import { Layout } from '../components/Layout';
import { DevicePreview } from '../components/DevicePreview';
import { Icon } from '../components/Icon';
import { SHOPIFY_APP_STORE_URL } from '../lib/constants';

export default function Widgets() {
  const location = useLocation();
  const [active, setActive] = useState(0);

  // Deep-link support: /widgets#bundle selects & scrolls to that widget.
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (!hash) return;
    const idx = WIDGETS.findIndex((w) => w.id === hash);
    if (idx >= 0) {
      setActive(idx);
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [location.hash]);

  return (
    <Layout
      title="Widgets"
      lead="Six conversion widgets, each built to lift a specific metric. Hover a card to preview it live."
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,520px)]">
          {/* List */}
          <div className="flex flex-col gap-3">
            {WIDGETS.map((w, i) => (
              <button
                key={w.id}
                id={w.id}
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                aria-pressed={i === active}
                className={`flex items-start gap-4 rounded-card border-2 bg-card p-5 text-left transition-colors ${
                  i === active ? 'border-ink' : 'border-card'
                }`}
              >
                <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-button bg-honey [&_svg]:h-6 [&_svg]:w-6">
                  <Icon svg={w.icon} />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-display text-xl font-bold">{w.name}</span>
                  <span className="text-muted">{w.blurbs[0].d}</span>
                </span>
              </button>
            ))}
          </div>

          {/* Sticky preview */}
          <div className="lg:sticky lg:top-8 lg:self-start">
            <div className="rounded-card bg-card p-6">
              <DevicePreview widget={WIDGETS[active]} />
              <div className="mt-6 grid gap-3">
                {WIDGETS[active].blurbs.map((b, i) => (
                  <div key={i}>
                    <div className="font-semibold">{b.t}</div>
                    <p className="text-muted">{b.d}</p>
                  </div>
                ))}
              </div>
              <a
                href={SHOPIFY_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 button"
              >
                Get {WIDGETS[active].name}
              </a>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
