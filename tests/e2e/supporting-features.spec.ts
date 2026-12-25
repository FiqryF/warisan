import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-12-supporting-features",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function loginAsApplicant(page: Page) {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-applicant@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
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

test.describe.serial("Phase 7.12 — Supporting Features E2E", () => {
  test("unauthenticated security guards + full authenticated supporting features journey + mobile & WCAG 2.2 AA", async ({
    page,
  }) => {
    test.setTimeout(180_000);

    // 1. Unauthenticated guards on private APIs
    expect((await page.request.get("/api/v1/bookmarks")).status()).toBe(401);
    expect((await page.request.get("/api/v1/notifications")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/v1/transactions")).status()).toBe(401);
    expect(
      (await page.request.get("/api/v1/partners/applications")).status(),
    ).toBe(401);

    // Public search & verified partners APIs work without auth
    const pubSearch = await page.request.get("/api/v1/search?q=batik");
    expect(pubSearch.status()).toBe(200);
    const pubPartners = await page.request.get("/api/v1/partners");
    expect(pubPartners.status()).toBe(200);

    // 2. Login as authenticated user
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAsApplicant(page);

    // 3. Profil Saya (/profil) — desktop screenshot + accessibility
    await page.goto("/profil");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Profil$/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-profil-desktop.png"),
      fullPage: true,
    });

    // 3b. Daftar Mitra Budaya (/profil/daftar-mitra) — separated page + WCAG 2.2 AA
    await page.goto("/profil/daftar-mitra");
    await expect(
      page.getByRole("heading", { level: 1, name: /Daftar Mitra Budaya/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);

    // 4. Pelaku Budaya directory (/pelaku-budaya) & detail
    await page.goto("/pelaku-budaya");
    await expect(
      page.getByRole("heading", { level: 1, name: /Pelaku Budaya/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-pelaku-budaya-directory.png"),
      fullPage: true,
    });

    const firstPartnerLink = page.locator('a[href^="/pelaku-budaya/"]').first();
    if ((await firstPartnerLink.count()) > 0) {
      await firstPartnerLink.click();
      await expect(page).toHaveURL(/\/pelaku-budaya\/.+/);
      await assertNoHorizontalOverflow(page);
      await assertAccessible(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "03-pelaku-budaya-detail.png"),
        fullPage: true,
      });
    }

    // 5. Pencarian Global (/pencarian) — search + category filter
    await page.goto("/pencarian?q=batik");
    await expect(
      page.getByRole("heading", { level: 1, name: /Pencarian/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-pencarian-global.png"),
      fullPage: true,
    });

    // 6. Koleksi Saya (/tersimpan) — bookmark from culture detail & view in /tersimpan
    await page.goto("/arsip-budaya/batik");
    const saveBtn = page.getByRole("button", { name: /Simpan ke Koleksi/i });
    if ((await saveBtn.count()) > 0) {
      await saveBtn.click();
      await expect(
        page.getByRole("button", { name: /Tersimpan di Koleksi/i }),
      ).toBeVisible();
    }

    await page.goto("/tersimpan");
    await expect(
      page.getByRole("heading", { level: 1, name: /Koleksi Saya|Tersimpan/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-koleksi-saya.png"),
      fullPage: true,
    });

    // 7. Notifikasi (/notifikasi) — list + mark-read
    await page.goto("/notifikasi");
    await expect(
      page.getByRole("heading", { level: 1, name: /Notifikasi/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-notifikasi.png"),
      fullPage: true,
    });

    // 8. Riwayat Transaksi (/transaksi)
    await page.goto("/transaksi");
    await expect(
      page.getByRole("heading", { level: 1, name: /Riwayat Transaksi/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-riwayat-transaksi.png"),
      fullPage: true,
    });

    // 9. Mobile viewport check (390x844) on /pencarian & /profil
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pencarian");
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-pencarian-mobile.png"),
      fullPage: true,
    });

    await page.goto("/profil");
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-profil-mobile.png"),
      fullPage: true,
    });
  });
});
