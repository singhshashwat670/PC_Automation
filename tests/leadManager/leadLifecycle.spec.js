/**
 * EAP Lead Manager - P1 lead lifecycle (one lead, end to end)
 * Azure DevOps cases covered by the steps below:
 *   12866 Add lead saves and is listed in New Leads
 *   12864 Assign lead to staff moves it from New Leads to Open
 *   12877 Reassign via Change + assignment history
 *   12882 Status change updates dashboard counts
 *   12904 Close with reason + Reason details popup
 *   12854 Tile counts match the list (separate test)
 *
 * The test creates its own lead ("AIQA Auto ...") so it never depends on existing data.
 * Tile counts are compared as deltas against a baseline read just before each action;
 * other people working on the same environment at the same time can make them flaky.
 */
const { test, expect } = require('../../fixtures/app.fixture');
const { newLead, STAFF } = require('../../utils/leadDataFactory');
const LeadAppUtil = require('../../utils/leadAppUtil');

test.skip(() => !process.env.LEAD_AGENT_PASSWORD, 'Set LEAD_AGENT_PASSWORD to run the Lead Manager suite');

// Lead Manager URLs only exist in testv5.json, so always use it for this suite
test.use({ envConfig: require('../../utils/configReader').getEnvConfigByName('testv5') });

const TIMESTAMP = /\d{2} \w{3} \d{4}\s+\d{2}:\d{2} (AM|PM)/;

test.describe('Lead Manager - Lead lifecycle @leadmanager', () => {
  test.describe.configure({ timeout: 600000 });
  // At narrower widths the grid collapses MANAGED BY / STATUS behind a "+" toggle
  test.use({ viewport: { width: 1920, height: 1080 } });

  test.beforeEach(async ({ agentLogin }) => {});

  test('TC12866/12864/12877/12882/12904 Lead lifecycle: add > assign > reassign > close', async ({
    leadManagerPage, leadDetailPage
  }) => {
    const lead = newLead();
    const L = leadManagerPage.locators();
    let leadId;
    let base;

    await test.step('12866 Add lead: saved and listed under New Leads', async () => {
      await leadManagerPage.open();
      base = await leadManagerPage.freshTileCounts(['UN', 'OP', 'CL']);
      leadId = await leadManagerPage.createLead(lead);

      const counts = await leadManagerPage.freshTileCounts(['UN']);
      expect(counts.UN, 'New Leads count +1').toBe(base.UN + 1);

      const row = await leadManagerPage.findLeadRow('UN', leadId);
      const text = await row.textContent();
      expect(text).toContain(lead.email);
      expect(text).toContain(lead.firstName);
      await expect(row.getByText('Assign', { exact: true }).first()).toBeAttached();
    });

    await test.step('12864 Assign to staff: Managed by shows the counsellor', async () => {
      const row = await leadManagerPage.findLeadRow('UN', leadId);
      await leadManagerPage.assignLead(row, STAFF.first.email);

      // Checked on the detail page: the list/counts do not move on assignment (bug 12923, see below)
      await leadDetailPage.open(leadId);
      await expect(leadDetailPage.page.locator('#pnlPageContent')).toContainText(STAFF.first.name);
    });

    await test.step('Workaround for bug 12923: set status to Open so the lead moves to the Open list', async () => {
      await leadDetailPage.changeStatus('Open');

      const counts = await leadManagerPage.freshTileCounts(['UN', 'OP']);
      expect(counts.UN, 'New Leads count back to baseline').toBe(base.UN);
      expect(counts.OP, 'Open count +1').toBe(base.OP + 1);

      expect(await leadManagerPage.isLeadListed('UN', leadId)).toBe(false);
      const open = await leadManagerPage.findLeadRow('OP', leadId);
      const text = await open.textContent();
      expect(text).toContain(STAFF.first.name);
      expect(text).toMatch(TIMESTAMP);
    });

    await test.step('12877 Reassign via Change; history lists both assignments', async () => {
      const row = await leadManagerPage.findLeadRow('OP', leadId);
      const modal = await leadManagerPage.openAssignPopup(row);
      await expect(modal).toContainText(`Currently Managed by ${STAFF.first.name}`);
      await LeadAppUtil.select2(leadManagerPage.page, L.assignUserSelect(leadManagerPage.page), STAFF.second.email);
      await leadManagerPage.submitAssignment();
      await expect(modal).toBeHidden({ timeout: 60000 });

      await leadManagerPage.open();
      const updated = await leadManagerPage.findLeadRow('OP', leadId);
      await expect(updated).toContainText(STAFF.second.name);

      await L.rowAssignedHistory(updated).click();
      const history = L.historyModal(leadManagerPage.page);
      await expect(history).toBeVisible();
      await expect(history).toContainText(STAFF.first.name);
      await expect(history).toContainText(STAFF.second.name);
      expect((await history.textContent()).match(new RegExp(TIMESTAMP, 'g'))?.length).toBeGreaterThanOrEqual(2);
      await history.getByText('Done', { exact: true }).click();
      await expect(history).toBeHidden();
    });

    await test.step('12882 + 12904 Close with reason: counts move Open > Closed, reason details shown', async () => {
      const before = await leadManagerPage.freshTileCounts(['OP', 'CL']);
      await leadDetailPage.open(leadId);
      await leadDetailPage.changeStatus('Closed', 'Duplicate Lead', 'Closed by lifecycle automation');

      const after = await leadManagerPage.freshTileCounts(['OP', 'CL']);
      expect(after.OP, 'Open count -1').toBe(before.OP - 1);
      expect(after.CL, 'Closed count +1').toBe(before.CL + 1);

      const closed = await leadManagerPage.findLeadRow('CL', leadId);
      await L.rowCloseReasonInfo(closed).click();
      const reason = L.closeReasonModal(leadManagerPage.page);
      await expect(reason).toBeVisible();
      await expect(reason).toContainText('Duplicate Lead');
      await expect(reason).toContainText('Closed by lifecycle automation');
      await expect(reason).toContainText(/Description/i);
      await reason.getByText('Cancel', { exact: true }).click();
      await expect(reason).toBeHidden();
    });
  });

  // Known defect: bug 12923 - assigning a lead does not move it to Open.
  // test.fail() keeps the suite green while the bug exists and turns red once it is fixed
  // (then remove test.fail() and merge this into the lifecycle test).
  test('TC12864 Assign lead moves it from New Leads to Open (bug 12923)', async ({ leadManagerPage }) => {
    test.fail(true, 'Bug 12923: assigned lead stays in New Leads and counts do not change');
    await leadManagerPage.open();
    const leadId = await leadManagerPage.createLead(newLead());
    const base = await leadManagerPage.freshTileCounts(['UN', 'OP']);

    const row = await leadManagerPage.findLeadRow('UN', leadId);
    await leadManagerPage.assignLead(row, STAFF.first.email);

    const counts = await leadManagerPage.freshTileCounts(['UN', 'OP']);
    expect(counts.UN, 'New Leads count -1').toBe(base.UN - 1);
    expect(counts.OP, 'Open count +1').toBe(base.OP + 1);
    expect(await leadManagerPage.isLeadListed('UN', leadId)).toBe(false);
  });

  test('TC12854 Tile counts match the country-grouped lists', async ({ leadManagerPage }) => {
    for (const key of ['UN', 'OP', 'CL']) {
      await leadManagerPage.open();
      const tile = await leadManagerPage.tileCountByKey(key);
      await leadManagerPage.openTileByKey(key);
      const countries = await leadManagerPage.countryRows();
      const listed = countries.reduce((sum, c) => sum + c.leads, 0);
      expect(listed, `${key} tile (${tile}) vs sum of LEADS column`).toBe(tile);
    }
  });
});
