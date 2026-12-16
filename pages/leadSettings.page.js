/**
 * LeadSettingsPage - POM for EAP "Lead Settings" (Settings.aspx)
 * Covers: Lead routing (Round Robin / Manual) and Closure reasons.
 */
const { expect } = require('@playwright/test');
const L = require('./locators/leadSettings.locator');
const LeadAppUtil = require('../utils/leadAppUtil');
const logger = require('../utils/logger');

class LeadSettingsPage {
  constructor(page, envConfig) {
    this.page = page;
    this.envConfig = envConfig;
  }

  async open() {
    logger.info('Opening Lead Settings');
    await this.page.goto(this.envConfig.leadSettingsURL);
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.saveRoutingButton(this.page)).toBeVisible({ timeout: 60000 });
  }

  // ------------------------------------------------------------ lead routing
  /** Returns 'R' (Round Robin), 'M' (Manual) or '' */
  async currentRouting() {
    if (await L.roundRobinRadio(this.page).isChecked()) return 'R';
    if (await L.manualRadio(this.page).isChecked()) return 'M';
    return '';
  }

  async saveRouting(method) {
    logger.info(`Saving lead routing: ${method}`);
    const radio = method === 'R' ? L.roundRobinRadio(this.page) : L.manualRadio(this.page);
    await radio.check({ force: true }); // custom styled radio
    await L.saveRoutingButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    const msg = await LeadAppUtil.readPopupMessage(this.page, 10000);
    await LeadAppUtil.closePopup(this.page);
    return msg;
  }

  // --------------------------------------------------------- closure reasons
  async openClosureReasons() {
    await L.reasonsMenu(this.page).click();
    await L.closureTab(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.addReasonButton(this.page)).toBeVisible();
  }

  async setIncludeInactive(wanted) {
    const cb = L.includeInactiveCheckbox(this.page);
    if ((await cb.isChecked()) !== wanted) {
      await cb.click({ force: true });
      await LeadAppUtil.waitForAppIdle(this.page);
    }
  }

  async addReason(name, description, active = true) {
    logger.info(`Adding closure reason: ${name}`);
    await L.addReasonButton(this.page).click();
    await expect(L.reasonModal(this.page)).toBeVisible();
    await L.reasonNameInput(this.page).fill(name);
    await L.reasonDescriptionInput(this.page).fill(description);
    await L.reasonActiveCheckbox(this.page).setChecked(active, { force: true });
    await L.reasonDoneButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await LeadAppUtil.closePopup(this.page);
  }

  reasonRow(name) {
    return L.reasonRows(this.page).filter({ hasText: name }).first();
  }

  /** Cleanup helper: deactivate a reason created by the test */
  async deactivateReason(name) {
    logger.info(`Deactivating closure reason: ${name}`);
    await L.reasonEditAction(this.reasonRow(name)).dispatchEvent('click'); // item in row menu
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.reasonModal(this.page)).toBeVisible();
    await L.reasonActiveCheckbox(this.page).setChecked(false, { force: true });
    await L.reasonDoneButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await LeadAppUtil.closePopup(this.page);
  }

  locators() {
    return L;
  }
}

module.exports = LeadSettingsPage;
