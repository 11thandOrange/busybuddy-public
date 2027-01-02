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
import {
  dollars,
  formatDate,
  generatePayouts,
  getDashboard,
  getPartnerDetail,
  getSettings,
  reissueToken,
  runAccrual,
  saveSettings,
  settlePayout,
  type AdminPartnerRow,
  type Commission,
  type Payout,
  type Settings,
  type Totals,
} from '../lib/referrals';

/**
 * The referral admin: /referral-admin
 *
 * Every partner, their totals for any date range, the rows behind them,
 * payout generation and settling, and the settings that drive all of it.
 *
 * Gated by the admin API key. It lives on this site rather than inside the
 * Shopify app because a view of every partner's earnings must never render
 * in a merchant's admin.
 */

const KEY = 'busybuddy_admin_key';

function SettingsCard({ apiKey }: { apiKey: string }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSettings(apiKey)
      .then(setSettings)
      .catch((e: Error) => setError(e.message));
  }, [apiKey]);

  if (!settings) {
    return (
      <Card title="Settings">
        <Notice>{error}</Notice>
        {!error && <p className="text-muted">Loading…</p>}
      </Card>
    );
  }

  const update = (key: keyof Settings, raw: string) => {
    const numeric = ['commission_percent', 'commission_months', 'minimum_payout_cents'].includes(key);
    setSettings({ ...settings, [key]: numeric ? Number(raw) : raw });
    setSaved(false);
  };

  const save = async () => {
    setError('');
    try {
      setSettings(await saveSettings(apiKey, settings));
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card title="Settings">
      <Notice>{error}</Notice>
      {saved && <Notice tone="success">Saved. New commissions use these from the next accrual.</Notice>}

      <div className="mb-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Commission rate (%)" hint="The default. A partner can be given their own rate.">
          <input
            type="number"
            min="0"
            max="100"
            value={settings.commission_percent}
            onChange={(e) => update('commission_percent', e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Commission months" hint="0 means commission never stops.">
          <input
            type="number"
            min="0"
            value={settings.commission_months}
            onChange={(e) => update('commission_months', e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Minimum payout (cents)" hint="Below this, a partner is held to the next run.">
          <input
            type="number"
            min="0"
            value={settings.minimum_payout_cents}
            onChange={(e) => update('minimum_payout_cents', e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Payout frequency">
          <select
            value={settings.frequency}
            onChange={(e) => update('frequency', e.target.value)}
            className="input"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="annually">Annually</option>
            <option value="cron">External schedule</option>
          </select>
        </Field>

        <Field
          label="Payout mode"
          hint="Automatic sending needs a payment provider, which isn't built yet."
        >
          <select
            value={settings.payout_mode}
            onChange={(e) => update('payout_mode', e.target.value)}
            className="input"
          >
            <option value="manual">Manual — generate, then I settle each one</option>
          </select>
        </Field>

        <Field label="Payout provider" hint="Stripe and PayPal are not wired up yet.">
          <select
            value={settings.payout_provider}
            onChange={(e) => update('payout_provider', e.target.value)}
            className="input"
          >
            <option value="manual">Manual</option>
          </select>
        </Field>

        <Field label="Admin email" hint="Where run summaries go.">
          <input
            type="email"
            value={settings.admin_email ?? ''}
            onChange={(e) => update('admin_email', e.target.value)}
            className="input"
          />
        </Field>
      </div>

      <button type="button" className="button" onClick={save}>
        Save settings
      </button>
    </Card>
  );
}

function PartnerDetail({
  apiKey,
  code,
  range,
  onClose,
  onSettle,
}: {
  apiKey: string;
  code: string;
  range: { from: string; to: string };
  onClose: () => void;
  onSettle: (payout: Payout) => void;
}) {
  const [detail, setDetail] = useState<{
    totals: Totals;
    commissions: Commission[];
    payouts: Payout[];
  } | null>(null);
  const [newToken, setNewToken] = useState('');
  const [tokenError, setTokenError] = useState('');

  /**
   * A partner who loses their token cannot be helped by looking it up - it
   * is stored unreadable. This issues a new one, shown here once, which you
   * then pass to them. The old one stops working immediately, so it also
   * serves to cut off access.
   */
  const reissue = async () => {
    if (!window.confirm(`Issue ${code} a new token? Their current one stops working immediately.`)) return;
    setTokenError('');
    try {
      const result = await reissueToken(apiKey, code);
      setNewToken(result.token);
    } catch (e) {
      setTokenError((e as Error).message);
    }
  };

  useEffect(() => {
    getPartnerDetail(apiKey, code, range.from, range.to)
      .then(setDetail)
      .catch(() => setDetail(null));
  }, [apiKey, code, range.from, range.to]);

  return (
    <Card title={`Partner ${code}`}>
      <div className="mb-5 flex flex-wrap gap-3">
        <button type="button" className="button" onClick={onClose}>
          Back to all partners
        </button>
        <button type="button" className="button" onClick={reissue}>
          Issue a new dashboard token
        </button>
      </div>

      <Notice>{tokenError}</Notice>
      {newToken && (
        <Notice tone="info">
          New token for {code} — copy it now, it is not shown again:{' '}
          <span className="font-mono break-all">{newToken}</span>
        </Notice>
      )}

      {!detail ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <>
          <StatRow>
            <Stat label="Referred" value={detail.totals.referred_customers} />
            <Stat label="Paying" value={detail.totals.paying_customers} />
            <Stat label="Earned" value={detail.totals.earned_cents} cents />
            <Stat label="Owed" value={detail.totals.owed_cents} cents />
            <Stat label="Paid" value={detail.totals.paid_cents} cents />
          </StatRow>

          <h3 className="font-display mb-3 mt-8 text-lg">Commissions</h3>
          <Table<Commission>
            columns={[
              { key: 'month', label: 'Month', render: (r) => formatDate(r.period_start) },
              { key: 'merchant', label: 'Merchant', render: (r) => r.customer_name || r.customer_id },
              { key: 'plan', label: 'Plan', render: (r) => r.plan_name ?? '—' },
              { key: 'rate', label: 'Rate', align: 'right', render: (r) => `${r.percent}%` },
              { key: 'amount', label: 'Commission', align: 'right', render: (r) => dollars(r.amount_cents) },
              { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
            ]}
            rows={detail.commissions}
          />

          <h3 className="font-display mb-3 mt-8 text-lg">Payouts</h3>
          <Table<Payout>
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDate(r.paid_at ?? r.created_at) },
              { key: 'amount', label: 'Amount', align: 'right', render: (r) => dollars(r.amount_cents) },
              { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
              { key: 'provider', label: 'Via', render: (r) => r.provider },
              { key: 'reference', label: 'Reference', render: (r) => r.reference || '—' },
              {
                key: 'action',
                label: '',
                render: (r) =>
                  r.status === 'pending' ? (
                    <button type="button" className="button" onClick={() => onSettle(r)}>
                      Mark paid
                    </button>
                  ) : null,
              },
            ]}
            rows={detail.payouts}
          />
        </>
      )}
    </Card>
  );
}

function SignIn({ onKey, reason }: { onKey: (key: string) => void; reason?: string }) {
  const [key, setKey] = useState('');

  return (
    <Layout title="Referral admin">
      <div className="mx-auto max-w-md">
        <Card>
          {/* Why the key was rejected. Without it a wrong key just clears
              the field, which reads as the page being broken. */}
          <Notice>{reason}</Notice>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onKey(key.trim());
            }}
            className="flex flex-col gap-5"
          >
            <Field label="Admin API key">
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="input"
                required
                autoFocus
              />
            </Field>
            <button type="submit" className="button" disabled={!key.trim()}>
              Sign in
            </button>
          </form>
        </Card>
      </div>
    </Layout>
  );
}

function Admin({ apiKey, onSignOut }: { apiKey: string; onSignOut: (reason?: string) => void }) {
  const [range, setRange] = useState({ from: '', to: '' });
  const [data, setData] = useState<{ totals: Totals; partners: AdminPartnerRow[] } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await getDashboard(apiKey, range.from, range.to));
    } catch (e) {
      const text = (e as Error).message;
      setError(text);
      // Pass the message on, so the sign-in form can say why.
      if (/Unauthorized/i.test(text)) onSignOut(text);
    }
  }, [apiKey, range.from, range.to, onSignOut]);

  useEffect(() => {
    void load();
  }, [load]);

  const accrue = async () => {
    setBusy('accrual');
    setMessage('');
    try {
      const result = await runAccrual(apiKey);
      setMessage(`Accrual run: ${result.created} commissions written.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const pay = async () => {
    setBusy('payouts');
    setMessage('');
    try {
      const result = await generatePayouts(apiKey, range.from, range.to);
      const held = result.held?.length ?? 0;
      setMessage(
        `${result.created.length} payouts generated${held ? `, ${held} held below the minimum` : ''}.`,
      );
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const settle = async (payout: Payout) => {
    const reference = window.prompt(
      `Reference for the ${dollars(payout.amount_cents)} payout to ${payout.partner_code}?`,
      '',
    );
    if (reference === null) return;

    try {
      await settlePayout(apiKey, payout._id, reference);
      await load();
      setMessage(`Marked ${dollars(payout.amount_cents)} to ${payout.partner_code} as paid.`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (!data) {
    return (
      <Layout title="Referral program">
        <div className="mx-auto max-w-xl">
          <Notice>{error}</Notice>
          {!error && <p className="text-muted">Loading…</p>}
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Referral program">
      <div className="mx-auto max-w-[1200px]">
        <Notice>{error}</Notice>
        {message && <Notice tone="success">{message}</Notice>}

        <Card>
          <DateRange from={range.from} to={range.to} onChange={setRange}>
            <button type="button" className="button" onClick={() => setRange({ from: '', to: '' })}>
              All time
            </button>
            <button type="button" className="button" onClick={accrue} disabled={busy === 'accrual'}>
              {busy === 'accrual' ? 'Running…' : 'Run accrual now'}
            </button>
            <button type="button" className="button" onClick={pay} disabled={busy === 'payouts'}>
              {busy === 'payouts' ? 'Generating…' : 'Generate payouts'}
            </button>
          </DateRange>

          <div className="mt-8">
            <StatRow>
              <Stat label="Merchants referred" value={data.totals.referred_customers} />
              <Stat label="Now paying" value={data.totals.paying_customers} />
              <Stat label="Revenue referred" value={data.totals.revenue_cents} cents />
              <Stat label="Commission earned" value={data.totals.earned_cents} cents />
              <Stat label="Owed to partners" value={data.totals.owed_cents} cents />
              <Stat label="Paid to partners" value={data.totals.paid_cents} cents />
            </StatRow>
          </div>
        </Card>

        {selected ? (
          <PartnerDetail
            apiKey={apiKey}
            code={selected}
            range={range}
            onClose={() => setSelected(null)}
            onSettle={settle}
          />
        ) : (
          <Card title="Partners">
            <Table<AdminPartnerRow>
              onRowClick={(row) => setSelected(row.code)}
              columns={[
                { key: 'name', label: 'Partner', render: (r) => r.name },
                { key: 'code', label: 'Code', render: (r) => r.code },
                { key: 'rate', label: 'Rate', align: 'right', render: (r) => `${r.percent}%` },
                { key: 'referred', label: 'Referred', align: 'right', render: (r) => r.referred_customers },
                { key: 'paying', label: 'Paying', align: 'right', render: (r) => r.paying_customers },
                { key: 'earned', label: 'Earned', align: 'right', render: (r) => dollars(r.earned_cents) },
                { key: 'owed', label: 'Owed', align: 'right', render: (r) => dollars(r.owed_cents) },
                { key: 'paid', label: 'Paid', align: 'right', render: (r) => dollars(r.paid_cents) },
              ]}
              rows={data.partners}
              empty="No partners yet. Send someone the signup page and they appear here."
            />
            <p className="mt-4 text-sm text-muted">
              Click a partner for the commissions and payouts behind their totals.
            </p>
          </Card>
        )}

        <SettingsCard apiKey={apiKey} />

        <p className="text-center">
          <button type="button" className="button" onClick={() => onSignOut()}>
            Sign out
          </button>
        </p>
      </div>
    </Layout>
  );
}

export default function ReferralAdmin() {
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [reason, setReason] = useState('');

  const save = (value: string) => {
    setReason('');
    sessionStorage.setItem(KEY, value);
    setApiKey(value);
  };

  const signOut = useCallback((why?: string) => {
    sessionStorage.removeItem(KEY);
    setApiKey('');
    setReason(why ?? '');
  }, []);

  return apiKey ? (
    <Admin apiKey={apiKey} onSignOut={signOut} />
  ) : (
    <SignIn onKey={save} reason={reason} />
  );
}
