// Playwright's base test object, extended below with our own fixtures
const base = require('@playwright/test');
const path = require('path');
const fs = require('fs');

// Page object classes for each part of the application under test
const LoginPage = require('../pages/login.page');
const DashboardPage = require('../pages/dashboard.page');
const AgentPage = require('../pages/agent.page');
const CommissionPackagePage = require('../pages/commissionPackage.page');
const AwardPage = require('../pages/award.page');
const AdmissionPage = require('../pages/admission.page');
const StudentAddressPage = require('../pages/studentAddress.page');
const TrainingPage = require('../pages/training.page');
const EtmProviderPage = require('../pages/etmProvider.page');
const EtmLocationHeadPage = require('../pages/etmLocationHead.page');
// EAP Lead Manager suite (tests/leadManager)
const LeadManagerPage = require('../pages/leadManager.page');
const LeadDetailPage = require('../pages/leadDetail.page');
const LeadSettingsPage = require('../pages/leadSettings.page');
const LeadAppUtil = require('../utils/leadAppUtil');

// Shared logger and config/test-data readers
const logger = require('../utils/logger');
const { getEnvConfig, getUsers, getPackageData, getStudentData, getTrainingData, getEtmData } = require('../utils/configReader');

function sanitizeFileName(name) {
  return name.replace(/[<>:"/\\|?*]+/g, '_').replace(/\s+/g, '_');
}

exports.test = base.test.extend({
  // Environment config (URLs, credentials source, etc.) for the running test
  envConfig: async ({}, use) => {
    await use(getEnvConfig());
  },

  // Test user accounts loaded from config
  users: async ({}, use) => {
    await use(getUsers());
  },

  // Commission package test data loaded from config
  packageData: async ({}, use) => {
    await use(getPackageData());
  },

  // Student test data loaded from config
  studentData: async ({}, use) => {
    await use(getStudentData());
  },

  // Training program test data loaded from config
  trainingData: async ({}, use) => {
    await use(getTrainingData());
  },

  // Easy Training Manager end-to-end flow test data loaded from config
  etmData: async ({}, use) => {
    await use(getEtmData());
  },

  // Exposes the shared logger instance to tests
  logger: async ({}, use) => {
    await use(logger);
  },

  page: async ({ page }, use, testInfo) => {
    // Log test start before handing the page to the test
    logger.info(`Starting test: ${testInfo.title}`);
    await use(page);

    // After the test runs, compare actual vs expected status to log pass/fail
    const passed = testInfo.status === testInfo.expectedStatus;
    const folderName = passed ? 'passed-screenshots' : 'failure-screenshots';
    const folderPath = path.join(process.cwd(), 'reports', folderName);
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    const screenshotPath = path.join(
      folderPath,
      `${sanitizeFileName(testInfo.title)}.png`
    );

    // The page can already be closed (e.g. run interrupted by --max-failures or a closed headed
    // window); a failing screenshot here must not add a second error that hides the real one.
    if (page.isClosed()) {
      logger.error(`Screenshot skipped - page already closed: ${testInfo.title}`);
    } else {
      try {
        await page.screenshot({ path: screenshotPath, fullPage: true });
        await testInfo.attach(passed ? 'passed-screenshot' : 'failure-screenshot', {
          path: screenshotPath,
          contentType: 'image/png'
        });
      } catch (error) {
        logger.error(`Could not capture screenshot for "${testInfo.title}": ${error.message}`);
      }
    }

    if (passed) {
      logger.info(`Test passed: ${testInfo.title}`);
      logger.info(`Passed screenshot saved: ${screenshotPath}`);
    } else {
      logger.error(`Test failed: ${testInfo.title}`);
      logger.error(`Failure screenshot saved: ${screenshotPath}`);
    }
  },

  // Below: one fixture per page object, each instantiated with the current page
  // loginPage also depends on envConfig since LoginPage needs the base URL/credentials to navigate and log in
  loginPage: async ({ page, envConfig }, use) => {
    await use(new LoginPage(page, envConfig));
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },

  agentPage: async ({ page }, use) => {
    await use(new AgentPage(page));
  },

  commissionPackagePage: async ({ page }, use) => {
    await use(new CommissionPackagePage(page));
  },

  awardPage: async ({ page }, use) => {
    await use(new AwardPage(page));
  },

  admissionPage: async ({ page }, use) => {
    await use(new AdmissionPage(page));
  },

  studentAddressPage: async ({ page }, use) => {
    await use(new StudentAddressPage(page));
  },

  trainingPage: async ({ page }, use) => {
    await use(new TrainingPage(page));
  },

  // Easy Training Manager role pages share the single (maximized) test window;
  // roles switch by logging out and back in rather than opening extra browser windows
  etmProviderPage: async ({ page, envConfig }, use) => {
    await use(new EtmProviderPage(page, envConfig));
  },

  etmLocationHeadPage: async ({ page, envConfig }, use) => {
    await use(new EtmLocationHeadPage(page, envConfig));
  },

  // EAP Lead Manager page objects
  leadManagerPage: async ({ page, envConfig }, use) => {
    await use(new LeadManagerPage(page, envConfig));
  },

  leadDetailPage: async ({ page, envConfig }, use) => {
    await use(new LeadDetailPage(page, envConfig));
  },

  leadSettingsPage: async ({ page, envConfig }, use) => {
    await use(new LeadSettingsPage(page, envConfig));
  },

  /**
   * Logs in as the Lead Manager agent before the test body runs.
   * Username: users.json -> leadManagerAgent (or LEAD_AGENT_USERNAME)
   * Password: env var LEAD_AGENT_PASSWORD (never committed to the repo)
   */
  agentLogin: async ({ loginPage, users, page }, use) => {
    const username = process.env.LEAD_AGENT_USERNAME || users.leadManagerAgent.username;
    const password = process.env.LEAD_AGENT_PASSWORD || users.leadManagerAgent.password;
    if (!password) {
      throw new Error('LEAD_AGENT_PASSWORD is not set - see tests/leadManager/README.md');
    }
    await loginPage.navigateToLogin();
    await loginPage.login(username, password);
    // Wait until the post-login landing page has finished loading
    await page.waitForURL((url) => !/Login\.aspx/i.test(url.pathname), { timeout: 90000 });
    await LeadAppUtil.waitForAppIdle(page);
    await use({ username });
  }
});

exports.expect = base.expect;
