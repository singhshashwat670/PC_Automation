// Matches the whole (trimmed) text of an element, case-insensitively, with regex characters escaped.
const exactText = (value) => new RegExp(`^\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');

const etmCommonLocators = {
  exactText,

  // ---------- Login ----------
  emailInput: (page) => page.locator('input[type="email"]').first(),
  passwordInput: (page) => page.locator('input[type="password"]').first(),
  nextButton: (page) => page.getByRole('button', { name: /next|login|sign in/i }).first(),

  // ---------- Header ----------
  logoutLink: (page) =>
    page.locator('a.header-icon').filter({ hasText: /^\s*Logout\s*$/i })
      .or(page.getByRole('link', { name: /log\s?out|sign\s?out/i }))
      .first(),
  profileMenu: (page) => page.locator('.header-icon[data-toggle="dropdown"], a.dropdown-toggle:has(img)').first(),

  // ---------- jQuery UI / Bootstrap overlays, toasts and confirm dialogs ----------
  overlay: (page) => page.locator('.ui-widget-overlay:visible, .modal-backdrop.show:visible'),
  successPopup: (page, text) =>
    page
      .locator('#toastrAlt, #toast-container, .toast, .toast-message, .swal2-popup, .ui-dialog, [role="dialog"]:visible, .alert-success, .modal.show')
      .filter({ hasText: text })
      .first(),
  popupCloseButton: (popup) => popup.getByRole('button', { name: /^(close|ok|×)$/i }).first(),
  confirmButton: (page) =>
    page
      .locator('.modal.show, .ui-dialog, .swal2-popup, #toastrAlt')
      .getByRole('button', { name: /^(yes|ok|confirm|publish|continue)$/i })
      .first(),

  // ---------- Shared page furniture ----------
  goBackLink: (page) => page.getByRole('link', { name: /Go Back/i }).first(),
  tab: (page, name) => page.getByRole('tab', { name: exactText(name) }).first(),
  tabContaining: (page, name) => page.getByRole('tab', { name: new RegExp(name, 'i') }).first(),
  // Panel owned by a specific tab (tabpanels are named via aria-labelledby, e.g. tabpanel "Training Content").
  tabPanel: (page, name) => page.getByRole('tabpanel', { name: exactText(name) }),
  // Nested Bootstrap tabs (e.g. Availability > Role based) keep their inner ".tab-pane.active" class
  // while the outer tab is hidden, so only *visible* panes count; the last one is the innermost.
  activeTabPanel: (page) => page.locator('.tab-pane.active, [role="tabpanel"]').filter({ visible: true }).last(),
  searchInput: (page) => page.getByPlaceholder(/search/i).first(),
  searchButton: (page) => page.getByRole('button', { name: /^Search$/i }).first(),
};

module.exports = etmCommonLocators;
