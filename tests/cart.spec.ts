import { test, expect } from '../fixtures/pom.fixture';

// Runs with the shared authenticated session. We use one product throughout
// as a stable, named target — parameterizing by slug (not positional index)
// keeps the test resilient if the catalogue order changes.
const PRODUCT = 'sauce-labs-backpack';

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.page.goto('/inventory.html');
    await inventoryPage.expectLoaded();
  });

  test('adds an item and reflects it in the badge and cart', async ({
    inventoryPage,
    cartPage,
  }) => {
    // Empty cart renders NO badge (not a "0"), so it starts at 0 via our guard.
    expect(await inventoryPage.getCartBadgeCount()).toBe(0);

    await inventoryPage.addItemToCart(PRODUCT);
    expect(await inventoryPage.getCartBadgeCount()).toBe(1);

    await inventoryPage.goToCart();
    await cartPage.expectItemCount(1);
  });

  test('removes an item from the cart page', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addItemToCart(PRODUCT);
    await inventoryPage.goToCart();
    await cartPage.expectItemCount(1);

    await cartPage.removeItem(PRODUCT);
    await cartPage.expectItemCount(0);
  });

  test('badge accumulates across multiple items', async ({ inventoryPage }) => {
    await inventoryPage.addItemToCart('sauce-labs-backpack');
    await inventoryPage.addItemToCart('sauce-labs-bike-light');
    await inventoryPage.addItemToCart('sauce-labs-bolt-t-shirt');

    expect(await inventoryPage.getCartBadgeCount()).toBe(3);
  });
});