import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "tests/e2e",
  // Keep browser and production-server load stable during full journey tests.
  workers: 2,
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
      MIDTRANS_IS_PRODUCTION: "false",
      MIDTRANS_MERCHANT_ID: "G-PLAYWRIGHT",
      MIDTRANS_SERVER_KEY: "SB-Mid-server-playwright-fixture",
      MIDTRANS_SIGNATURE_SECRET_KEY:
        "playwright-signature-secret-fixture-key-01",
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "SB-Mid-client-playwright-fixture",
      MIDTRANS_NOTIFICATION_URL:
        "https://playwright-fixture.example.invalid/api/v1/payments/midtrans/webhook",
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "playwright-gemini-synthetic-fixture-key",
      GEMINI_CHAT_MODEL: "gemini-3.5-flash-lite",
      GEMINI_EMBEDDING_MODEL: "gemini-embedding-001",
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
