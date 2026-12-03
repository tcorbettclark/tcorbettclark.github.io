/* Gradient-descent training for the 12a unit.
 *
 * Trains the two-feature classifier from a random initialisation using the
 * LMS/sigmoid update in core.js, animates the training error and decision
 * boundary, and reports the training-set accuracy.
 */
(function (global) {
  const ANIM_RATE = 10;          // gradient steps per second
  const DEFAULT_ITERS = 100;
  const MIN_ITERS = 1;
  const DEFAULT_ETA = 0.15;
  const MIN_ETA = 0;
  const MAX_ETA = 2;             // valid range is [MIN_ETA, MAX_ETA]

  const listeners = [];
  let X = null;
  let model = null;

  function notify() {
    for (const fn of listeners) fn(model, X);
  }

  function randn() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function freshModel(nf) {
    const w = new Float64Array(nf + 1);
    for (let i = 0; i <= nf; i++) w[i] = randn();
    return { w, history: [], nf, iter: 0, iters: DEFAULT_ITERS, status: 'init' };
  }

  /* Read the learning rate, writing the effective value back to the input so
   * the box can never disagree with the run. 0 is deliberately valid: it is a
   * legitimate part of the lesson even though it trains nothing. Anything
   * unparseable or outside [MIN_ETA, MAX_ETA] is reset to DEFAULT_ETA. */
  function readEta() {
    const input = document.getElementById('eta');
    const raw = input.value.trim();
    const eta = raw === '' ? NaN : Number(raw);
    const valid = Number.isFinite(eta) && eta >= MIN_ETA && eta <= MAX_ETA;
    input.value = valid ? eta : DEFAULT_ETA;
    return valid ? eta : DEFAULT_ETA;
  }

  /* Read the iteration budget, writing the effective value back to the input
   * so the box can never disagree with the run. The valid range is
   * [MIN_ITERS, infinity); anything unparseable or below it is reset to
   * DEFAULT_ITERS rather than being clamped to the boundary. */
  function readIters() {
    const input = document.getElementById('iters');
    const raw = input.value.trim();
    const n = raw === '' ? NaN : Math.floor(Number(raw));
    const iters = Number.isFinite(n) && n >= MIN_ITERS ? n : DEFAULT_ITERS;
    input.value = iters;
    return iters;
  }

  function equation(w, nf) {
    let lhs = 'ŷ = b';
    for (let i = 0; i < nf; i++) {
      lhs += ` + w<sub>${i + 1}</sub>x<sub>${i + 1}</sub>`;
    }

    let rhs = w[nf].toFixed(2);
    for (let i = 0; i < nf; i++) {
      rhs += (w[i] < 0 ? ' − ' : ' + ') + Math.abs(w[i]).toFixed(2) +
             ` x<sub>${i + 1}</sub>`;
    }

    return `${lhs} = ${rhs}`;
  }

  function sseChart(history, xMax) {
    const svgEl = Scatter.svgEl;
    const W = 430, H = 240, m = { l: 52, r: 12, t: 10, b: 36 };
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    const ys = history.map(h => h[1]);
    const yMax = ys.length ? Math.max(...ys) * 1.05 : 15;
    const sx = v => m.l + v / xMax * (W - m.l - m.r);
    const sy = v => H - m.b - v / yMax * (H - m.t - m.b);

    for (const t of Scatter.niceTicks(0, yMax)) {
      svgEl('line', { x1: m.l, x2: W - m.r, y1: sy(t), y2: sy(t), class: 'gridline' }, svg);
      svgEl('text', { x: m.l - 6, y: sy(t) + 3, 'text-anchor': 'end' }, svg).textContent = t;
    }
    for (const t of Scatter.niceTicks(0, xMax)) {
      svgEl('text', { x: sx(t), y: H - m.b + 14, 'text-anchor': 'middle' }, svg).textContent = t;
    }

    svgEl('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'axisline' }, svg);
    svgEl('line', { x1: m.l, x2: m.l, y1: m.t, y2: H - m.b, class: 'axisline' }, svg);
    svgEl('text', { x: (m.l + W) / 2, y: H - 4, 'text-anchor': 'middle' }, svg).textContent = 'iteration';
    svgEl('text', {
      x: 12,
      y: (m.t + H - m.b) / 2,
      'text-anchor': 'middle',
      transform: `rotate(-90 12 ${(m.t + H - m.b) / 2})`,
    }, svg).textContent = 'training error (sse)';

    if (history.length) {
      svgEl('path', {
        d: 'M' + history.map(h => `${sx(h[0]).toFixed(1)},${sy(h[1]).toFixed(1)}`).join('L'),
        class: 'sse',
      }, svg);
      for (const [it, e] of history) {
        const c = svgEl('circle', { cx: sx(it), cy: sy(e), r: 3, fill: 'var(--accent)' }, svg);
        svgEl('title', {}, c).textContent = `iteration ${it}: sse ${e.toFixed(3)}`;
      }
    }
    return svg;
  }

  function trainingAccuracy(w) {
    const C = DATA.cTrain;
    const nf = X.length;
    let correct = 0;
    for (let k = 0; k < C.length; k++) {
      let a = w[nf];
      for (let f = 0; f < nf; f++) a += w[f] * X[f][k];
      const predicted = a > 0 ? 1 : 0;
      if (predicted === C[k]) correct++;
    }
    return { correct, total: C.length };
  }

  function drawBoundary(svg, sx, sy, xd, yd) {
    DecisionBoundary.draw(svg, sx, sy, xd, yd,
                          model.w[0], model.w[1], model.w[model.nf]);
  }

  function render() {
    const empty = document.getElementById('trainEmpty');
    const widget = document.getElementById('trainWidget');
    const out = document.getElementById('trainOut');
    const trainBtn = document.getElementById('trainBtn');
    const stopBtn = document.getElementById('stopBtn');
    const resetBtn = document.getElementById('resetBtn');
    const note = document.getElementById('trainNote');
    if (!empty || !widget || !out || !trainBtn || !stopBtn || !resetBtn || !note) return;

    empty.hidden = !!X;
    widget.hidden = !X;
    if (!X) {
      out.innerHTML = '';
      notify();
      return;
    }

    const m = model;
    if (!m) {
      notify();
      return;
    }

    const busy = m.status === 'training';
    trainBtn.disabled = busy;
    trainBtn.textContent = busy ? 'Training…' : 'Train';
    stopBtn.disabled = !busy;

    if (busy) {
      note.textContent = `training… iteration ${m.iter} of ${m.iters} — watch the error fall`;
    } else if (m.status === 'init') {
      note.textContent = 'The weights are randomly initialised — press Train to begin gradient descent.';
    } else if (m.stopped) {
      note.textContent = `stopped at iteration ${m.iter} of ${m.iters} — press Train to continue.`;
    } else {
      const n = m.iter;
      note.textContent = `training complete after ${n} iteration${n === 1 ? '' : 's'}.`;
    }

    out.innerHTML = '';

    const visuals = document.createElement('div');
    visuals.className = 'panelgrid';
    visuals.appendChild(sseChart(m.history, m.iters));
    visuals.appendChild(Scatter.render(
      Array.from(X[0]), Array.from(X[1]), DATA.cTrain, 'x₁', 'x₂', drawBoundary));
    out.appendChild(visuals);

    const eq = document.createElement('p');
    eq.className = 'eqline';
    eq.innerHTML = equation(m.w, m.nf);
    out.appendChild(eq);

    const { correct, total } = trainingAccuracy(m.w);
    const stat = document.createElement('div');
    stat.className = 'stat';
    stat.innerHTML = `<div class="big">${(100 * correct / total).toFixed(1)}%</div>
      <div class="sub">of the training set correctly classified — ${correct} of ${total} images</div>`;
    out.appendChild(stat);
    notify();
  }

  function stopTraining() {
    if (model && model.status === 'training') model.stop = true;
  }

  function resetTraining() {
    if (!X) return;
    model = freshModel(X.length);
    model.iters = readIters();
    render();
  }

  function train() {
    if (!X || !model || model.status === 'training') return;

    const iters = readIters();

    /* A finished run has no budget left, and a stopped run cannot continue
     * with a budget at or below the iterations it has already done — either
     * way we start over, so m.iter can never exceed m.iters. */
    if ((model.status === 'done' && !model.stopped) || iters <= model.iter) {
      model = freshModel(X.length);
    }

    const m = model;
    const eta = readEta();
    m.iters = iters;
    m.status = 'training';
    m.stop = false;
    m.stopped = false;

    const recEvery = Math.max(Math.floor(m.iters / 100), 1);
    const startIter = m.iter;
    let frameCount = 0;

    function frame() {
      if (model !== m) return;                     // features changed mid-run

      frameCount++;
      const target = Math.min(m.iters, startIter + Math.floor(frameCount * ANIM_RATE / 60));
      while (m.iter < target) {
        /* sigmoidStep returns the error of the weights *before* applying its
         * update, so the step that raises iter to n+1 measures w_n: label
         * that point n, i.e. the state before that iteration. */
        const label = m.iter;
        m.iter++;
        const sse = sigmoidStep(X, DATA.cTrain, eta, m.w);
        if (label <= 30 || label % recEvery === 0) {
          m.history.push([label, sse]);
        }
      }

      /* The loop only ever measures states before an update, so a finished run
       * would stop at iters-1 — measure the state after the final update once
       * to close the chart at iters. Idempotent across frames and resumes. */
      if (m.iter >= m.iters) {
        const last = m.history.length ? m.history[m.history.length - 1][0] : -1;
        if (last < m.iters) {
          m.history.push([m.iters, sigmoidSSE(X, DATA.cTrain, m.w)]);
        }
      }

      if (m.stop) {
        m.stop = false;
        m.stopped = true;
        m.status = 'done';
        render();
        return;
      }

      if (m.iter < m.iters) {
        if (frameCount % 3 === 0) render();
        requestAnimationFrame(frame);
      } else {
        m.status = 'done';
        render();
      }
    }

    render();
    requestAnimationFrame(frame);
  }

  function init() {
    if (!document.getElementById('trainOut')) return;

    document.getElementById('trainBtn').addEventListener('click', train);
    document.getElementById('stopBtn').addEventListener('click', stopTraining);
    document.getElementById('resetBtn').addEventListener('click', resetTraining);

    Features.onChange(features => {
      X = features;
      model = X ? freshModel(X.length) : null;
      render();
    });
  }

  global.Training = {
    onChange(fn) {
      listeners.push(fn);
      fn(model, X);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
