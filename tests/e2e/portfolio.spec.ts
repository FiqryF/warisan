import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-10-portfolio",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const APPLICANT_UID = "5e0a1b2c-1cf6-45ae-bdd0-215d6eb452f4";

async function loginAs(page: Page, variant: "applicant" | "applicant2") {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill(`fixture-${variant}@example.invalid`);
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

test.describe.serial("Phase 7.10 — Portofolio Keterampilan Budaya E2E", () => {
  test("personal portfolio, cultural works CRUD, privacy opt-in & revocation, public projection, accessibility, responsive layout, and screenshots", async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(180_000);
    const origin = baseURL!;

    // 0. Unauthenticated & default-private public portfolio rejection
    const guestMe = await page.request.get("/api/v1/portfolio/me");
    expect(guestMe.status()).toBe(401);

    const privatePublicApi = await page.request.get(
      `/api/v1/portfolio/${APPLICANT_UID}`,
    );
    expect(privatePublicApi.status()).toBe(404);

    // Private public page returns 404 UI
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/portofolio/${APPLICANT_UID}`);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Portofolio Bersifat Privat atau Tidak Tersedia",
      }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "15-private-portfolio-rejected.png"),
      fullPage: true,
    });

    // 1. Login as applicant2 → Empty portfolio state
    await loginAs(page, "applicant2");
    await page.goto("/profil/portofolio");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Mulai Bangun Portofolio Budaya Anda",
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-empty-portfolio.png"),
      fullPage: true,
    });

    // 2. Login as applicant on isolated context → full CRUD, privacy & public sharing
    const ctx = await browser.newContext({
      baseURL: origin,
      viewport: { width: 1440, height: 900 },
    });
    try {
      const userPage = await ctx.newPage();
      await loginAs(userPage, "applicant");

      // Open the portfolio from the Beranda navigation.
      await userPage
        .getByRole("button", { name: "Buka menu pengguna" })
        .click();
      const portfolioLink = userPage
        .getByRole("navigation", { name: "Navigasi pengguna desktop" })
        .getByRole("link", { name: "Portofolio", exact: true });
      await expect(portfolioLink).toHaveAttribute("href", "/profil/portofolio");
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "16-beranda-portfolio-integration.png"),
        fullPage: true,
      });

      // Open Personal Portfolio desktop
      await portfolioLink.click();
      await expect(userPage).toHaveURL(/\/profil\/portofolio$/);
      await expect(
        userPage.getByRole("heading", {
          level: 1,
          name: "Portofolio Siti Calon Pewaris",
        }),
      ).toBeVisible();
      await assertNoHorizontalOverflow(userPage);
      await assertAccessible(userPage);
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "01-personal-portfolio-desktop.png"),
        fullPage: true,
      });
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "04-verified-skills-list.png"),
        fullPage: true,
      });

      // Reject client verification spoofing via API
      const spoofRes = await userPage.request.post("/api/v1/portfolio/items", {
        headers: { "Content-Type": "application/json", origin },
        data: {
          title: "Karya Spoof",
          culture_id: "544daddd-c079-8bf1-a336-e413074091bf",
          description: "Mencoba memalsukan status validasi.",
          verified: true,
        },
      });
      expect(spoofRes.status()).toBe(400);

      // Switch to Karya Budaya tab & open Add Cultural Work form
      await userPage.getByRole("button", { name: /^Karya Budaya/ }).click();
      await userPage
        .getByRole("button", { name: "+ Tambah Karya Budaya" })
        .first()
        .click();
      await expect(
        userPage.getByRole("heading", {
          level: 3,
          name: "Tambah Karya Budaya Mandiri",
        }),
      ).toBeVisible();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "07-add-cultural-work-form.png"),
        fullPage: true,
      });

      // Fill & create cultural work (marked Publik so it appears when portfolio is published)
      await userPage
        .getByLabel("Judul Karya *")
        .fill("Latihan Pola Batik Tulis");
      await userPage
        .getByLabel("Deskripsi Proses & Karya *")
        .fill(
          "Dokumentasi karya demonstrasi latihan pola batik tulis dengan malam panas di sanggar.",
        );
      await userPage.getByLabel("Visibilitas Karya").selectOption("public");
      await userPage
        .getByRole("button", { name: "Simpan Karya Budaya" })
        .click();

      await expect(
        userPage.getByText("Karya budaya mandiri berhasil ditambahkan"),
      ).toBeVisible();
      await expect(
        userPage.getByRole("heading", {
          level: 3,
          name: "Latihan Pola Batik Tulis",
        }),
      ).toBeVisible();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "06-cultural-works-gallery.png"),
        fullPage: true,
      });

      // Edit cultural work
      await userPage.getByRole("button", { name: "Edit Karya" }).click();
      await expect(
        userPage.getByRole("heading", { level: 3, name: "Edit Karya Budaya" }),
      ).toBeVisible();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "08-edit-cultural-work-form.png"),
        fullPage: true,
      });
      await userPage
        .getByLabel("Judul Karya *")
        .fill("Latihan Pola Batik Tulis Parang");
      await userPage.getByRole("button", { name: "Simpan Perubahan" }).click();
      await expect(
        userPage.getByRole("heading", {
          level: 3,
          name: "Latihan Pola Batik Tulis Parang",
        }),
      ).toBeVisible();

      // Learning & Workshop tabs screenshots
      await userPage
        .getByRole("button", { name: "Pencapaian Pembelajaran" })
        .click();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "10-learning-achievements-summary.png"),
        fullPage: true,
      });

      await userPage
        .getByRole("button", { name: "Partisipasi Budaya" })
        .click();
      await userPage.screenshot({
        path: path.join(
          SCREENSHOT_DIR,
          "11-workshop-participation-history.png",
        ),
        fullPage: true,
      });

      // Privacy tab → explicit opt-in publish
      await userPage
        .getByRole("button", { name: "Privasi & Publikasi" })
        .first()
        .click();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "12-portfolio-privacy-settings.png"),
        fullPage: true,
      });

      await userPage.getByLabel(/Publik \(Opt-In/).check();
      await userPage
        .getByLabel("Biografi Singkat Portofolio (Opsional)")
        .fill("Pelestari seni tradisional Nusantara — profil demonstrasi.");
      await userPage
        .getByRole("button", { name: "Perbarui Pengaturan" })
        .click();
      await expect(
        userPage.getByText("Portofolio Anda kini dipublikasikan (opt-in)"),
      ).toBeVisible();
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "13-public-portfolio-preview.png"),
        fullPage: true,
      });

      // Verify public portfolio page is now accessible to unauthenticated guest!
      await page.goto(`/portofolio/${APPLICANT_UID}`);
      await expect(
        page.getByRole("heading", { level: 1, name: "Siti Calon Pewaris" }),
      ).toBeVisible();
      await expect(
        page.getByText("Latihan Pola Batik Tulis Parang"),
      ).toBeVisible();
      // Never leak email to public portfolio!
      const publicBody = await page.textContent("body");
      expect(publicBody).not.toContain("fixture-applicant@example.invalid");
      await assertNoHorizontalOverflow(page);
      await assertAccessible(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "14-published-public-portfolio.png"),
        fullPage: true,
      });

      // Revoke public visibility → public access immediately denied (404)!
      await userPage.getByLabel(/Privat \(Default\)/).check();
      await userPage
        .getByRole("button", { name: "Perbarui Pengaturan" })
        .click();
      await expect(
        userPage.getByText("Publikasi portofolio dicabut"),
      ).toBeVisible();
      const revokedRes = await page.request.get(
        `/api/v1/portfolio/${APPLICANT_UID}`,
      );
      expect(revokedRes.status()).toBe(404);

      // Delete cultural work with confirmation
      await userPage.getByRole("button", { name: /^Karya Budaya/ }).click();
      await userPage.getByRole("button", { name: "Hapus Karya" }).click();
      await userPage.getByRole("button", { name: "Konfirmasi Hapus" }).click();
      await expect(
        userPage.getByText("Karya budaya berhasil dihapus"),
      ).toBeVisible();

      // Mobile responsive checks (390px & 320px)
      await userPage.setViewportSize({ width: 390, height: 844 });
      await assertNoHorizontalOverflow(userPage);
      await userPage.screenshot({
        path: path.join(SCREENSHOT_DIR, "02-personal-portfolio-mobile-390.png"),
        fullPage: true,
      });
      await userPage.setViewportSize({ width: 320, height: 720 });
      await assertNoHorizontalOverflow(userPage);
    } finally {
      await ctx.close();
    }
  });
});
