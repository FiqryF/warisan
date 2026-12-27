import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("publishes the approved regeneration summary fields and citation", async ({
  page,
  request,
}) => {
  const result = await request.get("/api/v1/cultures/wayang");
  expect(result.ok()).toBe(true);
  const { data } = await result.json();
  expect(data.regeneration_summaries).toHaveLength(1);
  expect(data.regeneration_summaries[0]).toMatchObject({
    reason: "Contoh alasan dari fixture pengujian.",
    source: { publisher: "Fixture WARISAN" },
    method_version: "1.0",
  });
  expect(data.regeneration_summaries[0]).not.toHaveProperty("community_input");
  expect(data.regeneration_summaries[0]).not.toHaveProperty("transmission");
  await page.goto("/budaya/wayang");
  await expect(
    page.getByText("Contoh alasan dari fixture pengujian.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Sumber uji sintetis" }),
  ).toHaveAttribute("href", "https://example.invalid/assessment");
  await page.goto(
    "/budaya/peta?province=Papua&priority=medium&layer=regeneration",
  );
  await page
    .getByRole("region", { name: "Peta interaktif lokasi budaya" })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByText("Komunitas uji sintetis", { exact: true }),
  ).toBeVisible();
  const summary = page.getByRole("link", { name: "Lihat alasan dan sumber" });
  await expect(summary).toHaveAttribute("href", /\/budaya\/noken#penilaian-/);
  await summary.click();
  await expect(
    page.getByRole("link", { name: "Sumber uji sintetis" }),
  ).toBeVisible();
});

async function picture(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: info.outputPath(name + ".png"),
    animations: "disabled",
    fullPage: true,
  });
}

test("public catalogue API validates queries, paginates, and returns GeoJSON", async ({
  request,
}) => {
  const first = await request.get("/api/v1/cultures?page_size=5");
  const next = await request.get("/api/v1/cultures?page_size=5&page=2");
  expect(first.status()).toBe(200);
  expect(next.status()).toBe(200);
  const a = (await first.json()).data;
  const b = (await next.json()).data;
  expect(a.total).toBe(20);
  expect(a.items).toHaveLength(5);
  expect(b.items).toHaveLength(5);
  expect(b.items.map(({ slug }: { slug: string }) => slug)).not.toContain(
    a.items[0].slug,
  );
  const combined = await request.get(
    "/api/v1/cultures?province=Jawa%20Tengah&category=architecture&search=magelang",
  );
  const { data } = await combined.json();
  expect(data.items.map(({ slug }: { slug: string }) => slug)).toEqual([
    "borobudur",
  ]);
  expect(
    await (await request.get("/api/v1/cultures?priority=high")).json(),
  ).toMatchObject({ data: { total: 1 } });
  expect(
    await (await request.get("/api/v1/cultures?priority=unassessed")).json(),
  ).toMatchObject({ data: { total: 17 } });
  for (const path of [
    "/api/v1/cultures?page=1&page=2",
    "/api/v1/cultures?status=draft",
    "/api/v1/cultures?page_size=999",
    "/api/v1/maps/cultures?bbox=142,-11,95,6",
  ])
    expect((await request.get(path)).status()).toBe(400);
  expect(
    (await request.get("/api/v1/cultures/arsip-yang-tidak-ada")).status(),
  ).toBe(404);
  const categoryResponse = await request.get("/api/v1/culture-categories");
  expect((await categoryResponse.json()).data).toHaveLength(8);
  const map = await request.get(
    "/api/v1/maps/cultures?category=architecture&province=Jawa%20Tengah&bbox=95,-11,142,6",
  );
  expect(map.headers()["content-type"]).toContain("application/geo+json");
  const features = (await map.json()).features;
  expect(features).toHaveLength(1);
  expect(features[0].geometry.coordinates[0]).toBeGreaterThan(100);
  expect(features[0].properties.priority).toBe("unassessed");
});

test("map pagination includes every valid location beyond the first page", async ({
  request,
}) => {
  const response = await request.get(
    "/api/v1/maps/cultures?province=Provinsi%20uji%20paginasi",
  );
  expect(response.ok()).toBe(true);
  const result = await response.json();
  expect(result.meta.truncated).toBe(false);
  expect(result.features).toHaveLength(405);
  expect(
    new Set(result.features.map(({ id }: { id: string }) => id)).size,
  ).toBe(405);
  expect(result.features.at(-1).properties.location_name).toBe(
    "Lokasi uji 404",
  );
});

test("archive filters, real navigation, source detail, empty and error UI", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/budaya");
  await expect(
    page.getByRole("heading", { name: "Arsip Budaya", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("20 catatan budaya")).toBeVisible();
  await picture(page, info, "arsip-desktop");
  await page.getByRole("link", { name: "Berikutnya" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Halaman 2 dari 2")).toBeVisible();
  await page.goBack();
  await page.getByRole("searchbox", { name: "Cari budaya" }).fill("Borobudur");
  await page.getByRole("button", { name: "Terapkan filter" }).click();
  await expect(page).toHaveURL(/search=Borobudur/);
  await expect(page.getByText("1 catatan budaya")).toBeVisible();
  await picture(page, info, "arsip-pencarian");
  await page
    .getByRole("combobox", { name: "Kategori", exact: true })
    .selectOption("architecture");
  await page
    .getByRole("combobox", { name: "Provinsi", exact: true })
    .fill("Jawa Tengah");
  await page.getByRole("button", { name: "Terapkan filter" }).click();
  await expect(page.getByText("1 catatan budaya")).toBeVisible();
  await picture(page, info, "arsip-filter");
  await page
    .getByRole("link", { name: "Candi Borobudur", exact: true })
    .click();
  await expect(page).toHaveURL(/\/budaya\/borobudur$/);
  await expect(
    page.getByRole("link", { name: "Borobudur Temple Compounds", exact: true }),
  ).toHaveAttribute("href", "https://whc.unesco.org/en/list/592/");
  await expect(
    page.getByText("Belum tersedia penilaian terbit", { exact: false }),
  ).toBeVisible();
  await picture(page, info, "arsip-detail-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Candi Borobudur",
      exact: true,
      level: 1,
    }),
  ).toBeVisible();
  await picture(page, info, "arsip-detail-mobile");
  await page.goto("/budaya?search=tidakadacatatan");
  await expect(page.getByText("0 catatan budaya")).toBeVisible();
  await page.goto("/budaya?search=fixturefehler");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "sementara tidak tersedia",
  );
  await expect(page.getByRole("link", { name: "Coba lagi" })).toHaveAttribute(
    "href",
    "/budaya?search=fixturefehler",
  );
  await page
    .getByRole("link", { name: "WARISAN", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
});

test("dedicated map filters, selection, viewport query, and evidence", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/budaya/peta?province=Jawa+Tengah&category=architecture");
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  const marker = map.getByRole("button", { name: "Candi Borobudur" });
  await expect(marker).toBeVisible();
  await marker.click();
  await expect(
    page.getByRole("link", { name: "Lihat detail budaya" }),
  ).toHaveAttribute("href", "/budaya/borobudur");
  await expect(
    page.getByText("Prioritas regenerasi · Belum dinilai"),
  ).toBeVisible();
  await picture(page, info, "arsip-peta-desktop");
  const bounds = page.waitForResponse(
    (res) =>
      res.url().includes("/api/v1/maps/cultures") && res.url().includes("bbox"),
  );
  await page.getByRole("button", { name: "Perbesar peta" }).click();
  expect((await bounds).status()).toBe(200);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(marker).toBeVisible();
  await picture(page, info, "arsip-peta-mobile");
  await marker.click();
  await picture(page, info, "arsip-penanda");
  await page
    .getByRole("combobox", { name: "Prioritas regenerasi", exact: true })
    .selectOption("high");
  await page.getByRole("button", { name: "Terapkan filter" }).click();
  await expect(page.getByText("0 lokasi pada hasil pencarian.")).toBeVisible();
  await picture(page, info, "arsip-prioritas");
});

test("nearby markers zoom and separate without overlapping even at maximum zoom", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const query = "province=Jawa+Tengah&category=architecture";
  const catalogue = await request.get("/api/v1/maps/cultures?" + query);
  expect(catalogue.ok()).toBeTruthy();
  const geojson = await catalogue.json();
  const [original] = geojson.features;
  const [longitude, latitude] = original.geometry.coordinates;
  await page.route("**/api/v1/maps/cultures?**", (route) =>
    route.fulfill({
      json: {
        ...geojson,
        features: [
          original,
          {
            ...original,
            id: "nearby-location",
            properties: {
              ...original.properties,
              id: "nearby-location",
              name: "Lokasi budaya terdekat",
            },
            geometry: {
              ...original.geometry,
              coordinates: [longitude, latitude + 0.00001],
            },
          },
        ],
      },
    }),
  );
  await page.goto("/budaya/peta?" + query);
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  const zoomIn = page.getByRole("button", { name: "Perbesar peta" });
  await zoomIn.click();
  const group = map.getByRole("button", { name: "Jelajahi 2 lokasi budaya" });
  await expect(group).toBeVisible();
  await group.click();
  await expect(zoomIn).toBeDisabled();
  const spread = map.getByRole("button", { name: "Pisahkan 2 penanda budaya" });
  await spread.press("Enter");
  const first = map.getByRole("button", {
    name: original.properties.name,
    exact: true,
  });
  const second = map.getByRole("button", { name: "Lokasi budaya terdekat" });
  await expect(first).toBeFocused();
  const firstBox = await first.boundingBox();
  const secondBox = await second.boundingBox();
  expect(
    firstBox && secondBox && firstBox.y + firstBox.height < secondBox.y,
  ).toBeTruthy();
  await second.click();
  await expect(second).toHaveAttribute("aria-current", "true");
  await expect(
    map.locator(".leaflet-culture-marker-spokes-pane path"),
  ).toHaveCount(2);
});

test("Landing and User maps share selectable marker styling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/");
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  const marker = map.getByRole("button", {
    name: "Candi Borobudur",
    exact: true,
  });

  async function selectBorobudur() {
    await page
      .getByRole("searchbox", { name: "Cari destinasi budaya" })
      .fill("Borobudur");
    await marker.press("Enter");
    await expect(marker).toHaveAttribute("aria-current", "true");
    await expect(marker).toHaveClass(/cultural-pin-selected/);
  }

  await selectBorobudur();
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-user@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await selectBorobudur();
  await page
    .getByRole("region", { name: "Peta Budaya Nusantara", exact: true })
    .getByRole("link", { name: "Jelajahi Peta Budaya", exact: true })
    .click();
  await expect(page).toHaveURL(/\/arsip-budaya\/peta$/);
  await expect(
    map.locator(".cultural-pin, .cultural-marker-cluster").first(),
  ).toBeAttached();
});

test("archive fits five viewports and keeps the User shell", async ({
  page,
}, info) => {
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("fixture-user@example.invalid");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(
    page
      .getByRole("region", { name: "Peta Budaya Nusantara", exact: true })
      .getByRole("heading", { name: "Kampung Naga", exact: true }),
  ).toBeVisible();
  await picture(page, info, "arsip-beranda");
  await page.setViewportSize({ width: 1440, height: 900 });
  const homeMap = page.getByRole("region", {
    name: "Peta Budaya Nusantara",
    exact: true,
  });
  const filters = homeMap.locator(".cultural-map-filter-menu summary");
  await filters.click();
  await homeMap
    .getByRole("combobox", { name: "Provinsi", exact: true })
    .selectOption("Nusa Tenggara Timur");
  await expect(
    homeMap.getByRole("heading", { name: "Kampung Adat Wae Rebo" }),
  ).toBeVisible();
  await expect(
    homeMap.getByRole("link", { name: "Lihat detail budaya" }),
  ).toHaveAttribute("href", "/arsip-budaya/wae-rebo");
  await filters.click();
  await homeMap
    .getByRole("combobox", { name: "Provinsi", exact: true })
    .selectOption("all");
  const homeSearch = homeMap.getByRole("searchbox", {
    name: "Cari destinasi budaya",
  });
  await homeSearch.fill("Borobudur");
  const homeLocation = homeMap.getByRole("heading", {
    name: "Candi Borobudur",
  });
  await expect(homeLocation).toBeVisible();
  await expect(homeLocation).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(
    homeMap.getByRole("link", { name: "Lihat detail budaya" }),
  ).toHaveAttribute("href", "/arsip-budaya/borobudur");
  await expect(homeMap.locator(".cultural-map-details")).toHaveCSS(
    "border-radius",
    "28px",
  );
  await homeSearch.clear();
  await homeSearch.blur();
  await expect(
    homeMap
      .locator(
        '.cultural-surface[data-tiles="false"] .leaflet-overlay-pane path:visible',
      )
      .first(),
  ).toBeVisible();
  await homeMap.screenshot({
    path: info.outputPath("user-peta-beranda.png"),
    animations: "disabled",
  });
  await page.goto("/arsip-budaya");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width);
    const mobile = page.getByRole("navigation", {
      name: "Navigasi pengguna mobile",
    });
    if (width < 1024) await expect(mobile).toBeVisible();
    else await expect(mobile).toBeHidden();
    if (width === 390) {
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        audit.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        })),
      ).toEqual([]);
      await picture(page, info, "arsip-mobile");
    }
  }
  await page.getByRole("link", { name: "Buka Peta Budaya" }).click();
  await expect(page).toHaveURL(/\/arsip-budaya\/peta$/);
  const map = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  await expect(map).toBeVisible();
  const card = page.locator(".user-map-atlas .cultural-map-details");
  await expect(card).toHaveCSS("border-radius", "28px");
  const province = page.getByRole("combobox", {
    name: "Provinsi",
    exact: true,
  });
  const category = page.getByRole("combobox", {
    name: "Kategori",
    exact: true,
  });
  await expect(province).toBeHidden();
  await picture(page, info, "user-peta-desktop");
  await page.getByText("Filter wilayah dan prioritas", { exact: true }).click();
  await province.fill("Jawa Tengah");
  await category.selectOption("architecture");
  await page.getByRole("button", { name: "Terapkan filter" }).click();
  await map.getByRole("button", { name: "Candi Borobudur" }).click();
  await expect(
    page.getByRole("link", { name: "Lihat detail budaya" }),
  ).toHaveAttribute("href", "/arsip-budaya/borobudur");
  await expect(province).toHaveValue("Jawa Tengah");
  await page
    .getByRole("combobox", { name: "Lapisan peta" })
    .selectOption("regeneration");
  await page.getByRole("button", { name: "Terapkan filter" }).click();
  await expect(
    page.getByRole("list", { name: "Legenda prioritas regenerasi" }),
  ).toBeVisible();
  await expect(
    map.getByRole("button", { name: "Candi Borobudur · Belum dinilai" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Atur ulang" }).click();
  await expect(province).toBeHidden();
  await expect(category).toHaveValue("");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(card).toHaveCSS("border-radius", "16px");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(390);
  await picture(page, info, "user-peta-mobile");
  await page.goto("/");
  await page.locator("#arsip").scrollIntoViewIfNeeded();
  const landingMap = page.getByRole("region", {
    name: "Peta interaktif lokasi budaya",
  });
  await expect(
    landingMap.locator(".cultural-marker-cluster").first(),
  ).toBeVisible();
  await page.locator("#arsip").getByRole("searchbox").fill("Kampung Naga");
  await expect(
    landingMap.getByRole("button", { name: "Kampung Naga" }),
  ).toBeVisible();
  await picture(page, info, "arsip-landing");
});
