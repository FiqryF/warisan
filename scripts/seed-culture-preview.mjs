import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { categories, records } from "../supabase/seed/culture-preview.mjs";
import { expansionRecords } from "../supabase/seed/culture-expansion.mjs";
import { coverageRecords } from "../supabase/seed/culture-province-coverage.mjs";
import { depthRecords } from "../supabase/seed/culture-province-depth.mjs";
import { registeredSiteRecords } from "../supabase/seed/culture-registered-sites.mjs";
import { intangibleRecords } from "../supabase/seed/culture-registered-traditions.mjs";
import { museumRecords } from "../supabase/seed/culture-registered-museums.mjs";
import { livingCultureRecords } from "../supabase/seed/culture-living-provinces.mjs";
import { livingCultureWaveTwoRecords } from "../supabase/seed/culture-living-provinces-wave2.mjs";
import { livingCultureWaveThreeRecords } from "../supabase/seed/culture-living-provinces-wave3.mjs";
import { livingCultureWaveFourRecords } from "../supabase/seed/culture-living-provinces-wave4.mjs";
import { applyCultureLocationReview } from "../supabase/seed/culture-location-review.mjs";
import {
  previewId,
  validatePreview,
} from "../supabase/seed/validate-culture-preview.mjs";

const mode = process.argv[2];
const scope = process.argv[3];
const batches = new Map([
  [undefined, { rows: records, seed: "phase-7.6-editorial-v1" }],
  [
    "--expansion",
    { rows: expansionRecords, seed: "cultural-expansion-2026-12" },
  ],
  [
    "--province-coverage",
    { rows: coverageRecords, seed: "cultural-province-coverage-2026-12" },
  ],
  [
    "--province-depth",
    { rows: depthRecords, seed: "cultural-province-depth-2026-12" },
  ],
  [
    "--registered-sites",
    { rows: registeredSiteRecords, seed: "cultural-registered-sites-2026-12" },
  ],
  [
    "--registered-traditions",
    { rows: intangibleRecords, seed: "cultural-registered-traditions-2026-12" },
  ],
  [
    "--registered-museums",
    { rows: museumRecords, seed: "cultural-registered-museums-2026-12" },
  ],
  [
    "--living-provinces",
    { rows: livingCultureRecords, seed: "cultural-living-provinces-2026-12" },
  ],
  [
    "--living-provinces-wave2",
    {
      rows: livingCultureWaveTwoRecords,
      seed: "cultural-living-provinces-wave2-2026-12",
    },
  ],
  [
    "--living-provinces-wave3",
    {
      rows: livingCultureWaveThreeRecords,
      seed: "cultural-living-provinces-wave3-2026-12",
    },
  ],
  [
    "--living-provinces-wave4",
    {
      rows: livingCultureWaveFourRecords,
      seed: "cultural-living-provinces-wave4-2026-12",
    },
  ],
]);
const batch = batches.get(scope);
assert.ok(
  process.argv.length <= 4 &&
    batch &&
    ["--validate", "--preflight", "--apply-development"].includes(mode),
  "Choose --validate, --preflight or --apply-development and an optional batch",
);
const selectedRecords = batch.rows.map(applyCultureLocationReview);
const dataset = validatePreview(
  [...batches.values()]
    .slice(0, [...batches.keys()].indexOf(scope) + 1)
    .flatMap(({ rows }) => rows.map(applyCultureLocationReview)),
  categories,
);
if (mode === "--validate") {
  process.stdout.write(JSON.stringify(dataset, null, 2) + "\n");
  process.exit(0);
}

const project = "dodcgsuvunvkeihxmtmi";
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project);
assert.equal(
  new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "").href,
  `https://${project}.supabase.co/`,
);
assert.ok(
  env.SUPABASE_DB_PASSWORD,
  "Development database tooling credential is required",
);
const response = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(response.ok);
const ca = await response.text();
const anchor = new X509Certificate(ca);
assert.ok(anchor.ca && anchor.verify(anchor.publicKey));
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const client = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${project}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 20000,
});
const tables = new Set([
  "culture_categories",
  "cultures",
  "culture_sources",
  "culture_locations",
  "culture_media",
]);
const changes = [];
async function insert(table, values, published = false) {
  assert.ok(tables.has(table));
  const columns = Object.keys(values);
  const bindings = Object.values(values);
  const keyedBySlug = table === "cultures" || table === "culture_categories";
  const existing = await client.query(
    `SELECT ${columns.join(", ")}${published ? ", status" : ""} FROM public.${table} WHERE id = $1${keyedBySlug ? " OR slug = $2" : ""}`,
    keyedBySlug ? [values.id, values.slug] : [values.id],
  );
  if (existing.rowCount) {
    assert.equal(existing.rowCount, 1, "Multiple existing records in " + table);
    const prior = existing.rows[0];
    for (const column of columns) {
      const value = values[column];
      const actual = prior[column];
      const same =
        typeof value === "number"
          ? Number(actual) === value
          : value && typeof value === "object"
            ? Object.entries(value).every(
                ([key, item]) => actual?.[key] === item,
              )
            : actual === value;
      assert.ok(
        same,
        `Existing record differs in ${table}.${column} (${values.id})`,
      );
    }
    if (published)
      assert.equal(
        prior.status,
        "published",
        "Existing seed publication status changed",
      );
    changes.push({ table, id: values.id, action: "unchanged" });
    return;
  }
  await client.query(
    `INSERT INTO public.${table} (${columns.join(",")}) VALUES (${columns.map((_, index) => "$" + (index + 1)).join(",")})`,
    bindings,
  );
  if (published) {
    await client.query(
      `UPDATE public.${table} SET status='pending_review' WHERE id=$1`,
      [values.id],
    );
    await client.query(
      `UPDATE public.${table} SET status='published' WHERE id=$1`,
      [values.id],
    );
  }
  changes.push({
    table,
    id: values.id,
    action: mode === "--preflight" ? "would_insert" : "inserted",
  });
}

let connected = false;
try {
  await client.connect();
  connected = true;
  await client.query("BEGIN");
  await client.query(
    "SET LOCAL lock_timeout='4s'; SET LOCAL statement_timeout='15s'",
  );
  await client.query("SELECT pg_advisory_xact_lock(760012)");
  const inventory = await client.query(
    "SELECT (SELECT count(*)::int FROM public.cultures) AS cultures, (SELECT count(*)::int FROM public.culture_locations) AS locations, (SELECT count(*)::int FROM public.culture_sources) AS sources, (SELECT count(*)::int FROM public.regeneration_needs) AS assessments",
  );
  // Exact-name collisions with legacy data are reviewed before creating parallel entries.
  const candidates = await client.query(
    "SELECT id, slug, name FROM public.cultures WHERE lower(name) = ANY($1::text[]) OR slug = ANY($2::text[])",
    [
      selectedRecords.map(({ name }) => name.toLowerCase()),
      selectedRecords.map(({ slug }) => slug),
    ],
  );
  for (const row of candidates.rows)
    assert.equal(
      row.id,
      previewId("culture", row.slug),
      "Existing culture name or slug needs review: " + row.slug,
    );
  for (const [slug, name] of Object.entries(categories))
    await insert("culture_categories", {
      id: previewId("category", slug),
      name,
      slug,
    });
  for (const item of selectedRecords) {
    const id = previewId("culture", item.slug);
    await insert(
      "cultures",
      {
        id,
        category_id: previewId("category", item.category),
        slug: item.slug,
        name: item.name,
        description: item.description,
        history: item.history ?? null,
        philosophy: item.philosophy ?? null,
      },
      true,
    );
    for (const [title, publisher, url] of item.sources)
      await insert("culture_sources", {
        id: previewId("source", item.slug + "/" + url),
        culture_id: id,
        title,
        publisher,
        source_url: url,
        verification_status: "verified",
        access_level: "public",
      });
    for (const place of item.locations)
      await insert(
        "culture_locations",
        {
          id: previewId(
            "location",
            item.slug + "/" + (place.seedName ?? place.name),
          ),
          culture_id: id,
          source_id: previewId(
            "source",
            item.slug + "/" + item.sources[place.evidence][2],
          ),
          location_name: place.name,
          location_type: place.kind,
          province: place.province,
          city: place.city,
          latitude: place.latitude,
          longitude: place.longitude,
          coordinate_precision: place.precision,
          access_level: "public",
        },
        true,
      );
    if (item.media) {
      const { path, title, creator, license, url, licenseUrl } = item.media;
      await insert(
        "culture_media",
        {
          id: previewId("media", item.slug + "/" + path),
          culture_id: id,
          media_type: "image",
          storage_path: path,
          caption: title,
          attribution: `${creator} · ${license} · versi WebP WARISAN`,
          rights_metadata: {
            creator,
            license,
            license_url: licenseUrl,
            source_url: url,
            seed: batch.seed,
          },
          access_level: "public",
        },
        true,
      );
    }
  }
  await client.query(mode === "--preflight" ? "ROLLBACK" : "COMMIT");
  process.stdout.write(
    JSON.stringify(
      {
        target: project,
        mode,
        dataset,
        before: inventory.rows[0],
        cultures: selectedRecords.map(({ slug }) => ({
          slug,
          id: previewId("culture", slug),
        })),
        changes,
      },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  if (connected) await client.query("ROLLBACK").catch(() => {});
  process.stderr.write(
    (error instanceof assert.AssertionError
      ? error.message
      : `Seed failed (${error.code ?? "connection"}).`) + "\n",
  );
  process.exitCode = 1;
} finally {
  if (connected) await client.end();
}
