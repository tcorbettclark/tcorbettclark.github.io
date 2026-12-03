/* Playwright configuration for the EPQ smoke tests.
 *
 * The tests drive the site served by awg.py's own development server, so that
 * docs/ is known to be current and the tests see the same pages a reader does.
 * global-setup.js fails with an explanation if that server is not running.
 */
const { defineConfig, devices } = require("@playwright/test");

// awg.toml serves on 0.0.0.0:8000, using the mkcert pair in the project root
// when it finds one, so the default is HTTPS.
const BASE_URL = process.env.EPQ_BASE_URL || "https://localhost:8000";

module.exports = defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.js",
  testIgnore: ["node_modules/**"],
  globalSetup: require.resolve("./global-setup.js"),
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,   // the dev server's certificate is not in the test CA trust store
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
