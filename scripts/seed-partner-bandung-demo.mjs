import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { existsSync } from "node:fs";
import { demoPrograms } from "../supabase/seed/partner-bandung-demo.mjs";
import { encodeStructuredDescription } from "../supabase/seed/validate-regeneration-preview.mjs";
import { encodeWorkshopDescription } from "../supabase/seed/validate-workshop-preview.mjs";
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
assert.ok(response.ok, "Failed to fetch pinned Supabase CA bundle");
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
  query_timeout: 25000,
});

const mode = process.argv[2];
assert.ok(["--preflight", "--apply-development"].includes(mode));
const marker = "warisan-bandung-demo-v1";
const email = process.env.WARISAN_DEMO_PARTNER_EMAIL?.trim().toLowerCase();
const partnerId = process.env.WARISAN_DEMO_PARTNER_ID?.trim().toLowerCase();
assert.ok(email, "Set WARISAN_DEMO_PARTNER_EMAIL");
assert.match(
  partnerId ?? "",
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/,
  "Set WARISAN_DEMO_PARTNER_ID",
);

await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(790026)");
  const {
    rows: [account],
  } = await client.query(
    `SELECT p.id, m.id AS partner_id
       FROM auth.users u
       JOIN public.profiles p ON p.id = u.id
       JOIN public.partners m ON m.owner_id = p.id
      WHERE lower(u.email) = $1
        AND p.role = 'partner' AND p.account_status = 'active'
        AND m.id = $2 AND m.status = 'verified'
      FOR SHARE OF p, m`,
    [email, partnerId],
  );
  assert.equal(
    account?.partner_id,
    partnerId,
    "Verified Mitra account required",
  );
  const {
    rows: [clock],
  } = await client.query(
    "SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date::text AS day",
  );
  const day = (offset, hour = 9) =>
    new Date(
      Date.parse(`${clock.day}T00:00:00+07:00`) +
        offset * 86_400_000 +
        hour * 3_600_000,
    ).toISOString();

  let inserted = 0;
  const published = [];
  for (const [index, item] of demoPrograms.entries()) {
    const slug = item.title.toLowerCase().replaceAll(" ", "-");
    const regeneration = Boolean(item.weeks);
    const type = regeneration ? "regeneration" : "experience";
    const city = item.regency ? "Kabupaten Bandung" : "Bandung";
    const region = `${city}, Jawa Barat`;
    const photo = `/images/discovery/${item.photo}.webp`;
    assert.ok(existsSync(`public${photo}`), "Missing local image");
    const starts = day(15 + index * 2);
    const ends = regeneration
      ? day(15 + index * 2 + item.weeks * 7 - 1, 12)
      : new Date(Date.parse(starts) + item.hours * 3_600_000).toISOString();
    const label = "Data Demonstrasi · Bandung";
    const {
      rows: [culture],
    } = await client.query(
      "SELECT id FROM public.cultures WHERE slug = $1 AND status = 'published'",
      [item.culture],
    );
    assert.ok(culture, `Missing published archive context: ${item.culture}`);
    const metadata = {
      slug,
      category: item.category,
      region,
      demo_label: label,
      demo_key: marker,
      photo,
      photo_alt:
        item.culture === "kampung-naga"
          ? "Ilustrasi lingkungan budaya Sunda di Kampung Naga"
          : `Ilustrasi ${item.category}`,
      requirements: [
        item.requirement ?? "Terbuka bagi pemula.",
        "Ikuti arahan pendamping selama praktik.",
      ],
      expected_outcome: item.outcome,
      sources: [],
      safety_note:
        "Jadwal dan lokasi merupakan skenario demonstrasi. Peserta mengikuti arahan pendamping dan menjaga peralatan.",
    };

    const { rows: existing } = await client.query(
      `SELECT id, status, description, culture_id FROM public.programs
        WHERE partner_id = $1 AND type = $2 AND lower(title) = lower($3) FOR UPDATE`,
      [partnerId, type, item.title],
    );
    assert.ok(existing.length <= 1, `Duplicate title: ${item.title}`);
    let id = existing[0]?.id;
    if (id) {
      assert.equal(existing[0].status, "published");
      assert.equal(existing[0].culture_id, culture.id);
      assert.ok(
        existing[0].description.includes(`"demo_key":"${marker}"`),
        `Existing title is not this fixture: ${item.title}`,
      );
    } else {
      const description = regeneration
        ? encodeStructuredDescription(item.summary, {
            ...metadata,
            format: "in_person",
            duration_weeks: item.weeks,
            objectives: item.stages.map((stage) => stage[1]),
            enrollment_opens_at: day(0, 0),
            enrollment_closes_at: day(13 + index * 2),
          })
        : encodeWorkshopDescription(
            `${item.summary} Fasilitas yang tersedia meliputi ${item.facilities.charAt(0).toLowerCase()}${item.facilities.slice(1)}`,
            {
              ...metadata,
              duration_hours: item.hours,
              price: item.price,
              facilities: item.facilities,
              activities: item.activities,
              payment_notice:
                item.price > 0
                  ? "Pembayaran simulasi melalui Midtrans Snap Sandbox."
                  : "Gratis. Reservasi diperlukan.",
            },
          );
      const {
        rows: [program],
      } = await client.query(
        `INSERT INTO public.programs (culture_id,partner_id,type,title,description,capacity,status)
         VALUES ($1,$2,$3,$4,$5,$6,'draft') RETURNING id`,
        [culture.id, partnerId, type, item.title, description, item.capacity],
      );
      id = program.id;
      const sessions = regeneration
        ? [[starts, ends]]
        : [0, 7, 14].map((offset) => [
            day(15 + index * 2 + offset),
            new Date(
              Date.parse(day(15 + index * 2 + offset)) + item.hours * 3_600_000,
            ).toISOString(),
          ]);
      for (const [start, end] of sessions) {
        await client.query(
          `INSERT INTO public.program_sessions
            (program_id,starts_at,ends_at,capacity,price,location_name,province,city,location_visibility)
          VALUES ($1,$2,$3,$4,$5,$6,'Jawa Barat',$7,'public')`,
          [
            id,
            start,
            end,
            item.capacity,
            item.price ?? 0,
            `${city} (lokasi demonstrasi)`,
            city,
          ],
        );
      }
      if (regeneration) {
        await client.query(
          "INSERT INTO public.program_mentors (program_id,mentor_id) VALUES ($1,$2)",
          [id, account.id],
        );
        await client.query(
          `INSERT INTO public.skills (culture_id,name,description)
            SELECT $1,$2::varchar,$3 WHERE NOT EXISTS
             (SELECT 1 FROM public.skills WHERE culture_id = $1 AND name = $2)`,
          [culture.id, `Kompetensi dasar · ${item.title}`, item.outcome],
        );
        for (const [
          stageIndex,
          [title, activity, criterion, submission],
        ] of item.stages.entries()) {
          const description = encodeStructuredDescription(criterion, {
            week_label: `Minggu ${stageIndex * 2 + 1}–${stageIndex * 2 + 2}`,
            objective: activity,
            required_activity: activity,
            expected_outcome: `Kriteria evaluasi: ${criterion}.`,
            required_submission: submission,
          });
          await client.query(
            "INSERT INTO public.program_milestones (program_id,title,description,sort_order) VALUES ($1,$2,$3,$4)",
            [id, title, description, stageIndex + 1],
          );
        }
      }
      await client.query(
        "UPDATE public.programs SET status = 'pending_review' WHERE id = $1",
        [id],
      );
      await client.query(
        "UPDATE public.programs SET status = 'published' WHERE id = $1",
        [id],
      );
      await client.query(
        `INSERT INTO public.audit_logs (action,entity_type,entity_id,metadata)
          VALUES ('admin_program_publish','program',$1,$2)`,
        [
          id,
          {
            type,
            previous_status: "pending_review",
            next_status: "published",
            outcome: "success",
            reason:
              "Publikasi data demonstrasi Development atas permintaan pemilik proyek",
            source: marker,
          },
        ],
      );
      inserted++;
    }

    const {
      rows: [check],
    } = await client.query(
      `SELECT p.status, p.capacity, count(s.id)::int AS sessions,
        count(s.id) FILTER (WHERE s.starts_at > now())::int AS future_sessions,
        min(s.price)::int AS min_price, max(s.price)::int AS max_price,
        (SELECT count(*)::int FROM public.program_milestones WHERE program_id = p.id) AS milestones
      FROM public.programs p JOIN public.program_sessions s ON s.program_id = p.id
      WHERE p.id = $1 GROUP BY p.id`,
      [id],
    );
    assert.equal(check?.status, "published");
    assert.equal(check.capacity, item.capacity);
    assert.equal(check.sessions, regeneration ? 1 : 3);
    assert.equal(check.future_sessions, check.sessions);
    assert.equal(check.min_price, item.price ?? 0);
    assert.equal(check.max_price, item.price ?? 0);
    assert.equal(check.milestones, item.stages?.length ?? 0);
    published.push({ title: item.title, slug, id, type, ...check });
  }

  await client.query("SET LOCAL ROLE anon");
  const { rows: visible } = await client.query(
    "SELECT id FROM public.programs WHERE id = ANY($1::uuid[]) AND status = 'published'",
    [published.map(({ id }) => id)],
  );
  assert.equal(
    visible.length,
    published.length,
    "Public RLS did not expose all seeded programs",
  );
  await client.query("RESET ROLE");
  const {
    rows: [settings],
  } = await client.query(
    "SELECT to_regclass('warisan_private.workshop_revenue_settings') IS NOT NULL AS revenue_enabled",
  );
  await client.query(mode === "--apply-development" ? "COMMIT" : "ROLLBACK");
  process.stdout.write(
    JSON.stringify(
      { mode, partnerId, inserted, published, ...settings },
      null,
      2,
    ),
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
