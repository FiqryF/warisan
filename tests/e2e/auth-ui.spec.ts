import { createHmac } from "node:crypto";
import { writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext } from "@playwright/test";

const uid = "2bd7b990-89d3-42db-8aad-fe2a3b8129c1";
const sid = "1387b577-9db4-4534-98bc-d62017a09d12";
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

async function seedUiSession(
  context: BrowserContext,
  origin: string,
  kind: "consent" | "recovery",
) {
  const exp = Math.floor(Date.now() / 1000) + 120;
  const accessToken = [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ exp, sub: uid, session_id: sid }),
    Buffer.from("synthetic-auth-ui-fixture").toString("base64url"),
  ].join(".");
  const value =
    "base64-" +
    encode({
      access_token: accessToken,
      refresh_token: "fixture-refresh-token",
      expires_at: exp,
    });
  const cookieNames =
    kind === "recovery"
      ? ["sb-warisan-recovery"]
      : [
          "sb-oauthfixture-auth-token",
          // Next embeds public values from .env.local in production builds on linked workspaces.
          "sb-dodcgsuvunvkeihxmtmi-auth-token",
        ];
  await context.addCookies(
    cookieNames.map((name) => ({
      name,
      url: origin,
      value,
      httpOnly: true,
    })),
  );
  if (kind === "recovery") {
    const payload = encode({ uid, sid, exp: Date.now() + 120_000 });
    const mac = createHmac("sha256", Buffer.from("a".repeat(64), "hex"))
      .update("recovery:" + payload)
      .digest("hex");
    await context.addCookies([
      {
        name: "warisan-recovery-grant",
        url: origin,
        value: payload + "." + mac,
        httpOnly: true,
      },
    ]);
  }
}

for (const [route, title] of [
  ["masuk", "Halo Pelestari"],
  ["daftar", "Daftar Akun"],
  ["verifikasi-email", "Verifikasi email"],
  ["lupa-password", "Lupa kata sandi"],
  ["reset-password", "Atur ulang kata sandi"],
  ["lengkapi-pendaftaran", "Lengkapi pendaftaran"],
  ["akses-ditolak", "Akses ditolak"],
]) {
  test(`${route} layout, accessibility and visual evidence`, async ({
    page,
    context,
    baseURL,
  }, info) => {
    const lab: unknown[] = [];
    const browser = await context.newCDPSession(page);
    await browser.send("Network.enable");
    await browser.send("Network.setCacheDisabled", { cacheDisabled: true });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.name));
    page.on("response", (response) => {
      if (
        response.status() >= 400 &&
        /\/(?:_next\/|images\/auth\/)/.test(response.url())
      ) {
        errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
      }
    });
    if (route === "reset-password")
      await seedUiSession(context, baseURL!, "recovery");
    if (route === "lengkapi-pendaftaran")
      await seedUiSession(context, baseURL!, "consent");

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({
        width,
        height: width === 320 ? 568 : width > 1000 ? 936 : 844,
      });
      await page.goto("/" + route);
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveCSS(
        "font-family",
        /Newsreader/,
      );
      await expect(main.locator("header svg")).toHaveCount(0);
      const panel = page.getByRole("region", { name: "Sorotan budaya" });
      const [mainBox, panelBox] = await Promise.all([
        main.boundingBox(),
        panel.boundingBox(),
      ]);
      expect(mainBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      if (width >= 1024) {
        expect(panelBox!.y).toBe(0);
        expect(panelBox!.height).toBe(936);
        expect(panelBox!.x).toBeCloseTo(0, 0);
        expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(
          mainBox!.x + 1,
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollHeight),
        ).toBe(936);
      } else {
        expect(panelBox!.y).toBeLessThan(mainBox!.y);
        expect(panelBox!.y + panelBox!.height - mainBox!.y).toBeCloseTo(0, 0);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      if (route === "reset-password")
        await expect(
          page.getByLabel("Kata sandi baru", { exact: true }),
        ).toBeVisible();
      if (route === "lengkapi-pendaftaran")
        await expect(
          page.getByRole("checkbox", { checked: false }),
        ).toHaveCount(3);
      if (width === 320) {
        const lastControl = main.locator("a[href], button:enabled").last();
        await lastControl.scrollIntoViewIfNeeded();
        await expect(lastControl).toBeInViewport();
        await page.evaluate(() => window.scrollTo(0, 0));
      }

      if (width === 390 || width === 1440) {
        await panel
          .locator("img")
          .evaluate((image: HTMLImageElement) => image.decode());
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        lab.push(
          await page.evaluate(async () => {
            let lcp: number | null = null;
            let cls = 0;
            const lcpObserver = new PerformanceObserver((entries) => {
              lcp = entries.getEntries().at(-1)?.startTime ?? lcp;
            });
            const clsObserver = new PerformanceObserver((entries) => {
              for (const entry of entries.getEntries()) {
                const shift = entry as PerformanceEntry & {
                  value: number;
                  hadRecentInput: boolean;
                };
                if (!shift.hadRecentInput) cls += shift.value;
              }
            });
            lcpObserver.observe({
              type: "largest-contentful-paint",
              buffered: true,
            });
            clsObserver.observe({ type: "layout-shift", buffered: true });
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            );
            lcpObserver.disconnect();
            clsObserver.disconnect();
            const photo = performance
              .getEntriesByType("resource")
              .find((entry) => entry.name.includes("/_next/image"));
            return {
              viewport: innerWidth,
              lcpMs: lcp,
              cls,
              photoBytes:
                (photo as PerformanceResourceTiming | undefined)
                  ?.encodedBodySize ?? null,
            };
          }),
        );
      }
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Langsung ke formulir" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(main).toBeFocused();
      await main.evaluate((target: HTMLElement) => target.blur());
      await page.evaluate(() => window.scrollTo(0, 0));

      if (width === 390 || width === 1440) {
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          results.violations.map(({ id, nodes }) => ({
            id,
            targets: nodes.map((node) => node.target),
          })),
        ).toEqual([]);
        await page.screenshot({
          path: info.outputPath(`${route}-${width}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    }
    await writeFile(
      info.outputPath(`${route}-lab.json`),
      JSON.stringify(lab, null, 2),
    );
    expect(errors).toEqual([]);
  });
}

for (const [route, title] of [
  ["syarat-dan-ketentuan", "Syarat & Ketentuan"],
  ["kebijakan-privasi", "Kebijakan Privasi WARISAN"],
] as const) {
  test(`${route} public layout, accessibility and visual evidence`, async ({
    page,
  }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.name));
    page.on("response", (response) => {
      if (
        response.status() >= 400 &&
        new URL(response.url()).pathname.startsWith("/_next/")
      )
        errors.push(String(response.status()));
    });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 936 });
      const response = await page.goto("/" + route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", "id");
      await expect(
        page
          .getByRole("main")
          .getByRole("heading", { level: 1, name: title, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const back = page.getByRole("button", { name: "Kembali" });
      const brand = page.getByRole("link", { name: "WARISAN", exact: true });
      await page.keyboard.press("Tab");
      await expect(back).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(brand).toBeFocused();
      await expect(brand).toHaveCSS("outline-style", "solid");
      if (route === "syarat-dan-ketentuan") {
        const creditLinks = await page
          .getByRole("region", { name: "Kredit foto budaya" })
          .getByRole("link")
          .all();
        for (const link of creditLinks) {
          await page.keyboard.press("Tab");
          await expect(link).toBeFocused();
        }
      }
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Ke halaman daftar", exact: true }),
      ).toBeFocused();
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur();
        scrollTo(0, 0);
      });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target),
        })),
      ).toEqual([]);
      await page.screenshot({
        path: info.outputPath(`${route}-${width}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
    expect(errors).toEqual([]);
  });
}

test("age and consent stay explicit and the Google form keeps its values when legal links open", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/daftar");
  const emailConsent = page.getByRole("checkbox");
  await expect(emailConsent).toHaveCount(2);
  for (const box of await emailConsent.all()) {
    await expect(box).not.toBeChecked();
    await expect(box).toHaveJSProperty("required", true);
  }

  await seedUiSession(context, baseURL!, "consent");
  await page.goto("/profil");
  await expect(page).toHaveURL(/\/lengkapi-pendaftaran$/);
  const googleConsent = page.getByRole("checkbox");
  await expect(googleConsent).toHaveCount(3);
  for (const box of await googleConsent.all()) {
    await expect(box).not.toBeChecked();
    await expect(box).toHaveJSProperty("required", true);
  }
  await googleConsent.first().check();
  for (const [label, path] of [
    [/^Syarat & Ketentuan/, "/syarat-dan-ketentuan"],
    [/^Kebijakan Privasi WARISAN/, "/kebijakan-privasi"],
  ] as const) {
    const link = page.getByRole("link", { name: label });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await link.focus();
    await expect(link).toBeFocused();
    const [policy] = await Promise.all([
      page.waitForEvent("popup"),
      link.press("Enter"),
    ]);
    await policy.waitForURL((url) => url.pathname === path);
    expect(await policy.evaluate(() => window.opener === null)).toBe(true);
    await policy.close();
    await expect(googleConsent.first()).toBeChecked();
  }
  await page.getByRole("button", { name: "Simpan dan lanjutkan" }).click();
  await expect(googleConsent.nth(1)).toBeFocused();
  expect(
    await googleConsent
      .nth(1)
      .evaluate((input: HTMLInputElement) => input.validity.valueMissing),
  ).toBe(true);
});

test("cultural showcase buttons work on a touch viewport", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const page = await context.newPage();
    await page.goto(new URL("/masuk", baseURL).href);
    const photo = page.getByRole("region", { name: "Sorotan budaya" });
    const initialBounds = await photo.boundingBox();
    await photo.getByRole("button", { name: "Foto berikutnya" }).tap();
    await expect(photo.getByRole("img", { name: /Borobudur/ })).toBeVisible();
    await expect(photo.getByText("2 / 2", { exact: true })).toBeVisible();
    expect(await photo.boundingBox()).toEqual(initialBounds);
    await photo.getByRole("button", { name: "Foto sebelumnya" }).tap();
    await expect(photo.getByRole("img", { name: /Rancabali/ })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("auth controls reflow when text is resized to 200 percent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 840 });
  await page.goto("/daftar");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    640,
  );
  await expect(
    page.getByRole("button", { name: "Daftar Akun", exact: true }),
  ).toBeVisible();
});

test("auth keeps the photo on the left as the form settles into position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 768 });
  await page.addInitScript(() => {
    document.addEventListener("animationstart", (event) => {
      if (event.animationName !== "auth-content-enter") return;
      const root = document.documentElement;
      root.dataset.formEntrances = String(
        Number(root.dataset.formEntrances ?? 0) + 1,
      );
    });
  });
  await page.goto("/masuk");
  const panel = page.locator(".auth-route-panel");
  const photo = page.locator(".auth-photo-side");
  const panelSize = await panel.boundingBox();
  const photoSize = await photo.boundingBox();
  expect(photoSize?.x).toBe(0);
  expect(panelSize?.x).toBe(photoSize?.width);

  const expectStablePanels = async () => {
    expect(await photo.boundingBox()).toEqual(photoSize);
    expect(await panel.boundingBox()).toEqual(panelSize);
    expect(
      await photo.evaluate((element) => element.getAnimations().length),
    ).toBe(0);
    await expect(photo.locator(".auth-photo-mask")).toHaveCSS(
      "border-top-right-radius",
      "0px",
    );
    await expect(photo.locator(".auth-photo-mask")).toHaveCSS(
      "border-top-left-radius",
      "0px",
    );
    await expect(photo.locator(".auth-photo-mask")).toHaveCSS(
      "border-bottom-left-radius",
      "0px",
    );
  };

  await page.getByRole("link", { name: "Daftar" }).click();
  await expect(
    page.getByRole("heading", { name: "Daftar Akun" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-form-entrances",
    "2",
  );
  await expectStablePanels();
  const register = page.getByRole("button", {
    name: "Daftar Akun",
    exact: true,
  });
  await register.scrollIntoViewIfNeeded();
  await expect(register).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "WARISAN, halaman utama" }),
  ).toBeInViewport();
  await page.getByRole("link", { name: "Masuk", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Halo Pelestari" }),
  ).toBeVisible();
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
  await expectStablePanels();
  await page.getByRole("link", { name: "Lupa kata sandi?" }).click();
  await expect(
    page.getByRole("heading", { name: "Lupa kata sandi" }),
  ).toBeVisible();
  await expectStablePanels();
  await page.goto("/reset-password");
  await expect(
    page.getByRole("heading", { name: "Atur ulang kata sandi" }),
  ).toBeVisible();
  await expectStablePanels();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(panel.locator(".auth-content")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(photo.locator(".auth-photo-image")).toHaveCSS(
    "animation-name",
    "none",
  );
});

test("password visibility, validation and request feedback preserve the input", async ({
  page,
}) => {
  await page.goto("/masuk");
  const email = page.getByLabel("Email", { exact: true });
  const password = page.getByLabel("Kata sandi", { exact: true });
  await email.fill("fixture@example.invalid");
  await password.fill("fixture-password");
  await page
    .getByRole("button", { name: "Tampilkan kata sandi" })
    .press("Enter");
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("fixture-password");
  await page.getByRole("button", { name: "Sembunyikan kata sandi" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("fixture-password");
  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({
      status: 401,
      json: { error: { message: "Email atau kata sandi tidak sesuai." } },
    }),
  );
  await password.press("Enter");
  await expect(page.getByRole("status")).toHaveText(
    "Email atau kata sandi tidak sesuai.",
  );
});

test("login and registration place Google above a separately associated submit button", async ({
  page,
}) => {
  for (const [route, googleLabel, submitLabel] of [
    ["masuk", "Masuk dengan Google", "Masuk"],
    ["daftar", "Daftar dengan Google", "Daftar Akun"],
  ]) {
    await page.goto("/" + route);
    const email = page.getByLabel("Email", { exact: true });
    await expect(email).toHaveAttribute("placeholder", /^Email/);
    const emailBox = await email.boundingBox();
    const google = page.getByRole("button", { name: googleLabel, exact: true });
    const primary = page.getByRole("button", {
      name: submitLabel,
      exact: true,
    });
    const googleBox = await google.boundingBox();
    const primaryBox = await primary.boundingBox();
    expect(emailBox!.y).toBeLessThan(googleBox!.y);
    expect(googleBox!.y).toBeLessThan(primaryBox!.y);
    const emailForm = await email.evaluate(
      (input: HTMLInputElement) => input.form?.id,
    );
    const primaryForm = await primary.evaluate(
      (button: HTMLButtonElement) => button.form?.id,
    );
    const googleForm = await google.evaluate(
      (button: HTMLButtonElement) => button.form?.id,
    );
    expect(emailForm).toBeTruthy();
    expect(primaryForm).toBe(emailForm);
    expect(googleForm).not.toBe(emailForm);
    if (route === "daftar") {
      const consent = page.getByRole("checkbox", {
        name: /Saya menerima syarat/,
      });
      expect((await consent.boundingBox())!.y).toBeLessThan(googleBox!.y);
    }
  }
});

test("desktop inputs are roomier and auth links open the WARISAN policies", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/daftar");
  const name = page.getByLabel("Nama lengkap", { exact: true });
  const email = page.getByLabel("Email", { exact: true });
  const measure = async () => {
    const first = (await name.boundingBox())!;
    const next = (await email.boundingBox())!;
    return {
      height: first.height,
      width: first.width,
      gap: next.y - first.y - first.height,
    };
  };
  const mobile = await measure();
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktop = await measure();
  expect(desktop.height).toBeGreaterThan(mobile.height);
  expect(desktop.width).toBeGreaterThan(mobile.width);
  expect(desktop.gap).toBeGreaterThan(mobile.gap);

  for (const route of ["/daftar", "/masuk"]) {
    await page.goto(route);
    await email.fill("pengujian@example.com");
    for (const [label, path, title] of [
      [/^Syarat & Ketentuan/, "/syarat-dan-ketentuan", "Syarat & Ketentuan"],
      [
        /^Kebijakan Privasi WARISAN/,
        "/kebijakan-privasi",
        "Kebijakan Privasi WARISAN",
      ],
    ] as const) {
      const [policy] = await Promise.all([
        page.waitForEvent("popup"),
        page.getByRole("link", { name: label }).click(),
      ]);
      await policy.waitForURL((url) => url.pathname === path);
      await expect(
        policy.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      await policy.close();
      await expect(email).toHaveValue("pengujian@example.com");
    }
  }
});

test("cultural showcase supports keyboard navigation and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/masuk");
  const panel = page.getByRole("region", { name: "Sorotan budaya" });
  const initialSize = await panel.boundingBox();
  await expect(panel.getByText("Perkebunan Teh Rancabali")).toBeVisible();
  await panel.getByRole("button", { name: "Foto berikutnya" }).press("Enter");
  await expect(panel.getByText("Pagi di Borobudur")).toBeVisible();
  expect(await panel.boundingBox()).toMatchObject({
    width: initialSize?.width,
    height: initialSize?.height,
  });
  await panel.getByRole("button", { name: "Foto sebelumnya" }).press("Enter");
  await expect(panel.getByText("Perkebunan Teh Rancabali")).toBeVisible();
});

test("showcase hydrates the same initial slide and survives navigation and reload", async ({
  baseURL,
  browser,
  page,
}) => {
  const noScripts = await browser.newContext({ javaScriptEnabled: false });
  try {
    const serverPage = await noScripts.newPage();
    await serverPage.goto(new URL("/masuk", baseURL).href);
    await expect(
      serverPage.getByRole("img", { name: /Rancabali/ }),
    ).toBeVisible();
    await expect(
      serverPage.getByText(
        "Barisan tanaman teh mengikuti lereng perbukitan Rancabali.",
      ),
    ).toHaveCount(1);
  } finally {
    await noScripts.close();
  }

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /hydrat|Minified React error/i.test(message.text())
    )
      errors.push(message.text());
  });
  await page.goto("/masuk");
  const panel = page.getByRole("region", { name: "Sorotan budaya" });
  await expect(panel.getByRole("img", { name: /Rancabali/ })).toBeVisible();
  await panel.getByRole("button", { name: "Foto berikutnya" }).click();
  await expect(panel.getByRole("img", { name: /Borobudur/ })).toBeVisible();
  await page.getByRole("link", { name: "Daftar" }).click();
  await expect(
    page.getByRole("heading", { name: "Daftar Akun" }),
  ).toBeVisible();
  await expect(panel.getByRole("img", { name: /Borobudur/ })).toBeVisible();
  await page.reload();
  await expect(panel.getByRole("img", { name: /Rancabali/ })).toBeVisible();
  expect(errors).toEqual([]);
});
