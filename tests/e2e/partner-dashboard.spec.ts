import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-13-partner-dashboard",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function loginAs(page: Page, email: string, expectedUrl: RegExp) {
  await page.goto("/masuk");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(expectedUrl);
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function assertAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe.serial("Phase 7.13 — Partner Dashboard E2E", () => {
  test("role guards (guest & user rejected) + full verified Partner Dashboard journey + mobile & WCAG 2.2 AA", async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);

    // 1. Guest API guards -> 401
    expect((await page.request.get("/api/v1/partner/overview")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/partner/profile")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/partner/cultures")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/partner/learning")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/partner/programs")).status()).toBe(
      401,
    );
    expect(
      (await page.request.get("/api/v1/partner/transactions")).status(),
    ).toBe(401);
    expect(
      (await page.request.get("/api/v1/partner/statistics")).status(),
    ).toBe(401);

    // 2. Regular User cannot access /mitra or Partner APIs -> 403 / /akses-ditolak
    const userCtx = await browser.newContext();
    const userPage = await userCtx.newPage();
    await loginAs(userPage, "fixture-applicant@example.invalid", /\/beranda$/);
    await userPage.goto("/mitra");
    await expect(userPage).toHaveURL(/\/akses-ditolak/);
    expect(
      (await userPage.request.get("/api/v1/partner/overview")).status(),
    ).toBe(403);
    await userCtx.close();

    // 3. Login as Verified Partner (mentor-angklung) -> directed to /mitra
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, "fixture-mentor-angklung@example.invalid", /\/mitra$/);

    // 3a. Ringkasan Dashboard (/mitra)
    await expect(
      page.getByRole("heading", { level: 1, name: /Ringkasan Dasbor Mitra/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-mitra-overview-desktop.png"),
      fullPage: true,
    });

    // 3b. Profil & Verifikasi Mitra (/mitra/profil)
    await page.goto("/mitra/profil");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Profil & Verifikasi Mitra/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-mitra-profil.png"),
      fullPage: true,
    });

    // 3c. Pengelolaan Konten Budaya (/mitra/konten-budaya)
    await page.goto("/mitra/konten-budaya");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pengelolaan Konten Budaya/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-mitra-konten-budaya.png"),
      fullPage: true,
    });

    // 3d. Pengelolaan Materi Pembelajaran (/mitra/pembelajaran)
    await page.goto("/mitra/pembelajaran");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pengelolaan Materi Pembelajaran/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-mitra-pembelajaran.png"),
      fullPage: true,
    });

    // 3e. Pengelolaan Peserta (/mitra/peserta)
    await page.goto("/mitra/peserta");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pusat Pengelolaan Peserta/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-mitra-peserta.png"),
      fullPage: true,
    });

    // 3f. Evaluasi & Validasi Kompetensi (/mitra/evaluasi)
    await page.goto("/mitra/evaluasi");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Evaluasi & Validasi Kompetensi/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-mitra-evaluasi.png"),
      fullPage: true,
    });

    // 3g. Transaksi & Penghasilan (/mitra/transaksi) — Sandbox transparency banner visible
    await page.goto("/mitra/transaksi");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Transaksi & Penghasilan Mitra/i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/Midtrans Snap Sandbox/i)).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-mitra-transaksi.png"),
      fullPage: true,
    });

    // 3h. Statistik & Dampak Pelestarian (/mitra/statistik)
    await page.goto("/mitra/statistik");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Statistik Operasional & Dampak Pelestarian/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-mitra-statistik.png"),
      fullPage: true,
    });

    // 3i. Notifikasi Mitra (/mitra/notifikasi)
    await page.goto("/mitra/notifikasi");
    await expect(
      page.getByRole("heading", { level: 1, name: /Notifikasi Mitra/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4. Mobile viewport (390x844) + bottom navigation check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/mitra");
    await expect(
      page.getByRole("navigation", { name: "Navigasi mitra mobile" }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-mitra-mobile-390.png"),
      fullPage: true,
    });
  });
});
