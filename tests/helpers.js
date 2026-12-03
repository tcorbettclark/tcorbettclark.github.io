/* Helpers shared by the smoke tests. */

/** Set a range input and fire `input`, which is what the widgets listen for.
 *  Playwright cannot `fill()` a range input, so this drives it directly. */
async function setRange(page, selector, value) {
  await page.locator(selector).evaluate((element, next) => {
    element.value = String(next);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}

/** Matches the percentage readouts the stats blocks print, e.g. "68.7%". */
const PERCENT = /^\d+(\.\d+)?%$/;

module.exports = { setRange, PERCENT };
