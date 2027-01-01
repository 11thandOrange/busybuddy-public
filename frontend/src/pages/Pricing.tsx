import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { SHOPIFY_APP_STORE_URL } from '../lib/constants';

// Mirrors the real plans in BusyBuddy_v2's subscriptionConfig.js exactly
// (maxApps/allowedApps/price/features) - Free only allows Announcement Bar
// and Inactive Tab Message; Starter and Advanced can both use all 6 widgets,
// the difference is how many can be enabled at once (3 vs 6). Plan
// selection happens inside the app after install (see Plan.jsx), not on
// this marketing site, so every tier's CTA leads to the App Store listing.
const TIERS = [
  {
    name: 'Free',
    price: '$0',
    cadence: '/mo',
    blurb: 'Try one widget before you commit to more.',
    features: [
      '1 widget enabled',
      'Announcement Bar or Inactive Tab Message',
      'Basic messaging features',
    ],
    cta: 'Install Free',
    highlight: false,
  },
  {
    name: 'Starter',
    price: '$30',
    cadence: '/mo',
    blurb: 'For stores ready to run more than one widget.',
    features: [
      '3 widgets enabled at once',
      'All 6 widgets available to choose from',
      'Priority support',
    ],
    cta: 'Get Starter',
    highlight: false,
  },
  {
    name: 'Advanced',
    price: '$60',
    cadence: '/mo',
    blurb: 'Every widget, running at the same time.',
    features: ['All 6 widgets enabled at once', 'Complete feature set', '24/7 support'],
    cta: 'Get Advanced',
    highlight: true,
  },
];

export default function Pricing() {
  return (
    <Layout title="Pricing" lead="Simple, transparent pricing. Cancel anytime from inside the app.">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 md:grid-cols-3">
          {TIERS.map((t) => (
            <div
              key={t.name}
              className={`flex flex-col rounded-card p-8 ${
                t.highlight ? 'bg-ink text-cream' : 'bg-card'
              }`}
            >
              <h2 className={`text-2xl ${t.highlight ? 'text-honey' : 'text-accent'}`}>{t.name}</h2>
              <div className="mt-3 font-display text-6xl font-bold">
                {t.price}
                <span className="text-lg">{t.cadence}</span>
              </div>
              <p className={`mt-2 ${t.highlight ? 'text-sand' : 'text-muted'}`}>{t.blurb}</p>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span className={t.highlight ? 'text-honey' : 'text-accent'}>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href={SHOPIFY_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`button mt-8 ${t.highlight ? '!bg-honey !text-ink' : ''}`}
              >
                {t.cta}
              </a>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-muted">
          Have questions before you install?{' '}
          <Link to="/contact" className="font-semibold text-ink underline">
            Contact us
          </Link>
          .
        </p>
      </div>
    </Layout>
  );
}
