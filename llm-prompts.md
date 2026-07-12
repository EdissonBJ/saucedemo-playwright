# LLM Prompts Log

This document tracks my use of Claude as a pair-programming assistant during this exercise. My approach was to handle the architectural decisions upfront and use the LLM to speed up boilerplate and implementation, stepping in to review and correct its output when it deviated from best practices.

Below is a summary of the key prompts and technical corrections I made during the session.

---

## 1. Locator Strategy: Enforcing `getByTestId`
**Context:** Claude initially drafted Page Objects using raw CSS selectors like `page.locator('[data-test="..."]')`. 
**My Prompt:**
> "Let's not use basic locators. SauceDemo uses `data-test` attributes, so implement Playwright's idiomatic approach: set up `testIdAttribute: 'data-test'` in the config and use `getByTestId()` across all POMs. Fall back to `getByRole` if there is no test id."
**Outcome:** I had the AI rewrite all locators to follow a strict hierarchy (getByRole/Label → getByTestId → CSS). I then manually verified the generated selectors against the live DOM to ensure accuracy.

## 2. Timeout Strategy: Keeping it Local
**Context:** When working on the `performance_glitch_user` test, the AI suggested increasing the global timeout in the config to handle the artificial delays.
**My Prompt:**
> "Let's keep the global timeouts at their defaults. Apply the timeout explicitly and locally only to the performance test. Justify in a comment why inflating the global timeout for the whole suite is a bad idea."
**Outcome:** We avoided the anti-pattern of inflating global timeouts. I wanted to make sure the threshold stays local so the rest of the suite isn't masked if real slowness occurs elsewhere.

## 3. Architecture: YAGNI on BasePage
**Context:** When defining the POM structure, the option of a shared `BasePage` parent class came up as a possible approach.
**My Prompt:**
> "Skip the BasePage. With only four simple pages, inheritance is overkill and doesn't add value here. Keep the POMs flat."
**Outcome:** I decided against it from the start. It's better to keep the architecture pragmatic for the current scope. I noted in the README that a Screenplay pattern would be the right call if this were a massive suite.

## 4. Scoping `storageState` correctly
**Context:** We needed to implement session reuse, but login tests still needed a fresh context to actually test the login UI.
**My Prompt:**
> "Configure `storageState` per browser project in the config, NOT in the global `use` block. This way, my `login.spec.ts` can easily opt out and use a clean context. Also, make sure the regular projects don't accidentally run the setup file."
**Outcome:** I validated that `.auth/user.json` was generated properly by a dedicated `setup` project, and confirmed that the login tests were successfully bypassing it to run clean.

## 5 & 6. Handling the `error_user` defect
**Context:** The `error_user` had some intermittent behaviors on checkout. The question came up of whether to handle it with `if/else` and retry logic to force the test green.
**My Prompt:**
> "Drop the retry logic. Write a simple diagnostic test that logs in, fills the form, and reads the values back so we can see exactly what's failing. Let's document the defect rather than writing flaky 'self-healing' code."
**Outcome:** We concluded that self-healing logic removes the test's oracle — a test that can't fail proves nothing. The diagnostic showed that the 'Last Name' field deterministically drops its value, but the form's ability to proceed is intermittent. I chose to only assert the deterministic data loss (which fails if the bug is ever fixed) and moved the flaky behavior notes to the README as a finding.

## 7. POM Encapsulation
**Context:** To read the field states for the `error_user` test, the AI's code was accessing POM locators directly from the spec file.
**My Prompt:**
> "Don't expose internal locators to the spec. Split the checkout form method into two: `fillCustomerInfoFields` (just fills) and `fillCustomerInfo` (fills and submits). This lets me read the state in the spec using a proper POM method."
**Outcome:** Better encapsulation. This also fixed a timing issue where the value was being read after the form had already been submitted and the inputs no longer existed.

## 8. Data-Driven Performance Budgets
**Context:** The AI put a generic `5000ms` timeout for the glitch user, which caused the test to fail (actual load was ~5083ms). The easy fix would have been to just bump the number until it passed.
**My Prompt:**
> "Don't just guess a higher number to make the test green. Run the test a few times to measure the actual load time, then we'll set a budget based on the worst observed time plus a reasonable 20-25% headroom."
**Outcome:** I measured the delay at around ~5080ms across multiple runs (very low variance). I decided on a 6500ms budget. Setting thresholds based on observed evidence rather than arbitrary guesses makes the test much more reliable in CI.```
