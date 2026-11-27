/* Data section tabs for the 12a unit.
 *
 * Shows the labelled training set, and keeps the test set locked until the
 * testing step, so that the features cannot be chosen with the test images
 * in view.
 */
(function () {
  const TRAIN_SHEET = 'images/train-sheet.png';

  function showTab(which) {
    const train = which === 'train';
    const tabTrain = document.getElementById('tabTrain');
    const tabTest = document.getElementById('tabTest');
    const montage = document.getElementById('montageData');
    if (!tabTrain || !tabTest || !montage) return;

    tabTrain.setAttribute('aria-pressed', String(train));
    tabTest.setAttribute('aria-pressed', String(!train));

    if (!train) {
      montage.className = '';
      montage.innerHTML = `<div class="placeholder">
        <strong>🔒 The test set is locked.</strong>
        The test images play the role of <em>brand-new faces</em> the classifier has
        never seen, so they must stay hidden while you choose your features and train.
        If you peeked at them now, you might — even without meaning to — pick features
        that suit these particular images, and the accuracy later would look better
        than the classifier really is. You will see every test image, and how your
        classifier does on each one, when you test in Step 5.</div>`;
      return;
    }

    montage.className = 'montage';
    FacesMontage.render(montage, {
      n: DATA.nTrain,
      cols: DATA.cols,
      classes: DATA.cTrain,
      sheet: TRAIN_SHEET,
    });
  }

  function init() {
    const tabTrain = document.getElementById('tabTrain');
    const tabTest = document.getElementById('tabTest');
    if (!tabTrain || !tabTest) return;

    tabTrain.addEventListener('click', () => showTab('train'));
    tabTest.addEventListener('click', () => showTab('test'));
    showTab('train');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
