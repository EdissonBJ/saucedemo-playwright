import { test, expect } from '../fixtures/pom.fixture';

// Runs with the shared authenticated session: we land logged in, then log out.
test.describe('Logout', () => {
  test('logs out and returns to the login screen', async ({
    inventoryPage,
    loginPage,
  }) => {
    await inventoryPage.page.goto('/inventory.html');
    await inventoryPage.expectLoaded();

    await inventoryPage.logout();

    // Back at the login form: the login button is the reliable landmark.
    await expect(loginPage.loginButton).toBeVisible();
    await expect(inventoryPage.page).toHaveURL('https://www.saucedemo.com/');
  });
});