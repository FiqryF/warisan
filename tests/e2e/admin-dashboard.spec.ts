import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-14-admin-dashboard",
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

test.describe.serial("Phase 7.14 — Admin Dashboard E2E", () => {
  test("role guards (guest, user & partner rejected) + full Admin Dashboard journey + mobile & WCAG 2.2 AA", async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);

    // 1. Guest API guards -> 401
    expect((await page.request.get("/api/v1/admin/overview")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/admin/users")).status()).toBe(401);
    expect((await page.request.get("/api/v1/admin/partners")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/admin/cultures")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/admin/courses")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/admin/programs")).status()).toBe(
      401,
    );
    expect(
      (await page.request.get("/api/v1/admin/transactions")).status(),
    ).toBe(401);
    expect(
      (await page.request.get("/api/v1/admin/knowledge-sources")).status(),
    ).toBe(401);
    expect(
      (await page.request.get("/api/v1/admin/ai-monitoring")).status(),
    ).toBe(401);
    expect((await page.request.get("/api/v1/admin/statistics")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/admin/audit-logs")).status()).toBe(
      401,
    );

    // 2. Regular User cannot access /admin or Admin APIs -> 403 / /akses-ditolak
    const userCtx = await browser.newContext();
    const userPage = await userCtx.newPage();
    await loginAs(userPage, "fixture-applicant@example.invalid", /\/beranda$/);
    await userPage.goto("/admin");
    await expect(userPage).toHaveURL(/\/akses-ditolak/);
    expect(
      (await userPage.request.get("/api/v1/admin/overview")).status(),
    ).toBe(403);
    await userCtx.close();

    // 3. Partner cannot access /admin or Admin APIs -> 403 / /akses-ditolak
    const partnerCtx = await browser.newContext();
    const partnerPage = await partnerCtx.newPage();
    await loginAs(
      partnerPage,
      "fixture-mentor-angklung@example.invalid",
      /\/mitra$/,
    );
    await partnerPage.goto("/admin");
    await expect(partnerPage).toHaveURL(/\/akses-ditolak/);
    expect(
      (await partnerPage.request.get("/api/v1/admin/overview")).status(),
    ).toBe(403);
    await partnerCtx.close();

    // 4. Login as Admin -> directed to /admin
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, "fixture-admin@example.invalid", /\/admin$/);

    // 4a. Ringkasan Dashboard Admin (/admin)
    await expect(
      page.getByRole("heading", { level: 1, name: /Ringkasan Dasbor Admin/i }),
    ).toBeVisible();
    const sidebar = page.getByRole("navigation", {
      name: "Navigasi admin desktop",
    });
    await expect(
      sidebar.getByRole("link", { name: "Ringkasan", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.getByRole("button", { name: "Ringkas bilah samping" }).click();
    await expect(
      page.getByRole("button", { name: "Perluas bilah samping" }),
    ).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: "Perluas bilah samping" }).click();
    const bellSummary = page.locator("summary[aria-label^='Notifikasi admin']");
    await bellSummary.click();
    await expect(
      page.getByRole("region", { name: "Perhatian operasional" }),
    ).toBeVisible();
    await bellSummary.click();
    await expect(
      page.getByRole("region", { name: "Perhatian operasional" }),
    ).toBeHidden();
    await expect(
      page
        .getByRole("region", { name: "Konten terbit", exact: true })
        .getByRole("listitem"),
    ).toHaveCount(3);
    await expect(
      page
        .getByRole("region", { name: "Perlu ditinjau" })
        .getByRole("link", { name: /Pengajuan mitra/ }),
    ).toHaveAttribute("href", "/admin/mitra");
    const queue = page.getByRole("region", { name: "Perlu ditinjau" });
    const moderation = queue
      .locator("summary")
      .filter({ hasText: "Moderasi konten" });
    await moderation.press("Enter");
    await expect(
      queue.getByRole("link", { name: "Materi Pembelajaran", exact: true }),
    ).toBeVisible();
    await moderation.press("Enter");
    await expect(
      queue.getByRole("link", { name: "Materi Pembelajaran", exact: true }),
    ).toBeHidden();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-admin-overview-desktop.png"),
    });

    // 4b. Pengelolaan Pengguna (/admin/pengguna)
    await page.goto("/admin/pengguna");
    await expect(
      page.getByRole("heading", { level: 1, name: /Pengelolaan Pengguna/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Paginasi tabel" }),
    ).toBeVisible();
    const sortUserBtn = page.getByRole("button", { name: "Pengguna" });
    await sortUserBtn.click();
    await expect(
      page.getByRole("columnheader", { name: "Pengguna" }),
    ).toHaveAttribute("aria-sort", "ascending");
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-admin-pengguna.png"),
      fullPage: true,
    });

    // 4c. Verifikasi & Pengelolaan Mitra (/admin/mitra)
    await page.goto("/admin/mitra");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Verifikasi & Pengelolaan Mitra/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-admin-mitra.png"),
      fullPage: true,
    });

    // 4d. Moderasi Arsip Budaya (/admin/budaya)
    await page.goto("/admin/budaya");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pengelolaan & Moderasi Arsip Budaya/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-admin-budaya.png"),
      fullPage: true,
    });

    // 4e. Moderasi Materi Pembelajaran (/admin/pembelajaran)
    await page.goto("/admin/pembelajaran");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Moderasi Materi Pembelajaran/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4f. Moderasi Program & Workshop (/admin/kegiatan)
    await page.goto("/admin/kegiatan");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Moderasi Program Regenerasi & Workshop/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4g. Moderasi Ulasan (/admin/ulasan)
    await page.goto("/admin/ulasan");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Moderasi Ulasan & Laporan/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4h. Pengawasan Kompetensi (/admin/kompetensi)
    await page.goto("/admin/kompetensi");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pengawasan Evaluasi & Kompetensi/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4i. Pengawasan Transaksi (/admin/transaksi) — Sandbox transparency banner
    await page.goto("/admin/transaksi");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Transaksi dan pendapatan platform/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/Saldo merupakan dana simulasi/i),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-admin-transaksi.png"),
      fullPage: true,
    });

    // 4j. AI Knowledge Base (/admin/knowledge-base)
    await page.goto("/admin/knowledge-base");
    await expect(
      page.getByRole("heading", { level: 1, name: /AI Knowledge Base/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Tambah Kandidat Sumber" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-admin-knowledge-base.png"),
      fullPage: true,
    });

    // 4k. AI Monitoring (/admin/ai-monitoring)
    await page.goto("/admin/ai-monitoring");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /AI Monitoring & Umpan Balik Operasional/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-admin-ai-monitoring.png"),
      fullPage: true,
    });

    // 4l. Statistik & Dampak Platform (/admin/statistik)
    await sidebar
      .getByRole("link", { name: "Statistik Platform", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Statistik & Dampak Platform/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Budaya terbit per kategori" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Lokasi budaya per provinsi" }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-admin-statistik.png"),
      fullPage: true,
    });
    await page.getByRole("link", { name: "30 Hari Terakhir" }).click();
    await expect(page).toHaveURL(/\?period=30d$/);
    await expect(
      page.getByRole("link", { name: "30 Hari Terakhir" }),
    ).toHaveAttribute("aria-current", "page");
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4m. Audit Logs (/admin/audit-logs)
    await page.goto("/admin/audit-logs");
    await expect(
      page.getByRole("heading", { level: 1, name: /Audit Logs Administrasi/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4n. Pengaturan Platform (/admin/pengaturan)
    await page.goto("/admin/pengaturan");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Pengaturan & Kebijakan Operasional Platform/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "10-admin-pengaturan.png"),
      fullPage: true,
    });

    // 5. Mobile layout and drawer navigation
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin");
    const mobileTrigger = page.getByRole("button", {
      name: "Buka navigasi admin",
    });
    const mobileNav = page.getByRole("navigation", {
      name: "Navigasi admin mobile",
    });
    await expect(mobileNav).toBeHidden();
    await mobileTrigger.click();
    await expect(mobileNav.getByRole("link")).toHaveCount(14);
    await page.keyboard.press("Escape");
    await expect(mobileTrigger).toBeFocused();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-admin-mobile-390.png"),
    });
    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await mobileTrigger.click();
    await mobileNav
      .getByRole("link", { name: "Statistik Platform", exact: true })
      .click();
    await expect(page).toHaveURL(/\/admin\/statistik$/);
    await expect(mobileNav).toBeHidden();
    await assertNoHorizontalOverflow(page);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Statistik & Dampak Platform/i,
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });
});
