/**
 * Client for the referral program's API.
 *
 * The API lives on the BusyBuddy app server, not this site: it is the side
 * that holds the database, runs Shopify OAuth, and knows what a merchant
 * pays. These pages are here because a referral link handed to strangers
 * should read getbusybuddy.com, and because a partner's earnings must never
 * render inside a merchant's Shopify admin.
 *
 * So every call below is cross-origin. The app server allows this site's
 * exact origins on /api/referrals and nothing else.
 */

const APP_API =
  (import.meta.env.VITE_APP_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  'https://busybuddy.tech';

/** All money from the API is integer cents. Never a float. */
export const dollars = (cents: number | undefined): string => {
  const value = Number(cents ?? 0);
  const sign = value < 0 ? '-' : '';
  return `${sign}$${(Math.abs(value) / 100).toFixed(2)}`;
};

export const formatDate = (value?: string | null): string =>
  value
    ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export interface Totals {
  referred_customers: number;
  paying_customers: number;
  commission_count: number;
  revenue_cents: number;
  earned_cents: number;
  paid_cents: number;
  owed_cents: number;
}

export interface Commission {
  _id: string;
  period_start: string;
  customer_id: string;
  customer_name?: string;
  plan_name?: string;
  percent: number;
  amount_cents: number;
  status: 'owed' | 'paid';
}

export interface Payout {
  _id: string;
  partner_code: string;
  created_at: string;
  paid_at?: string | null;
  period_start: string;
  period_end: string;
  amount_cents: number;
  status: 'pending' | 'paid' | 'failed';
  provider: string;
  reference?: string | null;
}

export interface NewPartner {
  code: string;
  token: string;
  name: string;
  email: string;
  percent: number;
  months: number;
  referral_url: string;
  qr_svg: string;
  qr_png: string;
  email_sent?: boolean;
}

export interface PartnerView {
  partner: {
    code: string;
    name: string;
    email: string;
    percent: number;
    months: number;
    payout_method: string;
  };
  share: { referral_url: string; qr_svg: string; qr_png: string };
  totals: Totals;
  commissions: Commission[];
  payouts: Payout[];
}

export interface AdminPartnerRow extends Totals {
  code: string;
  name: string;
  email: string;
  active: boolean;
  percent: number;
  months: number;
  referral_url: string;
}

class ApiError extends Error {}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${APP_API}/api/referrals${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError('Could not reach BusyBuddy. Please try again.');
  }

  const text = await response.text();
  const body = text ? JSON.parse(text) : {};

  if (!response.ok || body.status === 'ERROR') {
    throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  }
  return body.data as T;
}

/** Builds a query string from a date range, leaving out blank ends. */
const rangeQuery = (from?: string, to?: string): string => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return query ? `?${query}` : '';
};

// ---- Public ----

/** Who a referral link belongs to, so the landing page can say who sent them. */
export const getPartnerPublic = (code: string) =>
  call<{ code: string; name: string; referral_url: string }>(`/${encodeURIComponent(code)}`);

/**
 * Parks the partner's code against the merchant's store and returns where to
 * send them to install. That URL is on the app server, absolute, because
 * this page is on another domain.
 */
export const startInstall = (code: string, store: string) =>
  call<{ customer_id: string; install_url: string }>(
    `/${encodeURIComponent(code)}/start?json=true&shop=${encodeURIComponent(store)}`,
  );

/** Self-serve signup. The code and token come back in this response. */
export const signUp = (payload: Record<string, string>) =>
  call<NewPartner>('/signup', { method: 'POST', body: JSON.stringify(payload) });

/** Where to download a partner's QR as a PNG. */
export const qrPngUrl = (code: string) => `${APP_API}/api/referrals/${encodeURIComponent(code)}/qr.png`;

// ---- Partner ----

export const getMyEarnings = (token: string, from?: string, to?: string) =>
  call<PartnerView>(`/me${rangeQuery(from, to)}`, { headers: { 'x-referral-token': token } });

// ---- Admin ----

export const getDashboard = (key: string, from?: string, to?: string) =>
  call<{ totals: Totals; partners: AdminPartnerRow[] }>(`/dashboard${rangeQuery(from, to)}`, {
    headers: { 'x-api-key': key },
  });

export const getPartnerDetail = (key: string, code: string, from?: string, to?: string) =>
  call<{ code: string; totals: Totals; commissions: Commission[]; payouts: Payout[] }>(
    `/${encodeURIComponent(code)}/detail${rangeQuery(from, to)}`,
    { headers: { 'x-api-key': key } },
  );

export const runAccrual = (key: string) =>
  call<{ created: number }>('/accrual/run', {
    method: 'POST',
    headers: { 'x-api-key': key },
    body: '{}',
  });

export const generatePayouts = (key: string, from?: string, to?: string) =>
  call<{ created: Payout[]; held: { partner_code: string; amount_cents: number }[] }>(
    '/payouts/generate',
    { method: 'POST', headers: { 'x-api-key': key }, body: JSON.stringify({ from, to }) },
  );

export const settlePayout = (key: string, id: string, reference: string) =>
  call<Payout>(`/payouts/${encodeURIComponent(id)}/settle`, {
    method: 'POST',
    headers: { 'x-api-key': key },
    body: JSON.stringify({ reference }),
  });

/**
 * Issues a partner a new dashboard token, invalidating the old one.
 *
 * The only recovery for a partner who lost theirs: a token is shown once and
 * never stored readably.
 */
export const reissueToken = (key: string, code: string) =>
  call<{ code: string; name: string; email: string; token: string }>(
    `/${encodeURIComponent(code)}/reissue-token`,
    { method: 'POST', headers: { 'x-api-key': key }, body: '{}' },
  );

export interface Settings {
  commission_percent: number;
  commission_months: number;
  frequency: string;
  payout_mode: string;
  payout_provider: string;
  minimum_payout_cents: number;
  admin_email?: string;
}

export const getSettings = (key: string) =>
  call<Settings>('/settings', { headers: { 'x-api-key': key } });

export const saveSettings = (key: string, patch: Partial<Settings>) =>
  call<Settings>('/settings', {
    method: 'PUT',
    headers: { 'x-api-key': key },
    body: JSON.stringify(patch),
  });
