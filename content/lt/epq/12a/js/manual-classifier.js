/* Hand-fitted linear classifier for the 12a unit.
 *
 * Three sliders set w1, w2 and b. The feature values come from the shared
 * Features pipeline and the plot comes from the shared Scatter module. The
 * overlay draws the decision boundary and the smiling/neutral side arrows.
 */
(function () {
  const state = { w: [5, 5, -5] };
  let X = null;

  function drawBoundary(svg, sx, sy, xd, yd) {
    DecisionBoundary.draw(svg, sx, sy, xd, yd, ...state.w);
  }

  function render() {
    const empty = document.getElementById('manualEmpty');
    const widget = document.getElementById('manualWidget');
    const out = document.getElementById('manualOut');
    if (!empty || !widget || !out) return;

    document.getElementById('mw0v').textContent = state.w[0].toFixed(1);
    document.getElementById('mw1v').textContent = state.w[1].toFixed(1);
    document.getElementById('mbv').textContent = state.w[2].toFixed(1);

    if (!X) {
      empty.hidden = false;
      widget.hidden = true;
      out.innerHTML = '';
      return;
    }

    empty.hidden = true;
    widget.hidden = false;
    out.innerHTML = '';

    const C = DATA.cTrain;
    const [w1, w2, b] = state.w;
    let correct = 0;
    for (let k = 0; k < C.length; k++) {
      const predicted = w1 * X[0][k] + w2 * X[1][k] + b > 0 ? 1 : 0;
      if (predicted === C[k]) correct++;
    }

    out.appendChild(Scatter.render(Array.from(X[0]), Array.from(X[1]), C,
                                   'x₁', 'x₂', drawBoundary));

    const stat = document.createElement('div');
    stat.className = 'stat';
    stat.innerHTML = `<div class="big">${(100 * correct / C.length).toFixed(1)}%</div>
      <div class="sub">of the training set correctly classified — ${correct} of ${C.length} images</div>`;
    out.appendChild(stat);
  }

  function initSliders() {
    [['mw0', 0], ['mw1', 1], ['mb', 2]].forEach(([id, i]) => {
      const input = document.getElementById(id);
      if (!input) return;
      input.value = state.w[i];
      input.addEventListener('input', () => {
        state.w[i] = parseFloat(input.value);
        render();
      });
    });
  }

  function init() {
    if (!document.getElementById('manualOut')) return;
    initSliders();
    Features.onChange(features => {
      X = features;
      render();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
