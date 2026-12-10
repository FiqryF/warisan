import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/playwright",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    env: {
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "https://oauthfixture.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_playwright_fixture",
      SUPABASE_SECRET_KEY: "sb_secret_playwright_fixture",
      AUTH_FLOW_SECRET: "a".repeat(64),
      NODE_OPTIONS: [
        process.env.NODE_OPTIONS,
        "--import=./tests/e2e/auth-transport.mjs",
      ]
        .filter(Boolean)
        .join(" "),
    },
    timeout: 60_000,
  },
});
