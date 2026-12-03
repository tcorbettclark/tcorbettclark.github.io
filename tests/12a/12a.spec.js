/* Smoke tests for unit 12a: one test per step, checking each widget is wired up.
 *
 * The unit is ordered: nothing downstream of Step 1 works until two rectangles
 * have been chosen, so the tests share a helper that does that first.
 */
const { test, expect } = require("@playwright/test");
const { setRange, PERCENT } = require("../helpers");

const UNIT = "/lt/epq/12a/";
const N_TRAIN = 115;   // DATA.nTrain
const N_TEST = 114;    // DATA.nTest

/** Step 1: pick the reference rectangles, which reveals every later widget. */
async function chooseReferenceRects(page) {
  await page.goto(UNIT);
  // The selector attaches its handlers after loading the mean-face images.
  await expect(page.locator("#chips button")).toHaveCount(2);
  await page.locator("#loadRef").click();
  await expect(page.locator("#chips .chip:not(.empty)")).toHaveCount(2);
}

test.describe("step 1 — choosing features", () => {
  test("reference rectangles reveal the feature space, classifier and training", async ({ page }) => {
    await page.goto(UNIT);
    await expect(page.locator("#scatterWidget")).toBeHidden();
    await expect(page.locator("#manualWidget")).toBeHidden();
    await expect(page.locator("#trainWidget")).toBeHidden();

    await expect(page.locator("#chips button")).toHaveCount(2);
    await page.locator("#loadRef").click();

    await expect(page.locator("#chips .chip:not(.empty)")).toHaveCount(2);
    await expect(page.locator("#scatterWidget")).toBeVisible();
    await expect(page.locator("#scatter svg")).toHaveCount(1);
    await expect(page.locator("#manualWidget")).toBeVisible();
    await expect(page.locator("#trainWidget")).toBeVisible();

    await page.locator("#clearAll").click();
    await expect(page.locator("#chips .chip:not(.empty)")).toHaveCount(0);
    await expect(page.locator("#trainWidget")).toBeHidden();
  });
});

test.describe("step 2 — the data tabs", () => {
  test("training tiles show, and the test set stays locked", async ({ page }) => {
    await page.goto(UNIT);
    await expect(page.locator("#montageData .tile")).toHaveCount(N_TRAIN);

    await page.locator("#tabTest").click();
    await expect(page.locator("#montageData")).toContainText("The test set is locked");
    await expect(page.locator("#montageData .tile")).toHaveCount(0);

    await page.locator("#tabTrain").click();
    await expect(page.locator("#montageData .tile")).toHaveCount(N_TRAIN);
  });
});

test.describe("step 3 — the hand-fitted classifier", () => {
  test("sliders update their readouts and the accuracy", async ({ page }) => {
    await chooseReferenceRects(page);

    await expect(page.locator("#mw0v")).toHaveText("5.0");
    await expect(page.locator("#mw1v")).toHaveText("5.0");
    await expect(page.locator("#mbv")).toHaveText("-5.0");
    await expect(page.locator("#manualOut svg")).toHaveCount(1);
    await expect(page.locator("#manualOut .stat .big")).toHaveText(PERCENT);

    await setRange(page, "#mw0", 0);
    await expect(page.locator("#mw0v")).toHaveText("0.0");
    await setRange(page, "#mb", 12);
    await expect(page.locator("#mbv")).toHaveText("12.0");
    await expect(page.locator("#manualOut .stat .big")).toHaveText(PERCENT);
  });
});

test.describe("step 5 — gradient descent", () => {
  test("training completes and draws the error chart, equation and accuracy", async ({ page }) => {
    await chooseReferenceRects(page);
    const note = page.locator("#trainNote");
    await expect(note).toContainText("randomly initialised");

    // A short budget keeps the test quick; 10 steps per second is the page's rate.
    await page.locator("#iters").fill("10");
    await page.locator("#trainBtn").click();
    await expect(note).toContainText("training complete after 10 iterations");

    const out = page.locator("#trainOut");
    await expect(out.locator("svg")).toHaveCount(2);         // error chart + scatter
    await expect(out.locator("path.sse")).toHaveCount(1);
    await expect(out.locator(".eqline")).toContainText("ŷ =");
    await expect(out.locator(".stat .big")).toHaveText(PERCENT);
    await expect(page.locator("#trainBtn")).toBeEnabled();
  });

  test("stop interrupts a run, and reset returns to the initial state", async ({ page }) => {
    await chooseReferenceRects(page);

    await page.locator("#iters").fill("200");
    await page.locator("#trainBtn").click();
    await expect(page.locator("#trainNote")).toContainText("training…");
    await expect(page.locator("#stopBtn")).toBeEnabled();

    await page.locator("#stopBtn").click();
    await expect(page.locator("#trainNote")).toContainText("stopped at iteration");
    await expect(page.locator("#stopBtn")).toBeDisabled();

    await page.locator("#resetBtn").click();
    await expect(page.locator("#trainNote")).toContainText("randomly initialised");
  });

  test("an out-of-range iteration count falls back to the default", async ({ page }) => {
    await chooseReferenceRects(page);
    await page.locator("#iters").fill("0");
    await page.locator("#trainBtn").click();
    await expect(page.locator("#iters")).toHaveValue("100");
    await expect(page.locator("#trainNote")).toContainText("training…");
    await page.locator("#stopBtn").click();
    await expect(page.locator("#trainNote")).toContainText("stopped at iteration");
  });
});

test.describe("step 6 — the test set", () => {
  test("results appear once training finishes", async ({ page }) => {
    await chooseReferenceRects(page);
    await expect(page.locator("#testWidget")).toBeHidden();

    await page.locator("#iters").fill("10");
    await page.locator("#trainBtn").click();
    await expect(page.locator("#trainNote")).toContainText("training complete");

    await expect(page.locator("#testWidget")).toBeVisible();
    const out = page.locator("#testOut");
    await expect(out.locator("table.mat td")).toHaveCount(4);
    await expect(out.locator(".stat .big")).toHaveText(PERCENT);
    await expect(out.locator(".montage .tile")).toHaveCount(N_TEST);
  });
});
