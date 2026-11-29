/* Stage 7: temperature. The prompt and the checkpoint are fixed and labelled as fixed, so
 * the only thing that can explain the change is the slider.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);
  const slider = el("s7-temperature");
  const valueEl = el("s7-value");
  const readout = el("s7-readout");
  let viewMode = "treemap";

  Models.loadModel("word").then((model) => {
    const widget = Sampling.create({
      model,
      promptEl: el("s7-prompt"),
      outputEl: el("s7-output"),
      viewEl: el("s7-view"),
      windowEl: el("s7-window"),
      statusEl: el("s7-status"),
      sampleButton: el("s7-sample"),
      undoButton: el("s7-undo"),
      resetButton: el("s7-reset"),
      seed: 7,
      watchPrompt: false,
      viewMode: () => viewMode,
      temperature: () => Number(slider.value),
      onRender: () => {
        valueEl.textContent = Number(slider.value).toFixed(2);
        const top = widget.distribution()[0];
        readout.textContent = `Same weights, same checkpoint, same prompt · `
          + `top token “${Distribution.tokenLabel(top.token)}” at `
          + `${(top.p * 100).toFixed(1)}%.`;
      },
    });

    function setView(next) {
      viewMode = next;
      el("s7-treemap").setAttribute("aria-pressed", next === "treemap" ? "true" : "false");
      el("s7-bars").setAttribute("aria-pressed", next === "bars" ? "true" : "false");
      widget.render();
    }

    el("s7-treemap").onclick = () => setView("treemap");
    el("s7-bars").onclick = () => setView("bars");
    slider.addEventListener("input", () => widget.render());
    widget.reset();
  }).catch((error) => Models.showLoadError(readout, error));
})();
