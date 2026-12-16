const { generateUniqueId } = require('./uniqueId');

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Builds unique per-run Easy Training Manager data from test-data/etmData.json,
 * suffixing names with a run id so reruns never collide.
 */
function buildEtmTestData(etmData) {
  const runId = generateUniqueId();
  return {
    providerOrgName: etmData.providerOrgName || '',
    counsellorName: etmData.counsellorName || '',
    program: {
      ...etmData.program,
      name: `${etmData.program.namePrefix} ${runId}`,
      description: `${etmData.program.description} (${runId})`,
      startDate: todayIso(),
    },
    roles: etmData.roles,
    topic: {
      name: `${etmData.topic.namePrefix} ${runId}`,
      description: etmData.topic.description,
      startDate: todayIso(),
    },
    content: {
      type: etmData.content.type,
      url: etmData.content.url,
      description: `${etmData.content.descriptionPrefix} ${runId}`,
    },
    questions: etmData.questions.map((question) => ({
      type: question.type,
      text: `${question.textPrefix} - ${runId}`,
      options: question.options,
    })),
    questionsToDisplay: etmData.questionsToDisplay,
  };
}

module.exports = { buildEtmTestData };
