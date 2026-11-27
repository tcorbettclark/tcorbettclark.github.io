/* Shared feature pipeline for the 12a unit.
 *
 * Decodes the training and test spritesheets once, recomputes the
 * mean-grey-level features whenever the selected rectangles change, and
 * notifies subscribers. Features.get()/getTest() return null until two
 * rectangles have been selected.
 */
(function (global) {
  const listeners = [];
  let grayTrain = null;
  let grayTest = null;
  let rects = [];
  let currentTrain = null;
  let currentTest = null;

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

  function compute(gray, n) {
    if (!gray || rects.length < 2) return null;
    return rectFeats(gray, DATA.cols * DATA.size, n,
                     DATA.cols, DATA.size, rects);
  }

  function publish() {
    currentTrain = compute(grayTrain, DATA.nTrain);
    currentTest = compute(grayTest, DATA.nTest);
    for (const fn of listeners) fn(currentTrain, currentTest);
  }

  function onFeaturesChange(ev) {
    rects = ev.detail.rects;
    publish();
  }

  function onChange(fn) {
    listeners.push(fn);
    fn(currentTrain, currentTest);
  }

  async function init() {
    document.addEventListener('featureschange', onFeaturesChange);
    rects = global.FeatureSelector ? global.FeatureSelector.getRects() : [];

    const [train, test] = await Promise.all([
      loadImage('images/train-sheet.png'),
      loadImage('images/test-sheet.png'),
    ]);
    grayTrain = toGray(train);
    grayTest = toGray(test);
    publish();
  }

  global.Features = {
    get: () => currentTrain,
    getTest: () => currentTest,
    onChange,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
