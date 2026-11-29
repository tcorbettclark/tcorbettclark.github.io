/* One sampling widget: a prompt, its distribution, and the loop that turns draws into text.
 *
 * A stage supplies the model, which checkpoint, whether temperature is live, and which
 * elements to draw into. Everything mechanical lives here, so a stage is configuration
 * plus a caption.
 */
"use strict";

window.Sampling = (function () {
  const { BOS_ID, EOS_ID, encodePrompt, decodeIds, nextDistributionFromIds, mulberry32 } =
    BrowserLM;
  const VIEW_TOKENS = 12;

  function create(config) {
    const model = config.model;
    const promptEl = config.promptEl;
    const outputEl = config.outputEl;
    const viewEl = config.viewEl;
    const statusEl = config.statusEl;
    const windowEl = config.windowEl || null;
    const temperature = config.temperature || (() => 1);
    const checkpoint = config.checkpoint || (() => model.checkpoints.length - 1);
    const viewMode = config.viewMode || (() => "bars");
    const onChoose = config.onChoose === true;
    const onRender = config.onRender || (() => {});
    const random = mulberry32(config.seed || 1);

    let promptIds = [];
    let ids = [];
    let ended = false;
    let last = null;

    /* The prompt is a textarea in most stages and a fixed string in the ones where the
     * prompt is held constant, so read whichever it is. */
    function promptText() {
      return promptEl.value !== undefined ? promptEl.value : promptEl.textContent;
    }

    /* The weighting to draw from is over every token; the view shows the head of it. */
    function distribution(limit) {
      return nextDistributionFromIds(model, checkpoint(), ids, {
        temperature: temperature(),
        topK: limit === undefined ? VIEW_TOKENS : limit,
      });
    }

    function draw() {
      if (ended) {
        viewEl.replaceChildren();
        return;
      }
      const choose = onChoose ? force : null;
      if (viewMode() === "treemap") {
        // The view takes the whole distribution and decides how many tiles it can label.
        const all = distribution(Infinity);
        Distribution.renderTreemap(viewEl, all, choose, {
          candidates: all.length,
          unit: model.tokenization === "word" ? "words" : "characters",
          barCount: VIEW_TOKENS,
        });
      } else {
        Distribution.renderBars(viewEl, distribution(), choose);
      }
    }

    function drawWindow() {
      if (!windowEl) return;
      const width = model.architecture.context_width;
      const outside = ids.slice(0, Math.max(0, ids.length - width));
      const inside = ids.slice(-width);
      windowEl.replaceChildren();
      if (outside.length) {
        const dropped = document.createElement("span");
        dropped.className = "outside";
        dropped.textContent = decodeIds(model, outside);
        windowEl.appendChild(dropped);
      }
      const seen = document.createElement("span");
      seen.className = inside.length ? "inside" : "nothing";
      seen.textContent = inside.length ? decodeIds(model, inside) : "Nothing yet.";
      windowEl.appendChild(seen);
    }

    function status() {
      if (!statusEl) return;
      if (ended) statusEl.textContent = "The model chose to end.";
      else if (last) {
        statusEl.textContent = `${last.chosen ? "Clicked" : "Sampled"} `
          + `“${Distribution.tokenLabel(last.token)}” (${(last.p * 100).toFixed(1)}%).`;
      } else statusEl.textContent = "Click Sample next.";
    }

    function render() {
      outputEl.textContent = decodeIds(model, ids);
      draw();
      drawWindow();
      status();
      onRender();
    }

    function step(chosen) {
      if (ended) return;
      const items = distribution(Infinity);
      let pick = chosen;
      if (!pick) {
        let target = random();
        pick = items[items.length - 1];
        for (const item of items) {
          target -= item.p;
          if (target <= 0) {
            pick = item;
            break;
          }
        }
      }
      if (pick.id === EOS_ID) {
        ended = true;
        last = { token: pick.token, p: pick.p, chosen: Boolean(chosen) };
        render();
        return;
      }
      if (pick.id === BOS_ID) return;
      ids.push(pick.id);
      last = { token: pick.token, p: pick.p, chosen: Boolean(chosen) };
      render();
    }

    function force(item) {
      if (!item || item.residual || item.id == null) return;
      step(item);
    }

    function sample() {
      step(null);
    }

    function undo() {
      if (ids.length > promptIds.length) ids.pop();
      ended = false;
      last = null;
      render();
    }

    function reset() {
      promptIds = encodePrompt(model, promptText());
      ids = promptIds.slice();
      ended = false;
      last = null;
      render();
    }

    if (config.sampleButton) config.sampleButton.onclick = sample;
    if (config.undoButton) config.undoButton.onclick = undo;
    if (config.resetButton) config.resetButton.onclick = reset;
    if (promptEl && config.watchPrompt !== false) promptEl.oninput = reset;

    return { reset, render, distribution };
  }

  return { create };
})();
