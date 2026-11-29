/* Stage 1: sampling. Random weights, so only the mechanism is visible.
 *
 * One mechanism: draw a token from the distribution, append it, draw again. Undo and reset
 * show that the sentence is a chain of committed draws rather than a plan being revealed.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);

  Models.loadModel("char").then((model) => {
    const widget = Sampling.create({
      model,
      checkpoint: () => 0,
      temperature: () => 1,
      promptEl: el("s1-prompt"),
      outputEl: el("s1-output"),
      viewEl: el("s1-view"),
      statusEl: el("s1-status"),
      sampleButton: el("s1-sample"),
      undoButton: el("s1-undo"),
      resetButton: el("s1-reset"),
      seed: 7,
    });
    widget.reset();
  }).catch((error) => Models.showLoadError(el("s1-status"), error));
})();
