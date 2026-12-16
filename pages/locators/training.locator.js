const trainingLocators = {
  // ---------- Navigation: Agents > Training > Manage Training ----------
  agentsTab: (page) => page.getByRole('link', { name: /^Agents/i }).first(),
  trainingMenuItem: (page) => page.locator('a[data-filter-tags="Agents Training"]').first(),
  manageTrainingMenuItem: (page) => page.locator('a[data-filter-tags="Agents Training Manage Training"]').first(),

  manageTrainingHeading: (page) => page.getByRole('heading', { name: /^Manage Training$/i }),

  // ---------- Manage Training: list & search ----------
  addProgramButton: (page) => page.getByRole('button', { name: /^Add Program$/i }).first(),
  programSearchInput: (page) => page.locator('#txtProgramSearch'),
  searchProgramButton: (page) => page.getByRole('button', { name: /^Search$/i }).first(),
  programPanel: (page) => page.locator('#dvProgramPanel'),
  programRowByName: (page, programName) => page.locator('#dvProgramPanel .card').filter({ hasText: programName }).first(),

  // ---------- Add Program modal ----------
  addProgramModal: (page) => page.locator('#addprogram'),
  addProgramModalHeading: (page) => page.locator('#headingAddProgream'),
  programNameInput: (page) => page.locator('#txtProgramName'),
  programDescriptionInput: (page) => page.locator('#txtProgramDesc'),
  programEstimatedTimeInput: (page) => page.locator('#txtEstimateTime'),
  programStartDateInput: (page) => page.locator('#dtProgramStartDate'),
  programEndDateInput: (page) => page.locator('#dtProgramEndDate'),
  allowTopicGroupCheckbox: (page) => page.locator('#chkProgramAllowGroupCreation'),
  assessmentRequiredCheckbox: (page) => page.locator('#chkProgramIsAssessmentRequired'),
  allowDownloadCheckbox: (page) => page.locator('#chkProgramAllowDownload'),
  saveProgramButton: (page) => page.locator('#btnSaveProgram'),
  cancelProgramButton: (page) => page.locator('#addprogram button[data-dismiss="modal"]'),

  // ---------- Go back (shared across program/topic detail pages) ----------
  goBackLink: (page) => page.getByRole('link', { name: /Go Back/i }).first(),

  // ---------- Program detail: open a program & list/manage its topics ----------
  programRowOpenLink: (page, programName) =>
    trainingLocators.programRowByName(page, programName).locator('a.wholeTileLink'),

  // The program page renders "Add Topic" twice (list header + "No topic added yet" empty state)
  // and keeps a legacy hidden "Add ▾" dropdown in the DOM, so only a *visible* trigger is targeted.
  topicsSectionHeading: (page) => page.getByRole('heading', { name: /^List and manage topics$/i }),
  addTopicButton: (page) =>
    page.getByRole('link', { name: /^\s*Add Topic\s*$/i })
      .or(page.locator('.dropdown.clsAONE_AL a[data-toggle="dropdown"]'))
      .filter({ visible: true })
      .first(),
  newTopicMenuItem: (page) => page.locator('a.dropdown-item[data-type="N"]').filter({ visible: true }).first(),
  // Whichever appears after clicking Add Topic: the "New topic" menu item or the modal itself.
  addTopicMenuOrModal: (page) =>
    page.locator('a.dropdown-item[data-type="N"]').or(page.locator('#addtopic')).filter({ visible: true }).first(),

  topicListPanel: (page) => page.locator('#div_TopicList'),
  topicRowByName: (page, topicName) => page.locator('#div_TopicList .card').filter({ hasText: topicName }),
  topicRowOpenLink: (page, topicName) =>
    trainingLocators.topicRowByName(page, topicName).locator('a.wholeTileLink'),

  // ---------- New Topic modal ----------
  addTopicModal: (page) => page.locator('#addtopic'),
  topicNameInput: (page) => page.locator('#txtTopicName'),
  topicDescriptionInput: (page) => page.locator('#txtTopicDesc'),
  topicStartDateInput: (page) => page.locator('#txtStartDate'),
  topicEndDateInput: (page) => page.locator('#txtEndDate'),
  saveTopicButton: (page) => page.locator('#addtopic button[onclick="SaveTopicDetails(this);"]'),

  // ---------- Topic detail tabs ----------
  availabilityTab: (page) => page.getByRole('tab', { name: /^Availability$/i }).first(),
  trainingContentTab: (page) => page.getByRole('tab', { name: /^Training Content$/i }).first(),
  prerequisiteTab: (page) => page.getByRole('tab', { name: /^Prerequisite$/i }).first(),
  assessmentTab: (page) => page.getByRole('tab', { name: /^Assessment$/i }).first(),

  // ---------- Training Content tab: Add Training Content modal ----------
  addContentButton: (page) => page.getByRole('button', { name: /^Add Content$/i }).first(),
  addContentModal: (page) => page.locator('#addContent'),
  contentTypeDropdown: (page) => page.locator('#select2-ddlExtensions-container'),
  contentTypeOption: (page, label) => page.getByRole('option', { name: new RegExp(`^${label}$`, 'i') }),
  contentDescriptionInput: (page) => page.locator('#txtCourseContentDesc'),
  videoUrlInput: (page) => page.locator('#txtVideoUrl'),
  attachFileButton: (page) => page.locator('#btnAttachFile'),
  saveContentButton: (page) => page.locator('#btnSaveCourseContent'),
  contentRowByDescription: (page, description) =>
    page.locator('#dvCourseConentListing tbody tr').filter({ hasText: description }),
  contentActiveToggle: (page, description) =>
    trainingLocators.contentRowByDescription(page, description).locator('input.custom-control-input'),

  // ---------- Prerequisite tab ----------
  prerequisiteHeading: (page) => page.getByRole('heading', { name: /List of Prerequisite topics/i }),
  prerequisiteSearchInput: (page) => page.locator('#txtTopicSearch'),
  prerequisiteSearchButton: (page) => page.getByRole('button', { name: /^Search$/i }).first(),
  prerequisiteListPanel: (page) => page.locator('#dvPrerequisiteListing'),
  prerequisiteRowByName: (page, topicName) =>
    page.locator('#dvPrerequisiteListing .card').filter({ hasText: topicName }),
  prerequisiteRowCheckbox: (page, topicName) =>
    trainingLocators.prerequisiteRowByName(page, topicName).locator('input[type="checkbox"]'),
  prerequisiteDoneButton: (page) => page.locator('#pnlSavePrerequisite button[onclick="SavePrerequisite();"]'),

  // ---------- Assessment tab: Questionnaire / Settings sub-tabs ----------
  questionnaireSubTab: (page) => page.getByRole('tab', { name: /^Questionnaire$/i }).first(),
  settingsSubTab: (page) => page.getByRole('tab', { name: /^Settings$/i }).first(),
  newQuestionButton: (page) => page.getByRole('button', { name: /^New question$/i }).first(),

  // ---------- New/Edit Question modal ----------
  newQuestionModal: (page) => page.locator('#newQuestion'),
  questionTypeDropdown: (page) => page.locator('#select2-ddlQuestionType-container'),
  questionTypeOption: (page, label) => page.getByRole('option', { name: new RegExp(`^${label}$`, 'i') }),
  questionTextInput: (page) => page.locator('#txtQuestion'),
  questionNextButton: (page) => page.locator('#newQuestion button[onclick="saveQuestionDetails();"]'),
  questionOptionRows: (page) => page.locator('#optionsContainer .option-row'),
  addQuestionOptionRowLink: (page) => page.locator('#optionsContainer .option-row').first().locator('a.add-row'),
  questionDoneButton: (page) => page.locator('#newQuestion button[onclick="saveChoicesDataData();"]'),
  questionRowByText: (page, questionText) => page.locator('.card, li, tr').filter({ hasText: questionText }),

  // ---------- Assessment Settings sub-tab ----------
  questionsToAppearInput: (page) => page.locator('#txtquestCount'),
  saveAssessmentSettingsButton: (page) => page.locator('#btn_QuestToApper'),
};

module.exports = trainingLocators;
