/* Stage 2: the same widget on trained weights. No toggle: the comparison is stage 1,
 * one scroll up, and the caption says so.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);

  Models.loadModel("char").then((model) => {
    const widget = Sampling.create({
      model,
      promptEl: el("s2-prompt"),
      outputEl: el("s2-output"),
      viewEl: el("s2-view"),
      statusEl: el("s2-status"),
      sampleButton: el("s2-sample"),
      undoButton: el("s2-undo"),
      resetButton: el("s2-reset"),
      seed: 7,
    });
    widget.reset();
  }).catch((error) => Models.showLoadError(el("s2-status"), error));
})();
