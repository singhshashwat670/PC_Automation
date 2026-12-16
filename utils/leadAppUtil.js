/**
 * leadAppUtil.js
 * ---------------------------------------------------------------------------
 * Helpers for the AscentOne (EAP) Lead Manager screens.
 *
 * The app is an ASP.NET WebForms + jQuery UI application:
 *   - Every AJAX call shows a jQuery-UI "please wait" dialog (.ui-dialog) with a
 *     spinner. Actions must wait for it to disappear, otherwise clicks land on
 *     the overlay.
 *   - Dropdowns are <select> elements enhanced by select2. The real <select> is
 *     visually hidden, so Playwright's selectOption() cannot be used; we drive
 *     the select2 UI (open container -> click option) instead.
 *   - Success / error messages are shown in a shared modal #toastrAlt whose
 *     text is in #ErrMsg.
 *   - Field validation adds class "error" to the field wrapper (.form-input)
 *     and puts the message in the wrapper's title attribute.
 * ---------------------------------------------------------------------------
 */
const { expect } = require('@playwright/test');
const logger = require('./logger');

// testv5 can be slow (30-60s page loads were observed), so waits are generous.
const APP_IDLE_TIMEOUT = 120000;

class LeadAppUtil {
  /**
   * Wait until the app's loading dialog is gone and no jQuery AJAX is running.
   */
  static async waitForAppIdle(page, timeout = APP_IDLE_TIMEOUT) {
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(
      () => {
        const busyDialog = [...document.querySelectorAll('.ui-dialog')]
          .some((d) => getComputedStyle(d).display !== 'none');
        const ajaxBusy = window.jQuery ? window.jQuery.active > 0 : false;
        return !busyDialog && !ajaxBusy;
      },
      null,
      { timeout, polling: 500 }
    );
  }

  /**
   * Select an option in a select2-enhanced dropdown.
   * @param {import('@playwright/test').Page} page
   * @param {import('@playwright/test').Locator} selectLocator - the underlying <select>
   * @param {string|RegExp} optionText - visible option text
   */
  static async select2(page, selectLocator, optionText) {
    // select2 renders its clickable container as the next sibling span of the <select>
    const container = selectLocator.locator(
      'xpath=following-sibling::span[contains(@class,"select2")][1]//span[contains(@class,"select2-selection")]'
    ).first();
    await container.waitFor({ state: 'visible', timeout: 30000 });
    await container.click();

    // Options are rendered in a global dropdown appended to <body>
    const option = page
      .locator('.select2-container--open .select2-results__option')
      .filter({ hasText: optionText })
      .first();
    await option.waitFor({ state: 'visible', timeout: 15000 });
    await option.click();

    // Confirm the selection reached the real <select>
    const selectedText = await selectLocator.evaluate(
      (el) => (el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : '')
    );
    logger.info(`select2 -> selected "${selectedText}"`);
  }

  /** Read the text of the shared message popup (#toastrAlt), or '' if not shown. */
  static async readPopupMessage(page, timeout = 30000) {
    const popup = page.locator('#toastrAlt');
    try {
      await popup.waitFor({ state: 'visible', timeout });
    } catch {
      return '';
    }
    const text = (await page.locator('#ErrMsg').innerText()).trim();
    logger.info(`Popup message: ${text}`);
    return text;
  }

  /** Close the shared message popup if it is open. */
  static async closePopup(page) {
    const popup = page.locator('#toastrAlt');
    if (await popup.isVisible().catch(() => false)) {
      await popup.getByText('Close', { exact: true }).first().click().catch(async () => {
        // Fallback: bootstrap modal API (some variants have no Close text)
        await page.evaluate(() => window.jQuery && window.jQuery('#toastrAlt').modal('hide'));
      });
      await expect(popup).toBeHidden({ timeout: 15000 });
    }
  }

  /**
   * Return the validation messages currently shown inside a container
   * (reads the title attribute of .form-input.error wrappers).
   */
  static async validationMessages(container) {
    return container.locator('.form-input.error').evaluateAll((els) =>
      els.map((e) => e.getAttribute('title')).filter(Boolean)
    );
  }

  /** The currently visible bootstrap modal that contains the given text. */
  static openModal(page, text) {
    return page.locator('.modal').filter({ hasText: text, visible: true }).last();
  }
}

module.exports = LeadAppUtil;
