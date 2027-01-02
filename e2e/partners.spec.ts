import { test, expect } from '@playwright/test';

/**
 * The four partner-facing screens, driven as a partner or an admin would.
 *
 * What these protect: a partner must be able to sign up unaided, walk away
 * with a link and a QR code, and later see what they are owed and what they
 * have been paid. If any of that breaks, nobody refers anyone.
 */

const PARTNER_TOKEN = 'partner-token-ok';
const ADMIN_KEY = 'admin-key-ok';

test.describe('referral landing page', () => {
  test('names the partner who referred you and sends you into the app', async ({ page }) => {
    await page.goto('/r/abc123');

    // The partner's name is the whole point: it is what makes the link feel
    // like a recommendation rather than an ad.
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Jo Partner');

    await page.getByPlaceholder('your-store.myshopify.com').fill('acme');
    const [request] = await Promise.all([
      page.waitForRequest((r) => r.url().includes('/start')),
      page.getByRole('button', { name: 'Install BusyBuddy' }).click(),
    ]);

    // The store goes in the query string and json=true asks for the install
    // URL rather than a redirect, which is what the API actually serves.
    const url = new URL(request.url());
    expect(url.searchParams.get('shop')).toBe('acme');
    expect(url.searchParams.get('json')).toBe('true');
    expect(url.pathname).toContain('/api/referrals/abc123/start');
  });

  test('rejects something that is not a store address', async ({ page }) => {
    await page.goto('/r/abc123');
    await page.getByPlaceholder('your-store.myshopify.com').fill('not a store!!');
    await page.getByRole('button', { name: 'Install BusyBuddy' }).click();

    await expect(page.getByText(/does not look like a Shopify store/i)).toBeVisible();
  });

  test('says so plainly when the code is not a partner', async ({ page }) => {
    await page.goto('/r/nosuchcode');
    await expect(page.getByText(/unknown referral code/i)).toBeVisible();
  });

  test('survives a deep link, which GitHub Pages only does via the 404 fallback', async ({ page }) => {
    // A referral link is always a deep link - nobody arrives at the site
    // root. Without the SPA fallback every link a partner hands out 404s.
    const response = await page.goto('/r/abc123');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Jo Partner');
  });
});

test.describe('partner signup', () => {
  test('hands a new partner their link, QR code and token, with no approval step', async ({ page }) => {
    await page.goto('/partners');

    await page.getByPlaceholder('Ada Merchant').fill('New Partner');
    await page.getByPlaceholder('ada@example.com').fill('new@example.com');
    await page.getByRole('button', { name: 'Get my referral link' }).click();

    // The link is on the marketing domain, not the app's: it is handed to
    // strangers, and it must reach a page that exists.
    await expect(page.getByText('https://getbusybuddy.com/r/newcode99')).toBeVisible();

    const qrCard = page.locator('section, div').filter({ hasText: 'Your QR code' }).last();
    await expect(qrCard.locator('svg')).toHaveCount(1);

    // Shown once and never again, so the screen has to say so.
    await expect(page.getByText('tok_secret_999')).toBeVisible();
    await expect(page.getByText(/only copy|not be shown again|save it now/i)).toBeVisible();
  });

  test('refuses a duplicate email instead of issuing a second code', async ({ page }) => {
    await page.goto('/partners');
    await page.getByPlaceholder('Ada Merchant').fill('Jo');
    await page.getByPlaceholder('ada@example.com').fill('taken@example.com');
    await page.getByRole('button', { name: 'Get my referral link' }).click();

    await expect(page.getByText(/already exists/i)).toBeVisible();
  });

  test('asks for an email that could actually receive anything', async ({ page }) => {
    await page.goto('/partners');
    await page.getByPlaceholder('Ada Merchant').fill('Jo');
    const email = page.getByPlaceholder('ada@example.com');
    await email.fill('nope');
    await page.getByRole('button', { name: 'Get my referral link' }).click();

    // The field is type=email and required, so the browser itself refuses to
    // submit. Nothing reaches the API, and the partner is not created.
    expect(await email.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    await expect(page.getByText('tok_secret_999')).toHaveCount(0);
  });
});

test.describe('partner dashboard', () => {
  const signIn = async (page, token = PARTNER_TOKEN) => {
    await page.goto('/partners/dashboard');
    await page.getByPlaceholder('Paste your token').fill(token);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };

  test('shows earned, owed and paid, and the payouts behind them', async ({ page }) => {
    await signIn(page);

    await expect(page.getByText('$27.00').first()).toBeVisible();
    await expect(page.getByText('$9.00').first()).toBeVisible();
    await expect(page.getByText('$18.00').first()).toBeVisible();

    // Payout history, not just a total: a partner who cannot see that they
    // were paid, when, and under what reference will email to ask.
    await expect(page.getByText('TRANSFER-4471')).toBeVisible();
    await expect(page.getByText(/manual/i).first()).toBeVisible();
  });

  test('shows the partner their own link and QR code', async ({ page }) => {
    await signIn(page);

    const card = page.locator('section, div').filter({ hasText: 'Your link and QR code' }).last();
    await expect(card.getByText('https://getbusybuddy.com/r/abc123')).toBeVisible();
    // The QR is injected as raw SVG, so it is checked inside its own card
    // rather than as "some svg on the page".
    await expect(card.locator('svg')).toHaveCount(1);
    // PNG is a download link straight to the API, not a button.
    const png = page.getByRole('link', { name: 'QR as PNG' });
    await expect(png).toHaveAttribute('href', /\/api\/referrals\/abc123\/qr\.png$/);
    await expect(page.getByRole('button', { name: 'QR as SVG' })).toBeVisible();
  });

  test('signs a stale token out and says why, rather than showing an empty dashboard', async ({ page }) => {
    await page.goto('/partners/dashboard');
    await page.evaluate(() => localStorage.setItem('busybuddy_partner_token', 'expired'));
    await page.reload();

    await expect(page.getByPlaceholder('Paste your token')).toBeVisible();
    await expect(page.getByText(/unauthorized|invalid partner token/i)).toBeVisible();
    // The bad token must not be left behind to fail again on every visit.
    expect(await page.evaluate(() => localStorage.getItem('busybuddy_partner_token'))).toBeNull();
  });
});

test.describe('referral admin', () => {
  const signIn = async (page) => {
    await page.goto('/referral-admin');
    await page.locator('input[type=password]').fill(ADMIN_KEY);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };

  test('shows every partner and what each is owed', async ({ page }) => {
    await signIn(page);
    await expect(page.getByText('Jo Partner')).toBeVisible();
    await expect(page.getByText('$9.00').first()).toBeVisible();
  });

  test('issues a replacement token for a partner who lost theirs', async ({ page }) => {
    await signIn(page);
    page.on('dialog', (d) => d.accept());

    await page.getByText('Jo Partner').click();
    await page.getByRole('button', { name: /new dashboard token/i }).click();

    await expect(page.getByText('a'.repeat(48))).toBeVisible();
  });

  test('offers only the payout options that actually work', async ({ page }) => {
    // Stripe, PayPal and automatic sending are not implemented. Offering
    // them would generate payouts, send nothing, and leave partners unpaid
    // while the screen implied they had been paid.
    await signIn(page);

    const options = await page.locator('select').evaluateAll((els: HTMLSelectElement[]) =>
      els.map((e) => Array.from(e.options).map((o) => o.value)),
    );
    const flat = options.flat();
    expect(flat).not.toContain('automatic');
    expect(flat).not.toContain('stripe');
    expect(flat).not.toContain('paypal');
  });

  test('refuses a wrong key', async ({ page }) => {
    await page.goto('/referral-admin');
    await page.locator('input[type=password]').fill('wrong');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText(/unauthorized|invalid or missing/i)).toBeVisible();
  });
});
