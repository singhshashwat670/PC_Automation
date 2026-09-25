const { expect } = require('@playwright/test');
const EtmBasePage = require('./etmBase.page');
const etmLocationHeadLocators = require('./locators/etmLocationHead.locator');
const etmCommonLocators = require('./locators/etmCommon.locator');

const { TIMEOUT } = EtmBasePage;

class EtmLocationHeadPage extends EtmBasePage {
  constructor(page, envConfig) {
    super(page, envConfig, 'Location Head');
  }

  async validateDashboardLoaded() {
    await expect(etmLocationHeadLocators.educationProvidersMenu(this.page)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Navigation: Education Providers > Trainings > Manage Training ----------

  async navigateToManageTraining() {
    this.log('Navigating to Education Providers > Trainings > Manage Training');
    const page = this.page;
    await this.waitForOverlayToClear();
    await this.clickUntilVisible(
      etmLocationHeadLocators.educationProvidersMenu(page),
      etmLocationHeadLocators.trainingsMenuItem(page),
      { hover: true },
    );
    await this.clickUntilVisible(
      etmLocationHeadLocators.trainingsMenuItem(page),
      etmLocationHeadLocators.manageTrainingMenuItem(page),
      { hover: true },
    );
    await this.click(etmLocationHeadLocators.manageTrainingMenuItem(page));
    await expect(etmLocationHeadLocators.manageTrainingHeading(page)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Nomination Pending: find and open the published program ----------

  async validateNominationPendingTile() {
    this.log('Validating Nomination Pending tile');
    const tile = etmLocationHeadLocators.statusTile(this.page, /Nomination Pending/i);
    await expect(tile).toBeVisible({ timeout: TIMEOUT.long });
    await this.click(tile);
    // The tile reloads the provider/program grid via ajax - wait until it has rendered,
    // otherwise a search typed now is wiped when the grid (and its search box) re-renders.
    await this.waitForProgramGridLoaded();
  }

  async waitForProgramGridLoaded() {
    await expect(etmLocationHeadLocators.programGrid(this.page)).toBeVisible({ timeout: TIMEOUT.long });
    await expect(etmLocationHeadLocators.programGridStatus(this.page)).toBeVisible({ timeout: TIMEOUT.long });
    await this.waitForOverlayToClear();
  }

  /**
   * Searches the grid for the program the Provider just published. The typed value is
   * re-applied until it sticks (the grid can still re-render and reset its search box), and
   * the step only finishes once the grid has actually filtered: either the program's row or
   * the grid's "no records" row is shown.
   */
  async searchProgram(programName) {
    this.log(`Searching for training program: ${programName}`);
    const page = this.page;
    const search = etmLocationHeadLocators.programSearchInput(page);
    const filtered = etmLocationHeadLocators
      .programRow(page, programName)
      .or(etmLocationHeadLocators.programGridNoRecords(page))
      .first();

    await expect(async () => {
      if ((await search.inputValue()) !== programName) {
        await search.fill(programName);
        await search.press('Enter');
      }
      await expect(search).toHaveValue(programName, { timeout: 2000 });
      await expect(filtered).toBeVisible({ timeout: TIMEOUT.short });
    }).toPass({ timeout: TIMEOUT.long });
    await expect(search).toHaveValue(programName);
  }

  async validateProgramListed(programName, providerOrgName) {
    this.log(`Validating only the newly published program is listed: ${programName}`);
    const row = etmLocationHeadLocators.programRow(this.page, programName);
    await expect(
      row,
      `"${programName}" is not listed for the Location Head after searching. Check that the Provider's ` +
        'publish succeeded and that the program is available to this Location Head\'s agency.'
    ).toBeVisible({ timeout: TIMEOUT.medium });

    // The program name is unique per run, so the filtered grid must contain exactly that one row.
    await expect(etmLocationHeadLocators.programGridRows(this.page)).toHaveCount(1);
    await expect(row).toContainText(programName);
    if (providerOrgName) await expect(row).toContainText(providerOrgName);
  }

  async openProgram(programName) {
    this.log(`Opening program: ${programName}`);
    await this.click(etmLocationHeadLocators.programRowOpenLink(this.page, programName), { force: true });
    await expect(etmLocationHeadLocators.programDetailHeader(this.page, programName)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Available / Nominated ----------

  // Uses the configured counsellor, or the first counsellor in the Available tab who can still be invited.
  async resolveCounsellorName(counsellorName) {
    if (counsellorName) return counsellorName;
    const row = etmLocationHeadLocators.firstInvitableStaffRow(this.page);
    await expect(row).toBeVisible({ timeout: TIMEOUT.medium });
    const nameCell = etmLocationHeadLocators.staffRowNameCell(row);
    const text = (await nameCell.count()) ? await nameCell.innerText() : (await row.innerText()).split('\n')[0];
    const name = text.trim();
    this.log(`No counsellor configured - using first available counsellor: ${name}`);
    return name;
  }

  /** Invites a counsellor from the Available tab and returns the counsellor's name. */
  async sendInvite(counsellorName) {
    const page = this.page;
    const nominatedTab = etmCommonLocators.tabContaining(page, 'Nominated');
    const nominatedCountBefore = await this.readCount(nominatedTab);

    await this.switchTab('Available');
    const name = await this.resolveCounsellorName(counsellorName);
    this.log(`Sending invite to ${name}`);
    await expect(etmLocationHeadLocators.staffRow(page, name)).toBeVisible({ timeout: TIMEOUT.medium });

    const checkbox = etmLocationHeadLocators.staffRowCheckbox(page, name);
    if (await checkbox.count()) await this.ensureChecked(checkbox);

    const sendInvite = etmLocationHeadLocators.sendInviteButton(page, name);
    await expect(sendInvite).toBeEnabled();
    await this.click(sendInvite);
    await this.acceptConfirmationIfShown();
    await this.expectSuccessMessage(/invit|sent|success/i, { optional: true });

    // Invitation count increases
    await expect
      .poll(() => this.readCount(nominatedTab), { timeout: TIMEOUT.medium })
      .toBeGreaterThan(nominatedCountBefore);
    return name;
  }

  async validateCounsellorNominated(counsellorName) {
    this.log(`Validating ${counsellorName} is in the Nominated list with Invitation pending`);
    const page = this.page;
    await this.click(etmCommonLocators.tabContaining(page, 'Nominated'));
    await expect(etmLocationHeadLocators.staffRows(page, counsellorName)).toHaveCount(1, { timeout: TIMEOUT.medium });
    await expect(etmLocationHeadLocators.invitationPendingStatus(page, counsellorName)).toHaveText(/Invitation pending/i);
  }

  // ---------- Dashboard validation ----------

  /**
   * Validates the Manage Training dashboard after the invite: status tiles render, the
   * counsellor sits under Invitation Pending, and View Progress shows "Invitation Sent".
   */
  async verifyLocationHeadDashboard(programName, counsellorName) {
    const page = this.page;
    this.log('Validating Manage Training dashboard tiles');
    await expect(etmLocationHeadLocators.statusTile(page, /Started/i, { exclude: /Assessment/i })).toBeVisible({ timeout: TIMEOUT.medium });
    await expect(etmLocationHeadLocators.statusTile(page, /Completed/i, { exclude: /Assessment/i })).toBeVisible();
    await expect(etmLocationHeadLocators.statusTile(page, /Assessment/i)).toBeVisible();

    const invitationPendingTile = etmLocationHeadLocators.statusTile(page, /Invitation Pending/i);
    await expect(invitationPendingTile).toBeVisible();
    await this.click(invitationPendingTile);
    await expect(etmLocationHeadLocators.dashboardRows(page, counsellorName, programName).first()).toBeVisible({ timeout: TIMEOUT.medium });

    this.log(`Opening View Progress for ${counsellorName}`);
    await this.click(etmLocationHeadLocators.viewProgressButton(page, counsellorName));
    const progress = etmLocationHeadLocators.progressPanel(page);
    await expect(progress).toBeVisible({ timeout: TIMEOUT.medium });
    await expect(progress).toContainText(/Invitation Sent/i);
  }
}

module.exports = EtmLocationHeadPage;
