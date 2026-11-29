/* Stage 8: the lab. Both tokenizations, every control, and whole sentences.
 *
 * "New sentence" starts again from the opening, so repeated presses show the same input
 * and the same weights producing different text.
 */
"use strict";
(function () {
  const { generate } = BrowserLM;
  const el = (id) => document.getElementById(id);

  const OPENING = { char: "Once upon a ti", word: "Once upon a time" };
  const SENTENCES_KEPT = 5;
  const MAX_NEW = { char: 140, word: 45 };

  const chartEl = el("s8-chart");
  const viewEl = el("s8-view");
  const promptEl = el("s8-prompt");
  const slider = el("s8-temperature");
  const valueEl = el("s8-value");
  const statusEl = el("s8-status");
  const listEl = el("s8-sentences");

  let models = {};
  let which = "char";
  let model = null;
  let widget = null;
  let index = 0;
  let viewMode = "treemap";
  let sentences = [];

  function renderSentences() {
    listEl.replaceChildren();
    sentences.forEach((sentence) => {
      const row = document.createElement("li");
      row.textContent = sentence.text;
      listEl.appendChild(row);
    });
  }

  function addSentence(text) {
    sentences.unshift({ text });
    sentences = sentences.slice(0, SENTENCES_KEPT);
    renderSentences();
  }

  function renderChart() {
    LossChart.render(chartEl, {
      snapshots: model.checkpoints,
      history: model.history || [],
      selected: index,
      onSelect: (next) => {
        index = next;
        renderChart();
        widget.render();
      },
      caption: "Click a checkpoint to run it. The curves are every training epoch.",
    });
  }

  function build(next) {
    which = next;
    model = models[which];
    index = model.checkpoints.length - 1;
    sentences = [];
    promptEl.value = OPENING[which];
    widget = Sampling.create({
      model,
      promptEl,
      outputEl: el("s8-output"),
      viewEl,
      windowEl: el("s8-window"),
      statusEl,
      sampleButton: el("s8-sample"),
      undoButton: el("s8-undo"),
      resetButton: el("s8-reset"),
      seed: 11,
      onChoose: true,
      viewMode: () => viewMode,
      temperature: () => Number(slider.value),
      checkpoint: () => index,
      onRender: () => {
        valueEl.textContent = Number(slider.value).toFixed(2);
      },
    });
    widget.reset();
    renderChart();
    renderSentences();
  }

  function drawSentence() {
    return generate(model, index, promptEl.value, {
      temperature: Number(slider.value),
      maxNewTokens: MAX_NEW[which],
      seed: Math.floor(Math.random() * 1e9),
    });
  }

  Promise.all([Models.loadModel("char"), Models.loadModel("word")])
    .then(([char, word]) => {
      models = { char, word };
      build("char");

      el("s8-new").onclick = () => {
        addSentence(drawSentence());
      };

      el("s8-bars").onclick = () => {
        viewMode = "bars";
        el("s8-bars").setAttribute("aria-pressed", "true");
        el("s8-treemap").setAttribute("aria-pressed", "false");
        widget.render();
      };
      el("s8-treemap").onclick = () => {
        viewMode = "treemap";
        el("s8-bars").setAttribute("aria-pressed", "false");
        el("s8-treemap").setAttribute("aria-pressed", "true");
        widget.render();
      };
      slider.addEventListener("input", () => widget.render());

      document.querySelectorAll("input[name='s8-model']").forEach((radio) => {
        radio.addEventListener("change", (event) => {
          el("s8-temperature").value = "0.7";
          build(event.target.value);
        });
      });
    })
    .catch((error) => Models.showLoadError(statusEl, error));
})();
