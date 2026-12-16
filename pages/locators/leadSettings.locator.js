/**
 * Locators - Lead Settings (Settings.aspx)
 * Design refs: S1.0 Lead routing, S1.1 Closure reasons
 */
const leadSettingsLocators = {
  // ---- Lead routing ---------------------------------------------------------
  roundRobinRadio: (page) => page.locator('#assignLeads_R'),
  manualRadio: (page) => page.locator('#assignLeads_M'),
  saveRoutingButton: (page) => page.locator('[onclick="SaveLeadRoutingSetting()"]'),

  // ---- Reasons > Closure -----------------------------------------------------
  reasonsMenu: (page) => page.getByText('Reasons', { exact: true }).first(),
  closureTab: (page) => page.locator('[onclick="ActiveClosureTab()"]').first(),
  addReasonButton: (page) => page.locator('[onclick="EditClosureReasonPopup(0)"]:visible').first(),
  reasonModal: (page) => page.locator('#addReasonPop'),
  reasonNameInput: (page) => page.locator('#txtClosureReason'),
  reasonDescriptionInput: (page) => page.locator('#txtClosureReasonDesc'),
  reasonActiveCheckbox: (page) => page.locator('#reasonActive'),
  reasonDoneButton: (page) => page.locator('[onclick="SaveLeadClosureReasonSetting()"]'),
  includeInactiveCheckbox: (page) => page.locator('#IncludeInactive'),
  reasonRows: (page) => page.locator('#tblClosureReasons tbody tr'),
  reasonEditAction: (row) => row.locator('[onclick^="EditClosureReasonPopup("]').first()
};

module.exports = leadSettingsLocators;
