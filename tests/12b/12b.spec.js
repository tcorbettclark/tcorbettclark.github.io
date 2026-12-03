/* Smoke tests for unit 12b: one test per stage widget.
 *
 * Every stage loads its model asynchronously and draws into #sN-view, so a
 * stage is ready once that element has content.
 */
const { test, expect } = require("@playwright/test");
const { setRange } = require("../helpers");

const UNIT = "/lt/epq/12b/";

/** Open the unit and wait for stage N's model to load and draw. */
async function openStage(page, n) {
  await page.goto(UNIT);
  await expect(page.locator(`#stage-${n}`)).toBeVisible();
  await expect(page.locator(`#s${n}-view`)).not.toBeEmpty();
}

test("stage 1 — a draw appends, undo steps back, reset restores the prompt", async ({ page }) => {
  await openStage(page, 1);
  const output = page.locator("#s1-output");
  const status = page.locator("#s1-status");
  await expect(status).toHaveText("Click Sample next.");
  const prompt = await output.textContent();

  await page.locator("#s1-sample").click();
  await expect(status).toHaveText(/^(Sampled|Clicked|The model chose to end)/);

  await page.locator("#s1-undo").click();
  await expect(output).toHaveText(prompt);

  await page.locator("#s1-sample").click();
  await page.locator("#s1-reset").click();
  await expect(output).toHaveText(prompt);
});

test("stage 1 — editing the prompt restarts from the new text", async ({ page }) => {
  await openStage(page, 1);
  await page.locator("#s1-prompt").fill("abc");
  await expect(page.locator("#s1-output")).toHaveText("abc");
});

test("stage 2 — the trained model samples through the same widget", async ({ page }) => {
  await openStage(page, 2);
  await expect(page.locator("#s2-status")).toHaveText("Click Sample next.");
  await expect(page.locator("#s2-view .bars .bar")).toHaveCount(12);

  await page.locator("#s2-sample").click();
  await expect(page.locator("#s2-status")).toHaveText(/^(Sampled|Clicked|The model chose to end)/);
});

test("stage 3 — the window keeps recent tokens and strikes out the rest", async ({ page }) => {
  await openStage(page, 3);
  // The prompt is 44 characters and the window is 24, so the first 20 fall outside.
  await expect(page.locator("#s3-window .inside")).toHaveText("re was a little girl who");
  await expect(page.locator("#s3-window .outside")).toHaveCount(1);
  await expect(page.locator("#s3-window .outside")).toHaveText("Once upon a time the");
});

test("stage 4 — a step of text is a word", async ({ page }) => {
  await openStage(page, 4);
  const output = page.locator("#s4-output");
  const before = (await output.textContent()).trim();

  await page.locator("#s4-sample").click();
  await expect(page.locator("#s4-status")).toHaveText(/^(Sampled|Clicked)/);
  expect((await output.textContent()).trim().length).toBeGreaterThan(before.length);
  await expect(page.locator("#s4-window .inside")).not.toBeEmpty();
});

test("stage 5 — the treemap is the default view and bars are one click away", async ({ page }) => {
  await openStage(page, 5);
  await expect(page.locator("#s5-view svg.treemap")).toHaveCount(1);
  await expect(page.locator("#s5-treemap")).toHaveAttribute("aria-pressed", "true");

  await page.locator("#s5-bars").click();
  await expect(page.locator("#s5-bars")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#s5-view .bars .bar")).toHaveCount(12);

  await page.locator("#s5-treemap").click();
  await expect(page.locator("#s5-view svg.treemap")).toHaveCount(1);
});

test("stage 6 — the loss chart selects a checkpoint and the widget follows", async ({ page }) => {
  await openStage(page, 6);
  const bands = page.locator("#s6-chart rect.band");
  await expect(bands.first()).toBeAttached();
  // The final checkpoint is selected on load.
  await expect(bands.last()).toHaveAttribute("aria-pressed", "true");

  // Keyboard selection: the columns are buttons with their own key handler.
  await page.locator("#s6-chart rect.band").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#s6-chart rect.band").first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#s6-view")).not.toBeEmpty();
  await expect(page.locator("#s6-prompt")).toHaveText(/Once/);
});

test("stage 7 — temperature changes the readout while the checkpoint stays fixed", async ({ page }) => {
  await openStage(page, 7);
  await expect(page.locator("#s7-value")).toHaveText("0.70");
  await expect(page.locator("#s7-readout")).toContainText("top token");

  await setRange(page, "#s7-temperature", 1.4);
  await expect(page.locator("#s7-value")).toHaveText("1.40");
  await expect(page.locator("#s7-readout")).toContainText("top token");
  await expect(page.locator("#s7-view svg.treemap")).toHaveCount(1);
});

test("stage 8 — sampling, a new sentence, and the tokenizer switch", async ({ page }) => {
  await openStage(page, 8);
  await expect(page.locator("#s8-chart svg")).toHaveCount(1);

  const output = page.locator("#s8-output");
  const before = (await output.textContent()).trim();
  await page.locator("#s8-sample").click();
  await expect(page.locator("#s8-status")).toHaveText(/^(Sampled|Clicked)/);
  await expect(output).not.toHaveText(before);

  await page.locator("#s8-new").click();
  await expect(page.locator("#s8-sentences li")).toHaveCount(1);

  await page.locator("input[name='s8-model'][value='word']").check();
  await expect(page.locator("#s8-prompt")).toHaveValue("Once upon a time");
  await expect(page.locator("#s8-view")).not.toBeEmpty();
  await expect(page.locator("#s8-chart svg")).toHaveCount(1);
});
