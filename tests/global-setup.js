/* Fail early, and with one clear message, if awg.py's development server is
 * not running.
 *
 * The tests deliberately do not start a server of their own: they run against
 * the one awg.py serves while it watches content/, so `docs/` is known to be
 * current and the tests see the same pages the reader does.
 */
const http = require("node:http");
const https = require("node:https");

/** GET a URL, ignoring TLS verification: the dev server uses an mkcert pair. */
function probe(url) {
  const client = url.startsWith("https:") ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.get(url, { rejectUnauthorized: false, timeout: 5000 }, (response) => {
      response.resume();
      resolve(response.statusCode);
    });
    request.on("timeout", () => request.destroy(new Error("timed out")));
    request.on("error", reject);
  });
}

module.exports = async function globalSetup(config) {
  const baseURL = config.projects[0].use.baseURL;
  const url = new URL("/lt/epq/12a/", baseURL).href;
  try {
    const status = await probe(url);
    if (status !== 200) throw new Error(`HTTP ${status}`);
  } catch (error) {
    throw new Error(
      [
        `No development server answered at ${url} (${error.message}).`,
        "",
        "Run awg.py before the tests: its server rebuilds on save and serves the",
        "output directory, so the tests check exactly what you see in the browser.",
        "",
        `Expected the server on port 8000 (see awg.toml). If yours runs elsewhere,`,
        "set EPQ_BASE_URL, e.g. EPQ_BASE_URL=http://localhost:9000 npm test",
      ].join("\n")
    );
  }
};
