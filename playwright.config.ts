import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  // Isolation: each test runs in its own browser context (no shared state).
  fullyParallel: true,

  // Per-test timeout. Playwright's default is 30s. Kept explicit so the intent
  // is visible: this is the global ceiling. The performance_glitch_user delays
  // are NOT accommodated by raising this — that would be an antipattern, hiding
  // real slowness. That user's threshold lives locally in its own test.
  timeout: 30_000,

  expect: {
    // Assertion timeout (default 5s). Explicit for the same didactic reason.
    timeout: 5_000,
  },

  // Retries only in CI. Locally we want immediate failure to debug without noise.
  retries: process.env.CI ? 1 : 0,

  // Native HTML reporter: zero external dependencies for whoever clones the repo.
  // Opened with `npx playwright show-report`. open:'never' avoids auto-launch in CI.
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }]],

  // Directory for screenshots and failure artifacts (required by the brief).
  outputDir: 'test-results',

  use: {
    baseURL: 'https://www.saucedemo.com',

    // SauceDemo exposes `data-test` attributes (not the default `data-testid`).
    // Reconciled here so the POMs can use idiomatic getByTestId().
    testIdAttribute: 'data-test',

    // Screenshot only when a test fails (built-in, no custom hook).
    screenshot: 'only-on-failure',

    // Trace only on the first retry: post-mortem observability at near-zero cost
    // on green runs. Viewable with `npx playwright show-trace`.
    trace: 'on-first-retry',
  },

  projects: [
    // 1) Setup: logs in ONCE and persists storageState to .auth/user.json.
    //    Runs before the browser projects via their `dependencies`.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Reuse the authenticated session captured by the setup project.
        // Scoped here (NOT in the global `use`) so login.spec.ts can opt out
        // and run with a clean, unauthenticated context.
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
      // Prevent this project from picking up auth.setup.ts as a regular test.
      testIgnore: /.*\.setup\.ts/,
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
      testIgnore: /.*\.setup\.ts/,
    },
  ],
});