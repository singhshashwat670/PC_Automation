/**
 * EAP Lead Manager - Add lead form (design A1.1) & manual routing
 * Azure DevOps: PBI 11090 (Add New Leads), PBI 11125 (Lead Routing)
 * Automated only the cases that PASSED in manual run 92.
 */
const { test, expect } = require('../../fixtures/app.fixture');
const { newLead } = require('../../utils/leadDataFactory');

// Lead Manager URLs only exist in testv5.json, so always use it for this suite
test.use({ envConfig: require('../../utils/configReader').getEnvConfigByName('testv5') });

//test.skip(() => !process.env.LEAD_AGENT_PASSWORD, 'Set LEAD_AGENT_PASSWORD to run the Lead Manager suite');

test.describe('Lead Manager - Add lead @leadmanager', () => {
  test.describe.configure({ mode: 'serial', timeout: 240000 });

  test.beforeEach(async ({ agentLogin, leadManagerPage }) => {
    await leadManagerPage.open();
  });

  test('TC12867 Add lead - Mandatory field validation on empty submit', async ({ leadManagerPage }) => {
    await leadManagerPage.openAddLeadForm();
    await leadManagerPage.clickAddLeadDone();

    const messages = await leadManagerPage.addLeadValidationMessages();
    // Every mandatory field is flagged; Last name / Comments are optional
    expect(messages).toEqual(expect.arrayContaining([
      'Source is required.',
      'Type is required.',
      'Title is required.',
      'First name is required.',
      'Country code is required.',
      'Mobile number is required.',
      'Email is required.',
      'Residency country is required.',
      'Citizenship country is required.',
      'Date is required.',
      'Time is required.'
    ]));
    expect(messages.join(' ')).not.toMatch(/Last name|Comment/i);
    expect(await leadManagerPage.isAddLeadFormVisible()).toBe(true); // nothing saved
  });

  test('TC12868 Add lead - Email format validation', async ({ leadManagerPage }) => {
    await leadManagerPage.openAddLeadForm();
    const email = leadManagerPage.locators().emailInput(leadManagerPage.page);

    // Invalid formats -> "Valid email address is required."
    for (const bad of ['abc', 'abc@', '@x.com', 'a b@x.com', 'a@x']) { 
      await email.fill(bad);
      await leadManagerPage.clickAddLeadDone();
      const msgs = await leadManagerPage.addLeadValidationMessages();
      expect(msgs, `"${bad}" should be rejected`).toContain('Valid email address is required.');
    }

    // Valid format -> no email error
    await email.fill('qa.lead+1@yopmail.com');
    await leadManagerPage.clickAddLeadDone();
    const msgs = await leadManagerPage.addLeadValidationMessages();
    expect(msgs.join(' ')).not.toMatch(/email/i);
  });

  test('TC12871 Add lead - Referral source requires Referral name and saves', async ({ leadManagerPage }) => {
    const lead = newLead({ source: 'Referral', type: 'Phone Call' });
    const L = leadManagerPage.locators();

    await leadManagerPage.openAddLeadForm();
    await leadManagerPage.fillLeadForm(lead); // referralName left empty on purpose

    // Referral name field is shown for Source = Referral and is mandatory
    await expect(L.referralNameInput(leadManagerPage.page)).toBeVisible();
    await leadManagerPage.clickAddLeadDone();
    expect(await leadManagerPage.addLeadValidationMessages()).toContain('Referral name is required.');

    // Provide it -> lead saves
    await L.referralNameInput(leadManagerPage.page).fill('AIQA Auto Referrer');
    const [response] = await Promise.all([
      leadManagerPage.page.waitForResponse((r) => r.url().includes('operate=SaveLead'), { timeout: 90000 }),
      leadManagerPage.clickAddLeadDone()
    ]);
    const body = await response.json();
    expect(body.Result).toBe('S');
    expect(Number(body.Message)).toBeGreaterThan(0); // new lead id
  });

  test.only('TC12910 Lead routing - Manual assignment leaves new leads unassigned', async ({
    leadManagerPage, leadSettingsPage, leadDetailPage
  }) => {
    // Precondition: routing is Manual (restore afterwards if we changed it)
    await leadSettingsPage.open();
    const original = await leadSettingsPage.currentRouting();
    if (original !== 'M') await leadSettingsPage.saveRouting('M');

    try {
      await leadManagerPage.open();
      const leadId = await leadManagerPage.createLead(newLead());

      // New lead has no counsellor: MANAGED BY shows the "Assign" action
      await leadDetailPage.open(leadId);
      await expect(leadDetailPage.locators().managedByAssign(leadDetailPage.page)).toBeVisible();
      expect(await leadDetailPage.page.locator('#pnlPageContent').innerText()).toMatch(/New leads/);
    } finally {
      if (original && original !== 'M') {
        await leadSettingsPage.open();
        await leadSettingsPage.saveRouting(original);
      }
    }
  });
});
