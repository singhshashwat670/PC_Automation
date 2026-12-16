/**
 * Locators - Lead Details page (AgentLeadDetail.aspx)
 * Design refs: A2.1 header, A2.4 Activity, A2.5 Follow-Up
 */
const leadDetailLocators = {
  contactDetailsLabel: (page) => page.getByText('CONTACT DETAILS', { exact: true }).first(),
  managedByAssign: (page) => page.locator('#pnlPageContent').getByText('Assign', { exact: true }).first(),

  // ---- Tabs ---------------------------------------------------------------
  tab: (page, name) => page.locator('.nav-link').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first(),
  activeTabPane: (page) => page.locator('.tab-pane.active').first(),

  // ---- Status (header "Change" under STATUS) ------------------------------
  statusModal: (page) => page.locator('#ChangeLeadStatus'),
  statusChangeLink: (page) => page.locator('[onclick="loadLeadStatusDetail();"]').first(),
  statusSelect: (page) => page.locator('#ddlLeadStatus'),
  statusReasonSelect: (page) => page.locator('#ddlLeadStatusReason'),
  statusReasonWrapper: (page) => page.locator('#divLeadStatusReason'),
  statusComment: (page) => page.locator('#txtLeadStatusComment'),
  statusDoneButton: (page) => page.locator('[onclick="saveLeadStatus();"]'),
  headerStatusBadge: (page) =>
    page.locator('#pnlPageContent').getByText('STATUS', { exact: true }).first().locator('xpath=following::*[normalize-space()][1]'),

  // ---- Activity tab (A2.4) -------------------------------------------------
  activityModal: (page) => page.locator('#ActivityP'),
  addActivityButton: (page) => page.locator('[onclick="LoadActivityPOP(this);"]:visible').first(),
  activityTypeSelect: (page) => page.locator('#ddl_ac_activityType'),
  callTypeSelect: (page) => page.locator('#ddl_ac_callType'),
  callOutcomeSelect: (page) => page.locator('#ddl_ac_callOutcome'),
  emailTypeSelect: (page) => page.locator('#ddl_ac_emailType'),
  meetingTypeSelect: (page) => page.locator('#ddl_ac_meetingType'),
  // the wrapper that the app shows/hides when the activity type changes
  fieldWrapper: (selectLocator) => selectLocator.locator('xpath=ancestor::div[contains(@class,"form-input")][1]'),

  // ---- Follow-Up tab (A2.5) ------------------------------------------------
  addFollowUpButton: (page) => page.locator('[onclick="openFollowupPopup()"]:visible').first(),
  followUpModal: (page) => page.locator('#addFollowUp'),
  followUpTypeSelect: (page) => page.locator('#ddl_fu_followup_type'),
  followUpNameInput: (page) => page.locator('#txt_fu_task_name'),
  followUpDueDateInput: (page) => page.locator('#txt_fu_task_due_date'),
  followUpDueTimeInput: (page) => page.locator('#txt_fu_task_time'),
  followUpPrioritySelect: (page) => page.locator('#ddl_fu_task_priority'),
  followUpReminderSelect: (page) => page.locator('#ddl_fu_reminder'),
  followUpDetailsInput: (page) => page.locator('#txt_task_details'),
  followUpDoneButton: (page) => page.locator('[onclick="SaveFollowUp()"]'),
  followUpStatusModal: (page) => page.locator('#UpdateStatus'),
  includeCompletedToggle: (page) => page.locator('#chk_fu_includeCompleted'),
  followUpRows: (page) => page.locator('.tab-pane.active table tbody tr'),
  // Row menu item "Update" (inside the row's ellipsis menu)
  followUpUpdateStatus: (row) => row.locator('[onclick^="BindFollowUpStatus"]').first()
};

module.exports = leadDetailLocators;
