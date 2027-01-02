import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests for the partner-facing referral screens.
 *
 * They run against the built site, not the dev server, because the built
 * site is what GitHub Pages serves - including the 404.html fallback that
 * makes a deep link like /r/abc123 work at all. A dev-server run would pass
 * while the deployed site 404s.
 *
 * The API is stubbed: the real one needs MongoDB, Shopify OAuth and a billed
 * merchant. What is under test here is the screens.
 */
// Some sandboxes ship a Chromium that this runner's own download would not
// match. Use it when it is there; in CI, where `playwright install` has run,
// this path does not exist and Playwright picks its own.
const PREINSTALLED_CHROMIUM = '/opt/pw-browsers/chromium';
const launchOptions = existsSync(PREINSTALLED_CHROMIUM)
  ? // --no-sandbox because these sandboxes run as root, where Chromium's own
    // sandbox refuses to start.
    { executablePath: PREINSTALLED_CHROMIUM, args: ['--no-sandbox'] }
  : {};

const SITE_PORT = 39700;
const API_PORT = 39701;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${SITE_PORT}`,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    {
      name: 'phone',
      // iPhone 13 defaults to WebKit, which these sandboxes do not ship.
      // The viewport and touch behaviour are what matter here, so keep the
      // device profile and run it on Chromium.
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', launchOptions },
    },
  ],
  webServer: [
    {
      command: `node e2e/stub-api.mjs`,
      port: API_PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      // Built with the stub's address baked in, then served statically with
      // index.html as the 404 page, exactly as the deploy workflow does.
      command: `VITE_APP_API_BASE_URL=http://localhost:${API_PORT} npm run build:frontend && cp frontend/dist/index.html frontend/dist/404.html && node e2e/serve.mjs`,
      port: SITE_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
