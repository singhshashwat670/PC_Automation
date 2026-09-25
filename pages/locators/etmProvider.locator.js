const trainingLocators = require('./training.locator');
const etmCommonLocators = require('./etmCommon.locator');

const { exactText } = etmCommonLocators;

// Provider-side Easy Training Manager locators. The Manage Training / program / topic /
// content / assessment selectors are reused from training.locator.js; only what the
// ETM flow adds on top (availability roles, program status, publish) is defined here.
const etmProviderLocators = {
  ...trainingLocators,

  // ---------- Program level ----------
  programHeading: (page, programName) => page.getByText(programName).first(),

  // ---------- Availability tab ----------
  // Availability has its own sub-tabs (Regions [default] / Countries / Agents / Role based);
  // role selection lives under "Role based", so everything below is scoped to that sub-panel.
  availabilitySubTab: (page, name) => page.getByRole('tab', { name: exactText(name) }).first(),
  // <div id="RoleBased" role="tabpanel" aria-labelledby="RoleBased-tab">
  roleBasedPanel: (page) => page.locator('#RoleBased').or(page.getByRole('tabpanel', { name: /Role based/i })).first(),
  // Mirrors the Regions sub-tab's "All regions / Selected regions only" radios.
  selectedRolesOnlyRadio: (page) =>
    etmProviderLocators.roleBasedPanel(page).getByRole('radio', { name: /selected|specific/i }).first(),
  anyRoleCheckbox: (page) => etmProviderLocators.roleBasedPanel(page).locator('input[type="checkbox"]').first(),
  availabilityRoleCheckbox: (page, role) => {
    const panel = etmProviderLocators.roleBasedPanel(page);
    return panel
      .getByRole('checkbox', { name: exactText(role) })
      .or(panel.locator('tr, li, .custom-control, .form-check, .card, label').filter({ hasText: exactText(role) }).locator('input[type="checkbox"]'))
      .first();
  },
  // Save that belongs to the Role based sub-tab; falls back to the one visible Save in the
  // Availability tab if the button is rendered outside the sub-panel.
  availabilitySaveButton: (page) =>
    etmProviderLocators
      .roleBasedPanel(page)
      .getByRole('button', { name: /^(Save|Done|Update|Submit)$/i })
      .or(etmCommonLocators.tabPanel(page, 'Availability').getByRole('button', { name: /^Save$/i }))
      .filter({ visible: true })
      .first(),

  // ---------- Program actions dropdown ("Select ▾") ----------
  // <a id="aPublished" data-toggle="dropdown">Select</a> + .dropdown-menu with Availability,
  // Edit program, Publish (#ancProgramPublish -> TriggerPublish()), Activity, Trainee view, Delete.
  programActionsToggle: (page) => page.locator('#aPublished'),
  programActionsMenu: (page) => page.locator('#aPublished + .dropdown-menu'),
  publishMenuItem: (page) => page.locator('#ancProgramPublish'),
  // "publish-hide" items (Edit program, Delete) are hidden by the app once a program is published.
  editProgramMenuItem: (page) => page.locator('#aPublished + .dropdown-menu a.publish-hide').filter({ hasText: /^s*Edit programs*$/i }),

  // ---------- Assessment questions list ----------
  questionRowByText: (page, questionText) => page.locator('.card, li, tr').filter({ hasText: questionText }).first(),
};

module.exports = etmProviderLocators;
