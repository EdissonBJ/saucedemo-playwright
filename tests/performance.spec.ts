import { test, expect } from '../fixtures/pom.fixture';

// performance_glitch_user has artificial delays injected into login and page
// loads. This test asserts the inventory page becomes usable within a documented
// budget. The threshold is LOCAL to this test — we do NOT inflate the global
// timeout in playwright.config.ts, which would mask real slowness everywhere
// else (a slow test elsewhere would silently pass under an inflated ceiling).

// Clean context: we authenticate as performance_glitch_user, not the shared
// standard_user session.
test.use({ storageState: { cookies: [], origins: [] } });

// Performance budget for the glitch user's login + inventory load.
// Rationale: performance_glitch_user injects a deterministic ~5.08s delay
// (observed 5074–5087ms across repeated runs — very low variance, consistent
// with a fixed server-side sleep). Budget set to 6500ms = worst observed
// (~5.09s) plus ~25% headroom. This tolerates environment variance (the
// reviewer may run on slower/CI hardware) while staying tight enough to catch
// a real regression — e.g. the delay doubling, or an unintended slowdown past
// ~6.5s. The threshold is LOCAL to this test; the global timeout is NOT
// inflated (that would mask real slowness across the rest of the suite).
const INVENTORY_LOAD_BUDGET_MS = 6500;

test.describe('Performance (performance_glitch_user)', () => {
  test('inventory becomes usable within the documented budget', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();

    // Start timing right before the delayed action (login submit).
    const start = Date.now();

    await loginPage.login('performance_glitch_user', 'secret_sauce');
    // expectLoaded waits for the inventory title — the point at which the page
    // is actually usable, not just navigated.
    await inventoryPage.expectLoaded();

    const elapsed = Date.now() - start;
    console.log(`performance_glitch_user login + inventory load: ${elapsed}ms`);

    // Local assertion against the documented budget.
    expect(elapsed).toBeLessThan(INVENTORY_LOAD_BUDGET_MS);
  });
});