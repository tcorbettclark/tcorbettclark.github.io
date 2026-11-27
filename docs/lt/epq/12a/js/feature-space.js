/* Feature-space visualisation for the 12a unit.
 *
 * Plots the two selected features for every training image. The feature
 * values come from the shared Features pipeline; the drawing comes from the
 * shared Scatter module.
 */
(function () {
  function render(X) {
    const empty = document.getElementById('scatterEmptyP');
    const widget = document.getElementById('scatterWidget');
    const panel = document.getElementById('scatter');
    if (!empty || !widget || !panel) return;

    empty.hidden = !!X;
    widget.hidden = !X;
    panel.innerHTML = '';
    if (!X) return;

    panel.appendChild(Scatter.render(Array.from(X[0]), Array.from(X[1]), DATA.cTrain,
                                     'x₁', 'x₂'));
  }

  function init() {
    if (!document.getElementById('scatter')) return;
    Features.onChange(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
