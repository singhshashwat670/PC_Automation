/**
 * LeadManagerPage - POM for EAP "Lead Manager" dashboard (AgentLeads.aspx)
 * Covers: status tiles, New/Open lists, View by Country drill-down,
 * lead source popup, lead assignment popup and the "Add lead" form.
 */
const { expect } = require('@playwright/test');
const L = require('./locators/leadManager.locator');
const LeadAppUtil = require('../utils/leadAppUtil');
const logger = require('../utils/logger');

class LeadManagerPage {
  constructor(page, envConfig) {
    this.page = page;
    this.envConfig = envConfig;
  }

  // ---------------------------------------------------------------- navigation
  async open() {
    logger.info('Opening Lead Manager');
    await this.page.goto(this.envConfig.leadManagerURL);
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.totalLeads(this.page)).toBeVisible({ timeout: 60000 });
  }

  /** Click a Lead Status tile, e.g. "New Leads", "Open", "Closed" */
  async openTile(name) {
    logger.info(`Opening tile: ${name}`);
    await L.tile(this.page, name).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  /** Numeric value shown on a tile */
  async tileCount(name) {
    const text = await L.tile(this.page, name).innerText();
    return Number((text.match(/\d+/) || ['0'])[0]);
  }

  /** Open a tile by its data-key (UN, OP, CL...) - New Leads is switched to the country view */
  async openTileByKey(key) {
    logger.info(`Opening tile key: ${key}`);
    await L.tileByKey(this.page, key).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    if (key === 'UN') await this.selectViewByCountry();
  }

  /** Numeric count on a tile addressed by data-key */
  async tileCountByKey(key) {
    const text = await L.tileByKey(this.page, key).innerText();
    return Number((text.match(/\d+/) || ['0'])[0]);
  }

  /** Counts of several tiles on a fresh dashboard, e.g. { UN: 10, OP: 2, CL: 1 } */
  async freshTileCounts(keys) {
    await this.open();
    const counts = {};
    for (const key of keys) counts[key] = await this.tileCountByKey(key);
    return counts;
  }

  /**
   * Open a tile, drill through its country groups and return the row of the given lead.
   * Throws if the lead is not listed under that tile.
   */
  async findLeadRow(tileKey, leadId) {
    await this.openTileByKey(tileKey);
    const total = (await this.countryRows()).length;
    for (let i = 0; i < total; i++) {
      if (i > 0) await this.openTileByKey(tileKey);
      const countries = await this.countryRows();
      await this.drillIntoCountry(countries[i]);
      const row = L.leadRowById(this.page, leadId);
      if (await row.count()) return row;
    }
    throw new Error(`Lead ${leadId} not found under tile ${tileKey}`);
  }

  /** true if the lead is listed under the tile */
  async isLeadListed(tileKey, leadId) {
    try {
      await this.findLeadRow(tileKey, leadId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Assign / reassign a lead to a staff member (matched by e-mail).
   * The app shows no success message: on success the popup just closes and the list reloads.
   */
  async assignLead(row, staffEmail) {
    const modal = await this.openAssignPopup(row);
    await LeadAppUtil.select2(this.page, L.assignUserSelect(this.page), staffEmail);
    await this.submitAssignment();
    await expect(modal).toBeHidden({ timeout: 60000 });
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  async listSubtitle() {
    return (await L.listSubtitle(this.page).innerText()).trim();
  }

  // ------------------------------------------------------------ view by / grid
  async selectViewByCountry() {
    await L.viewByCountry(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  async gridHeaders() {
    const texts = await L.gridHeaderCells(this.page).allInnerTexts();
    return texts.map((t) => t.trim()).filter(Boolean);
  }

  /** Rows of the country-grouped grid as { country, providers, leads, row } */
  async countryRows() {
    const rows = L.gridRows(this.page);
    const count = await rows.count();
    const result = [];
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const cells = (await row.locator('td').allInnerTexts()).map((t) => t.trim());
      if (await L.countryDrillDown(row).count()) {
        result.push({ country: cells[0], providers: Number(cells[1]), leads: Number(cells[2]), row });
      }
    }
    return result;
  }

  /** Drill into a country row; returns the number of lead rows shown */
  async drillIntoCountry(countryRow) {
    await L.countryDrillDown(countryRow.row).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.gridHeaderCells(this.page).filter({ hasText: /^DATE$/ }).first()).toBeVisible();
    return this.leadRows().count();
  }

  /** Lead rows (student-level grid) */
  leadRows() {
    return L.gridRows(this.page).filter({ has: this.page.locator('[onclick="goToLeadDetail(this);"]') });
  }

  // --------------------------------------------------------- lead source popup
  /** Finds the first lead that has a "+N" source link in the current grid */
  async firstRowWithMultipleSources() {
    const row = this.leadRows().filter({ has: this.page.locator('[onclick="loadLeadSourceData(this);"]') }).first();
    return (await row.count()) ? row : null;
  }

  async openSourceDetails(row) {
    await L.rowSourceMore(row).first().click();
    await LeadAppUtil.waitForAppIdle(this.page);
    const modal = L.sourceModal(this.page);
    await expect(modal).toBeVisible();
    return modal;
  }

  // ------------------------------------------------------- assignment popup
  async openAssignPopup(row) {
    await L.rowAssignOrChange(row).first().click();
    await LeadAppUtil.waitForAppIdle(this.page);
    const modal = L.assignModal(this.page);
    await expect(modal).toBeVisible();
    return modal;
  }

  async submitAssignment() {
    await L.assignDoneButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
  }

  // ---------------------------------------------------------------- add lead
  async openAddLeadForm() {
    logger.info('Opening Add lead form');
    await L.addNewLeadButton(this.page).click();
    await LeadAppUtil.waitForAppIdle(this.page);
    await expect(L.firstNameInput(this.page)).toBeVisible();
  }

  /**
   * Fill the Add lead form. Any key set to null/undefined is left empty,
   * which lets negative tests reuse this method.
   */
  async fillLeadForm(data) {
    const p = this.page;
    if (data.source) await LeadAppUtil.select2(p, L.sourceSelect(p), data.source);
    if (data.type) await LeadAppUtil.select2(p, L.typeSelect(p), data.type);
    if (data.referralName) await L.referralNameInput(p).fill(data.referralName);
    if (data.title) await LeadAppUtil.select2(p, L.titleSelect(p), data.title);
    if (data.firstName) await L.firstNameInput(p).fill(data.firstName);
    if (data.lastName) await L.lastNameInput(p).fill(data.lastName);
    if (data.countryCode) await LeadAppUtil.select2(p, L.countryCodeSelect(p), data.countryCode);
    if (data.mobile) await L.mobileInput(p).fill(data.mobile);
    if (data.email !== undefined && data.email !== null) await L.emailInput(p).fill(data.email);
    if (data.residency) await LeadAppUtil.select2(p, L.residencySelect(p), new RegExp(`^${data.residency}$`));
    if (data.citizenship) await LeadAppUtil.select2(p, L.citizenshipSelect(p), new RegExp(`^${data.citizenship}$`));
    if (data.preferredDate) await L.preferredDateInput(p).fill(data.preferredDate);
    if (data.preferredTime) await L.preferredTimeInput(p).fill(data.preferredTime);
    if (data.comments) await L.commentsInput(p).fill(data.comments);
  }

  /** Click Done on the Add lead form (no wait for save) */
  async clickAddLeadDone() {
    await L.addLeadDoneButton(this.page).click();
  }

  /** Validation messages currently shown on the Add lead form */
  async addLeadValidationMessages() {
    return LeadAppUtil.validationMessages(L.addLeadForm(this.page));
  }

  /**
   * Fill + save a lead and return the new lead id (read from the SaveLead
   * response, e.g. {"Message":"500011","Result":"S"}).
   */
  async createLead(data) {
    await this.openAddLeadForm();
    await this.fillLeadForm(data);
    const [response] = await Promise.all([
      this.page.waitForResponse((r) => r.url().includes('operate=SaveLead'), { timeout: 90000 }),
      this.clickAddLeadDone()
    ]);
    const body = await response.json();
    expect(body.Result, `SaveLead failed: ${JSON.stringify(body)}`).toBe('S');
    await LeadAppUtil.waitForAppIdle(this.page);
    await LeadAppUtil.closePopup(this.page);
    logger.info(`Lead created: id=${body.Message} (${data.firstName})`);
    return body.Message;
  }

  /** Is the Add lead form visible (i.e. save was blocked) */
  async isAddLeadFormVisible() {
    return L.addLeadForm(this.page).isVisible();
  }

  locators() {
    return L;
  }
}

module.exports = LeadManagerPage;
