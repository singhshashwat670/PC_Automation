const etmCommonLocators = require('./etmCommon.locator');

const { activeTabPanel } = etmCommonLocators;

const staffRows = (page) => activeTabPanel(page).locator('tr, .card, li');

const etmLocationHeadLocators = {
  // ---------- Navigation: Education Providers > Trainings > Manage Training ----------
  educationProvidersMenu: (page) => page.getByRole('link', { name: /^Education Providers/i }).first(),
  trainingsMenuItem: (page) =>
    (page.getByRole('link', { name: /^Training$/i })).first(),
  manageTrainingMenuItem: (page) =>(page.getByRole('link', { name: /^Manage Training$/i })).first(),
  manageTrainingHeading: (page) => page.getByRole('heading', { name: /Manage Trainings/i }).first(),

  // ---------- Dashboard status tiles (label + count) ----------
  statusTile: (page, name, { exclude } = {}) => {
    let tile = page.getByRole('button').filter({ hasText: name });
    if (exclude) tile = tile.filter({ hasNotText: exclude });
    return tile.first();
  },

  // ---------- Provider / program list ----------
  programSearchInput: (page) => page.getByRole('searchbox', { name: /^Search$/i }).filter({ visible: true }).first(),
  programSearchButton: (page) => page.getByRole('button', { name: /^Search$/i }).filter({ visible: true }).first(),

  // Provider / Country / Training Program grid shown under the selected status tile.
  programGrid: (page) =>
    page.getByRole('grid').filter({ has: page.getByRole('columnheader', { name: /TRAINING PROGRAM/i }) }).first(),
  // Data rows only (header rows hold columnheaders, not gridcells).
  programGridRows: (page) =>
    etmLocationHeadLocators.programGrid(page).getByRole('row').filter({ has: page.getByRole('gridcell') }),
  // "Showing 10 of 59 records" - rendered once the grid has finished loading/filtering.
  programGridStatus: (page) => page.getByRole('status').filter({ hasText: /Showing .* records/i }).first(),
  programGridNoRecords: (page) =>
    etmLocationHeadLocators.programGrid(page).getByRole('gridcell', { name: /no (matching )?records|no data|not available/i }).first(),
  programRow: (page, programName) =>
    etmLocationHeadLocators.programGridRows(page).filter({ hasText: programName }).first(),
  programRowOpenLink: (page, programName) =>
    etmLocationHeadLocators
      .programRow(page, programName)
      .locator('a.wholeTileLink, a:has(i[class*="chevron"]), a:has(i[class*="arrow"]), a')
      .last(),
  programDetailHeader: (page, programName) => page.getByText(programName).first(),

  // ---------- Available / Nominated staff grids ----------
  staffRow: (page, staffName) => staffRows(page).filter({ hasText: staffName }).first(),
  staffRows: (page, staffName) => staffRows(page).filter({ hasText: staffName }),
  staffRowCheckbox: (page, staffName) =>
    etmLocationHeadLocators.staffRow(page, staffName).locator('input[type="checkbox"]').first(),
  sendInviteButton: (page, staffName) => {
    const row = etmLocationHeadLocators.staffRow(page, staffName);
    return row.getByRole('button', { name: /Send Invite/i }).or(row.getByRole('link', { name: /Send Invite/i })).first();
  },
  firstInvitableStaffRow: (page) =>
    staffRows(page)
      .filter({ has: page.getByRole('button', { name: /Send Invite/i }).or(page.getByRole('link', { name: /Send Invite/i })) })
      .first(),
  staffRowNameCell: (row) => row.locator('td').first(),
  invitationPendingStatus: (page, staffName) =>
    etmLocationHeadLocators.staffRow(page, staffName).getByText(/Invitation pending/i).first(),

  // ---------- Dashboard grid rows & progress ----------
  dashboardRows: (page, staffName, programName) =>
    page.locator('tr, .card, li').filter({ hasText: staffName }).filter({ hasText: programName }),
  viewProgressButton: (page, staffName) => {
    const row = page.locator('tr, .card, li').filter({ hasText: staffName });
    return row.getByRole('link', { name: /View Progress/i }).or(row.getByRole('button', { name: /View Progress/i })).first();
  },
  progressPanel: (page) =>
    page
      .locator('.modal.show, .ui-dialog, .offcanvas.show, [class*="progress"]:visible')
      .filter({ hasText: /Invitation/i })
      .first(),
};

module.exports = etmLocationHeadLocators;
