import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:26474",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev -- --port 26474 --strictPort",
    url: "http://127.0.0.1:26474/tests/harness/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
