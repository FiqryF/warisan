import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function login(page: Page) {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-user@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}
test("server countdown, accessible warning, continue and simultaneous logout", async ({
  page,
  context,
}, info) => {
  test.setTimeout(90000);
  await login(page);
  const peer = await context.newPage();
  await peer.goto("/beranda");
  await peer.waitForLoadState("networkidle");
  await page.bringToFront();
  let left = 300000;
  await page.route("**/api/v1/auth/session", async (route) => {
    if (route.request().method() === "POST") left = 7200000;
    await route.fulfill({
      json: { data: { generation: "user", remaining_ms: left } },
    });
  });
  await page.reload();
  const dialog = page.getByRole("dialog", {
    name: "Sesi Anda akan segera berakhir",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("timer")).toHaveText(/0[45]:\d\d/);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath("warning-" + width + ".png"),
    });
  }
  expect(
    (
      await new AxeBuilder({ page }).include("dialog[open]").analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
  await page.getByRole("button", { name: "Lanjutkan Sesi" }).click();
  await expect(dialog).toBeHidden();
  left = 300000;
  await page.reload();
  await page.getByRole("button", { name: "Keluar Sekarang" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(peer).toHaveURL(/\/masuk/);
  await peer.screenshot({ path: info.outputPath("logout-peer.png") });
});
test("expired notice and new login", async ({ page }, info) => {
  await page.goto("/masuk?status=expired");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.getByText("Sesi Anda telah berakhir")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath("expired-" + width + ".png"),
    });
  }
  await login(page);
  await page.screenshot({ path: info.outputPath("login-again.png") });
});
test("restored expired cookies fail APIs, protected pages and reload", async ({
  browser,
  baseURL,
}) => {
  const exp = Math.floor(Date.now() / 1000) + 1200;
  const encode = (input: object) =>
    Buffer.from(JSON.stringify(input)).toString("base64url");
  const token = [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({
      exp,
      sub: "2bd7b990-89d3-42db-8aad-fe2a3b8129c1",
      session_id: "1387b577-9db4-4534-98bc-d62017a09d12",
    }),
    Buffer.from("phase75:expired").toString("base64url"),
  ].join(".");
  const cookies = [
    "sb-oauthfixture-auth-token",
    "sb-dodcgsuvunvkeihxmtmi-auth-token",
  ].map((name) => ({
    name,
    url: String(baseURL),
    value:
      "base64-" +
      encode({
        access_token: token,
        expires_at: exp,
        refresh_token: "fixture-expired",
      }),
    httpOnly: true,
  }));
  // Native POST isolates Server Action enforcement from browser timers.
  const native = await browser.newContext({ javaScriptEnabled: false });
  try {
    const validToken = token
      .split(".")
      .slice(0, 2)
      .concat(Buffer.from("synthetic-auth-ui-fixture").toString("base64url"))
      .join(".");
    await native.addCookies(
      cookies.map((cookie) => ({
        ...cookie,
        value:
          "base64-" +
          encode({
            access_token: validToken,
            expires_at: exp,
            refresh_token: "fixture-consent",
          }),
      })),
    );
    const form = await native.newPage();
    await form.goto("/lengkapi-pendaftaran");
    const boxes = form.getByRole("checkbox");
    await expect(boxes).toHaveCount(3);
    for (const box of await boxes.all()) await box.check();
    await native.addCookies(cookies);
    await form.getByRole("button", { name: "Simpan dan lanjutkan" }).click();
    await expect(form).toHaveURL(/masuk\?status=expired/);
  } finally {
    await native.close();
  }
  const restored = await browser.newContext();
  try {
    await restored.addCookies(cookies);
    const response = await restored.request.get("/api/v1/profiles/me");
    expect(response.status()).toBe(401);
    expect((await response.json()).error.code).toBe("SESSION_EXPIRED");
    await restored.addCookies(cookies);
    const page = await restored.newPage();
    await page.goto("/beranda");
    await expect(page).toHaveURL(/masuk\?status=expired/);
    await page.reload();
    await expect(page.getByText("Sesi Anda telah berakhir")).toBeVisible();
  } finally {
    await restored.close();
  }
});

test("passive tab, activity synchronization, resume and automatic expiry", async ({
  page,
  context,
}, info) => {
  test.setTimeout(60000);
  await login(page);
  const other = await context.newPage();
  await other.goto("/beranda");
  await other.waitForLoadState("networkidle");
  await page.bringToFront();
  let remaining = 360000,
    writes = 0;
  await page.clock.install();
  await page.route("**/api/v1/auth/session", async (route) => {
    if (route.request().method() === "POST") {
      writes++;
      remaining = 7200000;
    }
    if (!remaining) {
      await route.fulfill({
        status: 401,
        json: { error: { code: "SESSION_EXPIRED" } },
      });
      return;
    }
    await route.fulfill({
      json: { data: { remaining_ms: remaining, generation: "user" } },
    });
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  const modal = page.getByRole("dialog", {
    name: "Sesi Anda akan segera berakhir",
  });
  await expect(modal).toBeHidden();
  await page.clock.fastForward(61000);
  await expect(modal).toBeVisible();
  expect(writes).toBe(0);
  remaining = 7200000;
  const activity = other.waitForResponse(
    (res) =>
      res.url().endsWith("/auth/session") && res.request().method() === "POST",
  );
  await other.bringToFront();
  await other.keyboard.press("Tab");
  expect((await activity).ok()).toBe(true);
  await expect(modal).toBeHidden();
  await page.bringToFront();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  await expect.poll(() => writes).toBe(1);
  await page.evaluate(() => localStorage.setItem("warisan-session", "invalid"));
  remaining = 300000;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(modal).toBeVisible();
  await context.clearCookies();
  remaining = 0;
  await page.clock.fastForward(301000);
  await expect(page).toHaveURL(/masuk\?status=expired/);
  await page.goBack();
  await expect(
    page
      .locator(".home-explore")
      .getByRole("heading", { name: "Kampung Naga", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("back-after-expiry.png") });
});

test("trusted touch records activity but a synthetic click does not", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await context.newPage();
    await login(page);
    await page.waitForLoadState("networkidle");
    let writes = 0;
    page.on("request", (req) => {
      if (req.url().endsWith("/auth/session") && req.method() === "POST")
        writes++;
    });
    await page.evaluate(() => document.body.click());
    expect(writes).toBe(0);
    await page.touchscreen.tap(8, 150);
    await expect.poll(() => writes).toBe(1);
  } finally {
    await context.close();
  }
});
