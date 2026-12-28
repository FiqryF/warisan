import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";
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
          page.getByText(/Halo, Rani Uji — selamat datang kembali/),
        ).toHaveCount(0);
        await expect(
          page
            .locator(".home-explore")
            .getByRole("heading", { level: 3 })
            .first(),
        ).toBeVisible();
      } else {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.locator(".user-bottom-nav")).toHaveCount(0);
        const desktopMenu = page.getByRole("navigation", {
          name: "Navigasi publik",
          exact: true,
        });
        const anchors = await desktopMenu
          .getByRole("link")
          .evaluateAll((links) =>
            links.map((link) => link.getAttribute("href")),
          );
        expect(anchors).toEqual([
          "/#kenali",
          "/#arsip",
          "/#regenerasi",
          "/#workshop",
          "/#belajar",
          "/#mitra-budaya",
        ]);
        const mapLink = desktopMenu.getByRole("link", { name: "Peta Budaya" });
        await mapLink.click();
        await expect(mapLink).toHaveAttribute("aria-current", "location");
        const urgency = page.locator("#kenali");
        const urgencyTitle = urgency.getByRole("heading", {
          name: "Budaya tidak cukup hanya diingat.",
        });
        await expect(urgencyTitle).toHaveCSS("font-family", /Newsreader/);
        await expect(urgencyTitle.locator("em")).toHaveCSS(
          "color",
          "rgb(154, 57, 24)",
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
        for (const section of [
          "#kenali",
          "#regenerasi",
          "#workshop",
          "#mitra-budaya",
        ]) {
          await expect(landing.locator(section)).toHaveCSS(
            "background-color",
            "rgb(255, 255, 255)",
          );
        }
        await expect(page.locator(".stitch-hero")).toHaveCSS(
          "mask-image",
          "none",
        );
        const mapSection = page.locator("#arsip");
        await expect(mapSection).toHaveCSS("background-image", "none");
        await expect(mapSection).toHaveCSS(
          "background-color",
          "rgba(0, 0, 0, 0)",
        );
        await expect(mapSection).toHaveCSS(
          "border-top-color",
          "rgba(0, 0, 0, 0)",
        );
        await expect(page.locator(".stitch-footer")).toHaveCSS(
          "background-color",
          "rgb(18, 43, 34)",
        );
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
            await expect(nav.getByRole("link")).toHaveCount(3);
            await expect(nav.getByRole("button")).toHaveCount(2);
          } else {
            await expect(nav).toBeHidden();
            await expect(
              page.getByRole("navigation", {
                name: "Navigasi utama",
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
          const hero = page.locator(user ? ".user-home" : ".stitch-hero");
          const display =
            user && desktop
              ? hero.locator(".user-welcome h1")
              : hero.getByRole("heading", { level: 1 });
          await page.evaluate(() => document.fonts.ready);
          const publicMobileMenu = page.getByRole("button", {
            name: "Menu",
            exact: true,
          });
          if (!user && !desktop) await publicMobileMenu.click();
          const samples = user
            ? [
                ".user-welcome h1 span",
                ".user-culture-map .cultural-map-header h2",
                ".user-welcome .home-intro",
                ".home-strip .home-pill",
                ".home-practice-eyebrow",
                desktop
                  ? ".home-nav nav a"
                  : ".user-bottom-nav a > span:last-child",
              ]
            : [
                ".stitch-display",
                ".discovery-public .stitch-heading",
                ".stitch-hero-message p",
                ".stitch-hero-actions .stitch-button",
                ".landing-lang-eyebrow",
                desktop
                  ? ".stitch-public-desktop-menu > a"
                  : "#mobile-nav-drawer > a",
              ];
          const typography = await page.evaluate(
            (selectors) =>
              selectors.map((selector) => {
                const element = document.querySelector(selector);
                if (!element)
                  throw new Error("Missing typography sample " + selector);
                const {
                  fontFamily,
                  fontSize,
                  fontWeight,
                  lineHeight,
                  letterSpacing,
                } = getComputedStyle(element);
                return {
                  selector,
                  fontFamily,
                  fontSize,
                  fontWeight,
                  lineHeight,
                  letterSpacing,
                };
              }),
            samples,
          );
          const cdp = await page.context().newCDPSession(page);
          try {
            await cdp.send("DOM.enable");
            await cdp.send("CSS.enable");
            const { root } = await cdp.send("DOM.getDocument");
            const evidence = [];
            for (const sample of typography) {
              const { nodeId } = await cdp.send("DOM.querySelector", {
                nodeId: root.nodeId,
                selector: sample.selector,
              });
              const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", {
                nodeId,
              });
              const family = sample.fontFamily
                .split(",")[0]
                .replaceAll('"', "");
              expect(
                fonts.some(
                  (font) =>
                    font.isCustomFont &&
                    (font.familyName === family ||
                      font.familyName.startsWith(family + " ")) &&
                    font.glyphCount > 0,
                ),
                sample.selector + " " + JSON.stringify(fonts),
              ).toBe(true);
              evidence.push({ ...sample, fonts });
            }
            const file =
              (user ? "beranda-" : "landing-") +
              viewport.width +
              "-typography.json";
            await writeFile(
              info.outputPath(file),
              JSON.stringify(evidence, null, 2),
            );
          } finally {
            await cdp.detach();
            if (!user && !desktop) await publicMobileMenu.click();
          }
          await expect(display).toHaveCSS("font-family", /Newsreader/);
          await expect(display).toHaveCSS("font-weight", "400");
          const size = Math.max(40, Math.min(84, viewport.width * 0.066));
          const metrics = await display.evaluate((el) => {
            const s = getComputedStyle(el);
            return [s.fontSize, s.lineHeight, s.letterSpacing].map(parseFloat);
          });
          expect(metrics[0]).toBeCloseTo(size, 2);
          expect(metrics[1]).toBeCloseTo(size * 1.08, 2);
          expect(metrics[2]).toBeCloseTo(size * -0.02, 2);
          if (!user) {
            await expect(hero).toHaveCSS("mask-image", "none");
            const headings = await page
              .locator(
                ".discovery-public > :not(.stitch-map-landing) :is(.stitch-heading:not(.landing-lang-heading), .stitch-journey-heading)",
              )
              .evaluateAll((elements) =>
                elements.map((element) => {
                  const style = getComputedStyle(element);
                  return [
                    style.fontFamily,
                    style.fontSize,
                    style.fontWeight,
                    style.lineHeight,
                    style.letterSpacing,
                  ];
                }),
              );
            expect(headings).toHaveLength(5);
            const learningHeading = page.locator(
              "#belajar .landing-lang-heading",
            );
            await expect(learningHeading).toHaveCSS(
              "font-family",
              /Newsreader/,
            );
            await expect(learningHeading).toHaveCSS("font-weight", "400");
            expect(headings[0][0]).toContain("Newsreader");
            expect(
              new Set(headings.map((style) => JSON.stringify(style))).size,
            ).toBe(1);
            await expect(page.locator("#arsip .stitch-heading")).toHaveCSS(
              "font-family",
              /Newsreader/,
            );
          }
          if (user && desktop)
            await expect(page.locator(".user-sidebar")).toBeHidden();
          if (user && !desktop)
            await expect(page.locator(".user-bottom-nav")).toHaveCSS(
              "position",
              "fixed",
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
          // The map uses a fallback when external map tiles cannot load.
          await page
            .locator("main img:not(.leaflet-tile)")
            .evaluateAll((images) =>
              Promise.all(
                images.map(async (node) => {
                  const image = node as HTMLImageElement;
                  image.loading = "eager";
                  try {
                    await image.decode();
                  } catch (error) {
                    throw new Error(
                      "Could not decode " + (image.currentSrc || image.src),
                      { cause: error },
                    );
                  }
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

test("public sections, legal links, mobile menu and language preview work", async ({
  page,
}, info) => {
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
  await expect(navigation.getByRole("link")).toHaveText([
    "Kenali WARISAN",
    "Peta Budaya",
    "Regenerasi",
    "Workshop",
    "Bahasa Daerah",
    "Kemitraan",
  ]);
  await navigation.getByRole("link", { name: "Bahasa Daerah" }).click();
  await expect(navigation).toBeHidden();
  await expect(page).toHaveURL(/#belajar$/);
  await menu.press("Enter");
  await expect(
    navigation.getByRole("link", { name: "Bahasa Daerah" }),
  ).toHaveAttribute("aria-current", "location");
  await menu.press("Escape");
  const section = page.locator("#belajar");
  await expect(
    section.getByRole("heading", {
      name: /Kenali budaya lewat bahasa daerah/i,
    }),
  ).toBeVisible();
  await expect(
    section.getByRole("link", { name: "Mulai Belajar Gratis" }),
  ).toHaveAttribute("href", "/daftar");
  await expect(
    section.getByRole("link", { name: "Buka kelas" }),
  ).toHaveAttribute("href", "/daftar");
  await expect(
    section.getByRole("link", { name: "Lihat materi" }).first(),
  ).toHaveAttribute("href", "/daftar");
  await section.screenshot({
    path: info.outputPath("landing-learning-390.png"),
  });
  const preview = section.locator("#latihan-bahasa");
  await preview.getByRole("button", { name: "Jawa", exact: true }).click();
  await expect(
    preview.getByRole("button", { name: "Jawa", exact: true, pressed: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("heading", { name: "Matur nuwun" }),
  ).toBeVisible();
  await preview.getByRole("button", { name: "Minang", exact: true }).click();
  await expect(
    preview.getByRole("heading", { name: "Tarimo kasih" }),
  ).toBeVisible();
  await preview.getByRole("button", { name: "Bali", exact: true }).click();
  await expect(preview.getByRole("heading", { name: "Suksma" })).toBeVisible();
  await expect(
    preview.getByRole("button", { name: /Dengarkan pengucapan/ }),
  ).toBeVisible();
  await preview.getByRole("button", { name: "Sunda", exact: true }).click();

  // A silent five-second WAV tests real browser playback without requiring local model weights.
  const sampleRate = 8000;
  const pcmBytes = sampleRate * 2 * 5;
  const wave = Buffer.alloc(44 + pcmBytes);
  wave.write("RIFF", 0);
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write("WAVEfmt ", 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(sampleRate, 24);
  wave.writeUInt32LE(sampleRate * 2, 28);
  wave.writeUInt16LE(2, 32);
  wave.writeUInt16LE(16, 34);
  wave.write("data", 36);
  wave.writeUInt32LE(pcmBytes, 40);

  const pronunciationRoute =
    /\/api\/v1\/lessons\/[^/]+\/pronunciation\?index=0&preview=1$/;
  await page.route(pronunciationRoute, (route) =>
    route.fulfill({ contentType: "audio/wav", body: wave }),
  );
  await preview.getByRole("button", { name: "Minang", exact: true }).click();
  await preview
    .getByRole("button", { name: "Dengarkan pengucapan Tarimo kasih" })
    .click();
  await expect
    .poll(() =>
      preview
        .locator("audio")
        .evaluate((element) =>
          element instanceof HTMLAudioElement ? element.currentTime : 0,
        ),
    )
    .toBeGreaterThan(0);
  await preview
    .getByRole("button", { name: "Hentikan pengucapan Tarimo kasih" })
    .click();
  await expect(preview.locator("audio")).toHaveJSProperty("paused", true);
  await page.unroute(pronunciationRoute);
  await preview.getByRole("button", { name: "Sunda", exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await section.scrollIntoViewIfNeeded();
  await section.screenshot({
    path: info.outputPath("landing-learning-1440.png"),
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const regeneration = page.locator("#regenerasi");
  await expect(
    regeneration.getByRole("heading", { level: 2 }).locator("em"),
  ).toHaveCSS("color", "rgb(154, 57, 24)");
  await regeneration
    .locator("summary")
    .filter({ hasText: "Praktik Bengkel & Sanggar" })
    .click();
  await expect(
    regeneration.getByText(/Latih teknik yang dipelajari/),
  ).toBeVisible();
  const programs = regeneration.locator("#pilihan-regenerasi");
  await expect(programs.getByRole("article")).toHaveCount(2);
  await expect(
    regeneration.getByText("Living Cultural Heritage", { exact: true }),
  ).toHaveCount(0);
  await expect(
    regeneration.getByText("Program Regenerasi", { exact: true }),
  ).toHaveCount(0);
  await expect(programs.getByRole("button")).toHaveCount(0);
  await expect(programs.getByText("Lihat Rincian & Silabus")).toHaveCount(0);
  await expect(regeneration.locator(".stitch-journey li")).toHaveCount(5);
  const partner = page.locator("#mitra-budaya");
  await expect(
    partner.locator(".stitch-heading-group .stitch-eyebrow"),
  ).toHaveCount(0);
  await expect(partner.getByRole("heading").locator("em")).toHaveText(
    "Warisan Nusantara.",
  );
  await expect(partner.getByRole("listitem")).toHaveCount(5);
  await expect(
    partner.getByRole("link", { name: "Lihat manfaat kemitraan" }),
  ).toHaveCount(0);
  await partner
    .locator("summary")
    .filter({ hasText: "Bergabung sebagai Mitra Budaya" })
    .click();
  await expect(
    partner.getByRole("link", { name: "Buat akun WARISAN" }),
  ).toHaveAttribute("href", "/daftar");
  await expect(
    page.getByRole("heading", {
      name: "Masa Depan Budaya Ada di Tangan Kita.",
    }),
  ).toHaveCount(0);
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText(/kredit foto/i)).toHaveCount(0);
  await expect(
    footer.getByRole("link", { name: "Kebijakan Privasi" }),
  ).toHaveAttribute("href", "/kebijakan-privasi");
  await footer.getByRole("link", { name: "Syarat & Ketentuan" }).click();
  await expect(page).toHaveURL(/\/syarat-dan-ketentuan$/);
  const credits = page.getByRole("region", { name: "Kredit foto budaya" });
  await expect(credits.getByRole("link", { name: "Kerildoank" })).toBeVisible();
  await expect(
    credits.getByRole("link", { name: "Justine Hong" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Kebijakan Privasi WARISAN", exact: true })
    .click();
  await expect(page).toHaveURL(/\/kebijakan-privasi$/);
});

test("regeneration uses staggered cards and step controls only on mobile", async ({
  page,
}) => {
  await page.setViewportSize(viewports[0]);
  await page.goto("/#regenerasi");

  const regeneration = page.locator("#regenerasi");
  const cards = regeneration.getByRole("article");
  const stage = page.locator("#regeneration-stage");
  const steps = regeneration.locator(".stitch-mobile-journey");
  await expect(steps.getByRole("button")).toHaveCount(5);
  await expect(
    steps.getByRole("button", { name: "Regenerasi", pressed: true }),
  ).toBeVisible();
  await expect(stage).toContainText("Tahap 4 dari 5");
  await steps.getByRole("button", { name: "Praktik" }).click();
  await expect(stage).toContainText("Mencoba langsung");

  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  if (!first || !second) throw new Error("Program cards must be visible");
  expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
  expect(second.y).toBeGreaterThan(first.y);
  expect(second.x + second.width).toBeLessThanOrEqual(viewports[0].width);

  await page.setViewportSize(viewports[4]);
  await expect(steps).toBeHidden();
  await expect(regeneration.getByRole("listitem")).toHaveCount(5);
  await expect(regeneration.getByRole("listitem").first()).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await expect(
    regeneration.locator(".stitch-regeneration-card-copy h3").first(),
  ).toHaveCSS("font-size", "28.8px");
});

test("landing workshop filters and carousel track the visible preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1224, height: 900 });
  await page.goto("/#workshop");
  const catalog = page.getByRole("region", { name: "Katalog Workshop" });
  const track = catalog.getByRole("region", {
    name: "Daftar pratinjau workshop",
  });
  const cards = track.getByRole("article");
  const count = catalog.locator("output");
  const workshopLink = catalog.getByRole("link", { name: "Jelajahi Workshop" });
  await expect(workshopLink).toHaveAttribute("href", "#daftar-workshop");
  for (const width of [320, 1224]) {
    await page.setViewportSize({ width, height: 900 });
    const slides = await catalog
      .locator(".stitch-workshop-controls")
      .boundingBox();
    const link = await workshopLink.boundingBox();
    if (!slides || !link)
      throw new Error("Expected both workshop actions to be visible");
    expect(slides.x + slides.width).toBeLessThan(link.x);
    expect(slides.y + slides.height / 2).toBeCloseTo(
      link.y + link.height / 2,
      0,
    );
    expect(link.x + link.width).toBeLessThanOrEqual(width);
  }
  await expect(
    catalog.getByRole("heading", { level: 2 }).locator("em"),
  ).toHaveCSS("color", "rgb(154, 57, 24)");
  await expect(cards).toHaveCount(4);
  await catalog.getByRole("button", { name: "Workshop berikutnya" }).click();
  await expect(count).toHaveText("2 dari 4");
  await track.evaluate((element) =>
    element.scrollTo({ left: element.scrollWidth, behavior: "instant" }),
  );
  await expect(count).toHaveText("4 dari 4");

  await catalog
    .getByRole("button", { name: "Batik & Tenun", exact: true })
    .click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Praktik Canting & Warna Alam");
  await expect(count).toHaveText("1 dari 1");
  await expect(
    catalog.getByRole("button", { name: "Workshop berikutnya" }),
  ).toBeDisabled();
  await cards.getByText("Jelajahi", { exact: false }).click();
  await expect(cards.getByText(/Contoh pengalaman/)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await catalog.getByRole("button", { name: "Semua", exact: true }).click();
  for (const activeIndex of [0, 1]) {
    if (activeIndex === 1) {
      await catalog
        .getByRole("button", { name: "Workshop berikutnya" })
        .click();
    }
    await expect(count).toHaveText(`${activeIndex + 1} dari 4`);
    await expect
      .poll(() =>
        track.evaluate((element) => {
          const viewport = element.getBoundingClientRect();
          return Array.from(element.children)
            .map((card) => card.getBoundingClientRect())
            .filter(
              (card) =>
                card.right > viewport.left && card.left < viewport.right,
            )
            .map((card) => [
              card.left - viewport.left,
              card.right - viewport.right,
            ]);
        }),
      )
      .toEqual([[0, 0]]);
  }
});

test("the landing page does not render the floating bottom-right chat button", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Kenali Budaya Lebih Dekat." }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Buka Asisten Budaya AI" }),
  ).toHaveCount(0);
  await expect(page.locator(".cultural-chat-launcher")).toHaveCount(0);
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
      const section = page.locator("#arsip");
      await expect(
        section.getByRole("group", { name: "Kontrol tampilan peta" }),
      ).toBeVisible();
      await expect(
        section.getByRole("searchbox", { name: "Cari destinasi budaya" }),
      ).toBeVisible();
      const filter = section.getByLabel("Filter kategori dan provinsi");
      await filter.tap();
      await expect(
        section.getByRole("combobox", { name: "Provinsi" }),
      ).toBeVisible();
      await filter.tap();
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
  await expect(page.locator(".user-sidebar")).toBeHidden();
  await page.getByRole("button", { name: "Buka menu pengguna" }).click();
  await expect(page.locator(".user-sidebar")).toHaveCSS("width", "240px");
  const sidebar = page.getByRole("navigation", {
    name: "Navigasi pengguna desktop",
  });
  for (const [name, href] of [
    ["Arsip Budaya", "/arsip-budaya"],
    ["Program Regenerasi", "/regenerasi"],
    ["Katalog Workshop", "/workshop"],
    ["Pembelajaran Bahasa Daerah", "/belajar-bahasa"],
    ["Aktivitas Saya", "/aktivitas"],
    ["Portofolio", "/profil/portofolio"],
    ["Tersimpan", "/tersimpan"],
    ["Profil", "/profil"],
    ["Beranda", "/beranda"],
  ]) {
    const link = sidebar.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await link.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(href);
    await expect(link).toHaveAttribute("aria-current", "page");
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toBeVisible();
    await expect(title).toHaveCSS("font-family", /Newsreader/);
    await page.getByRole("button", { name: "Tutup menu pengguna" }).click();
    await expect(sidebar).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Buka menu pengguna" }).click();
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/profil$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/beranda$/);
  await sidebar.getByRole("button", { name: "Asisten Budaya AI" }).click();
  const aiPopup = page.getByRole("dialog", { name: "Asisten Budaya AI" });
  await expect(aiPopup).toBeVisible();
  await expect(page).toHaveURL(/\/beranda$/);
  const aiPopupBox = await aiPopup.boundingBox();
  expect(aiPopupBox).not.toBeNull();
  expect(aiPopupBox!.width).toBeLessThan(700);
  expect(aiPopupBox!.height).toBeLessThan(800);
  await aiPopup
    .getByRole("button", { name: "Tutup popup Asisten Budaya AI" })
    .click();
  await expect(aiPopup).toBeHidden();
  const map = await openMap(page);
  await page.locator("#arsip").getByRole("searchbox").fill("Borobudur");
  await map.getByRole("button", { name: "Candi Borobudur" }).click();
  await expect(
    page.locator("#arsip").getByRole("heading", { name: "Candi Borobudur" }),
  ).toBeVisible();
  await page.locator("#arsip").getByRole("searchbox").fill("Kampung Naga");
  await map.getByRole("button", { name: "Kampung Naga" }).click();
  await page.screenshot({
    path: info.outputPath("dashboard-map-1440.png"),
    animations: "disabled",
  });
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
  await search.getByRole("button", { name: "Cari di Arsip Budaya" }).click();
  await expect(page).toHaveURL(/\/arsip-budaya\?search=Borobudur$/);
  await expect(
    page.getByRole("link", { name: "Candi Borobudur" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Navigasi pengguna desktop" })
      .getByRole("link", { name: "Arsip Budaya" }),
  ).toHaveAttribute("aria-current", "page");
  const expand = page.getByRole("button", { name: "Perluas bilah samping" });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.click();
  await page.reload();
  const topNavigation = page.getByRole("navigation", {
    name: "Navigasi utama",
    exact: true,
  });
  await expect(sidebar).toBeHidden();
  await expect(
    topNavigation.getByRole("link", { name: "Eksplorasi" }),
  ).toHaveAttribute("aria-current", "page");
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: info.outputPath("user-arsip-1440.png"),
    animations: "disabled",
  });
  await topNavigation
    .getByRole("link", { name: "Workshop", exact: true })
    .click();
  await expect(page).toHaveURL(/\/workshop$/);
  await expect(sidebar).toBeHidden();
  await expect(
    topNavigation.getByRole("link", { name: "Workshop", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const searchBox = await page
    .getByRole("searchbox", { name: "Cari Workshop" })
    .boundingBox();
  const categoryBox = await page
    .getByRole("combobox", { name: "Kategori", exact: true })
    .boundingBox();
  const regionBox = await page
    .getByRole("combobox", { name: "Wilayah", exact: true })
    .boundingBox();
  if (!searchBox || !categoryBox || !regionBox)
    throw new Error("Workshop filters must be visible");
  expect(searchBox.x + searchBox.width).toBeLessThan(categoryBox.x);
  expect(categoryBox.x + categoryBox.width).toBeLessThan(regionBox.x);
  await page.screenshot({
    path: info.outputPath("dashboard-workshop-1440.png"),
    animations: "disabled",
    fullPage: true,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = page.getByRole("navigation", {
    name: "Navigasi pengguna mobile",
  });
  const exploreButton = mobile.getByRole("button", { name: "Jelajahi" });
  await expect(exploreButton).toHaveAttribute("aria-current", "true");
  await page.screenshot({
    path: info.outputPath("navigasi-mobile-aktif-390.png"),
    animations: "disabled",
  });
  await exploreButton.click();
  const explore = page.getByRole("dialog", { name: "Jelajahi" });
  await expect(
    explore.getByRole("link", { name: "Katalog Workshop" }),
  ).toHaveAttribute("aria-current", "page");
  await page.screenshot({
    path: info.outputPath("dashboard-jelajahi-390.png"),
    animations: "disabled",
  });
  await page.keyboard.press("Escape");
  await expect(explore).toBeHidden();
  await expect(exploreButton).toBeFocused();
  await exploreButton.click();
  await page.setViewportSize({ width: 1024, height: 850 });
  await expect(page.locator("#user-navigation-sheet")).not.toHaveAttribute(
    "open",
    "",
  );
  await expect(
    topNavigation.getByRole("link", { name: "Workshop", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const learnButton = mobile.getByRole("button", { name: "Belajar" });
  await learnButton.click();
  const learn = page.getByRole("dialog", { name: "Belajar" });
  await expect(learn.getByRole("link")).toHaveCount(2);
  await expect(
    learn.getByRole("button", { name: "Asisten Budaya AI" }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("dashboard-belajar-390.png"),
    animations: "disabled",
  });
  await learn.getByRole("link", { name: "Pembelajaran Bahasa Daerah" }).click();
  await expect(page).toHaveURL(/\/belajar-bahasa$/);
  await expect(learn).toBeHidden();
  await expect(learnButton).toHaveAttribute("aria-current", "true");
  await mobile.getByRole("link", { name: "Aktivitas" }).click();
  await expect(page).toHaveURL(/\/aktivitas$/);
  await mobile.getByRole("link", { name: "Profil" }).click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(mobile.getByRole("link", { name: "Profil" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.locator("summary[aria-label='Menu akun']").click();
  await page.screenshot({
    path: info.outputPath("logout-dropdown-390.png"),
    animations: "disabled",
  });
  await page
    .locator(".user-account")
    .getByRole("button", { name: "Keluar" })
    .click();
  const logoutDialog = page.getByRole("dialog", {
    name: "Yakin ingin keluar?",
  });
  await expect(logoutDialog).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .include("dialog[open]")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
  await page.screenshot({
    path: info.outputPath("logout-confirm-390.png"),
    animations: "disabled",
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(logoutDialog).toBeVisible();
  await page.screenshot({
    path: info.outputPath("logout-confirm-1440.png"),
    animations: "disabled",
  });
  await logoutDialog.getByRole("button", { name: "Tidak" }).click();
  await expect(logoutDialog).toBeHidden();
  await expect(page).toHaveURL(/\/profil$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("summary[aria-label='Menu akun']").click();
  await page.screenshot({
    path: info.outputPath("logout-dropdown-390.png"),
    animations: "disabled",
  });
  await page
    .locator(".user-account")
    .getByRole("button", { name: "Keluar" })
    .click();
  await expect(logoutDialog).toBeVisible();
  await logoutDialog.getByRole("button", { name: "Ya, Keluar" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk$/);
  const emailInput = page.getByLabel("Email", { exact: true });
  const passwordInput = page.getByLabel("Kata sandi", { exact: true });
  await expect(emailInput).toHaveValue("");
  await expect(passwordInput).toHaveValue("");
  await expect(emailInput).toHaveAttribute("autocomplete", "off");
  await expect(passwordInput).toHaveAttribute("autocomplete", "new-password");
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
      await expect(locationTitle).toHaveCSS("font-family", /Plus Jakarta Sans/);
      await expect(locationTitle).toHaveCSS("font-weight", "650");
      await expect(
        card.locator(".cultural-location-description:visible"),
      ).toHaveCSS("font-family", /Plus Jakarta Sans/);
      const cardBounds = await card.boundingBox();
      expect(cardBounds).not.toBeNull();
      if (viewport.width === 1440) {
        expect(surface?.width).toBe(viewport.width);
      } else {
        expect(surface?.width).toBeGreaterThanOrEqual(viewport.width - 40);
        expect(surface?.width).toBeLessThan(viewport.width);
      }
      expect(surface?.height).toBeGreaterThanOrEqual(
        viewport.width === 1440 ? 736 : 480,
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
      if (viewport.width === 1440) {
        expect(toolbar!.x).toBeGreaterThan(viewport.width / 2);
        expect(cardBounds!.width).toBeLessThanOrEqual(296);
        expect(cardBounds!.x).toBeGreaterThan(viewport.width / 2);
        expect(
          surface!.y + surface!.height - cardBounds!.y - cardBounds!.height,
        ).toBeCloseTo(24, 0);
      } else {
        expect(cardBounds!.y).toBeGreaterThan(surface!.y);
        expect(cardBounds!.y + cardBounds!.height).toBeLessThanOrEqual(
          surface!.y + surface!.height + 1,
        );
        expect(cardBounds!.height).toBeLessThanOrEqual(165);
      }
      await expect(
        section.getByRole("link", { name: "Fokus ke Peta" }),
      ).toHaveCount(0);
      await expect(
        section.getByRole("heading", { level: 2 }).locator("em"),
      ).toHaveCSS("color", "rgb(26, 58, 46)");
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
      await expect(
        card.getByRole("paragraph").filter({
          hasText:
            "Destinasi tidak ditemukan. Coba kata kunci atau kategori lain.",
        }),
      ).toBeVisible();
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
      await expect(
        section.getByText(/^2 dari \d+ lokasi budaya$/),
      ).toBeVisible();
      if (viewport.width === 1440) {
        await map.getByRole("button", { name: "Candi Borobudur" }).click();
        const next = map.getByRole("button", {
          name: "Kompleks Candi Prambanan",
        });
        const before = await next.boundingBox();
        expect(before).not.toBeNull();
        await next.click();
        await expect(next).toHaveAttribute("aria-current", "true");
        await expect
          .poll(async () => {
            const after = await next.boundingBox();
            return after
              ? Math.hypot(after.x - before!.x, after.y - before!.y)
              : 0;
          })
          .toBeGreaterThan(10);
        await filter.focus();
      }
      await expect(filter).toBeFocused();
      await filter.press("Enter");
      await section
        .getByRole("button", { name: "Hapus semua filter", exact: true })
        .click();
      await expect(search).toHaveValue("");
      await expect(
        section.getByText("Daftar lokasi pada peta", { exact: true }),
      ).toHaveCount(0);
      await expect(card.getByRole("button")).toHaveCount(0);
      await search.fill("Kampung Naga");
      const nagaMarker = map.getByRole("button", { name: "Kampung Naga" });
      await expect(nagaMarker).toBeVisible();
      const markerBounds = await nagaMarker.boundingBox();
      expect(markerBounds?.width).toBeGreaterThanOrEqual(44);
      expect(markerBounds?.height).toBeGreaterThanOrEqual(44);
      await nagaMarker.click();
      await expect(
        section.getByRole("heading", { name: "Kampung Naga" }),
      ).toBeVisible();
      await search.fill("Borobudur");
      await map.getByRole("button", { name: "Candi Borobudur" }).click();
      await expect(
        section.getByRole("heading", { name: "Candi Borobudur" }),
      ).toBeVisible();
      await section.screenshot({
        path: info.outputPath("peta-terpilih-" + viewport.width + ".png"),
        animations: "disabled",
      });
      await expect(map).toHaveAttribute("data-tiles", "false");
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
      if (role === "partner" || role === "admin") {
        const shell = page.locator(
          role === "partner" ? ".partner-console" : ".admin-console",
        );
        await expect(shell).toHaveCSS("background-color", "rgb(255, 255, 255)");
      }
      await expect(page.locator(".user-bottom-nav")).toHaveCount(0);
      for (const path of ["/beranda", "/arsip-budaya", "/profil/portofolio"]) {
        await page.goto(path);
        await expect(page).toHaveURL(
          new URL(expected === "/masuk" ? "/masuk" : "/akses-ditolak", baseURL)
            .href,
        );
      }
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
        page.getByRole("heading", {
          name: "Hidupkan Budaya, Sambungkan Generasi.",
        }),
      ).toBeVisible();
    },
  );
}

test("desktop home connects navigation, nearby culture, courses and search", async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -7.36, longitude: 108 });
  await page.setViewportSize({ width: 1440, height: 960 });
  await login(page);
  await expect(page).toHaveURL(/\/beranda$/);
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  await expect(nav.getByRole("link")).toHaveCount(6);
  await expect(page.locator(".home-categories button")).toHaveCount(6);
  await expect(page.locator(".home-place")).toHaveCount(4);
  await expect(page.locator(".home-lang-card")).toHaveCount(4);
  const header = page.locator(".user-topbar");
  await expect(header).toHaveCSS("position", "sticky");
  const hero = page.locator(".ue-bento-hero");
  await expect(hero).toHaveCSS("border-radius", "0px");
  await expect(hero).toHaveCSS("box-shadow", "none");
  await expect(page.locator(".user-home")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  const banner = await hero.boundingBox();
  const shortcuts = await page.locator(".home-strip").boundingBox();
  const bar = await header.boundingBox();
  if (!banner || !bar || !shortcuts) throw new Error("Missing home layout");
  expect(banner.x).toBe(bar.x);
  expect(banner.width).toBe(bar.width);
  expect(banner.y).toBe(bar.y);
  expect(shortcuts.y).toBeCloseTo(banner.y + banner.height);
  for (const sample of [
    nav.getByRole("link").first(),
    page.locator(".home-strip input"),
  ]) {
    await expect(sample).toHaveCSS("font-family", /Plus Jakarta Sans/);
  }
  await expect(page.locator(".home-lang-card").first()).toHaveCSS(
    "font-family",
    /Plus Jakarta Sans/,
  );
  await expect(page.locator(".home-explore h2")).toHaveCSS(
    "font-family",
    /Newsreader/,
  );
  await expect(page.locator(".user-stage")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await expect(page.locator(".user-regeneration-preview")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(header).toHaveAttribute("data-solid", "false");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: info.outputPath("desktop-user.png") });
  await page.screenshot({
    path: info.outputPath("desktop-full.png"),
    fullPage: true,
  });
  for (const width of [1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 960 });
    await expect(page.locator(".user-stage")).toHaveJSProperty(
      "scrollWidth",
      width,
    );
    await page.screenshot({ path: info.outputPath(`home-${width}.png`) });
  }
  await page.setViewportSize({ width: 1440, height: 1080 });
  await nav.getByRole("link", { name: "Eksplorasi" }).click();
  await expect(header).toHaveAttribute("data-solid", "true");
  const categories = page.locator(".home-categories");
  await categories.getByRole("button", { name: "Kriya" }).click();
  await expect(page.locator(".home-place").first()).toContainText(
    "Batik Indonesia",
  );
  await categories.getByRole("button", { name: "Semua" }).click();
  await expect(page.locator(".home-place")).toHaveCount(4);
  await page.locator(".home-place").first().click();
  const panel = page.getByRole("dialog", { name: "Angklung Indonesia" });
  await expect(
    panel.getByRole("link", { name: "Buka arsip budaya" }),
  ).toHaveAttribute("href", "/arsip-budaya/angklung");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  for (const [label, id] of [
    ["Bahasa Daerah", "bahasa-daerah"],
    ["Workshop", "katalog-workshop"],
    ["Regenerasi", "program-regenerasi"],
    ["Peta Budaya", "arsip"],
  ]) {
    await nav.getByRole("link", { name: label }).click();
    await expect(page.locator("#" + id)).toBeInViewport();
    await expect(nav.getByRole("link", { name: label })).toHaveAttribute(
      "aria-current",
      "location",
    );
    if (id === "bahasa-daerah") {
      const section = page.locator("#bahasa-daerah");
      await section.screenshot({
        path: info.outputPath("desktop-learning.png"),
        style: ".user-topbar { visibility: hidden; }",
      });
      await expect(
        section.getByRole("link", { name: /Bahasa Jawa/ }),
      ).toHaveAttribute("href", /^\/belajar-bahasa\/jawa/);
      await expect(
        section.getByRole("link", { name: "Lihat Pilihan Bahasa" }),
      ).toHaveAttribute("href", "/belajar-bahasa");
    }
    if (id === "katalog-workshop") {
      await page.screenshot({
        path: info.outputPath("desktop-workshop.png"),
        animations: "disabled",
      });
    }
  }
  await page.getByRole("button", { name: "Aktifkan", exact: true }).click();
  await expect(page.locator("#lokasi-budaya a")).toHaveAttribute(
    "href",
    /arsip-budaya\/kampung-naga/,
  );
  const search = page.locator(".home-strip input");
  await search.fill("Angklung");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/pencarian\?q=Angklung/);
});
