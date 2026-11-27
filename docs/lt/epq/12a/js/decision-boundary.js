/* Decision-boundary overlay for the 12a feature plots.
 *
 * Draws the line w1*x1 + w2*x2 + b = 0 and two perpendicular arrows showing
 * which side is classified smiling (positive) and neutral (negative).
 */
(function (global) {
  function sideArrows(svg, sx, sy, xd, yd, w1, w2, b) {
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

  function draw(svg, sx, sy, xd, yd, w1, w2, b) {
    const svgEl = Scatter.svgEl;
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
    sideArrows(svg, sx, sy, xd, yd, w1, w2, b);
  }

  global.DecisionBoundary = { draw };
})(window);
