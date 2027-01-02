import { useCallback, useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import {
  Badge,
  Card,
  DateRange,
  Field,
  Notice,
  Stat,
  StatRow,
  Table,
} from '../components/referral/Bits';
import { copyText, downloadFile } from '../lib/browser';
import {
  dollars,
  formatDate,
  getMyEarnings,
  qrPngUrl,
  type Commission,
  type PartnerView,
  type Payout,
} from '../lib/referrals';

/**
 * A partner's own dashboard: /partners/dashboard
 *
 * Four sections: their link and QR, their totals for any date range, every
 * commission behind those totals, and their payout history.
 *
 * Payout history is not optional. A partner who can't see "paid $324.00 on
 * 14 Jan, ref ABC123" emails to ask, which is the thing this page exists to
 * prevent.
 */

const TOKEN_KEY = 'busybuddy_partner_token';

function SignIn({ onToken, reason }: { onToken: (token: string) => void; reason?: string }) {
  const [token, setToken] = useState('');

  return (
    <Layout title="Partner dashboard" lead="Sign in with the token you were given when you signed up.">
      <div className="mx-auto max-w-md">
        <Card>
          <Notice>{reason}</Notice>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onToken(token.trim());
            }}
            className="flex flex-col gap-5"
          >
            <Field label="Your dashboard token">
              <input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input"
                placeholder="Paste your token"
                required
                autoFocus
              />
            </Field>
            <button type="submit" className="button" disabled={!token.trim()}>
              Sign in
            </button>
          </form>

          <p className="mt-4 text-sm text-muted">
            Lost your token? Email partners@busybuddy.tech and we'll issue a new one.{' '}
            <a href="/partners" className="font-semibold underline">
              Not a partner yet?
            </a>
          </p>
        </Card>
      </div>
    </Layout>
  );
}

function Dashboard({ token, onSignOut }: { token: string; onSignOut: (reason?: string) => void }) {
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState<PartnerView | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await getMyEarnings(token, range.from, range.to));
    } catch (e) {
      const message = (e as Error).message;
      setError(message);
      // A token that no longer works sends them back to sign-in, with the
      // reason - otherwise the form reappears and looks like a glitch.
      if (/Unauthorized/i.test(message)) onSignOut(message);
    }
  }, [token, range.from, range.to, onSignOut]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return (
      <Layout title="Your dashboard">
        <div className="mx-auto max-w-xl">
          <Notice>{error}</Notice>
          {!error && <p className="text-muted">Loading…</p>}
        </div>
      </Layout>
    );
  }

  const { partner, share, totals, commissions, payouts } = data;

  const copyLink = async () => {
    if (await copyText(share.referral_url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Layout
      title={partner.name}
      lead={`${partner.percent}% commission ${
        partner.months ? `for the first ${partner.months} months of each merchant` : 'for as long as each merchant stays'
      }.`}
    >
      <div className="mx-auto max-w-[1000px]">
        <Notice>{error}</Notice>

        <Card title="Your link and QR code">
          <div className="flex flex-wrap items-start gap-8">
            <div className="min-w-[320px] flex-1">
              <p className="mb-4 break-all rounded-lg border border-sand bg-cream px-4 py-3 font-mono text-sm">
                {share.referral_url}
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="button" onClick={copyLink}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => downloadFile(`busybuddy-${partner.code}.svg`, share.qr_svg, 'image/svg+xml')}
                >
                  QR as SVG
                </button>
                <a href={qrPngUrl(partner.code)} download className="button">
                  QR as PNG
                </a>
              </div>
            </div>

            <div
              className="h-[150px] w-[150px] shrink-0 rounded-card border border-sand bg-white p-3 [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: share.qr_svg }}
            />
          </div>
        </Card>

        <Card title="Your earnings">
          <div className="mb-6">
            <DateRange from={range.from} to={range.to} onChange={setRange}>
              <button type="button" className="button" onClick={() => setRange({ from: '', to: '' })}>
                All time
              </button>
            </DateRange>
          </div>

          <StatRow>
            <Stat label="Merchants referred" value={totals.referred_customers} />
            <Stat label="Now paying" value={totals.paying_customers} />
            <Stat label="Earned" value={totals.earned_cents} cents />
            <Stat label="Owed to you" value={totals.owed_cents} cents />
            <Stat label="Paid to you" value={totals.paid_cents} cents />
          </StatRow>
        </Card>

        <Card title="Payout history">
          <Table<Payout>
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDate(r.paid_at ?? r.created_at) },
              { key: 'amount', label: 'Amount', align: 'right', render: (r) => dollars(r.amount_cents) },
              { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
              { key: 'provider', label: 'Paid via', render: (r) => r.provider },
              { key: 'reference', label: 'Reference', render: (r) => r.reference || '—' },
              {
                key: 'covering',
                label: 'Covering',
                render: (r) => `${formatDate(r.period_start)} – ${formatDate(r.period_end)}`,
              },
            ]}
            rows={payouts}
            empty="No payouts yet. Anything owed to you is paid on the next run."
          />
        </Card>

        <Card title="Commissions">
          <Table<Commission>
            columns={[
              { key: 'month', label: 'Month', render: (r) => formatDate(r.period_start) },
              { key: 'merchant', label: 'Merchant', render: (r) => r.customer_name || r.customer_id },
              { key: 'plan', label: 'Plan', render: (r) => r.plan_name ?? '—' },
              { key: 'rate', label: 'Rate', align: 'right', render: (r) => `${r.percent}%` },
              { key: 'amount', label: 'Commission', align: 'right', render: (r) => dollars(r.amount_cents) },
              { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
            ]}
            rows={commissions}
            empty="No commissions in this range yet. A merchant earns you one for every month they pay for."
          />
        </Card>

        <p className="text-center">
          <button type="button" className="button" onClick={() => onSignOut()}>
            Sign out
          </button>
        </p>
      </div>
    </Layout>
  );
}

export default function PartnerDashboardPage() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [reason, setReason] = useState('');

  const save = (value: string) => {
    localStorage.setItem(TOKEN_KEY, value);
    setReason('');
    setToken(value);
  };

  const signOut = useCallback((why?: string) => {
    localStorage.removeItem(TOKEN_KEY);
    setReason(why ?? '');
    setToken('');
  }, []);

  return token ? (
    <Dashboard token={token} onSignOut={signOut} />
  ) : (
    <SignIn onToken={save} reason={reason} />
  );
}
