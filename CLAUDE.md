# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Playwright (JavaScript, CommonJS) end-to-end automation for the AscentOne / Easy Commission web app (ASP.NET WebForms UI with jQuery UI dialogs). There is no build step and no linter. See also `AGENTS.md`.

## Commands

```bash
npm ci && npx playwright install --with-deps   # setup

npm test                                   # all specs, all 3 browser projects (chromium, firefox, webkit)
npm run test:stage                         # TEST_ENV=stage (also test:test, test:preprod, test:prod)
npm run test:headed / npm run test:debug
npm run report                             # open HTML report from reports/html

# Single spec / single test / single browser
npx playwright test tests/training.spec.js --project=chromium
npx playwright test -g "Create a new training program successfully" --project=chromium
```

Setting env vars on Windows needs `cross-env` (e.g. `npx cross-env TEST_ENV=stage npx playwright test ...`).

## Architecture

Three layers; keep new work in this shape:

1. **Locators** — `pages/locators/<area>.locator.js` exports an object of functions `(page, ...args) => Locator`. They're functions (not static selectors) so they can be parameterized, e.g. `programRowByName(page, name)`.
2. **Page objects** — `pages/<area>.page.js` classes take `page` in the constructor (`LoginPage` also takes `envConfig`), call locator functions, perform interactions via `utils/waitUtil.js` helpers (`WaitUtil.click/fill/waitForVisible`, which wait for visibility and scroll first), and log each step through `utils/logger.js`. Page objects may contain `expect` assertions in `validate*` methods.
3. **Specs** — `tests/*.spec.js` import `{ test, expect }` from `fixtures/app.fixture.js` (never from `@playwright/test` directly). Specs typically log in inside `beforeEach` via `loginPage` + `dashboardPage.validateDashboardLoaded()`.

`fixtures/app.fixture.js` is the wiring hub:
- Exposes one fixture per page object (`loginPage`, `dashboardPage`, `agentPage`, `commissionPackagePage`, `awardPage`, `admissionPage`, `studentAddressPage`, `trainingPage`). **Adding a new page object requires registering a fixture here.**
- Exposes data fixtures `envConfig`, `users`, `packageData`, `studentData`, `trainingData`, plus `logger`. A new `test-data/*.json` file needs a getter in `utils/configReader.js` and a fixture here.
- Overrides `page` to take a full-page screenshot after every test, saved to `reports/passed-screenshots/` or `reports/failure-screenshots/` (filename = sanitized test title) and attached to the report.

### Environment / test data
- `utils/configReader.js#getEnvConfig` maps `TEST_ENV`: `stage` → `test-data/env/stage.json`, `preprod` → `preprod.json`, anything else (including unset and `prod`) → `test.json`. Only `test.json` and `stage.json` currently exist, so `test:preprod` will fail and `test:prod` silently runs against test.
- Env JSON provides `baseURL` (the login page URL). Credentials live in `test-data/users.json` (e.g. `users.trainingAdminUser`), shared across environments.
- Specs that create records make names unique with `Date.now()` so reruns don't collide (see `tests/training.spec.js`).

### App-specific UI quirks (encoded in helpers — reuse them)
- A jQuery UI `.ui-widget-overlay` backdrop blocks clicks during ajax transitions → `WaitUtil.waitForOverlayToClear(page)`.
- Some triggers don't open their target on the first click → `WaitUtil.clickUntilVisible(clickLocator, waitLocator)`.
- Agents flyout menu animates; page objects hover and briefly wait before clicking submenu items (see `TrainingPage.navigateToManageTraining`).
- `<input type="date">` fields → `DateUtil.selectCurrentDate(locator)` (fills `yyyy-mm-dd` and dispatches `input`/`change`).

### Config and outputs
- `playwright.config.js`: `testDir: tests`, 40s test timeout, 10s expect, 15s action timeout, `fullyParallel`. On `CI`: 2 retries, 1 worker, fixed 1920×1080 viewport; locally chromium launches maximized (`viewport: null`).
- Outputs: HTML report → `reports/html`, winston log → `reports/execution.log`, screenshots → `reports/*-screenshots`. These are tracked in git and change on every run — avoid committing them unintentionally.

### CI
- `azure-pipelines.yml`: triggers on the `feature` branch, runs `npx playwright test --workers=1` with `CI=true`, publishes reports/screenshots/test-results as artifacts.
- `.github/workflows/playwright.yml`: runs on push/PR to `main`/`master`.
