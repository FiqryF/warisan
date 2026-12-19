import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const phase = process.env.UI_EXPERIMENT_CAPTURE; // "before" | "after"

async function loginAsUser(page: Page) {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-learner@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

const ROUTES: Array<{ key: string; href: string }> = [
  { key: "01-beranda", href: "/beranda" },
  { key: "02-arsip-budaya", href: "/arsip-budaya" },
  { key: "03-detail-budaya", href: "/arsip-budaya/angklung" },
  { key: "04-peta-budaya", href: "/arsip-budaya/peta" },
  { key: "05-belajar-bahasa", href: "/belajar-bahasa" },
  { key: "06-regenerasi", href: "/regenerasi" },
  { key: "07-workshop", href: "/workshop" },
  { key: "08-asisten-budaya", href: "/asisten-budaya" },
  { key: "09-portofolio", href: "/profil/portofolio" },
  { key: "10-profil", href: "/profil" },
];

if (phase === "before" || phase === "after") {
  test.describe("Pre-Phase 7.15 UI Experiment Visual Capture", () => {
    test("capture 10 representative User pages at desktop (1440px) and mobile (390px)", async ({
      page,
    }) => {
      test.setTimeout(180_000);
      const outDir = path.resolve(
        process.cwd(),
        `test-results/ui-experiment/${phase}`,
      );
      mkdirSync(outDir, { recursive: true });

      await page.setViewportSize({ width: 1440, height: 900 });
      await loginAsUser(page);

      for (const route of ROUTES) {
        await page.goto(route.href, { waitUntil: "networkidle" });
        await page.locator("main").waitFor({ state: "visible" });
        await page.screenshot({
          path: path.join(outDir, `${route.key}-desktop.png`),
          fullPage: false,
        });
      }

      await page.setViewportSize({ width: 390, height: 844 });
      for (const route of ROUTES) {
        await page.goto(route.href, { waitUntil: "networkidle" });
        await page.locator("main").waitFor({ state: "visible" });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(
          overflow,
          `Overflow on mobile ${route.href}`,
        ).toBeLessThanOrEqual(1);
        await page.screenshot({
          path: path.join(outDir, `${route.key}-mobile.png`),
          fullPage: false,
        });
      }
    });
  });
}
