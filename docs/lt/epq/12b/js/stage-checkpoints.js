/* Stage 6: the last checkpoint is not the best.
 *
 * The chart selects a checkpoint and the widget follows it, so the distribution, the
 * window and the sentence all change together. Everything from stage 5 is kept.
 */
"use strict";
(function () {
  const el = (id) => document.getElementById(id);
  const chartEl = el("s6-chart");
  let model = null;
  let widget = null;
  let index = 0;
  let viewMode = "treemap";

  function drawChart() {
    LossChart.render(chartEl, {
      snapshots: model.checkpoints,
      history: model.history || [],
      selected: index,
      onSelect: (next) => {
        index = next;
        drawChart();
        widget.render();
      },
      caption: "Click a checkpoint to run it. The curves are every training epoch.",
    });
  }

  function setView(next) {
    viewMode = next;
    el("s6-treemap").setAttribute("aria-pressed", next === "treemap" ? "true" : "false");
    el("s6-bars").setAttribute("aria-pressed", next === "bars" ? "true" : "false");
    widget.render();
  }

  Models.loadModel("word").then((loaded) => {
    model = loaded;
    index = model.checkpoints.length - 1;
    widget = Sampling.create({
      model,
      promptEl: el("s6-prompt"),
      outputEl: el("s6-output"),
      viewEl: el("s6-view"),
      windowEl: el("s6-window"),
      statusEl: el("s6-status"),
      sampleButton: el("s6-sample"),
      undoButton: el("s6-undo"),
      resetButton: el("s6-reset"),
      seed: 7,
      viewMode: () => viewMode,
      checkpoint: () => index,
    });
    el("s6-treemap").onclick = () => setView("treemap");
    el("s6-bars").onclick = () => setView("bars");
    widget.reset();
    drawChart();
  }).catch((error) => Models.showLoadError(el("s6-status"), error));
})();
