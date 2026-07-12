import { test, expect } from '../fixtures/pom.fixture';

// CRITICAL: opt OUT of the shared authenticated session for this file.
// The browser projects inject storageState (logged-in as standard_user),
// but login tests MUST start unauthenticated — otherwise we'd be testing
// against an already-open session and the login flow would never execute.
// This override is the whole reason storageState is scoped per-project,
// not set globally in playwright.config.ts.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login / Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard_user logs in and reaches the inventory (happy path)', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.login('standard_user', 'secret_sauce');

    // Business assertion lives in the spec, not the POM.
    await inventoryPage.expectLoaded();
    await expect(inventoryPage.page).toHaveURL(/inventory\.html/);
  });

  test('locked_out_user is blocked by the app (negative)', async ({ loginPage }) => {
    await loginPage.login('locked_out_user', 'secret_sauce');

    // Valid credentials, but the app blocks this user server-side.
    await loginPage.expectLoginError('Sorry, this user has been locked out');
  });

  test('invalid credentials are rejected (negative)', async ({ loginPage }) => {
    await loginPage.login('not_a_real_user', 'wrong_password');

    // Different error state: credentials don't match any user.
    await loginPage.expectLoginError('Username and password do not match');
  });
});