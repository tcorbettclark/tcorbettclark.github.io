/* Test-set results for the 12a unit.
 *
 * Once training finishes, classifies the unseen test images, shows the
 * confusion matrix and overall accuracy, and displays every test image with
 * its predicted label marked correct or wrong.
 */
(function () {
  const LABELS = ['neutral', 'smiling'];

  let Xtest = null;
  let model = null;
  let lastModel;
  let lastStatus;

  function render() {
    const empty = document.getElementById('testEmpty');
    const widget = document.getElementById('testWidget');
    const out = document.getElementById('testOut');
    if (!empty || !widget || !out) return;

    const ready = model && model.status === 'done' && Xtest;
    if (!ready) {
      empty.hidden = false;
      widget.hidden = true;
      out.innerHTML = '';
      empty.textContent = model && model.status === 'training'
        ? 'Training in progress — results will appear when it finishes…'
        : 'Train the classifier to see test results here.';
      return;
    }

    empty.hidden = true;
    widget.hidden = false;
    out.innerHTML = '';

    const q = classify(Xtest, model.w);
    const cm = confusion(DATA.cTest, q);
    const n = DATA.cTest.length;
    const nCorrect = cm[0][0] + cm[1][1];

    const summary = document.createElement('div');
    summary.className = 'widget-inset';

    const stat = document.createElement('div');
    stat.className = 'stat';
    stat.innerHTML = `<div class="big">${(100 * nCorrect / n).toFixed(1)}%</div>
      <div class="sub">overall accuracy — ${nCorrect} of ${n} test images correct</div>`;
    summary.appendChild(stat);

    const table = document.createElement('table');
    table.className = 'mat';
    table.innerHTML = `
      <tr><th></th><th>predicted neutral</th><th>predicted smiling</th></tr>
      <tr><th>true neutral</th><td class="diag">${cm[0][0]}</td><td>${cm[0][1]}</td></tr>
      <tr><th>true smiling</th><td>${cm[1][0]}</td><td class="diag">${cm[1][1]}</td></tr>`;
    summary.appendChild(table);
    out.appendChild(summary);

    const wrap = document.createElement('div');
    wrap.className = 'scroller';
    const grid = document.createElement('div');
    grid.className = 'montage';
    wrap.appendChild(grid);
    out.appendChild(wrap);

    FacesMontage.render(grid, {
      n: DATA.nTest,
      cols: DATA.cols,
      sheet: 'images/test-sheet.png',
      texts: Array.from(q, (p, k) =>
        `${p === DATA.cTest[k] ? '✓' : '✗'} ${LABELS[p]}`),
      cssClasses: Array.from(q, (p, k) =>
        p === DATA.cTest[k] ? 'ok' : 'err'),
    });
  }

  function onTraining(m) {
    if (m === lastModel && (!m || m.status === lastStatus)) return;
    lastModel = m;
    lastStatus = m ? m.status : null;
    model = m;
    render();
  }

  function init() {
    if (!document.getElementById('testOut')) return;

    Features.onChange((train, test) => {
      Xtest = test;
      render();
    });
    Training.onChange(onTraining);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
