import { expect, test } from "@playwright/test";

test("loads the public WARISAN landing page without runtime errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 320, height: 568 });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("WARISAN");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  const headerLogo = page.locator("header .warisan-monogram");
  await expect(headerLogo).toBeVisible();
  await expect(headerLogo).toHaveJSProperty("naturalWidth", 224);
  const footerLogo = page.locator("footer .warisan-full-logo");
  await expect(footerLogo).toHaveAttribute(
    "src",
    "/images/brand/logo-stacked-beige.webp",
  );
  await expect(footerLogo).toHaveJSProperty("naturalWidth", 480);
  const favicon = page.locator('link[rel="icon"][href^="/icon.png"]');
  await expect(favicon).toHaveCount(1);
  const iconPath = await favicon.getAttribute("href");
  expect(
    (await page.request.get(iconPath ?? "/icon.png")).headers()["content-type"],
  ).toContain("image/png");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Hidupkan Budaya, Sambungkan Generasi.",
    }),
  ).toBeVisible();
  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(320);
  expect(errors).toEqual([]);
});
