/**
 * Stands in for the BusyBuddy app server's /api/referrals.
 *
 * The real API needs MongoDB, Shopify OAuth and a billed merchant, none of
 * which exist in CI. These tests are about the partner-facing screens: that
 * a referral link names its partner, that signup hands back a link, a QR
 * code and a token, that earnings and payouts are shown, and that a bad
 * token signs you out. The shapes below mirror the real controller.
 */
import http from "http";

const STORE = {
  partners: {
    abc123: { code: "abc123", name: "Jo Partner", active: true, percent: 10, months: 0 },
  },
  token: "partner-token-ok",
};

const TOTALS = {
  referred_customers: 7,
  paying_customers: 4,
  commission_count: 9,
  revenue_cents: 27000,
  earned_cents: 2700,
  paid_cents: 1800,
  owed_cents: 900,
};

const COMMISSIONS = [
  { _id: "c1", month: "2026-11-01T00:00:00.000Z", customer_name: "Acme", plan_name: "Starter",
    percent: 10, amount_cents: 300, status: "paid" },
  { _id: "c2", month: "2026-12-01T00:00:00.000Z", customer_name: "Acme", plan_name: "Starter",
    percent: 10, amount_cents: 300, status: "owed" },
];

const PAYOUTS = [
  { _id: "p1", paid_at: "2026-12-02T00:00:00.000Z", period_start: "2026-11-01T00:00:00.000Z",
    period_end: "2026-11-30T00:00:00.000Z", amount_cents: 1800, status: "paid",
    provider: "manual", reference: "TRANSFER-4471", commission_count: 6 },
];

// A 1x1 QR-ish SVG is enough: the tests check that one is rendered and
// downloadable, not that it scans.
const QR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><rect width="2" height="2" fill="#fff"/><rect width="1" height="1" fill="#000"/></svg>';

// A 1x1 transparent PNG, enough for the download link to have a target.
const QR_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const ADMIN_KEY = "admin-key-ok";

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};
const ok = (res, data) => send(res, 200, { status: "SUCCESS", data });
const err = (res, status, error) => send(res, status, { status: "ERROR", error });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname.replace(/^\/api\/referrals/, "");
  const origin = req.headers.origin;

  // Mirrors the app's referralCors middleware.
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-api-key, x-referral-token");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  }
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  const body = await new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); } });
  });

  const isAdmin = req.headers["x-api-key"] === ADMIN_KEY;
  const isPartner = req.headers["x-referral-token"] === STORE.token;

  // Public: the landing page looks a partner up by code.
  let m = path.match(/^\/([^/]+)$/);
  if (req.method === "GET" && m && !["dashboard", "settings", "me"].includes(m[1])) {
    const partner = STORE.partners[m[1]];
    return partner ? ok(res, partner) : err(res, 404, "Unknown referral code");
  }

  if (req.method === "GET" && /^\/[^/]+\/qr\.svg$/.test(path)) {
    res.writeHead(200, { "Content-Type": "image/svg+xml" });
    return res.end(QR_SVG);
  }

  // Public: start an attributed install. A GET with the store in the query
  // string, matching the real route, which redirects unless json=true.
  m = path.match(/^\/([^/]+)\/start$/);
  if (req.method === "GET" && m) {
    if (!STORE.partners[m[1]]) return err(res, 404, "Unknown referral code");

    const raw = (url.searchParams.get("shop") || url.searchParams.get("store") || "").trim();
    if (!raw) return err(res, 400, "Enter your Shopify store");

    const host = raw.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!/^[a-z0-9][a-z0-9-]*(\.myshopify\.com)?$/i.test(host))
      return err(res, 400, "That does not look like a Shopify store address");

    const shop = host.replace(/\.myshopify\.com$/i, "");
    const install_url = `https://busybuddy.tech/api/auth?shop=${shop}.myshopify.com`;
    if (url.searchParams.get("json") === "true")
      return ok(res, { customer_id: `${shop}.myshopify.com`, install_url });
    res.writeHead(302, { Location: install_url });
    return res.end();
  }

  // Public: self-serve signup, no approval step.
  if (req.method === "POST" && path === "/signup") {
    if (!body.name) return err(res, 400, "Name is required");
    if (!body.email || !body.email.includes("@")) return err(res, 400, "A valid email is required");
    if (body.email === "taken@example.com") return err(res, 400, "A partner with that email already exists");
    return send(res, 201, { status: "SUCCESS", data: {
      code: "newcode99",
      token: "tok_secret_999",
      name: body.name,
      email: body.email,
      percent: 10,
      months: 0,
      referral_url: "https://getbusybuddy.com/r/newcode99",
      qr_svg: QR_SVG,
      qr_png: QR_PNG,
      email_sent: false,
    } });
  }

  // Partner: their own earnings.
  if (req.method === "GET" && path === "/me") {
    if (!isPartner) return err(res, 401, "Unauthorized - invalid partner token");
    return ok(res, {
      partner: {
        code: "abc123", name: "Jo Partner", email: "jo@example.com",
        percent: 10, months: 0, payout_method: "manual", payout_destination: "",
      },
      share: {
        referral_url: "https://getbusybuddy.com/r/abc123",
        qr_svg: QR_SVG,
        qr_png: QR_PNG,
      },
      range: { from: null, to: null },
      totals: TOTALS, commissions: COMMISSIONS, payouts: PAYOUTS,
    });
  }

  // Admin.
  if (req.method === "GET" && path === "/dashboard") {
    if (!isAdmin) return err(res, 401, "Unauthorized - invalid or missing API key");
    return ok(res, {
      range: { from: null, to: null },
      totals: TOTALS,
      partners: [{ code: "abc123", name: "Jo Partner", email: "jo@example.com",
        active: true, percent: 10, months: 0,
        referral_url: "https://getbusybuddy.com/r/abc123", ...TOTALS }],
    });
  }

  m = path.match(/^\/([^/]+)\/detail$/);
  if (req.method === "GET" && m) {
    if (!isAdmin) return err(res, 401, "Unauthorized - invalid or missing API key");
    return ok(res, { code: m[1], range: { from: null, to: null },
      totals: TOTALS, commissions: COMMISSIONS, payouts: PAYOUTS });
  }

  m = path.match(/^\/([^/]+)\/reissue-token$/);
  if (req.method === "POST" && m) {
    if (!isAdmin) return err(res, 401, "Unauthorized - invalid or missing API key");
    if (!STORE.partners[m[1]]) return err(res, 404, "Unknown referral code");
    return ok(res, { code: m[1], name: "Jo Partner", email: "jo@example.com", token: "a".repeat(48) });
  }

  if (path === "/settings") {
    if (!isAdmin) return err(res, 401, "Unauthorized - invalid or missing API key");
    return ok(res, { commission_percent: 10, commission_months: 0, frequency: "monthly",
      payout_mode: "manual", payout_provider: "manual", minimum_payout_cents: 0, admin_email: "" });
  }

  return err(res, 404, "Not found");
});

const port = Number(process.env.STUB_API_PORT || 39701);
server.listen(port, () => console.log(`stub referral api on ${port}`));
