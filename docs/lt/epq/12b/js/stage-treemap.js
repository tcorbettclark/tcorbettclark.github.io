/* Stage 5: the same numbers drawn by area.
 *
 * The treemap arrives where it is needed: 3,729 word candidates do not fit as bars, and
 * the tail becomes one tile. It is the default from here on, and both views stay available.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);
  let viewMode = "treemap";

  Models.loadModel("word").then((model) => {
    const widget = Sampling.create({
      model,
      promptEl: el("s5-prompt"),
      outputEl: el("s5-output"),
      viewEl: el("s5-view"),
      windowEl: el("s5-window"),
      statusEl: el("s5-status"),
      sampleButton: el("s5-sample"),
      undoButton: el("s5-undo"),
      resetButton: el("s5-reset"),
      seed: 7,
      viewMode: () => viewMode,
    });

    function setView(next) {
      viewMode = next;
      el("s5-treemap").setAttribute("aria-pressed", next === "treemap" ? "true" : "false");
      el("s5-bars").setAttribute("aria-pressed", next === "bars" ? "true" : "false");
      widget.render();
    }

    el("s5-treemap").onclick = () => setView("treemap");
    el("s5-bars").onclick = () => setView("bars");
    widget.reset();
  }).catch((error) => Models.showLoadError(el("s5-status"), error));
})();
