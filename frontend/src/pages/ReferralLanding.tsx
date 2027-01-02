import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Card, Field, Notice } from '../components/referral/Bits';
import { getPartnerPublic, startInstall } from '../lib/referrals';

/**
 * Where a partner's link and QR code lead: /r/:code
 *
 * This page exists because a referral link cannot point at the App Store.
 * Shopify passes no referral field through a listing — per their docs the
 * only parameters reaching one are locale, surface_type and surface_detail —
 * so an install arriving from apps.shopify.com can never be credited to
 * anyone. Taking the merchant's store here, parking the code against it and
 * sending them into the app's own OAuth is the one path attribution
 * survives.
 */
export default function ReferralLanding() {
  const { code = '' } = useParams();

  const [partnerName, setPartnerName] = useState<string | null>(null);
  const [store, setStore] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getPartnerPublic(code)
      .then((partner) => setPartnerName(partner.name))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [code]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { install_url } = await startInstall(code, store);
      // The code is now parked against this store, so the OAuth callback can
      // read it back and credit the partner.
      window.location.href = install_url;
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Loading…">
        <p className="mx-auto max-w-xl text-muted">One moment.</p>
      </Layout>
    );
  }

  if (!partnerName) {
    return (
      <Layout title="This link isn't valid" lead="Ask whoever sent it to you for a current one.">
        <div className="mx-auto max-w-xl">
          <Notice>{error}</Notice>
          <a href="https://apps.shopify.com/busybuddy" className="button">
            Find BusyBuddy on the App Store
          </a>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={`${partnerName} recommends BusyBuddy`}
      lead="Bundle discounts, volume pricing, BOGO offers and announcement bars for your Shopify store."
    >
      <div className="mx-auto max-w-xl">
        <Card>
          <Notice>{error}</Notice>

          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <Field label="Your Shopify store" hint="Type your store name, or paste your .myshopify.com domain.">
              <input
                value={store}
                onChange={(e) => setStore(e.target.value)}
                className="input"
                placeholder="your-store.myshopify.com"
                required
                autoFocus
              />
            </Field>

            <button type="submit" className="button" disabled={submitting || !store.trim()}>
              {submitting ? 'Starting install…' : 'Install BusyBuddy'}
            </button>
          </form>

          <p className="mt-4 text-sm text-muted">
            You'll be taken to Shopify to approve the install. Installing through this page is what credits{' '}
            {partnerName} for the referral.
          </p>
        </Card>

        <p className="text-center text-sm text-muted">
          Want to refer merchants yourself?{' '}
          <a href="/partners" className="font-semibold underline">
            Become a partner
          </a>
        </p>
      </div>
    </Layout>
  );
}
