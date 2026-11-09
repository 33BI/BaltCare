import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 2 : 0,
  reporter: process.env["CI"] ? "github" : "list",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    {
      name: "desktop",
      testIgnore: /(clinic|admin|engagement|hardening).spec.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      testIgnore: /(clinic|admin|engagement|hardening).spec.ts/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "clinic-desktop",
      testMatch: /(clinic|admin|engagement|hardening).spec.ts/,
      dependencies: ["desktop", "mobile"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "clinic-mobile",
      testMatch: /(clinic|admin|engagement|hardening).spec.ts/,
      dependencies: ["desktop", "mobile"],
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: `pnpm exec next start --port ${port}`,
    url: `${baseURL}/en`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_APP_URL: baseURL,
      AUTH_RATE_LIMIT_ENABLED: "false",
      MAP_STYLE_URL: "https://maps.example.test/style.json",
    },
  },
});
