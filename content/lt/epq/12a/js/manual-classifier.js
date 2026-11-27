/* Hand-fitted linear classifier for the 12a unit.
 *
 * Three sliders set w1, w2 and b. The feature values come from the shared
 * Features pipeline and the plot comes from the shared Scatter module. The
 * overlay draws the decision boundary and the smiling/neutral side arrows.
 */
(function () {
  const state = { w: [5, 5, -5] };
  let X = null;

  function decisionSideArrows(svg, sx, sy, xd, yd, w1, w2, b) {
    const svgEl = Scatter.svgEl;
    const eps = 1e-9;
    const cands = [];
    if (Math.abs(w2) > eps) {
      for (const x of xd) cands.push([x, (-b - w1 * x) / w2]);
    }
    if (Math.abs(w1) > eps) {
      for (const y of yd) cands.push([(-b - w2 * y) / w1, y]);
    }
    const inPlot = cands.filter(([x, y]) =>
      x >= xd[0] - eps && x <= xd[1] + eps &&
      y >= yd[0] - eps && y <= yd[1] + eps);
    if (inPlot.length < 2) return;                 // line misses the plot area

    inPlot.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const a = inPlot[0];
    const c = inPlot[inPlot.length - 1];
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const P = p => ({ x: sx(p[0]), y: sy(p[1]) });
    const pa = P(a), pc = P(c), pm = P(mid);
    const L = Math.hypot(pc.x - pa.x, pc.y - pa.y);
    if (L < eps) return;

    let px = -(pc.y - pa.y) / L;
    let py = (pc.x - pa.x) / L;
    const nl = Math.hypot(w1, w2);
    const sm = P([mid[0] + w1 / nl * (xd[1] - xd[0]) * 0.05,
                  mid[1] + w2 / nl * (yd[1] - yd[0]) * 0.05]);
    if ((sm.x - pm.x) * px + (sm.y - pm.y) * py < 0) {
      px = -px;
      py = -py;
    }

    for (const [dir, cls, label] of [[1, 'smiling', 'smiling'],
                                     [-1, 'neutral', 'neutral']]) {
      const bx = pm.x + dir * px * 5;
      const by = pm.y + dir * py * 5;
      const tx = pm.x + dir * px * 24;
      const ty = pm.y + dir * py * 24;
      const ang = Math.atan2(ty - by, tx - bx);
      const g = svgEl('g', { class: cls }, svg);
      const seg = (x1, y1, x2, y2) => svgEl('line', { x1, y1, x2, y2 }, g);
      seg(bx, by, tx, ty);
      seg(tx, ty, tx - 6 * Math.cos(ang - 0.45), ty - 6 * Math.sin(ang - 0.45));
      seg(tx, ty, tx - 6 * Math.cos(ang + 0.45), ty - 6 * Math.sin(ang + 0.45));
      svgEl('text', {
        x: pm.x + dir * px * 32,
        y: pm.y + dir * py * 32 + 4,
        'text-anchor': 'middle',
        class: `arrowlabel ${cls}`,
      }, svg).textContent = label;
    }
  }

  function drawBoundary(svg, sx, sy, xd, yd) {
    const svgEl = Scatter.svgEl;
    const [w1, w2, b] = state.w;
    if (Math.abs(w2) > 1e-9) {
      svgEl('line', {
        x1: sx(xd[0]),
        y1: sy((-b - w1 * xd[0]) / w2),
        x2: sx(xd[1]),
        y2: sy((-b - w1 * xd[1]) / w2),
        class: 'boundary',
      }, svg);
    } else if (Math.abs(w1) > 1e-9) {
      svgEl('line', {
        x1: sx(-b / w1),
        y1: 0,
        x2: sx(-b / w1),
        y2: 1000,
        class: 'boundary',
      }, svg);
    }
    decisionSideArrows(svg, sx, sy, xd, yd, w1, w2, b);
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
