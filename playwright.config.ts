import { defineConfig } from "@playwright/test";
const baseURL = process.env.JOURNAL_TEST_URL || "http://localhost:3108";
if (!["127.0.0.1", "localhost"].includes(new URL(baseURL).hostname))
  throw new Error("Browser mutation tests only run against localhost.");
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  use: {
    baseURL,
    ignoreHTTPSErrors: new URL(baseURL).protocol === "https:",
    browserName:
      process.env.JOURNAL_TEST_BROWSER === "webkit" ? "webkit" : "chromium",
    channel:
      process.env.JOURNAL_TEST_BROWSER === "webkit" ? undefined : "chrome",
    headless: true,
    trace: "retain-on-failure",
  },
  reporter: [
    ["list"],
    ["html", { outputFolder: "test-results/report", open: "never" }],
  ],
  outputDir: "test-results/runs",
});
