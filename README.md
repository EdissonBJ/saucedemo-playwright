# SauceDemo Playwright E2E Suite

End-to-end test automation for [SauceDemo](https://www.saucedemo.com) built with
Playwright and TypeScript. The suite covers the five application modules (auth,
catalogue, cart, checkout, logout) with a Page Object Model architecture,
session reuse via `storageState`, and parallel cross-browser execution on
Chromium and Firefox.

**Author:** Edisson Benavides

---

## Prerequisites

- **Node.js** 18 or later (LTS recommended)
- **npm** (bundled with Node.js)

## Installation

```bash
npm install
npx playwright install --with-deps
```

`--with-deps` installs the required system libraries on Linux/CI. On macOS or
Windows, `npx playwright install` (without the flag) is sufficient.

## Running the tests

```bash
# Run the full suite (Chromium + Firefox)
npx playwright test

# Run a single spec file
npx playwright test login.spec.ts

# Run a single test by name (substring match)
npx playwright test -g "logs in and reaches the inventory"

# Run against a single browser project
npx playwright test --project=chromium
```

**Expected output:** all tests pass. The suite runs `31 tests` (the setup
project runs once; 15 tests execute across the two browser projects).
## Viewing the HTML report

After a run, open the built-in HTML report:

```bash
npx playwright show-report
```

The report is generated in `playwright-report/`. On failure, screenshots are
saved to `test-results/` and a trace is captured on the first retry
(viewable with `npx playwright show-trace`).

## Project structure

```
saucedemo-playwright/
├── playwright.config.ts      # Config: projects, timeouts, reporters, storageState wiring
├── tsconfig.json
├── fixtures/
│   └── pom.fixture.ts        # test.extend that injects Page Objects into specs
├── pages/                    # Page Object Model — models interaction only
│   ├── LoginPage.ts
│   ├── InventoryPage.ts
│   ├── CartPage.ts
│   └── CheckoutPage.ts
├── tests/
│   ├── auth.setup.ts         # One-time login → persists storageState
│   ├── login.spec.ts         # Runs with a CLEAN context (opts out of storageState)
│   ├── inventory.spec.ts
│   ├── cart.spec.ts
│   ├── checkout.spec.ts
│   ├── logout.spec.ts
│   ├── error-checkout.spec.ts
│   └── performance.spec.ts   # Lead add-on: documented load budget
└── .auth/                    # storageState output (gitignored, created on first run)
```

## Design decisions

The suite uses a **Page Object Model** where POMs model *interaction* and specs
own the *business assertions* (the spec is the "main"). There is intentionally
**no BasePage**: with four pages, inheritance would add abstraction without
value — a Screenplay pattern would be the right choice only if this grew into a
large suite. **Test isolation** relies on Playwright's per-test browser context:
a single login runs in a `setup` project, persists `storageState`, and the
browser projects reuse it via `dependencies` — so authentication runs once, not
per test. `storageState` is scoped **per project, not globally**, so
`login.spec.ts` can opt out with a clean context and actually exercise the login
flow. Given the time constraint, coverage was prioritized on the core flows over
breadth (see *Out of scope*).

<details>
<summary>Additional detail</summary>

- **Locator strategy.** SauceDemo exposes `data-test` attributes, so the config
  sets `testIdAttribute: 'data-test'` and POMs use `getByTestId()`. Where no test
  id exists (the burger-menu toggle), `getByRole()` is used — following the
  hierarchy getByRole/getByLabel → getByTestId → CSS as a last resort.
- **Timeouts.** Global test (30s) and expect (5s) timeouts are left explicit for
  clarity. The `performance_glitch_user` threshold is kept **local** to its test,
  never inflating the global timeout — an inflated global would mask real
  slowness across the rest of the suite.
- **Fixtures.** A `test.extend` fixture injects the four Page Objects already
  instantiated, removing `new SomePage(page)` boilerplate from every spec.
- **Observability.** `trace: 'on-first-retry'` captures a debuggable trace only
  when a test fails and retries — diagnostics at near-zero cost on green runs.
- **Reporter.** The native HTML reporter is used (no Allure) to minimize reviewer
  friction: no extra CLI to install, viewable with `npx playwright show-report`.
- **No webServer.** SauceDemo is a hosted public app, so no local server is
  started.
</details>

## Test coverage

| Module | Spec | Cases |
|---|---|---|
| Login / Auth | `login.spec.ts` | Happy path (standard_user); two distinct negative paths — locked-out user and invalid credentials |
| Catalogue | `inventory.spec.ts` | Sort by name (A→Z, Z→A) and price (low→high, high→low), self-validating |
| Cart | `cart.spec.ts` | Add item + badge, remove item, multi-item badge count |
| Checkout | `checkout.spec.ts` | Full 3-step happy path; required-field validation (negative) |
| Logout | `logout.spec.ts` | Logout via burger menu, returns to login screen |
| Checkout (error_user) | `error-checkout.spec.ts` | Characterizes a deterministic data-loss defect |

**Note on assertions.** Sort tests are *self-validating*: they read the rendered
data and compare against a locally-sorted copy rather than a hardcoded list, so
they survive catalogue changes. Error-message assertions use resilient substring
matching, not brittle full-string equality.

## Notable findings

**`error_user` checkout defect.** On the customer-info step, the **Last Name
field silently drops its value** (`fill()` does not persist) — this is
**deterministic** and reproducible across runs, and is asserted directly as a
defect characterization: the test passes while the bug exists and would fail if
SauceDemo fixed it. Separately, whether the app then **advances** past the step
with the empty field is **intermittent** (matching the brief's description). That
advance is deliberately **not asserted** — a non-deterministic condition would
make the test flaky, and a flaky test erodes trust in the whole suite. It is
documented here as a finding instead.

**`performance_glitch_user` timing variance.** Measured login + inventory load
at 5074–5087ms across repeated runs — very low variance, consistent with a fixed
server-side delay. This evidence informed the performance budget below.

## Performance testing (Lead add-on)

`performance.spec.ts` logs in as `performance_glitch_user` and asserts the
inventory page becomes usable within a documented budget of **6500ms**. The
budget is derived from observed timings (worst observed ~5.09s) plus ~25%
headroom: tight enough to catch a regression (e.g. the delay doubling) while
tolerating environment variance on slower or CI hardware. The threshold is
**local** to this test by design; the global timeout is not inflated.

## Out of scope / Next steps

Deliberately deferred to keep the core flows excellent within the time box:

- **`ProductDetailPage`** — the product detail view was not automated. Priority
  went to depth on the core purchase flow (auth → catalogue → cart → checkout)
  over breadth. This POM + a detail-view test would be the natural next addition.
- **Component Object for the burger menu** — logout is currently a method on
  `InventoryPage` (pragmatic for this scope). If the menu were exercised across
  many flows, extracting it to a **Component Object** (it is a shared component,
  not a page) would avoid duplicating the locator.
- **`CONTRIBUTING.md`** — codifying the locator hierarchy and conventions (see
  onboarding section) for team scaling.
- **`problem_user` visual/data edge cases** — optional per the brief; a natural
  extension for broader coverage.

## Onboarding a Junior Engineer

I would onboard a junior in eight progressive steps, moving from guided context
to autonomy:

1. **Explain the framework architecture** — Page Objects (interaction), specs
   (assertions), fixtures (wiring), and the `storageState` session flow.
2. **Walk through this README** — prerequisites, installation, and how to run
   the suite.
3. **Guided tour of one complete test** — reading a full vertical slice
   (`LoginPage` → fixture injection → `login.spec.ts`) makes the pattern click
   faster than any diagram.
4. **Teach the project conventions** — naming, structure, and the locator
   hierarchy (getByRole/getByLabel → getByTestId → CSS as a last resort), which
   is the single most important rule to internalize early.
5. **Explain test isolation and the correct use of `storageState`** — why the
   session is captured once and reused, and why login specs opt out with a clean
   context.
6. **Assign a small test via pair programming** — hands-on experience with
   fixture injection and the storageState flow.
7. **Review their code in a Pull Request**, explaining each observation so the
   feedback teaches, not just corrects.
8. **Grant progressive autonomy** to build new scenarios following the project
   standards.

**Documentation I would add.** Beyond this README, a short `CONTRIBUTING.md`
codifying the locator hierarchy, naming conventions, and the rule that business
assertions live in specs (not POMs); a one-page architecture diagram (setup →
storageState → browser projects); and a note on the known `error_user` defect
and why its intermittent behavior is documented rather than asserted — so a
junior does not "fix" it with retry logic.

**Preventing test-data pollution in a shared public environment.** SauceDemo is
public and stateless server-side, so the discipline is never depending on
pre-existing state. Each test runs in its own isolated browser context, so cart
state never leaks between tests — this is context isolation, not merely
parallelism. Every test also seeds its own preconditions (e.g. adding an item
before checkout) rather than assuming shared data. Since many users and CI runs
hit the same instance concurrently, the app can degrade; our documented,
evidence-based timeouts absorb that variance without masking real regressions.