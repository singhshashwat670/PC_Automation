const { expect } = require('@playwright/test');
const etmCommonLocators = require('./locators/etmCommon.locator');
const logger = require('../utils/logger');

const TIMEOUT = { short: 5000, medium: 15000, long: 30000 };

// Pages that already accept native dialogs - both role page objects share one page,
// and a dialog may only be handled once.
const pagesWithDialogHandler = new WeakSet();

/**
 * Shared behaviour for the Easy Training Manager role pages (Provider, Location Head).
 * Every wait is web-first (retrying assertions / auto-waiting actions) - no fixed sleeps.
 */
class EtmBasePage {
  constructor(page, envConfig, roleName) {
    this.page = page;
    this.envConfig = envConfig;
    this.roleName = roleName;

    // Playwright auto-*dismisses* native confirm() dialogs, which cancels the save behind
    // them (e.g. "Are you sure you want to save?"). Accept them so saves actually go through.
    if (!pagesWithDialogHandler.has(page)) {
      pagesWithDialogHandler.add(page);
      page.on('dialog', async (dialog) => {
        logger.info(`Accepting ${dialog.type()} dialog: ${dialog.message()}`);
        await dialog.accept().catch(() => {});
      });
    }
  }

  static get TIMEOUT() {
    return TIMEOUT;
  }

  log(message) {
    logger.info(`[${this.roleName}] ${message}`);
  }

  // ---------- Resilient interaction helpers ----------

  // The app's jQuery UI / Bootstrap backdrops intercept clicks during ajax transitions.
  async waitForOverlayToClear() {
    await expect(etmCommonLocators.overlay(this.page)).toHaveCount(0, { timeout: TIMEOUT.medium });
  }

  // Retries transient "element detached / click intercepted" failures from ajax re-renders.
  async click(locator, { force = false, timeout = TIMEOUT.medium } = {}) {
    await expect(async () => {
      await expect(locator).toBeVisible({ timeout: TIMEOUT.short });
      await locator.scrollIntoViewIfNeeded();
      await locator.click({ force, timeout: TIMEOUT.short });
    }).toPass({ timeout });
  }

  // Flyout menus and modal triggers sometimes miss the first click while animating.
  async clickUntilVisible(trigger, target, { hover = false, timeout = TIMEOUT.medium } = {}) {
    await expect(async () => {
      if (hover) await trigger.hover({ timeout: TIMEOUT.short });
      await trigger.click({ timeout: TIMEOUT.short });
      await expect(target).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout });
  }

  async fill(locator, value) {
    await expect(locator).toBeVisible({ timeout: TIMEOUT.medium });
    await locator.fill(String(value));
    await expect(locator).toHaveValue(String(value));
  }

  // Custom-switch checkboxes are visually hidden behind their styled label, so they need a forced check.
  async ensureChecked(checkbox) {
    await expect(checkbox).toBeAttached({ timeout: TIMEOUT.medium });
    if (!(await checkbox.isChecked())) {
      try {
        await checkbox.check({ force: true, timeout: TIMEOUT.short });
      } catch {
        // Some switches (e.g. the question "correct answer" toggle) are drawn by an empty
        // zero-size <label> and sit under a loading layer, so a pointer click never reaches
        // them. Fall back to the element's own click(), which fires the same click/input/change
        // events the app listens for.
        this.log('Pointer click did not toggle the switch - toggling it via element.click()');
        await checkbox.evaluate((element) => {
          if (!element.checked) element.click();
        });
      }
    }
    await expect(checkbox).toBeChecked();
  }

  async selectSelect2Option(dropdown, option, label) {
    await this.click(dropdown);
    await this.click(option);
    await expect(dropdown).toContainText(label);
  }

  async switchTab(tabName) {
    this.log(`Switching to "${tabName}" tab`);
    const tab = etmCommonLocators.tab(this.page, tabName);
    await this.click(tab);
    // Assert the panel that belongs to *this* tab, not "any active pane" - a nested sub-tab
    // pane can stay marked active while hidden and would otherwise be picked up instead.
    await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: TIMEOUT.medium });
    await expect(
      etmCommonLocators.tabPanel(this.page, tabName).or(etmCommonLocators.activeTabPanel(this.page)).first()
    ).toBeVisible({ timeout: TIMEOUT.medium });
  }

  /**
   * Asserts a success toast/popup and closes it when it is a blocking modal.
   * `optional` is for actions where the app may not show a message at all -
   * the caller then asserts the resulting state instead.
   */
  async expectSuccessMessage(text, { optional = false } = {}) {
    const popup = etmCommonLocators.successPopup(this.page, text);
    if (optional) {
      const shown = await popup
        .waitFor({ state: 'visible', timeout: TIMEOUT.short })
        .then(() => true)
        .catch(() => false);
      if (!shown) {
        this.log(`No success message matching ${text} was shown`);
        return;
      }
    } else {
      await expect(popup).toBeVisible({ timeout: TIMEOUT.medium });
    }

    const close = etmCommonLocators.popupCloseButton(popup);
    if (await close.isVisible()) {
      await close.click();
      await expect(popup).toBeHidden({ timeout: TIMEOUT.medium });
    }
    await this.waitForOverlayToClear();
  }

  // Accepts an "Are you sure...?" dialog if the action raises one.
  async acceptConfirmationIfShown() {
    const confirm = etmCommonLocators.confirmButton(this.page);
    const shown = await confirm
      .waitFor({ state: 'visible', timeout: TIMEOUT.short })
      .then(() => true)
      .catch(() => false);
    if (shown) {
      await confirm.click();
      await this.waitForOverlayToClear();
    }
  }

  /**
   * Clicks a Save-type button and waits for the app's save request (WebForms ajax POST) to
   * complete successfully, so "clicked Save" really means "the server accepted the save".
   */
  async clickAndWaitForSave(saveButton) {
    const saveResponse = this.page.waitForResponse(
      (response) => response.request().method() === 'POST' && !/\.(js|css|png|svg|woff2?)(\?|$)/i.test(response.url()),
      { timeout: TIMEOUT.medium }
    );
    await this.click(saveButton);
    await this.acceptConfirmationIfShown();
    const response = await saveResponse;
    this.log(`Save request completed: ${response.status()} ${response.url()}`);
    expect(response.ok(), `Save request failed with HTTP ${response.status()}`).toBeTruthy();
    // No overlay wait here: the app's "Data saved successfully" dialog keeps its backdrop up
    // until Close is clicked, so callers follow this with expectSuccessMessage().
  }

  // Reads the first number shown in a tile/tab label, e.g. "Nominated (3)" -> 3.
  async readCount(locator) {
    if (!(await locator.count())) return 0;
    const match = ((await locator.innerText()) || '').match(/\d+/);
    return match ? Number(match[0]) : 0;
  }

  // ---------- Session ----------

  async login({ username, password }) {
    this.log(`Logging in as ${username}`);
    await this.page.goto(this.envConfig.baseURL, { waitUntil: 'domcontentloaded' });
    await this.fill(etmCommonLocators.emailInput(this.page), username);
    await this.click(etmCommonLocators.nextButton(this.page));
    await this.fill(etmCommonLocators.passwordInput(this.page), password);
    await this.click(etmCommonLocators.nextButton(this.page));
    await expect(this.page).not.toHaveURL(/login\.aspx/i, { timeout: TIMEOUT.long });
    await this.waitForOverlayToClear();
  }

  async logout() {
    this.log('Logging out');
    const logoutLink = etmCommonLocators.logoutLink(this.page);
    if (!(await logoutLink.isVisible())) {
      const profileMenu = etmCommonLocators.profileMenu(this.page);
      if (await profileMenu.isVisible()) {
        await this.clickUntilVisible(profileMenu, logoutLink);
      }
    }
    await this.click(logoutLink);
    await expect(etmCommonLocators.emailInput(this.page)).toBeVisible({ timeout: TIMEOUT.long });
  }
}

module.exports = EtmBasePage;
