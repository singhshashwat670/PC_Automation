const { test, expect } = require('../fixtures/app.fixture');
const { generateUniqueId } = require('../utils/uniqueId');

test.describe('Agents > Training - Topic Content & Assessment Workflow', () => {
  test.beforeEach(async ({ loginPage, dashboardPage, users, logger }) => {
    test.setTimeout(180000);
    logger.info('===== Topic/Assessment Test Execution Started =====');
    await loginPage.navigateToLogin();
    await loginPage.login(users.trainingAdminUser.username, users.trainingAdminUser.password);
    await dashboardPage.validateDashboardLoaded();
  });

  test.afterEach(async ({ logger }, testInfo) => {
    if (testInfo.status === testInfo.expectedStatus) {
      logger.info('===== Topic/Assessment Test Execution Completed Successfully =====');
    }
  });

  test('Add topics with training content, prerequisite and assessment to a program', async ({
    trainingPage,
    trainingData
  }) => {
    const programData = {
      ...trainingData.program,
      name: `${trainingData.program.namePrefix} ${generateUniqueId()}`,
      startDate: new Date().toISOString().slice(0, 10)
    };

    // Each topic name is suffixed with its own timestamp so the two topics created in this
    // run never collide, even if the spec is re-run back to back.
    const [firstTopicData, secondTopicData] = trainingData.topics.map((topic) => ({
      ...topic,
      name: `${topic.namePrefix} ${generateUniqueId()}`,
      startDate: new Date().toISOString().slice(0, 10)
    }));

    await trainingPage.navigateToManageTraining();
    await trainingPage.validateManageTrainingPageLoaded();

    // Create the program this test's topics will live under.
    await trainingPage.clickAddProgram();
    await trainingPage.fillAddProgramForm(programData);
    await trainingPage.saveProgram();
    await trainingPage.searchProgram(programData.name);
    await trainingPage.validateProgramCreated(programData.name);

    // Go inside the program via its arrow/row link.
    await trainingPage.openProgram(programData.name);

    // Add both topics with unique, content-descriptive names up front.
    await trainingPage.createTopic(firstTopicData);
    await trainingPage.createTopic(secondTopicData);

    // ---- Topic 1: training content + assessment (no earlier topic to require) ----
    await trainingPage.openTopic(firstTopicData.name);
    await trainingPage.goToTrainingContentTab();
    await trainingPage.addPdfContent(firstTopicData.content.pdf);
    await trainingPage.activateContent(firstTopicData.content.pdf.description);
    //await trainingPage.addVideoContent(firstTopicData.content.video);
    //await trainingPage.activateContent(firstTopicData.content.video.description);

    await trainingPage.goToAssessmentTab();
    await trainingPage.addQuestion(firstTopicData.question);
    await trainingPage.validateQuestionCreated(firstTopicData.question.text);
    await trainingPage.goToAssessmentSettingsTab();
    await trainingPage.enterQuestionsToAppearCount(firstTopicData.questionsToAppear);
    await trainingPage.saveAssessmentSettings();

    await trainingPage.goBack();

    // ---- Topic 2: training content + prerequisite (topic 1) + assessment ----
    await trainingPage.openTopic(secondTopicData.name);
    await trainingPage.goToTrainingContentTab();
   // await trainingPage.addPdfContent(secondTopicData.content.pdf);
   // await trainingPage.activateContent(secondTopicData.content.pdf.description);
    await trainingPage.addVideoContent(secondTopicData.content.video);
    await trainingPage.activateContent(secondTopicData.content.video.description);

    await trainingPage.addPrerequisite(firstTopicData.name);

    await trainingPage.goToAssessmentTab();
    await trainingPage.addQuestion(secondTopicData.question);
    await trainingPage.validateQuestionCreated(secondTopicData.question.text);
    await trainingPage.goToAssessmentSettingsTab();
    await trainingPage.enterQuestionsToAppearCount(secondTopicData.questionsToAppear);
    await trainingPage.saveAssessmentSettings();

    await expect(trainingPage.page.locator('#txtquestCount')).toHaveValue(String(secondTopicData.questionsToAppear));
  });
});
