import { test, expect } from '../fixtures/pom.fixture';

// error_user exhibits a defect on the checkout customer-info step: the Last Name
// field silently DROPS its value (fill() does not persist). This data-loss
// behavior is DETERMINISTIC and reproducible across runs.
//
// We also observed that whether the app then advances past the info step is
// INTERMITTENT (sometimes it proceeds to step two with the empty field, other
// times it blocks) — matching the brief's "intermittent errors" description.
// We deliberately do NOT assert that advance: a non-deterministic condition
// would make the test flaky, and a flaky test erodes trust in the whole suite.
// The intermittent advance is documented as a finding in the README instead.
//
// The assertion below CHARACTERIZES the deterministic defect — it passes while
// the bug exists and would FAIL if SauceDemo fixed it, flagging that the suite
// needs updating. No retry/if-branch "self-healing" logic, which would remove
// the test's oracle and make it prove nothing.

// Clean context: we authenticate as error_user, not the shared standard_user.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Checkout error handling (error_user)', () => {
  test.beforeEach(async ({ loginPage, inventoryPage, cartPage }) => {
    await loginPage.goto();
    await loginPage.login('error_user', 'secret_sauce');
    await inventoryPage.expectLoaded();

    // Seed a one-item cart and reach the checkout customer-info step.
    await inventoryPage.addItemToCart('sauce-labs-backpack');
    await inventoryPage.goToCart();
    await cartPage.expectItemCount(1);
    await cartPage.proceedToCheckout();
  });

  test('DEFECT: Last Name field silently drops its value', async ({ checkoutPage }) => {
    // Fill WITHOUT submitting, so we read field state while still on the form.
    await checkoutPage.fillCustomerInfoFields('Edisson', 'QA', '000000');

    const values = await checkoutPage.getCustomerInfoValues();

    // First Name and Postal Code persist correctly...
    expect(values.firstName).toBe('Edisson');
    expect(values.postalCode).toBe('000000');

    // ...but Last Name is dropped by the app. Asserting the DEFECT, not intent.
    expect(values.lastName).toBe('');
  });
});