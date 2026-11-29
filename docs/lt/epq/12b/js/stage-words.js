/* Stage 4: a token is a word. The same widget the reader already knows, at word level, so
 * the only new thing is what one step of text now is. Bars, since the treemap is stage 5.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);

  Models.loadModel("word").then((model) => {
    const widget = Sampling.create({
      model,
      promptEl: el("s4-prompt"),
      outputEl: el("s4-output"),
      viewEl: el("s4-view"),
      windowEl: el("s4-window"),
      statusEl: el("s4-status"),
      sampleButton: el("s4-sample"),
      undoButton: el("s4-undo"),
      resetButton: el("s4-reset"),
      seed: 7,
    });
    widget.reset();
  }).catch((error) => Models.showLoadError(el("s4-status"), error));
})();
