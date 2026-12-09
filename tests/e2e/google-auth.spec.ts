import { expect, test } from "@playwright/test";

for (const [entry, label] of [
  ["/masuk", "Masuk dengan Google"],
  ["/daftar", "Daftar dengan Google"],
]) {
  test(`${entry} initiates Google PKCE and handles cancellation`, async ({
    page,
    context,
  }) => {
    let authorization: URL | undefined;
    await page.route("**/auth/v1/authorize?**", async (route) => {
      authorization = new URL(route.request().url());
      await route.fulfill({
        status: 200,
        body: "Google authorization intercepted by test",
      });
    });
    await page.goto(entry);
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect
      .poll(() => authorization?.searchParams.get("provider"))
      .toBe("google");
    expect(authorization?.searchParams.get("prompt")).toBe("select_account");
    expect(
      authorization?.searchParams.get("scopes")?.split(" ").sort(),
    ).toEqual(["email", "openid", "profile"]);
    expect(authorization?.searchParams.get("code_challenge_method")).toBe(
      "s256",
    );
    expect(authorization?.searchParams.get("code_challenge")).toMatch(
      /^[A-Za-z0-9_-]{43}$/,
    );
    const verifier = (await context.cookies()).find(
      ({ name }) => name === "sb-warisan-google-code-verifier",
    );
    expect(verifier?.httpOnly).toBe(true);
    expect(verifier?.sameSite).toBe("Lax");

    const site = new URL(authorization!.searchParams.get("redirect_to")!);
    await page.goto(
      new URL(
        "/auth/callback?error=access_denied&error_description=opaque",
        site,
      ).href,
    );
    await expect(page).toHaveURL(
      new URL(entry + "?google=cancelled", site).href,
    );
    await expect(
      page.getByText("Masuk dengan Google dibatalkan. Silakan coba lagi."),
    ).toBeVisible();
    expect(
      (await context.cookies()).some(
        ({ name }) => name === "sb-warisan-google-code-verifier",
      ),
    ).toBe(false);

    await page.goto(
      new URL("/auth/callback?code=aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa", site)
        .href,
    );
    await expect(page).toHaveURL(new URL("/masuk?google=invalid", site).href);
  });
}

test("guest cannot open Google registration consent", async ({ page }) => {
  await page.goto("/lengkapi-pendaftaran");
  await expect(page).toHaveURL(/\/masuk$/);
});

test("Google callback rejects extra redirect parameters and consumes the attempt", async ({
  page,
}) => {
  await page.route("**/auth/v1/authorize?**", async (route) =>
    route.fulfill({ status: 200, body: "Provider intercepted by test" }),
  );
  await page.goto("/daftar");
  const site = new URL(page.url());
  await page.getByRole("button", { name: "Daftar dengan Google" }).click();
  await expect(page.getByText("Provider intercepted by test")).toBeVisible();

  const callback = new URL("/auth/callback", site);
  callback.searchParams.set("code", "aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa");
  callback.searchParams.set("next", "https://example.invalid/");
  await page.goto(callback.href);
  await expect(page).toHaveURL(new URL("/daftar?google=invalid", site).href);

  callback.searchParams.delete("next");
  await page.goto(callback.href);
  await expect(page).toHaveURL(new URL("/masuk?google=invalid", site).href);
});
