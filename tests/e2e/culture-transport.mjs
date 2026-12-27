import { categories, records } from "../../supabase/seed/culture-preview.mjs";
import { previewId } from "../../supabase/seed/validate-culture-preview.mjs";

const fixtureRows = records.map((item, index) => {
  const {
    slug,
    name,
    description,
    category,
    history = null,
    philosophy = null,
  } = item;
  const id = previewId("culture", slug);
  const locations = item.locations.map((place) => ({
    id: previewId("location", slug + "/" + place.name),
    location_name: place.name,
    location_type: place.kind,
    province: place.province,
    city: place.city,
    latitude: place.latitude,
    longitude: place.longitude,
    coordinate_precision: place.precision,
  }));
  const media = item.media
    ? [
        {
          id: previewId("media", slug + "/" + item.media.path),
          storage_path: item.media.path,
          caption: item.media.title,
          attribution: item.media.creator + " · " + item.media.license,
        },
      ]
    : [];
  const assessments = ["wayang", "keris", "noken"].includes(slug)
    ? [
        {
          id: previewId("test-assessment", slug),
          location_id: null,
          priority_level: { wayang: "high", keris: "low", noken: "medium" }[
            slug
          ],
          reviewed_at: "2026-01-01T00:00:00Z",
        },
      ]
    : [];
  return {
    index,
    id,
    slug,
    name,
    description,
    history,
    philosophy,
    locations,
    media,
    assessments,
    category: { name: categories[category], slug: category },
    sources: item.sources.map(([title, publisher, source_url]) => ({
      id: previewId("source", slug + "/" + source_url),
      title,
      publisher,
      source_url,
    })),
  };
});

function value(params, key, prefix = "eq.") {
  const raw = params.get(key);
  return raw?.startsWith(prefix) ? raw.slice(prefix.length) : "";
}

function searchTerm(params, key) {
  const raw = params.get(key);
  const value = raw && /\.ilike\.\*([^,)]+)\*/u.exec(raw)?.[1];
  return value?.toLocaleLowerCase("id").split("*") ?? [];
}

function hasTerms(fields, terms) {
  return fields.some((field) => {
    const content = field?.toLocaleLowerCase("id") ?? "";
    return terms.every((term) => content.includes(term));
  });
}

export function cultureFixture(url) {
  const params = url.searchParams;
  const relation = url.pathname.split("/").at(-1);
  if (relation === "regeneration_public_summaries") {
    const ids = new Set(
      value(params, "assessment_id", "in.").slice(1, -1).split(","),
    );
    return globalThis.Response.json(
      fixtureRows.flatMap((row) =>
        row.assessments
          .filter(({ id }) => ids.has(id))
          .map(({ id }) => ({
            assessment_id: id,
            scope: "Komunitas uji sintetis",
            reason: "Contoh alasan dari fixture pengujian.",
            period_start: "2025-01-01",
            period_end: "2025-12-01",
            source_date: null,
            source_reference: "Bagian uji sintetis",
            method_version: "1.0",
            source: {
              title: "Sumber uji sintetis",
              publisher: "Fixture WARISAN",
              source_url: "https://example.invalid/assessment",
            },
          })),
      ),
    );
  }
  if (relation === "culture_categories") {
    const data = Object.entries(categories).map(([slug, name]) => ({
      slug,
      name,
    }));
    data.sort((a, b) => a.name.localeCompare(b.name, "id"));
    return globalThis.Response.json(data);
  }

  if (relation === "culture_locations") {
    const category = value(params, "culture.category.slug");
    const slugSet = value(params, "culture.slug", "in.")
      .slice(1, -1)
      .split(",")
      .filter(Boolean);
    const province = value(params, "province");
    const city = value(params, "city");
    const terms = searchTerm(params, "culture.or");
    const points = fixtureRows
      .filter(
        (row) =>
          (!category || row.category.slug === category) &&
          (!slugSet.length || slugSet.includes(row.slug)) &&
          hasTerms([row.name, row.description], terms),
      )
      .flatMap(
        ({
          slug,
          name,
          description,
          category: group,
          media,
          locations,
          assessments,
        }) =>
          locations
            .filter(
              (place) =>
                (!province || place.province === province) &&
                (!city || place.city === city),
            )
            .filter(({ latitude, longitude }) => {
              return (
                params
                  .getAll("latitude")
                  .every((filter) =>
                    filter.startsWith("gte.")
                      ? latitude >= Number(filter.slice(4))
                      : latitude <= Number(filter.slice(4)),
                  ) &&
                params
                  .getAll("longitude")
                  .every((filter) =>
                    filter.startsWith("gte.")
                      ? longitude >= Number(filter.slice(4))
                      : longitude <= Number(filter.slice(4)),
                  )
              );
            })
            .map((place) => ({
              ...place,
              culture: {
                slug,
                name,
                description,
                category: group,
                media,
                assessments,
              },
            })),
      );
    if (province === "Provinsi uji paginasi") {
      const parent = fixtureRows[0];
      for (let index = 0; index <= 405; index++) {
        points.push({
          ...parent.locations[0],
          id: previewId("test-map-pagination", String(index)),
          location_name: "Lokasi uji " + String(index).padStart(3, "0"),
          province,
          latitude: index === 405 ? 0 : -6,
          longitude: index === 405 ? 0 : 106 + index / 1000,
          culture: parent,
        });
      }
    }
    points.sort(
      (a, b) =>
        a.location_name.localeCompare(b.location_name, "id") ||
        a.id.localeCompare(b.id),
    );
    const offset = Number(params.get("offset") ?? 0);
    return globalThis.Response.json(
      points.slice(offset, offset + Number(params.get("limit") ?? 501)),
    );
  }

  if (relation !== "cultures") return undefined;
  const category =
    value(params, "category.slug") || value(params, "culture_categories.slug");
  const slug = value(params, "slug");
  const exclude = value(params, "slug", "neq.");
  const province = value(params, "match_region.province");
  const city = value(params, "match_region.city");
  const priority = value(params, "match_priority.priority_level");
  const unassessed = params.get("match_priority") === "is.null";
  const terms = searchTerm(params, "or");
  if (terms.includes("fixturefehler"))
    return globalThis.Response.json(
      { code: "FIXTURE_UNAVAILABLE" },
      { status: 503 },
    );
  const matching = fixtureRows
    .filter((row) => {
      const searchable = [
        row.name,
        row.description,
        row.category.name,
        ...row.locations.flatMap(
          ({ province: area, city: district, location_name }) => [
            area,
            district,
            location_name,
          ],
        ),
      ];
      return (
        (!category || row.category.slug === category) &&
        (!slug || row.slug === slug) &&
        row.slug !== exclude &&
        ((!province && !city) ||
          row.locations.some(
            (place) =>
              (!province || place.province === province) &&
              (!city || place.city === city),
          )) &&
        (!priority ||
          row.assessments.some((item) => item.priority_level === priority)) &&
        (!unassessed || !row.assessments.length) &&
        hasTerms(searchable, terms)
      );
    })
    .sort((a, b) =>
      params.get("order")?.startsWith("updated_at")
        ? b.index - a.index
        : a.name.localeCompare(b.name, "id"),
    );
  const offset = Number(params.get("offset") ?? 0);
  const limit = Number(params.get("limit") ?? 100);
  const data = matching.slice(offset, offset + limit);
  return globalThis.Response.json(data, {
    headers: {
      "Content-Range": `${offset}-${offset + data.length - 1}/${matching.length}`,
    },
  });
}
