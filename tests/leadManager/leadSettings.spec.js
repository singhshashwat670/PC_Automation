/**
 * EAP Lead Manager - Lead Settings (design S1.0 / S1.1)
 * Azure DevOps: PBI 11125 (Lead Routing), PBI 11126 (Close reasons)
 * Automated only the cases that PASSED in manual run 92.
 * Settings are shared by the whole agency, so every test restores what it changes.
 */
const { test, expect } = require('../../fixtures/app.fixture');
const { uniqueSuffix } = require('../../utils/leadDataFactory');

test.skip(() => !process.env.LEAD_AGENT_PASSWORD, 'Set LEAD_AGENT_PASSWORD to run the Lead Manager suite');

// Lead Manager URLs only exist in testv5.json, so always use it for this suite
test.use({ envConfig: require('../../utils/configReader').getEnvConfigByName('testv5') });

test.describe('Lead Manager - Lead Settings @leadmanager', () => {
  test.describe.configure({ mode: 'serial', timeout: 240000 });

  test.beforeEach(async ({ agentLogin, leadSettingsPage }) => {
    await leadSettingsPage.open();
  });

  test('TC12909 Lead routing - Save assignment method and persist', async ({ leadSettingsPage }) => {
    const original = await leadSettingsPage.currentRouting();
    try {
      // Round Robin -> saved and still selected after reload
      await leadSettingsPage.saveRouting('R');
      await leadSettingsPage.open();
      expect(await leadSettingsPage.currentRouting()).toBe('R');

      // Manual -> saved and still selected after reload
      await leadSettingsPage.saveRouting('M');
      await leadSettingsPage.open();
      expect(await leadSettingsPage.currentRouting()).toBe('M');
    } finally {
      // Restore the agency's original setting
      if (original && (await leadSettingsPage.currentRouting()) !== original) {
        await leadSettingsPage.saveRouting(original);
      }
    }
  });

  test('TC12912 Close reasons - Add reason', async ({ leadSettingsPage }) => {
    const name = `AIQA Auto Reason ${uniqueSuffix()}`;
    await leadSettingsPage.openClosureReasons();
    await leadSettingsPage.setIncludeInactive(true);

    await leadSettingsPage.addReason(name, 'Closure reason created by Playwright automation', true);

    // Listed with creator name, date/time and description
    const row = leadSettingsPage.reasonRow(name);
    await expect(row).toBeVisible();
    await expect(row).toContainText('Closure reason created by Playwright automation');
    await expect(row).toContainText(/\d{2} \w{3} \d{4}/);

    // Cleanup: deactivate so it does not clutter the Close lead dropdown
    await leadSettingsPage.deactivateReason(name);
  });
});
