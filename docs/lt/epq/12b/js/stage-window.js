/* Stage 3: the fixed window. The same sampling widget, with the window drawn and the
 * tokens that have fallen out of it struck through.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);

  Models.loadModel("char").then((model) => {
    const widget = Sampling.create({
      model,
      promptEl: el("s3-prompt"),
      outputEl: el("s3-output"),
      viewEl: el("s3-view"),
      windowEl: el("s3-window"),
      statusEl: el("s3-status"),
      sampleButton: el("s3-sample"),
      undoButton: el("s3-undo"),
      resetButton: el("s3-reset"),
      seed: 7,
    });
    widget.reset();
  }).catch((error) => Models.showLoadError(el("s3-status"), error));
})();
