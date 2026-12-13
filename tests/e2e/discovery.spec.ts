import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 850 },
  { width: 1440, height: 900 },
];

async function login(page: Page, variant = "user") {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-" + variant + "@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

async function openMap(page: Page) {
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  await page.locator("#arsip").scrollIntoViewIfNeeded();
  await expect(map.locator("path").first()).toBeAttached();
  return map;
}

async function dragMapWithMouse(page: Page) {
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  await map.scrollIntoViewIfNeeded();
  const surface = await map.boundingBox();
  if (!surface) throw new Error("Expected a visible map viewport");
  const pane = map.locator(".leaflet-map-pane");
  const position = await pane.getAttribute("style");
  const x = surface.x + surface.width * 0.47;
  const y = surface.y + surface.height * 0.45;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 54, y + 38, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => pane.getAttribute("style")).not.toBe(position);
}

for (const user of [false, true]) {
  test(
    user
      ? "beranda responsive and accessible"
      : "landing responsive and accessible",
    async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("response", (response) => {
        const pathname = new URL(response.url()).pathname;
        if (
          response.status() >= 400 &&
          (pathname.startsWith("/_next/") || pathname.startsWith("/maps/"))
        )
          errors.push(pathname + " " + response.status());
      });

      await page.setViewportSize(viewports.at(-1)!);
      if (user) {
        await login(page);
        await expect(page).toHaveURL(/\/beranda$/);
        await expect(
          page.getByRole("heading", { level: 2, name: "Halo, Rani Uji!" }),
        ).toBeVisible();
        await expect(
          page.getByText(
            /Riwayat belajar, program, dan workshop belum tersedia/,
          ),
        ).toBeVisible();
      } else {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const urgency = page.locator("#kenali");
        const urgencyTitle = urgency.getByRole("heading", {
          name: "Budaya tidak cukup hanya diingat.",
        });
        await expect(urgencyTitle).toHaveCSS(
          "font-family",
          '"Plus Jakarta Sans", sans-serif',
        );
        await expect(urgencyTitle.locator("em")).toHaveCSS(
          "color",
          "rgb(27, 67, 50)",
        );
        const accessTopic = urgency.getByRole("button", {
          name: /Akses Belajar Terbatas/i,
        });
        await accessTopic.click();
        await expect(accessTopic).toHaveAttribute("aria-pressed", "true");
        await expect(urgency.locator("figcaption")).toContainText(
          "Praktik batik tulis",
        );
        await expect(urgency.getByRole("link")).toHaveCount(0);
        await urgency
          .getByRole("button", { name: /Regenerasi Pelaku Budaya/i })
          .click();
        const landing = page.locator(".stitch-landing");
        await expect(landing).toHaveCSS(
          "background-color",
          "rgb(255, 255, 255)",
        );
        await expect(landing).toHaveCSS("background-image", "none");
        await expect(page.locator(".stitch-hero")).toHaveCSS(
          "mask-image",
          /^linear-gradient\(/,
        );
        for (const section of ["#arsip", ".stitch-partner", ".stitch-footer"]) {
          const surface = page.locator(section);
          await expect(surface).toHaveCSS("background-image", "none");
          await expect(surface).toHaveCSS(
            "background-color",
            "rgba(0, 0, 0, 0)",
          );
          await expect(surface).toHaveCSS(
            "border-top-color",
            "rgba(0, 0, 0, 0)",
          );
        }
      }

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.evaluate(() => scrollTo(0, 0));
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
          .toBe(viewport.width);
        if (user) {
          const mobile = viewport.width < 1024;
          const nav = page.getByRole("navigation", {
            name: "Navigasi pengguna mobile",
          });
          if (mobile) {
            await expect(nav).toBeVisible();
            await expect(nav.getByRole("link")).toHaveCount(5);
          } else {
            await expect(nav).toBeHidden();
            await expect(
              page.getByRole("navigation", {
                name: "Navigasi pengguna desktop",
              }),
            ).toBeVisible();
          }
        }
        if ([390, 1440].includes(viewport.width)) {
          const desktop = viewport.width === 1440;
          if (!user && !desktop) {
            const urgency = page.locator("#kenali");
            const detail = urgency.locator(".stitch-urgency-detail");
            const knowledge = urgency.getByRole("button", {
              name: /03 Pengetahuan/,
            });
            await expect(detail.getByRole("heading")).toHaveText(
              "Regenerasi Pelaku Budaya",
            );
            await knowledge.click();
            await expect(knowledge).toHaveAttribute("aria-pressed", "true");
            await expect(detail.getByRole("heading")).toHaveText(
              "Pengetahuan Terancam Hilang",
            );
            await expect(urgency.getByText("Fokus 03")).toBeVisible();
            await urgency
              .getByRole("button", { name: /01 Regenerasi/ })
              .click();
          }
          const hero = page.locator(".stitch-hero");
          const display = hero.getByRole("heading", { level: 1 });
          await page.evaluate(() => document.fonts.ready);
          await expect(display).toHaveCSS(
            "font-family",
            '"Plus Jakarta Sans", sans-serif',
          );
          await expect(display).toHaveCSS("font-weight", "800");
          await expect(display).toHaveCSS(
            "font-size",
            desktop ? "48px" : "32px",
          );
          await expect(display).toHaveCSS(
            "line-height",
            desktop ? "56px" : "40px",
          );
          await expect(display).toHaveCSS(
            "letter-spacing",
            desktop ? "-0.96px" : "-0.48px",
          );
          await expect(hero).toHaveCSS(
            "height",
            user ? (desktop ? "640px" : "540px") : desktop ? "800px" : "572px",
          );
          if (user && desktop)
            await expect(page.locator(".user-sidebar")).toHaveCSS(
              "width",
              "256px",
            );
          if (user && !desktop)
            await expect(page.locator(".user-bottom-nav")).toHaveCSS(
              "height",
              "64px",
            );
          await openMap(page);
          await page.evaluate(() => scrollTo(0, 0));
          const results = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(
            results.violations.map(({ id, nodes }) => ({
              id,
              targets: nodes.map(({ target }) => target),
            })),
          ).toEqual([]);
          await page.locator("main img").evaluateAll((images) =>
            Promise.all(
              images.map(async (node) => {
                const image = node as HTMLImageElement;
                image.loading = "eager";
                await image.decode();
              }),
            ),
          );
          await page.screenshot({
            path: info.outputPath(
              (user ? "beranda" : "landing") + "-" + viewport.width + ".png",
            ),
            fullPage: true,
            animations: "disabled",
          });
        }
      }
      expect(errors).toEqual([]);
    },
  );
}

test("public sections, legal links, mobile menu and local language quiz work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.press("Enter");
  const navigation = page.getByRole("navigation", {
    name: "Navigasi publik mobile",
  });
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Masuk" })).toHaveAttribute(
    "href",
    "/masuk",
  );
  await expect(header.getByRole("link", { name: "Daftar" })).toHaveAttribute(
    "href",
    "/daftar",
  );
  await navigation.getByRole("link", { name: "Belajar Budaya" }).click();
  await expect(navigation).toBeHidden();
  await expect(page).toHaveURL(/#belajar$/);
  const quiz = page.locator("#belajar");
  await quiz.getByRole("button", { name: "Mulai Belajar Bahasa" }).click();
  await quiz.getByRole("button", { name: "Selamat pagi", exact: true }).click();
  await expect(quiz.getByText(/Belum tepat/)).toBeVisible();
  await quiz.getByRole("button", { name: "Terima kasih", exact: true }).click();
  await expect(quiz.getByText(/Tepat!/)).toBeVisible();
  await quiz.getByRole("button", { name: "Soal berikutnya" }).click();
  await expect(quiz.getByText("Punten", { exact: true })).toBeVisible();
  await quiz.getByRole("combobox", { name: "Bahasa" }).selectOption("jawa");
  await expect(quiz.getByText("Matur nuwun", { exact: true })).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("link", { name: "Syarat & Ketentuan" }),
  ).toHaveAttribute("href", "/syarat-dan-ketentuan");
  await footer.getByRole("link", { name: "Kebijakan Privasi" }).click();
  await expect(page).toHaveURL(/\/kebijakan-privasi$/);
});

test("discovery reflows enlarged text and allows opt-in touch dragging", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 760 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    for (const path of ["/", "/beranda"]) {
      if (path === "/beranda") await login(page);
      else await page.goto(path);
      await expect(page).toHaveURL(new URL(path, baseURL).href);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
          message: "Text reflow at " + path,
        })
        .toBe(390);
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
      const map = await openMap(page);
      const toggle = page.getByRole("button", { name: "Geser peta" });
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      await toggle.tap();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(map).toHaveClass(/leaflet-grab/);
      await map.press("Escape");
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      if (path === "/") await dragMapWithMouse(page);
    }
  } finally {
    await context.close();
  }
});

test("sidebar, search, account, mobile navigation and logout work", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await expect(page).toHaveURL(/\/beranda$/);
  const map = await openMap(page);
  const before = (await map.boundingBox())!.width;
  await page.getByRole("button", { name: "Ringkas bilah samping" }).click();
  await expect
    .poll(async () => (await map.boundingBox())!.width)
    .toBeGreaterThan(before);
  await expect(
    page.getByRole("button", { name: "Perluas bilah samping" }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: info.outputPath("sidebar-ringkas-1440.png"),
    animations: "disabled",
  });
  const search = page.locator(".user-topbar .user-search");
  await search
    .getByText("Cari budaya, workshop, atau mentor...", { exact: true })
    .click();
  await search
    .getByRole("searchbox", { name: "Cari konten pratinjau" })
    .fill("Borobudur");
  await search.getByRole("link", { name: /Candi Borobudur/ }).click();
  await expect(page).toHaveURL(/#arsip$/);
  await expect(
    page
      .getByRole("navigation", { name: "Navigasi pengguna desktop" })
      .getByRole("link", { name: "Arsip Budaya" }),
  ).toHaveAttribute("aria-current", "location");
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = page.getByRole("navigation", {
    name: "Navigasi pengguna mobile",
  });
  await mobile.getByRole("link", { name: "Belajar" }).click();
  await expect(page).toHaveURL(/#belajar$/);
  await expect(mobile.getByRole("link", { name: "Belajar" })).toHaveAttribute(
    "aria-current",
    "location",
  );
  await page.screenshot({
    path: info.outputPath("navigasi-mobile-aktif-390.png"),
    animations: "disabled",
  });
  await mobile.getByRole("link", { name: "Aktivitas" }).click();
  await expect(page).toHaveURL(/#aktivitas$/);
  await mobile.getByRole("link", { name: "Profil" }).click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(mobile.getByRole("link", { name: "Profil" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.locator("summary[aria-label='Menu akun']").click();
  await page
    .locator(".user-account")
    .getByRole("button", { name: "Keluar" })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk$/);
});

for (const viewport of [viewports[1], viewports[4]]) {
  test(
    "map interactions and tile fallback at " + viewport.width,
    async ({ page }, info) => {
      await page.setViewportSize(viewport);
      await page.route("https://tile.openstreetmap.org/**", (route) =>
        route.abort(),
      );
      await page.goto("/");
      const map = await openMap(page);
      const section = page.locator("#arsip");
      const surface = await map.boundingBox();
      const card = section.locator(".cultural-map-details");
      await expect(card).toHaveCSS("--location-tone", "#414a31");
      const locationTitle = card.getByRole("heading", { name: "Kampung Naga" });
      await expect(locationTitle).toHaveCSS(
        "font-family",
        '"Plus Jakarta Sans", sans-serif',
      );
      await expect(locationTitle).toHaveCSS("font-weight", "650");
      await expect(
        card.locator(".cultural-location-description:visible"),
      ).toHaveCSS("font-family", "Inter, sans-serif");
      const cardBounds = await card.boundingBox();
      expect(cardBounds?.width).toBeLessThanOrEqual(296);
      expect(surface?.width).toBe(viewport.width);
      expect(surface?.height).toBeGreaterThanOrEqual(
        viewport.width === 1440 ? 736 : 304,
      );
      const header = await section
        .locator(".cultural-map-header")
        .boundingBox();
      const toolbar = await section
        .locator(".cultural-map-toolbar")
        .boundingBox();
      expect(header).not.toBeNull();
      expect(toolbar).not.toBeNull();
      expect(header!.y + header!.height).toBeLessThanOrEqual(surface!.y);
      if (viewport.width === 1440)
        expect(toolbar!.x).toBeGreaterThan(viewport.width / 2);
      if (viewport.width === 1440) {
        expect(cardBounds!.x).toBeGreaterThan(viewport.width / 2);
        expect(
          surface!.y + surface!.height - cardBounds!.y - cardBounds!.height,
        ).toBeCloseTo(24, 0);
      } else {
        const sectionBounds = await section.boundingBox();
        expect(sectionBounds!.height + 68).toBeCloseTo(viewport.height, 0);
        expect(cardBounds!.y).toBeGreaterThan(surface!.y);
        expect(
          surface!.y + surface!.height - cardBounds!.y - cardBounds!.height,
        ).toBeCloseTo(40, 0);
      }
      await expect(
        section.getByRole("link", { name: "Fokus ke Peta" }),
      ).toHaveCount(0);
      await expect(
        section.getByRole("heading", { level: 2 }).locator("em"),
      ).toHaveCSS("color", "rgb(27, 67, 50)");
      await map.focus();
      await expect(map).toBeFocused();
      const geometry = map.locator("path").first();
      const initial = await geometry.getAttribute("d");
      await section.getByRole("button", { name: "Perbesar peta" }).click();
      await expect.poll(() => geometry.getAttribute("d")).not.toBe(initial);
      await section
        .getByRole("button", { name: "Atur ulang tampilan peta" })
        .click();
      await map.focus();
      const pane = map.locator(".leaflet-map-pane");
      const pan = await pane.getAttribute("style");
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => pane.getAttribute("style")).not.toBe(pan);
      await dragMapWithMouse(page);
      const search = section.getByRole("searchbox", {
        name: "Cari destinasi budaya",
      });
      await search.fill("  MAGELANG ");
      await expect(map.locator(".leaflet-marker-icon")).toHaveCount(1);
      await expect(
        card.getByRole("heading", { name: "Candi Borobudur" }),
      ).toBeVisible();
      await search.fill("tidak tersedia");
      await expect(map.locator(".leaflet-marker-icon")).toHaveCount(0);
      await expect(card.locator("p")).toHaveText(
        "Destinasi tidak ditemukan. Coba kata kunci atau kategori lain.",
      );
      await search.clear();
      const filter = section.locator(".cultural-map-filter-menu summary");
      await filter.press("Enter");
      await expect(
        section.getByRole("group", { name: "Kategori lokasi budaya" }),
      ).toBeVisible();
      await section
        .getByRole("button", { name: "Arsitektur", exact: true })
        .press("Escape");
      await expect(filter).toBeFocused();
      await expect(
        section.getByRole("group", { name: "Kategori lokasi budaya" }),
      ).toBeHidden();
      await filter.press("Enter");
      await section
        .getByRole("button", { name: "Arsitektur", exact: true })
        .click();
      await expect(
        section.getByRole("heading", { name: "Candi Borobudur" }),
      ).toBeVisible();
      await expect(card).toHaveCSS("--location-tone", "#323f53");
      const selectedBounds = await card.boundingBox();
      expect(selectedBounds?.width).toBe(cardBounds?.width);
      expect(selectedBounds?.height).toBe(cardBounds?.height);
      await expect(map.locator(".leaflet-marker-icon")).toHaveCount(1);
      await expect(filter).toBeFocused();
      await filter.press("Enter");
      await section
        .getByRole("button", { name: "Semua lokasi", exact: true })
        .click();
      await expect(
        section.getByText("Daftar lokasi pada peta", { exact: true }),
      ).toHaveCount(0);
      await expect(card.getByRole("button")).toHaveCount(0);
      await map.getByRole("button", { name: "Kampung Naga" }).click();
      await expect(
        section.getByRole("heading", { name: "Kampung Naga" }),
      ).toBeVisible();
      await map.getByRole("button", { name: "Candi Borobudur" }).click();
      await expect(
        section.getByRole("heading", { name: "Candi Borobudur" }),
      ).toBeVisible();
      await section.screenshot({
        path: info.outputPath("peta-terpilih-" + viewport.width + ".png"),
        animations: "disabled",
      });
      await section
        .getByRole("button", { name: "Tampilkan detail jalan" })
        .click();
      await expect(
        section.getByText(/Sebagian peta tidak tersedia/),
      ).toBeVisible();
      await expect(
        section.getByRole("link", { name: "© OpenStreetMap contributors" }),
      ).toBeVisible();
      await expect(
        section.getByRole("heading", { name: "Candi Borobudur" }),
      ).toBeVisible();
    },
  );
}

test("password role destinations and restricted users preserve authorization", async ({
  browser,
  baseURL,
}) => {
  for (const [role, expected] of [
    ["partner", "/mitra"],
    ["admin", "/admin"],
    ["suspended", "/masuk"],
    ["deactivated", "/masuk"],
  ]) {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      const response = page.waitForResponse(
        (item) =>
          new URL(item.url()).pathname === "/api/v1/auth/login" &&
          item.request().method() === "POST",
      );
      await login(page, role);
      const result = await response;
      if (expected === "/masuk") {
        expect(result.status()).toBe(403);
        await expect(page.getByText(/tidak memiliki izin/)).toBeVisible();
      } else {
        expect(result.status()).toBe(200);
      }
      await expect(page).toHaveURL(new URL(expected, baseURL).href);
      await page.goto("/beranda");
      await expect(page).toHaveURL(
        new URL(expected === "/masuk" ? "/masuk" : "/akses-ditolak", baseURL)
          .href,
      );
    } finally {
      await context.close();
    }
  }
});

for (const [kind, code] of [
  ["user", "1"],
  ["consent", "2"],
  ["admin", "3"],
]) {
  test(
    "isolated Google OAuth " + kind + " resolves the approved destination",
    async ({ page }) => {
      await page.route("**/auth/v1/authorize?**", (route) =>
        route.fulfill({ body: "Provider fixture", contentType: "text/plain" }),
      );
      await page.goto("/masuk");
      const site = new URL(page.url()).origin;
      await page.getByRole("button", { name: "Masuk dengan Google" }).click();
      await expect(page.getByText("Provider fixture")).toBeVisible();
      await page.goto(
        site +
          "/auth/callback?code=aaaaaaaa-000" +
          code +
          "-4000-8000-aaaaaaaaaaaa",
      );
      if (kind === "admin") {
        await expect(page).toHaveURL(/\/masuk\?google=password$/);
        await page.goto("/beranda");
        await expect(page).toHaveURL(/\/masuk$/);
        return;
      }
      if (kind === "consent") {
        await expect(page).toHaveURL(/\/lengkapi-pendaftaran$/);
        await page.goto("/beranda");
        await expect(page).toHaveURL(/\/lengkapi-pendaftaran$/);
        for (const box of await page.getByRole("checkbox").all())
          await box.check();
        await page
          .getByRole("button", { name: /Simpan dan lanjutkan/ })
          .click();
      }
      await expect(page).toHaveURL(/\/beranda$/);
      await expect(
        page.getByRole("heading", { name: "Halo, Rani Uji!" }),
      ).toBeVisible();
    },
  );
}
