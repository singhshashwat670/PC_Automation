/**
 * EAP Lead Manager - New Leads & Open dashboard
 * Azure DevOps: Epic 11083 > Feature 11086 > PBI 11089 / 11091
 * Test plan 12852 / suite 12853. Each test title starts with its ADO Test Case id.
 *
 * Automated only the cases that PASSED in manual run 92 (29 Sep 2026).
 */
const { test, expect } = require('../../fixtures/app.fixture');

// Skip cleanly (e.g. in CI) when no agent password is configured
test.skip(() => !process.env.LEAD_AGENT_PASSWORD, 'Set LEAD_AGENT_PASSWORD to run the Lead Manager suite');

// Lead Manager URLs only exist in testv5.json, so always use it for this suite
test.use({ envConfig: require('../../utils/configReader').getEnvConfigByName('testv5') });

test.describe('Lead Manager - New Leads & Open @leadmanager', () => {
  // testv5 is slow; give each test enough time for login + AJAX loaders
  test.describe.configure({ mode: 'serial', timeout: 240000 });

  test.beforeEach(async ({ agentLogin, leadManagerPage }) => {
    await leadManagerPage.open();
  });

  test('TC12855 New Leads - View by Country groups unassigned leads by country', async ({ leadManagerPage }) => {
    // Step 1: New Leads tile + VIEW BY Country
    await leadManagerPage.openTile('New Leads');
    await leadManagerPage.selectViewByCountry();

    expect(await leadManagerPage.listSubtitle()).toContain('List of all new leads that are not assigned');
    const headers = await leadManagerPage.gridHeaders();
    expect(headers).toEqual(expect.arrayContaining(['COUNTRY', 'PROVIDER', 'LEADS']));

    const countries = await leadManagerPage.countryRows();
    test.skip(countries.length === 0, 'No unassigned leads available to verify grouping');

    // Step 2: expand a country -> number of lead rows equals the LEADS value
    const first = countries[0];
    const shown = await leadManagerPage.drillIntoCountry(first);
    // Grid pages at 10 rows; compare against the smaller of LEADS and page size
    expect(shown).toBe(Math.min(first.leads, 10));
  });

  test('TC12862 New Leads - Source "+N" opens Lead source details popup', async ({ leadManagerPage }) => {
    await leadManagerPage.openTile('New Leads');
    await leadManagerPage.selectViewByCountry();

    // Look through the countries for a lead that has more than one source (+N)
    let row = null;
    const countries = await leadManagerPage.countryRows();
    for (let i = 0; i < countries.length && !row; i++) {
      await leadManagerPage.open();
      await leadManagerPage.openTile('New Leads');
      await leadManagerPage.selectViewByCountry();
      const fresh = await leadManagerPage.countryRows();
      await leadManagerPage.drillIntoCountry(fresh[i]);
      row = await leadManagerPage.firstRowWithMultipleSources();
    }
    test.skip(!row, 'No New lead with multiple sources (+N) in this environment');

    const modal = await leadManagerPage.openSourceDetails(row);
    await expect(modal.getByText('DATE', { exact: true }).first()).toBeVisible();
    await expect(modal.getByText('SOURCE', { exact: true }).first()).toBeVisible();
    await expect(modal.getByText('PROVIDER', { exact: true }).first()).toBeVisible();
    // "+N" means at least 2 source rows
    expect(await modal.locator('tbody tr').count()).toBeGreaterThanOrEqual(2);

    await modal.getByText('Cancel', { exact: true }).click();
    await expect(modal).toBeHidden();
  });

  test('TC12865 New Leads - Assign without selecting staff is blocked; Cancel makes no change', async ({ leadManagerPage }) => {
    await leadManagerPage.openTile('New Leads');
    await leadManagerPage.selectViewByCountry();
    const countries = await leadManagerPage.countryRows();
    test.skip(countries.length === 0, 'No unassigned leads available');
    await leadManagerPage.drillIntoCountry(countries[0]);

    // Pick a lead that still shows the "Assign" action
    const row = leadManagerPage.leadRows().filter({ hasText: 'Assign' }).first();
    test.skip((await row.count()) === 0, 'No lead with an Assign action');

    // Step 1: Done without a staff member -> "User is required."
    let modal = await leadManagerPage.openAssignPopup(row);
    await leadManagerPage.submitAssignment();
    await expect(modal.locator('.form-input.error[title="User is required."]')).toBeVisible();

    // Step 2: Cancel -> popup closes, lead still unassigned
    await modal.getByText('Cancel', { exact: true }).click();
    await expect(modal).toBeHidden();
    await expect(row.getByText('Assign', { exact: true }).first()).toBeAttached();
  });

  test('TC12876 Open leads - List shows assigned leads with Managed by and timestamp', async ({ leadManagerPage }) => {
    await leadManagerPage.openTile('Open');
    expect(await leadManagerPage.listSubtitle()).toContain('List of leads that are assigned to the agents');

    const countries = await leadManagerPage.countryRows();
    test.skip(countries.length === 0, 'No Open leads in this environment');
    await leadManagerPage.drillIntoCountry(countries[0]);

    const row = leadManagerPage.leadRows().first();
    const text = await row.textContent();
    // MANAGED BY cell: assignment date-time + staff name + "Change" link
    expect(text).toMatch(/\d{2} \w{3} \d{4}\s+\d{2}:\d{2} (AM|PM)/);
    await expect(row.locator('[onclick="loadLeadAssignUserData(this);"]').filter({ hasText: 'Change' })).toBeAttached();
    await expect(row.locator('[onclick="loadLeadAssignedHistory(this);"]')).toBeAttached();
  });
});
