import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test(`authentication pages have usable labels at ${width}px`, async ({
    page,
  }) => {
    const runtimeErrors: string[] = [];
    page.on("pageerror", (error) => runtimeErrors.push(error.name));
    await page.setViewportSize({ width, height: 720 });
    for (const [path, title] of [
      ["/masuk", "Halo Pelestari"],
      ["/daftar", "Daftar Akun"],
      ["/lupa-password", "Lupa kata sandi"],
      ["/verifikasi-email", "Verifikasi email"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus-visible")).toBeVisible();
    }
    expect(runtimeErrors).toEqual([]);
  });
}

test("guest is redirected away from each protected route", async ({
  page,
  request,
}) => {
  for (const path of [
    "/beranda",
    "/arsip-budaya",
    "/regenerasi",
    "/workshop",
    "/belajar-bahasa",
    "/asisten-budaya",
    "/aktivitas",
    "/profil/portofolio",
    "/tersimpan",
    "/profil",
    "/mitra",
    "/admin",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/masuk$/);
  }
  const response = await request.get("/api/v1/profiles/me");
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("requests with foreign origin and redirects are rejected", async ({
  page,
  request,
  baseURL,
}) => {
  const data = {
    email: "fixture@example.com",
    password: "ExampleTestPassword!",
  };
  expect(
    (
      await request.post("/api/v1/auth/login", {
        data,
        headers: { origin: "https://other.example" },
      })
    ).status(),
  ).toBe(403);
  expect((await request.post("/api/v1/auth/login", { data })).status()).toBe(
    403,
  );
  expect(
    (
      await request.post("/api/v1/auth/register", {
        data: { ...data, role: "admin" },
        headers: { origin: baseURL! },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/v1/auth/reset-password", {
        data: { password: data.password, password_confirmation: data.password },
        headers: { origin: baseURL! },
      })
    ).status(),
  ).toBe(401);
  await page.goto(
    "/auth/callback?type=email&token_hash=" +
      "x".repeat(44) +
      "&next=https://other.example",
  );
  await expect(page).toHaveURL(/\/verifikasi-email\?status=invalid$/);
});
