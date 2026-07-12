import { test, expect } from '../fixtures/pom.fixture';

// This spec runs WITH the shared authenticated session (storageState injected
// by the browser projects). No login step needed — we land already logged in.
test.describe('Inventory / Product Catalogue', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    // storageState restores the session but not the current page, so we still
    // navigate to the inventory route explicitly.
    await inventoryPage.page.goto('/inventory.html');
    await inventoryPage.expectLoaded();
  });

  test('sorts products by name A→Z', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('az');

    const names = await inventoryPage.getAllNames();
    // Compare against a locally-sorted copy: the source of truth is the data
    // itself, not a hardcoded expected list (resilient to catalogue changes).
    const expected = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(expected);
  });

  test('sorts products by name Z→A', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');

    const names = await inventoryPage.getAllNames();
    const expected = [...names].sort((a, b) => b.localeCompare(a));
    expect(names).toEqual(expected);
  });

  test('sorts products by price low→high', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('lohi');

    const prices = await inventoryPage.getAllPrices();
    const expected = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(expected);
  });

  test('sorts products by price high→low', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');

    const prices = await inventoryPage.getAllPrices();
    const expected = [...prices].sort((a, b) => b - a);
    expect(prices).toEqual(expected);
  });
});