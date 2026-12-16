/**
 * Locators - Lead Manager dashboard (AgentLeads.aspx)
 * Design refs: A1.0 (New Leads), A1.1 (Add lead), A2.0 (Open)
 * Most controls have no ids, so the stable hooks are the inline onclick
 * handlers rendered by the app (e.g. loadLeadTileData, addNewLead).
 */
const leadManagerLocators = {
  // ---- Lead Status tiles -------------------------------------------------
  statusTiles: (page) => page.locator('[onclick="loadLeadTileData(this);"]'),
  tile: (page, name) =>
    page.locator('[onclick="loadLeadTileData(this);"]').filter({ hasText: new RegExp(`^\\s*${name}`) }).first(),
  // Label text is "Total Leads" (shown upper-case via CSS)
  totalLeads: (page) => page.getByText(/total leads/i).first(),
  listSubtitle: (page) => page.getByText(/^List of /).filter({ visible: true }).first(),

  // Tiles carry a stable data-key: UN, OP, AP, OR, CL, FU, AR
  tileByKey: (page, key) => page.locator(`[onclick="loadLeadTileData(this);"][data-key="${key}"].btn-tile`).first(),

  // ---- View by toggle + grid ---------------------------------------------
  viewByCountry: (page) => page.locator('#divViewByLink a[data-viewby="CN"]'),
  viewByDate: (page) => page.locator('#divViewByLink a[data-viewby="ST"]'),
  leadsGrid: (page) => page.locator('#tblAgentLeads'),
  gridHeaderCells: (page) => page.locator('#tblAgentLeads thead th'),
  gridRows: (page) => page.locator('#tblAgentLeads tbody tr:not(.child)'),
  // Country row chevron that drills into the leads of that country
  countryDrillDown: (row) => row.locator('[onclick="loadLeadViewBy(this);"][data-leadcountryid]'),

  // ---- Row actions --------------------------------------------------------
  rowSourceMore: (row) => row.locator('[onclick="loadLeadSourceData(this);"]'), // "+N"
  rowAssignOrChange: (row) => row.locator('[onclick="loadLeadAssignUserData(this);"]'),
  rowOpenDetails: (row) => row.locator('[onclick="goToLeadDetail(this);"]'),
  // Lead row addressed by its id (data-leadid is on the row's action links)
  leadRowById: (page, leadId) =>
    page.locator('#tblAgentLeads tbody tr:not(.child)').filter({ has: page.locator(`[onclick="goToLeadDetail(this);"][data-leadid="${leadId}"]`) }),
  rowAssignedHistory: (row) => row.locator('[onclick="loadLeadAssignedHistory(this);"]'),
  rowCloseReasonInfo: (row) => row.locator('[onclick="loadCloseReason(this);"]'),
  historyModal: (page) => page.locator('#LeadHistoryPop'),
  closeReasonModal: (page) => page.locator('#divStatusReasonPopup'),

  // ---- Lead Assignment popup ---------------------------------------------
  assignModal: (page) => page.locator('.modal').filter({ has: page.locator('#ddlLeadAssignUser') }),
  sourceModal: (page) => page.locator('.modal').filter({ hasText: 'Lead source details' }),
  assignUserSelect: (page) => page.locator('#ddlLeadAssignUser'),
  assignDoneButton: (page) => page.locator('[onclick="updateLeadAssignUser();"]'),

  // ---- Toolbar ------------------------------------------------------------
  addNewLeadButton: (page) => page.locator('[onclick="addNewLead(this);"]').first(),

  // ---- Add lead form (A1.1) -----------------------------------------------
  addLeadForm: (page) => page.locator('#divAddNewLead'),
  sourceSelect: (page) => page.locator('#ddlLeadSource'),
  typeSelect: (page) => page.locator('#ddlLeadType'),
  referralNameInput: (page) => page.locator('#txtEventName'),
  titleSelect: (page) => page.locator('#ddlTitle'),
  firstNameInput: (page) => page.locator('#txtFirstName'),
  lastNameInput: (page) => page.locator('#txtLastName'),
  countryCodeSelect: (page) => page.locator('#ddlMobileCountry'),
  mobileInput: (page) => page.locator('#txtMobileNumber'),
  emailInput: (page) => page.locator('#txtEmail'),
  residencySelect: (page) => page.locator('#ddlResidencyCountry'),
  citizenshipSelect: (page) => page.locator('#ddlCitizenshipCountry'),
  preferredDateInput: (page) => page.locator('#txtPreferredDate'),
  preferredTimeInput: (page) => page.locator('#txtPreferredTime'),
  commentsInput: (page) => page.locator('#txtComments'),
  addLeadDoneButton: (page) => page.locator('[onclick="saveLeadDetail();"]'),
  addLeadCancelButton: (page) => page.locator('#divAddNewLead').getByText('Cancel', { exact: true }).first()
};

module.exports = leadManagerLocators;
