/* Generic face-montage renderer for the 12a unit.
 *
 * A montage is a grid of labelled tiles cut from a spritesheet. Keeping this
 * separate from the tab logic means the same renderer can be reused later for
 * the test results, where each tile carries a prediction instead of a label.
 */
(function (global) {
  const DEFAULT_LABELS = ['neutral', 'smiling'];
  const TILE = 64;

  function render(el, options) {
    const { n, cols, classes, sheet, labels = DEFAULT_LABELS,
            texts, cssClasses } = options;
    const rows = Math.ceil(n / cols);
    el.innerHTML = '';

    for (let k = 0; k < n; k++) {
      const r = Math.floor(k / cols);
      const c = k % cols;
      const label = texts ? texts[k] : labels[classes[k]];
      const cssClass = cssClasses ? cssClasses[k] : label;

      const tile = document.createElement('div');
      tile.className = 'tile';

      const lbl = document.createElement('div');
      lbl.className = `lbl ${cssClass}`;
      lbl.textContent = label;

      const img = document.createElement('div');
      img.className = 'img';
      img.style.backgroundImage = `url(${sheet})`;
      img.style.backgroundSize = `${cols * TILE}px ${rows * TILE}px`;
      img.style.backgroundPosition = `-${c * TILE}px -${r * TILE}px`;

      tile.append(lbl, img);
      el.appendChild(tile);
    }
  }

  global.FacesMontage = { render };
})(window);
