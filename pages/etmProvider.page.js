const { expect } = require('@playwright/test');
const EtmBasePage = require('./etmBase.page');
const etmProviderLocators = require('./locators/etmProvider.locator');
const etmCommonLocators = require('./locators/etmCommon.locator');

const { TIMEOUT } = EtmBasePage;

class EtmProviderPage extends EtmBasePage {
  constructor(page, envConfig) {
    super(page, envConfig, 'Provider');
  }

  async validateDashboardLoaded() {
    await expect(etmProviderLocators.agentsTab(this.page)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Navigation: Agents > Training > Manage Training ----------

  async navigateToManageTraining() {
    this.log('Navigating to Agents > Training > Manage Training');
    const page = this.page;
    await this.waitForOverlayToClear();
    await this.clickUntilVisible(etmProviderLocators.agentsTab(page), etmProviderLocators.trainingMenuItem(page), { hover: true });
    await this.clickUntilVisible(etmProviderLocators.trainingMenuItem(page), etmProviderLocators.manageTrainingMenuItem(page), { hover: true });
    await this.click(etmProviderLocators.manageTrainingMenuItem(page));
    await expect(etmProviderLocators.manageTrainingHeading(page)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Program ----------

  async createProgram(program) {
    this.log(`Creating program: ${program.name}`);
    const page = this.page;
    await this.clickUntilVisible(etmProviderLocators.addProgramButton(page), etmProviderLocators.addProgramModal(page));
    await this.fill(etmProviderLocators.programNameInput(page), program.name);
    await this.fill(etmProviderLocators.programDescriptionInput(page), program.description);
    await this.fill(etmProviderLocators.programEstimatedTimeInput(page), program.estimatedTimeMinutes);
    await this.fill(etmProviderLocators.programStartDateInput(page), program.startDate);
    if (program.assessmentRequired) await this.ensureChecked(etmProviderLocators.assessmentRequiredCheckbox(page));
    if (program.allowDownload) await this.ensureChecked(etmProviderLocators.allowDownloadCheckbox(page));

    await this.click(etmProviderLocators.saveProgramButton(page));
    await expect(etmProviderLocators.addProgramModal(page)).toBeHidden({ timeout: TIMEOUT.medium });
    await this.expectSuccessMessage(/saved successfully|created successfully|success/i, { optional: true });
  }

  async searchProgram(programName) {
    this.log(`Searching program: ${programName}`);
    await this.fill(etmProviderLocators.programSearchInput(this.page), programName);
    await this.click(etmProviderLocators.searchProgramButton(this.page));
  }

  async validateProgramSaved(programName) {
    this.log(`Validating program saved: ${programName}`);
    const row = etmProviderLocators.programRowByName(this.page, programName);
    await expect(row).toHaveCount(1, { timeout: TIMEOUT.medium });
    await expect(row).toContainText(programName);
  }

  async openProgram(programName) {
    this.log(`Opening program: ${programName}`);
    // The row's full-width overlay link intercepts pointer events, so it is force-clicked.
    await this.click(etmProviderLocators.programRowOpenLink(this.page, programName), { force: true });
    await this.validateOnProgramLevel(programName);
  }

  async validateOnProgramLevel(programName) {
    await expect(etmProviderLocators.topicsSectionHeading(this.page)).toBeVisible({ timeout: TIMEOUT.long });
    await expect(etmProviderLocators.programHeading(this.page, programName)).toBeVisible();
  }

  async goBackToProgramLevel(programName) {
    this.log('Navigating back to program level');
    await this.click(etmCommonLocators.goBackLink(this.page));
    await this.validateOnProgramLevel(programName);
  }

  // ---------- Availability ----------

  async hasAvailabilityTab() {
    return etmCommonLocators.tab(this.page, 'Availability').isVisible();
  }

  // Availability opens on its "Regions" sub-tab; roles are only rendered under "Role based".
  async openRoleBasedAvailability() {
    const page = this.page;
    await this.switchTab('Availability');
    this.log('Switching to the "Role based" availability sub-tab');
    const roleBasedTab = etmProviderLocators.availabilitySubTab(page, 'Role based');
    await this.click(roleBasedTab);
    await expect(roleBasedTab).toHaveAttribute('aria-selected', 'true', { timeout: TIMEOUT.medium });
    await expect(etmProviderLocators.roleBasedPanel(page)).toBeVisible({ timeout: TIMEOUT.medium });

    // The sub-panel content loads via ajax - wait for the role list (or its
    // "Selected roles only" radio) before interacting with it.
    await expect(
      etmProviderLocators.anyRoleCheckbox(page).or(etmProviderLocators.selectedRolesOnlyRadio(page)).first()
    ).toBeAttached({ timeout: TIMEOUT.medium });
  }

  async selectAvailabilityRoles(roles) {
    this.log(`Availability: selecting roles ${roles.join(', ')}`);
    const page = this.page;
    const selectedRolesOnly = etmProviderLocators.selectedRolesOnlyRadio(page);
    if (await selectedRolesOnly.count()) {
      this.log('Restricting availability to selected roles only');
      await selectedRolesOnly.check({ force: true });
      await expect(selectedRolesOnly).toBeChecked();
    }
    for (const role of roles) {
      await this.ensureChecked(etmProviderLocators.availabilityRoleCheckbox(page, role));
    }
  }

  // Clicks the Role based Save, waits for the server to accept the save request and for the
  // success message, and confirms the selection is still in place afterwards.
  async saveAvailability(roles) {
    this.log('Saving Role based availability');
    const saveButton = etmProviderLocators.availabilitySaveButton(this.page);
    await expect(saveButton).toBeEnabled({ timeout: TIMEOUT.medium });
    await this.clickAndWaitForSave(saveButton);
    // "Data saved successfully" modal - must be closed or its backdrop blocks every later click.
    await this.expectSuccessMessage(/Data saved successfully/i);
    for (const role of roles) {
      await expect(etmProviderLocators.availabilityRoleCheckbox(this.page, role)).toBeChecked();
    }
  }

  // Reloads and re-opens the topic's Availability > Role based to prove the roles were persisted
  // server-side rather than only ticked in the browser. The topic view is ajax-loaded inside the
  // program page, so a reload lands back on the program's topic list.
  async validateAvailabilitySaved(topicName, roles) {
    this.log(`Validating availability roles persisted: ${roles.join(', ')}`);
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await expect(etmProviderLocators.topicsSectionHeading(this.page)).toBeVisible({ timeout: TIMEOUT.long });
    await this.openTopic(topicName);
    await this.openRoleBasedAvailability();
    for (const role of roles) {
      await expect(etmProviderLocators.availabilityRoleCheckbox(this.page, role)).toBeChecked({ timeout: TIMEOUT.medium });
    }
  }

  async configureAvailability(roles) {
    await this.openRoleBasedAvailability();
    await this.selectAvailabilityRoles(roles);
    await this.saveAvailability(roles);
  }

  // ---------- Topic ----------

  async addTopic(topic) {
    this.log(`Adding topic: ${topic.name}`);
    const page = this.page;
    // Add Topic either opens the modal directly or first shows a "New topic" menu item.
    await this.clickUntilVisible(etmProviderLocators.addTopicButton(page), etmProviderLocators.addTopicMenuOrModal(page));
    const newTopicMenuItem = etmProviderLocators.newTopicMenuItem(page);
    if (await newTopicMenuItem.isVisible()) {
      await this.clickUntilVisible(newTopicMenuItem, etmProviderLocators.addTopicModal(page));
    }
    await expect(etmProviderLocators.addTopicModal(page)).toBeVisible();
    await this.fill(etmProviderLocators.topicNameInput(page), topic.name);
    await this.fill(etmProviderLocators.topicDescriptionInput(page), topic.description);
    await this.fill(etmProviderLocators.topicStartDateInput(page), topic.startDate);
    await this.click(etmProviderLocators.saveTopicButton(page));
    await expect(etmProviderLocators.addTopicModal(page)).toBeHidden({ timeout: TIMEOUT.medium });

    const row = etmProviderLocators.topicRowByName(page, topic.name);
    await expect(row).toHaveCount(1, { timeout: TIMEOUT.medium });
    await expect(row).toContainText(topic.name);
  }

  async openTopic(topicName) {
    this.log(`Opening topic: ${topicName}`);
    await this.click(etmProviderLocators.topicRowOpenLink(this.page, topicName), { force: true });
    await expect(etmProviderLocators.trainingContentTab(this.page)).toBeVisible({ timeout: TIMEOUT.long });
  }

  // ---------- Training content ----------

  async addActiveContent(content) {
    this.log(`Adding active training content: ${content.description}`);
    const page = this.page;
    await this.switchTab('Training Content');
    await this.clickUntilVisible(etmProviderLocators.addContentButton(page), etmProviderLocators.addContentModal(page));
    await this.selectSelect2Option(
      etmProviderLocators.contentTypeDropdown(page),
      etmProviderLocators.contentTypeOption(page, content.type),
      content.type,
    );
    await this.fill(etmProviderLocators.videoUrlInput(page), content.url);
    await this.fill(etmProviderLocators.contentDescriptionInput(page), content.description);
    await this.click(etmProviderLocators.saveContentButton(page));
    await expect(etmProviderLocators.addContentModal(page)).toBeHidden({ timeout: TIMEOUT.medium });

    await expect(etmProviderLocators.contentRowByDescription(page, content.description)).toHaveCount(1, { timeout: TIMEOUT.medium });
    await this.ensureChecked(etmProviderLocators.contentActiveToggle(page, content.description));
  }

  // ---------- Assessment ----------

  async addQuestion(question) {
    this.log(`Adding question: ${question.text}`);
    const page = this.page;
    await this.clickUntilVisible(etmProviderLocators.newQuestionButton(page), etmProviderLocators.newQuestionModal(page));
    await this.selectSelect2Option(
      etmProviderLocators.questionTypeDropdown(page),
      etmProviderLocators.questionTypeOption(page, question.type),
      question.type,
    );
    await this.fill(etmProviderLocators.questionTextInput(page), question.text);
    await this.click(etmProviderLocators.questionNextButton(page));
    await expect(etmProviderLocators.questionOptionRows(page).first()).toBeVisible({ timeout: TIMEOUT.medium });

    for (let i = 0; i < question.options.length; i++) {
      if (i > 0) {
        await this.click(etmProviderLocators.addQuestionOptionRowLink(page));
        await expect(etmProviderLocators.questionOptionRows(page)).toHaveCount(i + 1);
      }
      const row = etmProviderLocators.questionOptionRows(page).nth(i);
      await this.fill(row.locator('input[type="text"]'), question.options[i].text);
      if (question.options[i].correct) {
        await this.ensureChecked(row.locator('input.custom-control-input'));
      }
    }

    await this.click(etmProviderLocators.questionDoneButton(page));
    await expect(etmProviderLocators.newQuestionModal(page)).toBeHidden({ timeout: TIMEOUT.medium });
    await expect(etmProviderLocators.questionRowByText(page, question.text)).toBeVisible({ timeout: TIMEOUT.medium });
  }

  async addAssessmentQuestions(questions) {
    await this.switchTab('Assessment');
    await expect(etmProviderLocators.newQuestionButton(this.page)).toBeVisible({ timeout: TIMEOUT.medium });
    for (const question of questions) {
      await this.addQuestion(question);
    }
    for (const question of questions) {
      await expect(etmProviderLocators.questionRowByText(this.page, question.text)).toContainText(question.text);
    }
  }

  async setQuestionsToDisplay(count) {
    this.log(`Assessment settings: questions to display = ${count}`);
    await this.click(etmProviderLocators.settingsSubTab(this.page));
    await this.fill(etmProviderLocators.questionsToAppearInput(this.page), count);
    await this.click(etmProviderLocators.saveAssessmentSettingsButton(this.page));
    await this.expectSuccessMessage(/saved|updated|success/i, { optional: true });
    await expect(etmProviderLocators.questionsToAppearInput(this.page)).toHaveValue(String(count));
  }

  // ---------- Program actions: Publish ----------

  async openProgramActionsMenu() {
    this.log('Opening the program "Select" actions dropdown');
    await this.clickUntilVisible(etmProviderLocators.programActionsToggle(this.page), etmProviderLocators.programActionsMenu(this.page));
  }

  async publishProgram() {
    await this.openProgramActionsMenu();
    this.log('Publishing the program');
    const publish = etmProviderLocators.publishMenuItem(this.page);
    await expect(publish).toBeVisible();
    await this.click(publish);
    await this.acceptConfirmationIfShown();
    await this.expectSuccessMessage(/publish|success/i, { optional: true });
  }

  // A published program can no longer be edited or deleted - the app hides those actions.
  async validateProgramPublished() {
    this.log('Validating program is published');
    await this.openProgramActionsMenu();
    await expect(etmProviderLocators.editProgramMenuItem(this.page)).toBeHidden({ timeout: TIMEOUT.medium });
    await this.page.keyboard.press('Escape');
  }
}

module.exports = EtmProviderPage;
