/**
 * EAP Lead Manager - Lead details: status, Activity and Follow-Up tabs
 * Azure DevOps: PBI 11096 (Closed lead), 11101 (Activity), 11102 (Follow-Up)
 * Automated only the cases that PASSED in manual run 92.
 *
 * Each test creates its own lead (prefixed "AIQA Auto") so it never touches
 * leads that manual testers are working on.
 */
const { test, expect } = require('../../fixtures/app.fixture');
const { newLead, newFollowUp, dateFromToday } = require('../../utils/leadDataFactory');
const LeadAppUtil = require('../../utils/leadAppUtil');

// test.skip(() => !process.env.LEAD_AGENT_PASSWORD, 'Set LEAD_AGENT_PASSWORD to run the Lead Manager suite');

// Lead Manager URLs only exist in testv5.json, so always use it for this suite
test.use({ envConfig: require('../../utils/configReader').getEnvConfigByName('testv5') });

test.describe('Lead Manager - Lead details @leadmanager', () => {
  test.describe.configure({ mode: 'serial', timeout: 300000 });

  /** Create a fresh lead and open its details page */
  async function openNewLead(leadManagerPage, leadDetailPage) {
    await leadManagerPage.open();
    const leadId = await leadManagerPage.createLead(newLead());
    await leadDetailPage.open(leadId);
    return leadId;
  }

  test.beforeEach(async ({ agentLogin }) => {});

  test.only('TC12892 Activity - Email and Meeting types show correct fields', async ({ leadManagerPage, leadDetailPage }) => {
    await openNewLead(leadManagerPage, leadDetailPage);
    const modal = await leadDetailPage.openAddActivity();

    // Email -> EMAIL TYPE shown, call fields hidden
    await leadDetailPage.chooseActivityType('Email');
    expect(await leadDetailPage.isActivityFieldVisible('emailType')).toBe(true);
    expect(await leadDetailPage.isActivityFieldVisible('callType')).toBe(false);

    // Meeting -> MEETING TYPE shown, email type hidden
    await leadDetailPage.chooseActivityType('Meeting');
    expect(await leadDetailPage.isActivityFieldVisible('meetingType')).toBe(true);
    expect(await leadDetailPage.isActivityFieldVisible('emailType')).toBe(false);

    // Call -> CALL TYPE + CALL OUTCOME shown
    await leadDetailPage.chooseActivityType('Call');
    expect(await leadDetailPage.isActivityFieldVisible('callType')).toBe(true);
    expect(await leadDetailPage.isActivityFieldVisible('callOutcome')).toBe(true);

    await modal.getByText('Cancel', { exact: true }).click();
  });

  test('TC12905 Closed - Closing without reason is blocked', async ({ leadManagerPage, leadDetailPage }) => {
    await openNewLead(leadManagerPage, leadDetailPage);
    const modal = await leadDetailPage.openStatusPopup();

    await leadDetailPage.chooseStatus('Closed');
    // Reason becomes visible for Closed
    await expect(leadDetailPage.locators().statusReasonWrapper(leadDetailPage.page)).toBeVisible();
    await leadDetailPage.submitStatus();

    // App text is "Reasone is required." (typo logged as bug 12936)
    const msgs = await LeadAppUtil.validationMessages(modal);
    expect(msgs.join(' ')).toMatch(/Reason\w* is required/i);
    await expect(modal).toBeVisible(); // lead not closed
    await modal.getByText('Cancel', { exact: true }).click();
  });

  test('TC12894 Activity - Status changes appear in timeline', async ({ leadManagerPage, leadDetailPage }) => {
    await openNewLead(leadManagerPage, leadDetailPage);

    await leadDetailPage.changeStatus('Closed', 'Duplicate Lead', 'Closed by Playwright automation');
    await leadDetailPage.openTab('Activity');

    const timeline = await leadDetailPage.activeTabText();
    expect(timeline).toContain('New Lead');
    expect(timeline).toContain('Closed');
  });

  test('TC12896 Follow-Up tab - Mandatory fields and past due date', async ({ leadManagerPage, leadDetailPage }) => {
    await openNewLead(leadManagerPage, leadDetailPage);
    await leadDetailPage.openAddFollowUp();

    // Empty submit -> all mandatory fields flagged
    await leadDetailPage.clickFollowUpDone();
    expect(await leadDetailPage.followUpValidationMessages()).toEqual(expect.arrayContaining([
      'Follow-up is required.', 'Name is required.', 'Due date is required.',
      'Due time is required.', 'Priority name is required.'
    ]));

    // Past due date -> rejected
    await leadDetailPage.fillFollowUp(newFollowUp({ dueDate: dateFromToday(-2) }));
    await leadDetailPage.clickFollowUpDone();
    const msgs = await leadDetailPage.followUpValidationMessages();
    expect(msgs.join(' ')).toMatch(/Due date/i);
    await expect(leadDetailPage.locators().followUpModal(leadDetailPage.page)).toBeVisible();
  });

  test('TC12897 Follow-Up tab - Update status to Completed and Include completed toggle', async ({ leadManagerPage, leadDetailPage }) => {
    await openNewLead(leadManagerPage, leadDetailPage);
    const fu = newFollowUp();

    // Precondition: a pending follow-up
    await leadDetailPage.openAddFollowUp();
    await leadDetailPage.fillFollowUp(fu);
    await leadDetailPage.clickFollowUpDone();
    await LeadAppUtil.closePopup(leadDetailPage.page);
    await expect(leadDetailPage.followUpRow(fu.name)).toContainText('Pending');

    // Step 1: Update -> Complete
    await leadDetailPage.updateFollowUpStatus(fu.name, 'Complete');

    // Step 2: Include completed OFF -> row hidden
    await leadDetailPage.setIncludeCompleted(false);
    await expect(leadDetailPage.followUpRow(fu.name)).toHaveCount(0);

    // Step 3: Include completed ON -> row shown as Completed
    await leadDetailPage.setIncludeCompleted(true);
    await expect(leadDetailPage.followUpRow(fu.name)).toContainText('Completed');
  });
});
