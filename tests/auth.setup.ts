import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import path from 'path';

// Shared storage-state file. The browser projects load this via `storageState`
// in playwright.config.ts, so every test starts already authenticated —
// the login flow runs ONCE here, not per test.
const authFile = path.join(__dirname, '../.auth/user.json');

setup('authenticate as standard_user', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');

  // Confirm we are actually authenticated BEFORE persisting the state.
  // Saving too early could capture a pre-redirect, unauthenticated snapshot.
  await inventoryPage.expectLoaded();

  await page.context().storageState({ path: authFile });
});