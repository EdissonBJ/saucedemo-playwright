import { test, expect } from '../fixtures/pom.fixture';

const PRODUCT = 'sauce-labs-backpack';

// Runs with the shared authenticated session. Each test seeds its own cart
// state from a clean context (per-test isolation), then drives the 3-step
// checkout flow: customer info → summary → confirmation.
test.describe('Checkout', () => {
  test.beforeEach(async ({ inventoryPage, cartPage }) => {
    await inventoryPage.page.goto('/inventory.html');
    await inventoryPage.expectLoaded();

    // Seed a known cart state as the precondition for checkout.
    await inventoryPage.addItemToCart(PRODUCT);
    await inventoryPage.goToCart();
    await cartPage.expectItemCount(1);
  });

  test('completes the full checkout flow (happy path)', async ({
    cartPage,
    checkoutPage,
  }) => {
    await cartPage.proceedToCheckout();

    await checkoutPage.fillCustomerInfo('Edisson', 'QA', '000000');
    await checkoutPage.finishOrder();

    await checkoutPage.expectOrderComplete();
  });

  test('blocks checkout when required fields are missing (negative)', async ({
    cartPage,
    checkoutPage,
  }) => {
    await cartPage.proceedToCheckout();

    // Submit the customer-info step with empty fields → app-level validation.
    await checkoutPage.clickContinue();

    await checkoutPage.expectCheckoutError('First Name is required');
  });
});