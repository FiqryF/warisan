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
