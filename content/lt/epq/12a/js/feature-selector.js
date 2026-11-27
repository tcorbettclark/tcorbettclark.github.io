/* Feature selector for the 12a unit.
 *
 * Draws the mean neutral and mean smiling faces, and lets the learner draw up
 * to two rectangles on either face. The selected rectangles are exposed to
 * later sections (the feature-space plot and the hand-fitted classifier) via
 * FeatureSelector.getRects() and the "featureschange" document event.
 */
(function (global) {
  const SIZE = 128;
  const ZOOM = 2;
  const GAP = 8;
  const MAX_SLOTS = 8;
  const SLOT_COLORS = ['#ff3b30', '#ffcc00', '#34c759', '#00c7be',
                       '#0a84ff', '#bf5af2', '#ffffff', '#000000'];
  const REFERENCE_RECTS = [[43, 83, 48, 87], [61, 86, 65, 95],
                           [38, 40, 42, 49], [23, 70, 35, 82]];

  const state = {
    slots: new Array(MAX_SLOTS).fill(null),
    active: 0,
    drag: null,
    imgs: {},
  };
  const instances = [];

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = url;
    });
  }

  /* Map a canvas point to single-face coords, and record which face it is on. */
  function facePoint(p) {
    const right = p.x >= SIZE * ZOOM + GAP / 2;
    const x = (p.x - (right ? SIZE * ZOOM + GAP : 0)) / ZOOM;
    const y = p.y / ZOOM;
    return {
      x: Math.min(Math.max(x, 0), SIZE - 1),
      y: Math.min(Math.max(y, 0), SIZE - 1),
      right,
    };
  }

  function dragRect() {
    const a = state.drag.a, b = state.drag.b;
    return [Math.round(Math.min(a.x, b.x)), Math.round(Math.min(a.y, b.y)),
            Math.round(Math.max(a.x, b.x)), Math.round(Math.max(a.y, b.y))];
  }

  function createSelector(ids) {
    const cv = document.getElementById(ids.canvas);
    const chips = document.getElementById(ids.chips);
    if (!cv || !chips) return;

    const inst = { cv, chips, max: ids.max };
    instances.push(inst);
    cv.width = SIZE * ZOOM * 2 + GAP;
    cv.height = SIZE * ZOOM;

    const pos = ev => {
      const b = cv.getBoundingClientRect();
      return { x: ev.clientX - b.left, y: ev.clientY - b.top };
    };

    cv.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      cv.setPointerCapture(ev.pointerId);
      cv.focus();
      if (state.active >= inst.max) {
        state.active = 0;
        renderChips();
      }
      const a = facePoint(pos(ev));
      state.drag = { a, b: a, right: a.right };
      drawSelectors();
    });

    cv.addEventListener('pointermove', ev => {
      if (!state.drag) return;
      const b = facePoint(pos(ev));
      b.right = state.drag.right;                    // clamp to the starting face
      if (b.right !== facePoint(pos(ev)).right) {
        b.x = state.drag.right ? 0 : SIZE - 1;
      }
      state.drag.b = b;
      drawSelectors();
    });

    cv.addEventListener('pointerup', () => {
      if (!state.drag) return;
      const r = dragRect();
      state.drag = null;
      if (r[2] - r[0] >= 1 && r[3] - r[1] >= 1) {
        state.slots[state.active] = r;
        rectsChanged();
      }
      drawSelectors();
    });

    cv.addEventListener('keydown', ev => {
      if (ev.key >= '1' && ev.key <= '8' && +ev.key <= inst.max) {
        state.active = +ev.key - 1;
        renderChips();
        drawSelectors();
      } else if (ev.key === 'd' || ev.key === 'Backspace') {
        clearSlot(state.active);
      }
    });

    const loadRef = ids.loadRef && document.getElementById(ids.loadRef);
    if (loadRef) {
      loadRef.addEventListener('click', () => {
        state.slots = new Array(MAX_SLOTS).fill(null);
        REFERENCE_RECTS.slice(0, inst.max).forEach((r, i) => {
          state.slots[i] = r.slice();
        });
        state.active = 0;
        rectsChanged();
      });
    }

    const clearAll = ids.clearAll && document.getElementById(ids.clearAll);
    if (clearAll) {
      clearAll.addEventListener('click', () => {
        state.slots = new Array(MAX_SLOTS).fill(null);
        state.active = 0;
        rectsChanged();
      });
    }
  }

  function drawSelectors() {
    for (const inst of instances) {
      const ctx = inst.cv.getContext('2d');
      ctx.clearRect(0, 0, inst.cv.width, inst.cv.height);
      ctx.drawImage(state.imgs.mu0, 0, 0, SIZE * ZOOM, SIZE * ZOOM);
      ctx.drawImage(state.imgs.mu1, SIZE * ZOOM + GAP, 0, SIZE * ZOOM, SIZE * ZOOM);

      const strokeRect = (r, color, lw, dashed) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.setLineDash(dashed ? [5, 4] : []);
        for (const off of [0, SIZE * ZOOM + GAP]) {
          ctx.strokeRect(off + r[0] * ZOOM + 0.5, r[1] * ZOOM + 0.5,
                         (r[2] - r[0] + 1) * ZOOM - 1,
                         (r[3] - r[1] + 1) * ZOOM - 1);
        }
      };

      state.slots.forEach((r, i) => {
        if (r) strokeRect(r, SLOT_COLORS[i], i === state.active ? 2.5 : 1.5, false);
      });
      if (state.drag) {
        strokeRect(dragRect(), SLOT_COLORS[state.active], 2, true);
      }
      ctx.setLineDash([]);
    }
  }

  function clearSlot(i) {
    state.slots[i] = null;
    rectsChanged();
  }

  function renderChips() {
    for (const inst of instances) {
      inst.chips.innerHTML = '';
      for (let i = 0; i < inst.max; i++) {
        const r = state.slots[i];
        const b = document.createElement('button');
        b.className = 'chip' + (r ? '' : ' empty');
        b.setAttribute('aria-pressed', String(i === state.active));
        b.innerHTML = `<span class="sw" style="background:${SLOT_COLORS[i]}"></span>${i + 1}` +
                      (r ? ' <span class="clear" title="clear this feature">×</span>' : '');
        b.addEventListener('click', ev => {
          if (ev.target.classList.contains('clear')) {
            clearSlot(i);
          } else {
            state.active = i;
            renderChips();
            drawSelectors();
          }
        });
        inst.chips.appendChild(b);
      }
    }
  }

  function activeRects() {
    return state.slots.filter(Boolean).map(r => r.slice());
  }

  function rectsChanged() {
    renderChips();
    drawSelectors();
    document.dispatchEvent(new CustomEvent('featureschange', {
      detail: { rects: activeRects() },
    }));
  }

  async function init() {
    const cv = document.getElementById('selCanvas');
    if (!cv) return;

    const [mu0, mu1] = await Promise.all([
      loadImage('images/mean-neutral.png'),
      loadImage('images/mean-smiling.png'),
    ]);
    state.imgs = { mu0, mu1 };

    createSelector({
      canvas: 'selCanvas',
      chips: 'chips',
      loadRef: 'loadRef',
      clearAll: 'clearAll',
      max: 2,
    });
    rectsChanged();
  }

  global.FeatureSelector = { getRects: activeRects };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
