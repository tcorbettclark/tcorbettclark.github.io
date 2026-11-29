/* The browser LSTM's core: the library, the data, and nothing else.
 *
 * Every page loads this once. A model is fetched on first use and kept for the life of the
 * page, so no file is fetched twice however many widgets ask for it.
 */
"use strict";

window.Models = (function () {
  const root = "models";
  const cache = new Map();

  function fetchJSON(file) {
    return fetch(`${root}/${file}`).then((response) => {
      if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
      return response.json();
    });
  }

  function loadModel(tokenization) {
    const key = `model:${tokenization}`;
    if (!cache.has(key)) {
      cache.set(
        key,
        fetchJSON(`${tokenization}.json`).then((data) => BrowserLM.createModel(data))
      );
    }
    return cache.get(key);
  }

  /* Put a loading failure where the reader can see it, rather than only in the console. */
  function showLoadError(element, error) {
    element.textContent = `Could not load: ${error.message}`;
  }

  return { loadModel, showLoadError };
})();
