const { test, expect } = require('../fixtures/app.fixture');
const { buildEtmTestData } = require('../utils/etmDataBuilder');

test.describe('Easy Training Manager - Provider publish to Location Head nomination', () => {
  test('Provider publishes a program and Location Head nominates a counsellor', async ({
    etmProviderPage,
    etmLocationHeadPage,
    users,
    etmData,
    browserName,
    logger
  }) => {
    test.skip(browserName !== 'chromium', 'Stateful cross-role flow - run once, on chromium only.');
    test.setTimeout(10 * 60 * 1000);

    const data = buildEtmTestData(etmData);
    let counsellorName = data.counsellorName;

    // Every run generates a new unique program name, so the Location Head can only find it if the
    // Provider steps of the SAME run created and published it. To re-run just the Location Head
    // part, set "existingProgramName" in test-data/etmData.json to a program an earlier run published.
    const reuseExistingProgram = Boolean(etmData.existingProgramName);
    const programName = reuseExistingProgram ? etmData.existingProgramName : data.program.name;
    logger.info(`===== ETM end-to-end flow started for program: ${programName} =====`);

    // ==================================================================
    // STEP 1: PROVIDER - create, configure and publish the program
    // ==================================================================
    if (reuseExistingProgram) {
      logger.info(`Skipping Provider steps - reusing already published program: ${programName}`);
    } else {
      await test.step('Provider: login', async () => {
        await etmProviderPage.login(users.etmProviderUser);
        await etmProviderPage.validateDashboardLoaded();
      });

      await test.step('Provider: navigate to Agents > Manage Training', async () => {
        await etmProviderPage.navigateToManageTraining();
      });

      await test.step('Provider: add program with Assessment and Download toggles ON', async () => {
        await etmProviderPage.createProgram(data.program);
        await etmProviderPage.searchProgram(data.program.name);
        await etmProviderPage.validateProgramSaved(data.program.name);
      });

      await test.step('Provider: add Topic 1 to the program', async () => {
        await etmProviderPage.openProgram(data.program.name);
        await etmProviderPage.addTopic(data.topic);
        await etmProviderPage.openTopic(data.topic.name);
      });

      // Availability lives on the topic: Availability > Role based sub-tab
      await test.step('Provider: select Location Head and Counsellor under Availability > Role based', async () => {
        await etmProviderPage.openRoleBasedAvailability();
        await etmProviderPage.selectAvailabilityRoles(data.roles);
      });

      await test.step('Provider: save Role based availability', async () => {
        await etmProviderPage.saveAvailability(data.roles);
      });

      await test.step('Provider: availability roles persist after reload', async () => {
        await etmProviderPage.validateAvailabilitySaved(data.topic.name, data.roles);
      });

      await test.step('Provider: add active training content and assessment', async () => {
        await etmProviderPage.addActiveContent(data.content);
        await etmProviderPage.addAssessmentQuestions(data.questions);
        await etmProviderPage.setQuestionsToDisplay(data.questionsToDisplay);
      });

      await test.step('Provider: publish the program from the program-level Select dropdown', async () => {
        await etmProviderPage.goBackToProgramLevel(data.program.name);
        await etmProviderPage.publishProgram();
        await etmProviderPage.validateProgramPublished();
      });

      await test.step('Provider: logout', async () => {
        await etmProviderPage.logout();
      });

      logger.info(
        `Provider published "${programName}". To re-run only the Location Head steps against it, ` +
          'set "existingProgramName" in test-data/etmData.json to this name.'
      );
    }

    // ==================================================================
    // STEP 2: LOCATION HEAD - find the published program and invite a counsellor
    // ==================================================================
    await test.step('Location Head: login', async () => {
      await etmLocationHeadPage.login(users.etmLocationHeadUser);
      await etmLocationHeadPage.validateDashboardLoaded();
    });

    await test.step('Location Head: navigate to Education Providers > Trainings > Manage Training', async () => {
      await etmLocationHeadPage.navigateToManageTraining();
    });

    await test.step('Location Head: newly published program appears under Nomination Pending', async () => {
      await etmLocationHeadPage.validateNominationPendingTile();
      // Search for exactly the program the Provider published in this run (or the reused one).
      await etmLocationHeadPage.searchProgram(programName);
      await etmLocationHeadPage.validateProgramListed(programName, data.providerOrgName);
      await etmLocationHeadPage.openProgram(programName);
    });

    await test.step('Location Head: send invite to a counsellor from the Available tab', async () => {
      counsellorName = await etmLocationHeadPage.sendInvite(counsellorName);
      expect(counsellorName).toBeTruthy();
      await etmLocationHeadPage.validateCounsellorNominated(counsellorName);
    });

    // ==================================================================
    // STEP 3: LOCATION HEAD - validate Manage Training dashboard
    // ==================================================================
    await test.step('Location Head: validate dashboard tiles and View Progress', async () => {
      await etmLocationHeadPage.navigateToManageTraining();
      await etmLocationHeadPage.verifyLocationHeadDashboard(programName, counsellorName);
    });

    await test.step('Location Head: logout', async () => {
      await etmLocationHeadPage.logout();
    });

    logger.info('===== ETM end-to-end flow completed successfully =====');
  });
});
