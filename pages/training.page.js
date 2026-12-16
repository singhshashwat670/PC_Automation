const path = require('path');
const trainingLocators = require('./locators/training.locator');
const { expect } = require('@playwright/test');
const WaitUtil = require('../utils/waitUtil');
const logger = require('../utils/logger');

class TrainingPage {
  constructor(page) {
    this.page = page;
  }

  // ---------- Navigation: Agents > Training > Manage Training ----------

  async navigateToManageTraining() {
    logger.info('Navigating to Agents > Training > Manage Training');
    const agentsTab = trainingLocators.agentsTab(this.page);
    await agentsTab.waitFor({ state: 'visible' });
    await agentsTab.hover();
    await agentsTab.click();

    // The Agents flyout slides open via a CSS animation; clicking the submenu items
    // immediately after they become visible makes their bounding box keep shifting, so
    // Playwright's actionability check never reports "stable". Hovering and giving the
    // animation a moment to finish before clicking avoids that flakiness.
    const trainingMenuItem = trainingLocators.trainingMenuItem(this.page);
    await trainingMenuItem.waitFor({ state: 'visible' });
    await trainingMenuItem.hover();
    await this.page.waitForTimeout(500);
    await WaitUtil.click(trainingMenuItem);

    const manageTrainingMenuItem = trainingLocators.manageTrainingMenuItem(this.page);
    await manageTrainingMenuItem.waitFor({ state: 'visible' });
    await this.page.waitForTimeout(500);
    await WaitUtil.click(manageTrainingMenuItem);
    await WaitUtil.waitForPageLoad(this.page);
  }

  async validateManageTrainingPageLoaded() {
    logger.info('Validating Manage Training page is loaded');
    await WaitUtil.waitForVisible(trainingLocators.manageTrainingHeading(this.page), 20000);
  }

  // ---------- Add Program modal ----------

  async clickAddProgram() {
    logger.info('Clicking Add Program');
    await WaitUtil.click(trainingLocators.addProgramButton(this.page));
    await WaitUtil.waitForVisible(trainingLocators.addProgramModal(this.page));
  }

  async enterProgramName(programName) {
    logger.info(`Entering program name: ${programName}`);
    await WaitUtil.fill(trainingLocators.programNameInput(this.page), programName);
  }

  async enterProgramDescription(description) {
    logger.info(`Entering program description: ${description}`);
    await WaitUtil.fill(trainingLocators.programDescriptionInput(this.page), description);
  }

  async enterEstimatedTime(minutes) {
    logger.info(`Entering estimated training time: ${minutes} minutes`);
    await WaitUtil.fill(trainingLocators.programEstimatedTimeInput(this.page), String(minutes));
  }

  // Native <input type="date">; start date's min is today, so callers pass an ISO (YYYY-MM-DD) value.
  async enterStartDate(isoDate) {
    logger.info(`Entering program start date: ${isoDate}`);
    await WaitUtil.fill(trainingLocators.programStartDateInput(this.page), isoDate);
  }

  async enterEndDate(isoDate) {
    logger.info(`Entering program end date: ${isoDate}`);
    await WaitUtil.fill(trainingLocators.programEndDateInput(this.page), isoDate);
  }

  // Custom-switch checkboxes render visually hidden behind their styled label, so the
  // input itself needs a forced click rather than relying on normal actionability checks.
  async toggleAllowTopicGroupCreation() {
    logger.info('Toggling "Allow topic group to be created"');
    const checkbox = trainingLocators.allowTopicGroupCheckbox(this.page);
    await checkbox.click({ force: true });
    await expect(checkbox).toBeChecked();
  }

  async toggleAssessmentRequired() {
    logger.info('Toggling "Assessment required"');
    const checkbox = trainingLocators.assessmentRequiredCheckbox(this.page);
    await checkbox.click({ force: true });
    await expect(checkbox).toBeChecked();
  }

  async toggleAllowDownload() {
    logger.info('Toggling "Allow users to download program content"');
    const checkbox = trainingLocators.allowDownloadCheckbox(this.page);
    await checkbox.click({ force: true });
    await expect(checkbox).toBeChecked();
  }

  async fillAddProgramForm(programData) {
    logger.info(`Filling Add Program form: ${JSON.stringify(programData)}`);
    await this.enterProgramName(programData.name);
    if (programData.description) {
      await this.enterProgramDescription(programData.description);
    }
    if (programData.estimatedTimeMinutes) {
      await this.enterEstimatedTime(programData.estimatedTimeMinutes);
    }
    await this.enterStartDate(programData.startDate);
    if (programData.endDate) {
      await this.enterEndDate(programData.endDate);
    }
    if (programData.allowTopicGroupCreation) {
      await this.toggleAllowTopicGroupCreation();
    }
    if (programData.assessmentRequired) {
      await this.toggleAssessmentRequired();
    }
    if (programData.allowDownload) {
      await this.toggleAllowDownload();
    }
  }

  async saveProgram() {
    logger.info('Saving program');
    await WaitUtil.click(trainingLocators.saveProgramButton(this.page));
    await WaitUtil.waitForHidden(trainingLocators.addProgramModal(this.page), 15000);
  }

  // ---------- Search & validation ----------

  async searchProgram(programName) {
    logger.info(`Searching program: ${programName}`);
    await WaitUtil.fill(trainingLocators.programSearchInput(this.page), programName);
    await WaitUtil.click(trainingLocators.searchProgramButton(this.page));
  }

  async validateProgramCreated(programName) {
    logger.info(`Validating program was created: ${programName}`);
    const programRow = trainingLocators.programRowByName(this.page, programName);
    await expect(programRow).toBeVisible({ timeout: 15000 });
    await expect(programRow).toContainText(programName);
  }

  // ---------- Orchestration ----------

 /* async createProgram(programData) {
    await this.clickAddProgram();
    await this.fillAddProgramForm(programData);
    await this.saveProgram();
    await this.searchProgram(programData.name);
    await this.validateProgramCreated(programData.name);
  }
    */

  // ---------- Go back (shared across program/topic detail pages) ----------

  async goBack() {
    logger.info('Clicking Go Back');
    await WaitUtil.click(trainingLocators.goBackLink(this.page));
    await WaitUtil.waitForPageLoad(this.page);
    // "Go Back" swaps the tile grid back in via AJAX rather than a real navigation, so
    // waitForPageLoad's domcontentloaded check is a no-op here; give the swap time to
    // finish settling before the caller queries any row inside it (mirrors the same
    // pattern used for the student-profile tile grid in studentAddress.page.js).
    await this.page.waitForTimeout(1500);
  }

  // ---------- Open a program (arrow/whole-row click) & list its topics ----------

  async openProgram(programName) {
    logger.info(`Opening program: ${programName}`);
    const openLink = trainingLocators.programRowOpenLink(this.page, programName);
    await WaitUtil.waitForVisible(openLink, 15000);
    await openLink.scrollIntoViewIfNeeded();
    // The row's chevron icon and its full-row overlay share the same click handler; the
    // overlay sits on top and intercepts pointer events, so a plain click on the row is
    // force-clicked instead of fighting Playwright's actionability check over it.
    await openLink.click({ force: true });
    await WaitUtil.waitForPageLoad(this.page);
  }

  // ---------- Add Topic modal ----------

  async openAddTopicMenu() {
    logger.info('Clicking Add Topic');
    await WaitUtil.waitForVisible(trainingLocators.topicsSectionHeading(this.page), 20000);
    await WaitUtil.click(trainingLocators.addTopicButton(this.page));

    // Depending on the build, Add Topic either opens the modal directly or first shows a
    // "New topic / Existing topic" menu - handle both instead of assuming one.
    await expect(trainingLocators.addTopicMenuOrModal(this.page)).toBeVisible({ timeout: 12000 });
    const newTopicMenuItem = trainingLocators.newTopicMenuItem(this.page);
    if (await newTopicMenuItem.isVisible()) {
      logger.info('Choosing "New topic" from the Add Topic menu');
      await WaitUtil.click(newTopicMenuItem);
    }
    await WaitUtil.waitForVisible(trainingLocators.addTopicModal(this.page));
  }

  async enterTopicName(topicName) {
    logger.info(`Entering topic name: ${topicName}`);
    await WaitUtil.fill(trainingLocators.topicNameInput(this.page), topicName);
  }

  async enterTopicDescription(description) {
    logger.info(`Entering topic description: ${description}`);
    await WaitUtil.fill(trainingLocators.topicDescriptionInput(this.page), description);
  }

  // Native <input type="date">; start date's min is today, so callers pass an ISO (YYYY-MM-DD) value.
  async enterTopicStartDate(isoDate) {
    logger.info(`Entering topic start date: ${isoDate}`);
    await WaitUtil.fill(trainingLocators.topicStartDateInput(this.page), isoDate);
  }

  async enterTopicEndDate(isoDate) {
    logger.info(`Entering topic end date: ${isoDate}`);
    await WaitUtil.fill(trainingLocators.topicEndDateInput(this.page), isoDate);
  }

  async fillAddTopicForm(topicData) {
    logger.info(`Filling Add Topic form: ${JSON.stringify(topicData)}`);
    await this.enterTopicName(topicData.name);
    if (topicData.description) {
      await this.enterTopicDescription(topicData.description);
    }
    await this.enterTopicStartDate(topicData.startDate);
    if (topicData.endDate) {
      await this.enterTopicEndDate(topicData.endDate);
    }
  }

  async saveTopic() {
    logger.info('Saving topic');
    await WaitUtil.click(trainingLocators.saveTopicButton(this.page));
    await WaitUtil.waitForHidden(trainingLocators.addTopicModal(this.page), 15000);
  }

  async validateTopicCreated(topicName) {
    logger.info(`Validating topic was created: ${topicName}`);
    const topicRow = trainingLocators.topicRowByName(this.page, topicName);
    await expect(topicRow).toBeVisible({ timeout: 15000 });
    await expect(topicRow).toContainText(topicName);
  }

  async createTopic(topicData) {
    await this.openAddTopicMenu();
    await this.fillAddTopicForm(topicData);
    await this.saveTopic();
    await this.validateTopicCreated(topicData.name);
  }

  async openTopic(topicName) {
    logger.info(`Opening topic: ${topicName}`);
    const openLink = trainingLocators.topicRowOpenLink(this.page, topicName);
    await WaitUtil.waitForVisible(openLink, 15000);
    await openLink.scrollIntoViewIfNeeded();
    await openLink.click({ force: true });
    await WaitUtil.waitForVisible(trainingLocators.trainingContentTab(this.page));
  }

  // ---------- Topic detail tabs ----------

  async goToTrainingContentTab() {
    logger.info('Switching to Training Content tab');
    await WaitUtil.click(trainingLocators.trainingContentTab(this.page));
    await WaitUtil.waitForVisible(trainingLocators.addContentButton(this.page));
    // The tab body is re-rendered via AJAX right after the tab switches; the "Add
    // Content" button that first becomes visible can still be replaced by a freshly
    // rendered node once that load finishes, detaching a handle grabbed too early.
    // Settling briefly here avoids racing that swap in the very next click.
    await this.page.waitForTimeout(800);
  }

  async goToPrerequisiteTab() {
    logger.info('Switching to Prerequisite tab');
    await WaitUtil.click(trainingLocators.prerequisiteTab(this.page));
    await WaitUtil.waitForVisible(trainingLocators.prerequisiteHeading(this.page));
    await this.page.waitForTimeout(800);
  }

  async goToAssessmentTab() {
    logger.info('Switching to Assessment tab');
    await WaitUtil.click(trainingLocators.assessmentTab(this.page));
    await WaitUtil.waitForVisible(trainingLocators.newQuestionButton(this.page));
    await this.page.waitForTimeout(800);
  }

  // ---------- Training Content: Add Training Content modal ----------

  async openAddContentModal() {
    logger.info('Clicking Add Content');
    await WaitUtil.click(trainingLocators.addContentButton(this.page));
    await WaitUtil.waitForVisible(trainingLocators.addContentModal(this.page));
  }

  async selectContentType(typeLabel) {
    logger.info(`Selecting content type: ${typeLabel}`);
    await WaitUtil.click(trainingLocators.contentTypeDropdown(this.page));
    await WaitUtil.click(trainingLocators.contentTypeOption(this.page, typeLabel));
  }

  async enterContentDescription(description) {
    logger.info(`Entering content description: ${description}`);
    await WaitUtil.fill(trainingLocators.contentDescriptionInput(this.page), description);
  }

  async enterVideoUrl(url) {
    logger.info(`Entering video URL: ${url}`);
    await WaitUtil.fill(trainingLocators.videoUrlInput(this.page), url);
  }

  async uploadContentFile(filePath) {
    logger.info(`Uploading content file: ${filePath}`);
    const absolutePath = path.join(process.cwd(), filePath);
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent('filechooser'),
      trainingLocators.attachFileButton(this.page).click(),
    ]);
    await fileChooser.setFiles(absolutePath);
  }

  async saveContent() {
    logger.info('Saving training content');
    await WaitUtil.click(trainingLocators.saveContentButton(this.page));
    await WaitUtil.waitForHidden(trainingLocators.addContentModal(this.page), 15000);
  }

  // "Pdf" content is attached as a file upload (there is no plain URL field for it),
  // while video types (Youtube/Wistia/Vimeo) take a URL instead - see addVideoContent.
  async addPdfContent(pdfData) {
    logger.info(`Adding Pdf training content: ${JSON.stringify(pdfData)}`);
    await this.openAddContentModal();
    await this.selectContentType('Pdf');
    await this.uploadContentFile(pdfData.filePath);
    await this.enterContentDescription(pdfData.description);
    await this.saveContent();
  }

  async addVideoContent(videoData) {
    logger.info(`Adding video training content: ${JSON.stringify(videoData)}`);
    await this.openAddContentModal();
    await this.selectContentType(videoData.type || 'Youtube video link');
    await this.enterVideoUrl(videoData.url);
    await this.enterContentDescription(videoData.description);
    await this.saveContent();
  }

  // Content rows are matched by their description rather than file name, since the
  // description is the one value both addPdfContent/addVideoContent callers already set
  // and control - a video row's "file name" column just shows the generic "Video link"
  // label, which would collide across multiple video items on the same topic.
  async activateContent(description) {
    logger.info(`Activating training content: ${description}`);
    const toggle = trainingLocators.contentActiveToggle(this.page, description);
    await toggle.waitFor({ state: 'attached', timeout: 15000 });
    // Custom-switch checkbox rendered visually hidden behind its styled label, so the
    // input itself needs a forced click rather than relying on normal actionability checks.
    await toggle.click({ force: true });
    await expect(toggle).toBeChecked();
  }

  // ---------- Prerequisite tab ----------

  async searchPrerequisite(topicName) {
    logger.info(`Searching prerequisite topic: ${topicName}`);
    await WaitUtil.fill(trainingLocators.prerequisiteSearchInput(this.page), topicName);
    await WaitUtil.click(trainingLocators.prerequisiteSearchButton(this.page));
  }

  async checkPrerequisite(topicName) {
    logger.info(`Selecting prerequisite topic: ${topicName}`);
    const checkbox = trainingLocators.prerequisiteRowCheckbox(this.page, topicName).first();
    await checkbox.click({ force: true });
    await expect(checkbox).toBeChecked();
  }

  async savePrerequisite() {
    logger.info('Clicking Done on Prerequisite tab');
    await WaitUtil.click(trainingLocators.prerequisiteDoneButton(this.page));
    // Saving pops up a "Data saved successfully" modal (#toastrAlt) with its own Close
    // button - it does not auto-dismiss, so it must be closed explicitly or it keeps
    // intercepting clicks on whatever is underneath (e.g. the Assessment tab).
    const toast = this.page.locator('#toastrAlt');
    await toast.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    if (await toast.isVisible().catch(() => false)) {
      await toast.getByRole('button', { name: /^Close$/i }).click();
      await toast.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
    }
    await WaitUtil.waitForOverlayToClear(this.page).catch(() => {});
  }

  // End-to-end: search for the given topic in the org-wide prerequisite list, mark it
  // required, then scroll to the bottom and click Done - matches the app's own flow of
  // filtering a long topic list down before the per-row checkbox is even visible.
  async addPrerequisite(prerequisiteTopicName) {
    await this.goToPrerequisiteTab();
    await this.searchPrerequisite(prerequisiteTopicName);
    await this.checkPrerequisite(prerequisiteTopicName);
    const doneButton = trainingLocators.prerequisiteDoneButton(this.page);
    await doneButton.scrollIntoViewIfNeeded();
    await this.savePrerequisite();
  }

  // ---------- Assessment: Questionnaire (New Question) ----------

  async openNewQuestionModal() {
    logger.info('Clicking New question');
    await WaitUtil.click(trainingLocators.newQuestionButton(this.page));
    await WaitUtil.waitForVisible(trainingLocators.newQuestionModal(this.page));
  }

  async selectQuestionType(typeLabel) {
    logger.info(`Selecting question type: ${typeLabel}`);
    await WaitUtil.click(trainingLocators.questionTypeDropdown(this.page));
    await WaitUtil.click(trainingLocators.questionTypeOption(this.page, typeLabel));
  }

  async enterQuestionText(questionText) {
    logger.info(`Entering question text: ${questionText}`);
    await WaitUtil.fill(trainingLocators.questionTextInput(this.page), questionText);
  }

  // Saves the question details and switches the same modal into its Values tab.
  async clickQuestionNext() {
    logger.info('Clicking Next on the question form');
    await WaitUtil.click(trainingLocators.questionNextButton(this.page));
  }

  async fillQuestionOption(index, optionText, isCorrect) {
    logger.info(`Entering option ${index + 1}: ${optionText} (correct: ${!!isCorrect})`);
    const row = trainingLocators.questionOptionRows(this.page).nth(index);
    await row.locator('input[type="text"]').fill(optionText);
    if (isCorrect) {
      await row.locator('input.custom-control-input').click({ force: true });
    }
  }

  async addQuestionOptionRow() {
    logger.info('Adding another option row');
    await WaitUtil.click(trainingLocators.addQuestionOptionRowLink(this.page));
  }

  async clickQuestionDone() {
    logger.info('Clicking Done on the question form');
    await WaitUtil.click(trainingLocators.questionDoneButton(this.page));
    await WaitUtil.waitForHidden(trainingLocators.newQuestionModal(this.page), 15000);
  }

  // End-to-end: create a question of the given type with its answer options, marking
  // whichever ones are flagged correct, then save.
  async addQuestion(questionData) {
    await this.openNewQuestionModal();
    await this.selectQuestionType(questionData.type);
    await this.enterQuestionText(questionData.text);
    await this.clickQuestionNext();

    for (let i = 0; i < questionData.options.length; i++) {
      if (i > 0) {
        await this.addQuestionOptionRow();
      }
      await this.fillQuestionOption(i, questionData.options[i].text, questionData.options[i].correct);
    }
    await this.clickQuestionDone();
  }

  async validateQuestionCreated(questionText) {
    logger.info(`Validating question was created: ${questionText}`);
    await expect(trainingLocators.questionRowByText(this.page, questionText)).toBeVisible({ timeout: 15000 });
  }

  // ---------- Assessment: Settings sub-tab ----------

  async goToAssessmentSettingsTab() {
    logger.info('Switching to the Assessment Settings sub-tab');
    await WaitUtil.click(trainingLocators.settingsSubTab(this.page));
    await WaitUtil.waitForVisible(trainingLocators.questionsToAppearInput(this.page));
  }

  async enterQuestionsToAppearCount(count) {
    logger.info(`Entering questions-to-appear count: ${count}`);
    await WaitUtil.fill(trainingLocators.questionsToAppearInput(this.page), String(count));
  }

  async saveAssessmentSettings() {
    logger.info('Saving Assessment settings');
    await WaitUtil.click(trainingLocators.saveAssessmentSettingsButton(this.page));
  }

  // End-to-end: switch to the Assessment tab's Settings sub-tab, set how many questions
  // from this topic should appear in the assessment, and save.
  async setAssessmentQuestionsToAppear(count) {
    await this.goToAssessmentTab();
    await this.goToAssessmentSettingsTab();
    await this.enterQuestionsToAppearCount(count);
    await this.saveAssessmentSettings();
  }

  // ---------- Orchestration: Training Content + Prerequisite + Assessment for one topic ----------

  /**
   * Runs the full per-topic setup requested for this workflow: add PDF + video training
   * content, optionally set a prerequisite topic, add one assessment question, then set
   * "questions to appear" to the given count in Assessment > Settings.
   */
  async completeTopicSetup(topicName, { pdfContent, videoContent, prerequisiteTopicName, question, questionsToAppear }) {
    await this.goToTrainingContentTab();
    await this.addPdfContent(pdfContent);
    await this.activateContent(pdfContent.description);
    await this.addVideoContent(videoContent);
    await this.activateContent(videoContent.description);

    if (prerequisiteTopicName) {
      await this.addPrerequisite(prerequisiteTopicName);
    }

    await this.goToAssessmentTab();
    await this.addQuestion(question);
    await this.validateQuestionCreated(question.text);

    await this.goToAssessmentSettingsTab();
    await this.enterQuestionsToAppearCount(questionsToAppear);
    await this.saveAssessmentSettings();
  }
}

module.exports = TrainingPage;
