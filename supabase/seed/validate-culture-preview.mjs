import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { URL } from "node:url";

export function previewId(kind, key) {
  const hash = createHash("sha256")
    .update(`warisan/phase-7.6/editorial/v1/${kind}/${key}`)
    .digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}
function secureUrl(value) {
  const url = URL.parse(value);
  return url?.protocol === "https:" && !url.username && !url.password;
}

export function validatePreview(records, categories) {
  const seen = new Set();
  const provinces = new Set();
  const locations = new Set();
  const usedCategories = new Set();
  assert.ok(records.length >= 20, "Expected at least 20 curated records");
  for (const row of records) {
    assert.match(row.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(
      row.slug.length <= 150 && !seen.has(row.slug),
      "Duplicate or invalid slug " + row.slug,
    );
    seen.add(row.slug);
    assert.ok(
      Object.hasOwn(categories, row.category),
      "Unknown category " + row.category,
    );
    usedCategories.add(row.category);
    assert.ok(
      row.name.trim() && row.name.length <= 150 && row.description.trim(),
    );
    assert.ok(row.sources.length > 0);
    assert.equal(
      new Set(row.sources.map((entry) => entry[2])).size,
      row.sources.length,
    );
    for (const [title, publisher, url, date] of row.sources) {
      assert.ok(
        title.trim() &&
          title.length <= 255 &&
          publisher.trim() &&
          publisher.length <= 255 &&
          secureUrl(url),
      );
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(Number.isFinite(Date.parse(date)));
    }
    assert.ok(
      [null, "world-heritage", "ich-representative", "ich-urgent"].includes(
        row.heritage,
      ),
    );
    if (row.heritage)
      assert.match(row.sources[0][2], /^https:\/\/(?:whc|ich)\.unesco\.org\//);
    for (const place of row.locations) {
      assert.ok(
        place.name.trim() &&
          place.name.length <= 150 &&
          place.province.trim() &&
          place.province.length <= 100 &&
          (!place.city || place.city.length <= 100),
      );
      assert.ok(
        Number.isInteger(place.evidence) && row.sources[place.evidence],
      );
      assert.ok(
        Number.isFinite(place.latitude) &&
          place.latitude >= -11.5 &&
          place.latitude <= 6.5,
      );
      assert.ok(
        Number.isFinite(place.longitude) &&
          place.longitude >= 94 &&
          place.longitude <= 142,
      );
      assert.ok(
        ["exact", "approximate", "city", "province"].includes(place.precision),
      );
      assert.ok(["site", "representative"].includes(place.kind));
      const key = `${row.slug}/${place.latitude},${place.longitude}`;
      assert.ok(!locations.has(key), "Duplicate location " + key);
      locations.add(key);
      provinces.add(place.province);
    }
    if (row.media) {
      assert.match(
        row.media.path,
        /^\/images\/(discovery|auth)\/[a-z0-9-]+\.webp$/,
      );
      assert.ok(
        existsSync("public" + row.media.path) &&
          row.media.title &&
          row.media.creator &&
          secureUrl(row.media.url) &&
          secureUrl(row.media.licenseUrl),
      );
      if (row.media.license === "CC0 1.0") {
        assert.equal(
          row.media.licenseUrl,
          "https://creativecommons.org/publicdomain/zero/1.0/",
        );
      } else if (row.media.license === "Public Domain Mark 1.0") {
        assert.equal(
          row.media.licenseUrl,
          "https://creativecommons.org/publicdomain/mark/1.0/",
        );
      } else {
        const license = /^CC BY(-SA)? ([234]\.0)$/.exec(row.media.license);
        assert.ok(license, "Unsupported image license for " + row.slug);
        assert.equal(
          row.media.licenseUrl,
          `https://creativecommons.org/licenses/by${license[1]?.toLowerCase() ?? ""}/${license[2]}/`,
        );
      }
    }
  }
  assert.ok(
    usedCategories.size >= 6 && provinces.size >= 10,
    "Dataset coverage is below target",
  );
  return {
    records: records.length,
    categories: usedCategories.size,
    provinces: provinces.size,
    locations: locations.size,
    sources: records.reduce((total, item) => total + item.sources.length, 0),
    images: records.filter((item) => item.media).length,
    classified: records.filter((item) => item.heritage).length,
    unassessed: records.length,
  };
}
