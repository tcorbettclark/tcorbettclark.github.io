/* Loads the browser LSTM models and keeps each one for the life of the page.
 *
 * A model is fetched on first use, so the character and word models are each downloaded
 * once however many widgets ask for them.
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
