import { useState } from 'react';
import { Layout } from '../components/Layout';
import { Card, Field, Notice } from '../components/referral/Bits';
import { copyText, downloadFile } from '../lib/browser';
import { signUp, qrPngUrl, type NewPartner } from '../lib/referrals';

/**
 * Partner signup: /partners
 *
 * Self-serve, with no approval step. The code and token come back in the
 * response that creates the partner, so they can start sharing their link
 * the moment this form returns — which is the point of the page.
 */

function Welcome({ partner }: { partner: NewPartner }) {
  const [copied, setCopied] = useState('');

  const copy = async (what: string, value: string) => {
    if (await copyText(value)) {
      setCopied(what);
      setTimeout(() => setCopied(''), 2000);
    }
  };

  return (
    <Layout
      title="You're a BusyBuddy partner"
      lead={`Earn ${partner.percent}% ${
        partner.months ? `for the first ${partner.months} months of` : 'for as long as'
      } every merchant you refer stays subscribed.`}
    >
      <div className="mx-auto max-w-xl">
        <Card title="Your referral link">
          <p className="mb-4 break-all rounded-lg border border-sand bg-cream px-4 py-3 font-mono text-sm">
            {partner.referral_url}
          </p>
          <button type="button" className="button" onClick={() => copy('link', partner.referral_url)}>
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </button>
        </Card>

        <Card title="Your QR code">
          <p className="mb-4 text-sm text-muted">
            Scanning this goes to the same page as your link, so it credits you either way. Put it on a card, a
            flyer, or a screen.
          </p>

          <div
            className="mb-4 h-[200px] w-[200px] rounded-card border border-sand bg-white p-4 [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: partner.qr_svg }}
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="button"
              onClick={() => downloadFile(`busybuddy-${partner.code}.svg`, partner.qr_svg, 'image/svg+xml')}
            >
              Download SVG
            </button>
            <a href={qrPngUrl(partner.code)} download className="button">
              Download PNG
            </a>
          </div>
        </Card>

        <Card title="Your dashboard token">
          <Notice tone="info">
            This is the only copy. Save it now — it's how you sign in to see your earnings, and it can't be shown
            again.
          </Notice>

          <p className="mb-4 break-all rounded-lg border border-sand bg-cream px-4 py-3 font-mono text-sm">
            {partner.token}
          </p>

          <div className="flex flex-wrap gap-3">
            <button type="button" className="button" onClick={() => copy('token', partner.token)}>
              {copied === 'token' ? 'Copied' : 'Copy token'}
            </button>
            <a href="/partners/dashboard" className="button">
              Go to your dashboard
            </a>
          </div>

          {partner.email_sent === false && (
            <p className="mt-4 text-sm text-muted">
              We couldn't email these to you, so copy them from here before you leave the page.
            </p>
          )}
        </Card>
      </div>
    </Layout>
  );
}

export default function PartnerSignup() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    payout_method: 'manual',
    payout_destination: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [partner, setPartner] = useState<NewPartner | null>(null);

  const update = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      setPartner(await signUp(form));
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  if (partner) return <Welcome partner={partner} />;

  return (
    <Layout
      title="Become a BusyBuddy partner"
      lead="Refer Shopify merchants and earn commission on every one that subscribes. No approval needed — you get your link straight away."
    >
      <div className="mx-auto max-w-xl">
        <Card>
          <Notice>{error}</Notice>

          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <Field label="Your name or business">
              <input
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                className="input"
                placeholder="Ada Merchant"
                required
                autoFocus
              />
            </Field>

            <Field label="Email" hint="Where we send your link and your payout notices.">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className="input"
                placeholder="ada@example.com"
                required
              />
            </Field>

            <Field label="Phone (optional)">
              <input
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                className="input"
              />
            </Field>

            <Field label="How you want to be paid">
              <select
                value={form.payout_method}
                onChange={(e) => update('payout_method', e.target.value)}
                className="input"
              >
                <option value="manual">Bank transfer or other arrangement</option>
                <option value="paypal">PayPal</option>
                <option value="stripe">Stripe</option>
              </select>
            </Field>

            <Field
              label="Payment details (optional)"
              hint="A PayPal address, or however you'd like to receive payouts. You can add this later."
            >
              <input
                value={form.payout_destination}
                onChange={(e) => update('payout_destination', e.target.value)}
                className="input"
              />
            </Field>

            <button type="submit" className="button" disabled={submitting}>
              {submitting ? 'Creating your account…' : 'Get my referral link'}
            </button>
          </form>
        </Card>
      </div>
    </Layout>
  );
}
