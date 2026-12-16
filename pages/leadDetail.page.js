/**
 * LeadDetailPage - POM for EAP "View lead details" (AgentLeadDetail.aspx)
 * Covers: header status change, Activity tab, Follow-Up tab.
 */
const { expect } = require('@playwright/test');
const L = require('./locators/leadDetail.locator');
const LeadAppUtil = require('../utils/leadAppUtil');
const logger = require('../utils/logger');

class LeadDetailPage {
  constructor(page, envConfig) {
    this.page = page;
    this.envConfig = envConfig;
  }

  /** Open a lead directly by id (actyp=UN is what the dashboard uses) */
  async open(leadId) {
    logger.info(`Opening lead details: ${leadId}`);
    await this.page.goto(`${this.envConfig.leadDetailURL}&lid=${leadId}&actyp=UN`);
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.contactDetailsLabel(this.page)).toBeVisible({ timeout: 60000 });
  }

  async openTab(name) {
    await L.tab(this.page, name).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  activeTabText() {
    return L.activeTabPane(this.page).innerText();
  }

  // ------------------------------------------------------------------ status
  async openStatusPopup() {
    await L.statusChangeLink(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    const modal = L.statusModal(this.page);
    await expect(modal).toBeVisible();
    return modal;
  }

  async chooseStatus(status) {
    await LeadAppUtil.select2(this.page, L.statusSelect(this.page), new RegExp(`^${status}$`));
  }

  async chooseReason(reason) {
    await LeadAppUtil.select2(this.page, L.statusReasonSelect(this.page), new RegExp(`^${reason}$`));
  }

  async submitStatus() {
    await L.statusDoneButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  /** Change status (and reason for Closed); closes the confirmation popup */
  async changeStatus(status, reason, comment) {
    await this.openStatusPopup();
    await this.chooseStatus(status);
    if (reason) await this.chooseReason(reason);
    if (comment) await L.statusComment(this.page).fill(comment);
    await this.submitStatus();
    await LeadAppUtil.closePopup(this.page);
  }

  // ---------------------------------------------------------------- activity
  async openAddActivity() {
    await this.openTab('Activity');
    await L.addActivityButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    const modal = L.activityModal(this.page);
    await expect(modal).toBeVisible();
    return modal;
  }

  async chooseActivityType(type) {
    await LeadAppUtil.select2(this.page, L.activityTypeSelect(this.page), new RegExp(`^${type}$`));
  }

  /** true if the field wrapper of the given select is shown */
  async isActivityFieldVisible(selectName) {
    const map = {
      callType: L.callTypeSelect, callOutcome: L.callOutcomeSelect,
      emailType: L.emailTypeSelect, meetingType: L.meetingTypeSelect
    };
    return L.fieldWrapper(map[selectName](this.page)).isVisible();
  }

  // --------------------------------------------------------------- follow-up
  async openAddFollowUp() {
    await this.openTab('Follow-Up');
    await L.addFollowUpButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.followUpModal(this.page)).toBeVisible();
  }

  async fillFollowUp(fu) {
    const p = this.page;
    if (fu.type) await LeadAppUtil.select2(p, L.followUpTypeSelect(p), new RegExp(`^${fu.type}$`));
    if (fu.name) await L.followUpNameInput(p).fill(fu.name);
    if (fu.dueDate) await L.followUpDueDateInput(p).fill(fu.dueDate);
    if (fu.dueTime) await L.followUpDueTimeInput(p).fill(fu.dueTime);
    if (fu.priority) await LeadAppUtil.select2(p, L.followUpPrioritySelect(p), new RegExp(`^${fu.priority}$`));
    if (fu.reminder) await LeadAppUtil.select2(p, L.followUpReminderSelect(p), fu.reminder);
    if (fu.details) await L.followUpDetailsInput(p).fill(fu.details);
  }

  async clickFollowUpDone() {
    await L.followUpDoneButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  followUpValidationMessages() {
    return LeadAppUtil.validationMessages(L.followUpModal(this.page));
  }

  followUpRow(name) {
    return L.followUpRows(this.page).filter({ hasText: name }).first();
  }

  /** Update a follow-up's status via the row menu "Update" item */
  async updateFollowUpStatus(name, status) {
    const row = this.followUpRow(name);
    // The "Update" item lives in a collapsed row menu; dispatching the click
    // runs the same handler (BindFollowUpStatus) without opening the menu.
    await L.followUpUpdateStatus(row).dispatchEvent('click');
    await LeadAppUtil.waitForAppIdle(this.page);
    const modal = L.followUpStatusModal(this.page);
    await expect(modal).toBeVisible();
    await LeadAppUtil.select2(this.page, modal.locator('select').first(), new RegExp(`^${status}$`));
    await modal.getByText('Done', { exact: true }).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await LeadAppUtil.closePopup(this.page);
  }

  /** Set the "Include Completed follow up" toggle to the wanted state */
  async setIncludeCompleted(wanted) {
    const toggle = L.includeCompletedToggle(this.page);
    if ((await toggle.isChecked()) !== wanted) {
      await toggle.click({ force: true }); // styled switch: input is visually hidden
      await LeadAppUtil.waitForAppIdle(this.page);
    }
  }

  locators() {
    return L;
  }
}

module.exports = LeadDetailPage;
