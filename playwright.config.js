// @ts-check
import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';

// Load local secrets (e.g. LEAD_AGENT_PASSWORD) from a gitignored .env file, if present
if (fs.existsSync('.env')) process.loadEnvFile('.env');

// Local runs: headed Chrome, maximized, page fills the real window (viewport: null).
// CI runs: headless with a fixed 1920x1080 viewport.
const useWindowSize = !process.env.CI;

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // Directory containing the test files
  testDir: 'tests',

  // Maximum time (ms) a single test can run before it is marked as failed
  timeout: 40000, // 40 seconds

  // Maximum time (ms) each expect() assertion can wait before failing
  expect: {
    timeout: 10000 // 10 seconds
  },

  // Run test files in parallel for faster execution
  fullyParallel: true,

  // Fail the build on CI if test.only was accidentally left in the source code
  forbidOnly: !!process.env.CI,

  // Retry failed tests only on CI (helps with flaky tests in pipelines)
  retries: process.env.CI ? 2 : 0,

  // Limit to a single worker on CI to avoid resource contention; use default locally
  workers: process.env.CI ? 1 : undefined,

  // Generate an HTML report and never auto-open it after a run
  reporter: [['html', { open: 'never', outputFolder: 'reports/html' }]],

  use: {
    // Maximum time (ms) for each action (click, fill, etc.)
    actionTimeout: 15000,

    // Capture a trace only when a test is retried, to help debug failures
    trace: 'on-first-retry',

    // Always capture a screenshot after each test
    screenshot: 'on',

    // Default browser viewport size
    viewport: {
      width: 1920,
      height: 1080
    }
  },

  // Configure projects for major browsers
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',

        // Always headed locally (the maximized window needs a visible browser); a CLI
        // `--headed`/`--headless` style override still wins. Headless on CI.
        headless: !!process.env.CI,

        // Headed local run: `null` so the page fills the whole maximized window (a fixed
        // viewport leaves it smaller than the window). Headless/CI: `null` would fall back
        // to 800x600 (hamburger layout, top menu off-screen), so keep 1920x1080.
        viewport: useWindowSize ? null : { width: 1920, height: 1080 },

        // Launch maximized locally for easier debugging; use CI defaults on CI
        launchOptions: process.env.CI
          ? {}
          : {
              args: ['--start-maximized']
            }
      }
    },

    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox']
      }
    },

    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari']
      }
    }
  ]
});
