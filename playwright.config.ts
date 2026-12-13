import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

/**
 * `landing.spec.ts` needs nothing but the app. `happy-path.spec.ts` needs a
 * real database (use a throwaway Neon branch) and runs the mock payment provider.
 * Skip the database test with:  E2E_SKIP_DB=1 pnpm test:e2e
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Optional: use an already-installed Chromium instead of `playwright install`.
        launchOptions: {
          executablePath: process.env.PW_CHROMIUM_PATH || undefined,
          args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
        },
      },
    },
  ],
  webServer: {
    command: process.env.CI ? "pnpm start" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { PAYMENT_PROVIDER: "mock", KYC_PROVIDER: "mock", BETTER_AUTH_URL: baseURL, NEXT_PUBLIC_APP_URL: baseURL },
  },
});
