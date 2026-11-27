/* Feature-space visualisation for the 12a unit.
 *
 * Turns the rectangles selected on the mean faces into mean-grey-level
 * features for every training image, then plots the first two features as a
 * scatter plot. With one rectangle selected it shows a 1-D strip instead.
 */
(function (global) {
  const LABELS = ['neutral', 'smiling'];
  const SVGNS = 'http://www.w3.org/2000/svg';

  let gray = null;
  let rects = [];
  let ready = false;

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = url;
    });
  }

  function toGray(im) {
    const c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0);
    const px = ctx.getImageData(0, 0, im.width, im.height).data;
    const g = new Float64Array(im.width * im.height);
    for (let i = 0; i < g.length; i++) g[i] = px[i * 4] / 255;
    return g;
  }

  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function niceTicks(lo, hi, n = 3) {
    const span = hi - lo || 1;
    const step = Math.pow(10, Math.floor(Math.log10(span / n)));
    const s = [1, 2, 5, 10].map(m => m * step).find(m => span / m <= n + 1) || step * 10;
    const t = [];
    for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) t.push(+v.toFixed(10));
    return t;
  }

  /* Scatter panel of feature i vs j. */
  function scatterPanel(Xi, Xj, C, nameI, nameJ, extras) {
    const W = 240;
    const H = 240;
    const m = { l: 40, r: 10, t: 8, b: 34 };
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });

    // Feature values are mean grey levels, so both axes are bounded [0, 1].
    const [x0, x1] = [0, 1];
    const [y0, y1] = [0, 1];
    const sx = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r);
    const sy = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);

    for (const t of niceTicks(x0, x1)) {
      svgEl('line', { x1: sx(t), x2: sx(t), y1: m.t, y2: H - m.b, class: 'gridline' }, svg);
      svgEl('text', { x: sx(t), y: H - m.b + 14, 'text-anchor': 'middle' }, svg).textContent = t;
    }
    for (const t of niceTicks(y0, y1)) {
      svgEl('line', { x1: m.l, x2: W - m.r, y1: sy(t), y2: sy(t), class: 'gridline' }, svg);
      svgEl('text', { x: m.l - 5, y: sy(t) + 3, 'text-anchor': 'end' }, svg).textContent = t;
    }

    svgEl('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'axisline' }, svg);
    svgEl('line', { x1: m.l, x2: m.l, y1: m.t, y2: H - m.b, class: 'axisline' }, svg);

    svgEl('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle' }, svg).textContent = nameI;
    const yl = svgEl('text', {
      x: 10,
      y: (m.t + H - m.b) / 2,
      'text-anchor': 'middle',
      transform: `rotate(-90 10 ${(m.t + H - m.b) / 2})`,
    }, svg);
    yl.textContent = nameJ;

    const r = 3.5;
    for (let k = 0; k < C.length; k++) {
      const cx = sx(Xi[k]);
      const cy = sy(Xj[k]);
      const g = svgEl('g', { class: LABELS[C[k]] }, svg);
      if (C[k] === 0) {
        // plus
        svgEl('line', { x1: cx - r, x2: cx + r, y1: cy, y2: cy }, g);
        svgEl('line', { x1: cx, x2: cx, y1: cy - r, y2: cy + r }, g);
      } else {
        // cross
        svgEl('line', { x1: cx - r, x2: cx + r, y1: cy - r, y2: cy + r }, g);
        svgEl('line', { x1: cx - r, x2: cx + r, y1: cy + r, y2: cy - r }, g);
      }
      svgEl('title', {}, g).textContent =
        `${LABELS[C[k]]} #${k + 1}: ${Xi[k].toFixed(3)}, ${Xj[k].toFixed(3)}`;
    }

    if (extras) {
      // Overlays (such as the decision line) are clipped to the plot area.
      const clipId = `panelclip-${scatterPanel.nextClipId = (scatterPanel.nextClipId || 0) + 1}`;
      const cp = svgEl('clipPath', { id: clipId }, svgEl('defs', {}, svg));
      svgEl('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b }, cp);
      const g = svgEl('g', { 'clip-path': `url(#${clipId})` }, svg);
      extras(g, sx, sy, [x0, x1], [y0, y1]);
    }
    return svg;
  }

  function computeFeatures() {
    if (!gray || rects.length < 2) return null;
    return rectFeats(gray, DATA.cols * DATA.size, DATA.nTrain,
                     DATA.cols, DATA.size, rects);
  }

  function render() {
    const empty = document.getElementById('scatterEmptyP');
    const legend = document.getElementById('scatterLegend');
    const panel = document.getElementById('scatter');
    if (!empty || !legend || !panel || !ready) return;

    const X = computeFeatures();
    legend.hidden = !X;
    empty.hidden = !!X;
    panel.innerHTML = '';
    if (!X) return;

    panel.appendChild(scatterPanel(Array.from(X[0]), Array.from(X[1]), DATA.cTrain,
                                   'x₁', 'x₂'));
  }

  function onFeaturesChange(ev) {
    rects = ev.detail.rects;
    render();
  }

  async function init() {
    if (!document.getElementById('scatter')) return;

    rects = global.FeatureSelector ? global.FeatureSelector.getRects() : [];
    document.addEventListener('featureschange', onFeaturesChange);

    const train = await loadImage('images/train-sheet.png');
    gray = toGray(train);
    ready = true;
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
