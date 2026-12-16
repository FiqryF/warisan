import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { regenerationPrograms } from "../supabase/seed/regeneration-preview.mjs";
import {
  encodeStructuredDescription,
  validateRegenerationPreview,
} from "../supabase/seed/validate-regeneration-preview.mjs";

const mode = process.argv[2];
assert.ok(
  process.argv.length === 3 &&
    ["--validate", "--preflight", "--apply-development"].includes(mode),
  "Choose --validate, --preflight or --apply-development",
);

const summary = validateRegenerationPreview(regenerationPrograms);
if (mode === "--validate") {
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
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

const inserted = [];
const unchanged = [];

await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(780012)");

  const before = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS courses,
      (SELECT count(*)::int FROM public.lessons WHERE status = 'published') AS lessons,
      (SELECT count(*)::int FROM public.quizzes WHERE status = 'published') AS quizzes,
      (SELECT count(*)::int FROM public.partners WHERE status = 'verified') AS verified_partners,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.program_milestones) AS milestones,
      (SELECT count(*)::int FROM public.skills) AS skills
  `);

  const adminRow = await client.query(
    "SELECT id FROM public.profiles WHERE role = 'admin' AND account_status = 'active' ORDER BY created_at LIMIT 1",
  );
  assert.equal(
    adminRow.rowCount,
    1,
    "Expected an active admin profile for demo partner verification record",
  );
  const adminId = adminRow.rows[0].id;

  for (const program of regenerationPrograms) {
    // 1. Validate parent published culture exists
    const cultureCheck = await client.query(
      "SELECT id, slug, status FROM public.cultures WHERE id = $1",
      [program.culture_id],
    );
    assert.equal(
      cultureCheck.rowCount,
      1,
      `Missing parent culture ${program.culture_id} for ${program.slug}`,
    );
    assert.equal(
      cultureCheck.rows[0].status,
      "published",
      `Parent culture ${program.culture_id} must be published`,
    );

    const { mentor, schedule, skill } = program;

    // 2. Ensure isolated demonstration Auth user + partner profile (approved by owner A1)
    const authUser = await client.query(
      "SELECT id, email FROM auth.users WHERE id = $1",
      [mentor.user_id],
    );
    if (!authUser.rowCount) {
      await client.query(
        `INSERT INTO auth.users (
          id, instance_id, aud, role, email, encrypted_password,
          email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
          created_at, updated_at
        ) VALUES (
          $1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          $2, '', now(), '{"provider":"demo_fixture","is_demo":true}'::jsonb,
          $3::jsonb, now(), now()
        )`,
        [
          mentor.user_id,
          mentor.email,
          JSON.stringify({ full_name: mentor.display_name, is_demo: true }),
        ],
      );
      inserted.push({ table: "auth.users", id: mentor.user_id });
    } else {
      assert.equal(authUser.rows[0].email, mentor.email);
      unchanged.push({ table: "auth.users", id: mentor.user_id });
    }

    // Ensure profile has partner role + demo bio (provision_profile trigger creates row on auth.users insert)
    const existingProfile = await client.query(
      "SELECT id, role, full_name, bio, account_status FROM public.profiles WHERE id = $1",
      [mentor.user_id],
    );
    if (!existingProfile.rowCount) {
      await client.query(
        `INSERT INTO public.profiles (id, full_name, role, account_status, bio)
         VALUES ($1, $2, 'partner', 'active', $3)`,
        [mentor.user_id, mentor.display_name, mentor.bio],
      );
      inserted.push({ table: "profiles", id: mentor.user_id });
    } else if (
      existingProfile.rows[0].role !== "partner" ||
      existingProfile.rows[0].full_name !== mentor.display_name ||
      existingProfile.rows[0].bio !== mentor.bio
    ) {
      await client.query(
        `UPDATE public.profiles
         SET full_name = $2, role = 'partner', account_status = 'active', bio = $3
         WHERE id = $1`,
        [mentor.user_id, mentor.display_name, mentor.bio],
      );
      inserted.push({ table: "profiles", id: mentor.user_id });
    } else {
      unchanged.push({ table: "profiles", id: mentor.user_id });
    }

    // 3. Ensure verified demonstration partner row
    const partnerDesc = encodeStructuredDescription(mentor.bio, {
      is_demo: true,
      display_name: mentor.display_name,
      expertise: mentor.expertise,
      region: mentor.region,
    });
    const existingPartner = await client.query(
      "SELECT id, owner_id, name, type, description, status FROM public.partners WHERE id = $1",
      [mentor.partner_id],
    );
    if (!existingPartner.rowCount) {
      await client.query(
        `INSERT INTO public.partners (id, owner_id, name, type, description, contact_info, status)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'verified')`,
        [
          mentor.partner_id,
          mentor.user_id,
          mentor.partner_name,
          mentor.partner_type,
          partnerDesc,
          JSON.stringify({ demo_only: true, region: mentor.region }),
        ],
      );
      inserted.push({ table: "partners", id: mentor.partner_id });
    } else {
      assert.equal(existingPartner.rows[0].owner_id, mentor.user_id);
      assert.equal(existingPartner.rows[0].status, "verified");
      unchanged.push({ table: "partners", id: mentor.partner_id });
    }

    // 4. Ensure approved partner_verifications row (required by requireAccount("partner"))
    const existingVer = await client.query(
      "SELECT id, status FROM public.partner_verifications WHERE id = $1",
      [mentor.verification_id],
    );
    if (!existingVer.rowCount) {
      await client.query(
        `INSERT INTO public.partner_verifications (id, partner_id, reviewer_id, status, notes, reviewed_at)
         VALUES ($1, $2, $3, 'approved', $4, now())`,
        [
          mentor.verification_id,
          mentor.partner_id,
          adminId,
          "Fixture demonstrasi pengembangan Phase 7.8 (bukan verifikasi mitra operasional).",
        ],
      );
      inserted.push({
        table: "partner_verifications",
        id: mentor.verification_id,
      });
    } else {
      assert.equal(existingVer.rows[0].status, "approved");
      unchanged.push({
        table: "partner_verifications",
        id: mentor.verification_id,
      });
    }

    // 5. Ensure published regeneration program (draft -> pending_review -> published)
    const programDesc = encodeStructuredDescription(program.summary, {
      slug: program.slug,
      category: program.category,
      region: program.region,
      format: program.format,
      duration_weeks: program.duration_weeks,
      demo_label: program.demo_label,
      enrollment_opens_at: schedule.enrollment_opens_at,
      enrollment_closes_at: schedule.enrollment_closes_at,
      objectives: program.objectives,
      requirements: program.requirements,
      expected_outcome: program.expected_outcome,
      safety_note: program.safety_note,
      sources: program.sources,
    });
    const existingProgram = await client.query(
      "SELECT id, culture_id, partner_id, type, title, description, capacity, status FROM public.programs WHERE id = $1",
      [program.id],
    );
    if (!existingProgram.rowCount) {
      await client.query(
        `INSERT INTO public.programs (id, culture_id, partner_id, type, title, description, capacity, status)
         VALUES ($1, $2, $3, 'regeneration', $4, $5, $6, 'draft')`,
        [
          program.id,
          program.culture_id,
          mentor.partner_id,
          program.title,
          programDesc,
          program.capacity,
        ],
      );
      await client.query(
        "UPDATE public.programs SET status = 'pending_review' WHERE id = $1",
        [program.id],
      );
      await client.query(
        "UPDATE public.programs SET status = 'published' WHERE id = $1",
        [program.id],
      );
      inserted.push({ table: "programs", id: program.id });
    } else {
      const prior = existingProgram.rows[0];
      assert.equal(prior.status, "published");
      assert.equal(prior.type, "regeneration");
      assert.equal(prior.culture_id, program.culture_id);
      assert.equal(prior.partner_id, mentor.partner_id);
      assert.equal(prior.title, program.title);
      assert.equal(prior.description, programDesc);
      assert.equal(prior.capacity, program.capacity);
      unchanged.push({ table: "programs", id: program.id });
    }

    // 6. Ensure program_mentors assignment
    const existingAssignment = await client.query(
      "SELECT program_id, mentor_id FROM public.program_mentors WHERE program_id = $1 AND mentor_id = $2",
      [program.id, mentor.user_id],
    );
    if (!existingAssignment.rowCount) {
      await client.query(
        "INSERT INTO public.program_mentors (program_id, mentor_id) VALUES ($1, $2)",
        [program.id, mentor.user_id],
      );
      inserted.push({
        table: "program_mentors",
        id: `${program.id}:${mentor.user_id}`,
      });
    } else {
      unchanged.push({
        table: "program_mentors",
        id: `${program.id}:${mentor.user_id}`,
      });
    }

    // 7. Ensure program_sessions schedule row (no fabricated GPS coordinates)
    const existingSession = await client.query(
      "SELECT id, program_id, capacity, price FROM public.program_sessions WHERE id = $1",
      [schedule.session_id],
    );
    if (!existingSession.rowCount) {
      await client.query(
        `INSERT INTO public.program_sessions (
          id, program_id, starts_at, ends_at, capacity, price,
          location_name, province, city, latitude, longitude, location_visibility
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, NULL, $10)`,
        [
          schedule.session_id,
          program.id,
          schedule.starts_at,
          schedule.ends_at,
          program.capacity,
          schedule.price,
          schedule.location_name,
          schedule.province,
          schedule.city,
          schedule.location_visibility,
        ],
      );
      inserted.push({ table: "program_sessions", id: schedule.session_id });
    } else {
      assert.equal(existingSession.rows[0].program_id, program.id);
      unchanged.push({ table: "program_sessions", id: schedule.session_id });
    }

    // 8. Ensure ordered program_milestones (56 total)
    for (const milestone of program.milestones) {
      const milestoneDesc = encodeStructuredDescription(milestone.objective, {
        week_label: milestone.week_label,
        objective: milestone.objective,
        required_activity: milestone.required_activity,
        expected_outcome: milestone.expected_outcome,
        required_submission: milestone.required_submission,
      });
      const existingMilestone = await client.query(
        "SELECT id, program_id, title, description, sort_order FROM public.program_milestones WHERE id = $1",
        [milestone.id],
      );
      if (!existingMilestone.rowCount) {
        await client.query(
          `INSERT INTO public.program_milestones (id, program_id, title, description, sort_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            milestone.id,
            program.id,
            milestone.title,
            milestoneDesc,
            milestone.sort_order,
          ],
        );
        inserted.push({ table: "program_milestones", id: milestone.id });
      } else {
        const prior = existingMilestone.rows[0];
        assert.equal(prior.program_id, program.id);
        assert.equal(prior.title, milestone.title);
        assert.equal(prior.description, milestoneDesc);
        assert.equal(prior.sort_order, milestone.sort_order);
        unchanged.push({ table: "program_milestones", id: milestone.id });
      }
    }

    // 9. Ensure skill row for Phase 7.10 portfolio readiness
    const existingSkill = await client.query(
      "SELECT id, culture_id, name FROM public.skills WHERE id = $1",
      [skill.id],
    );
    if (!existingSkill.rowCount) {
      await client.query(
        "INSERT INTO public.skills (id, culture_id, name, description) VALUES ($1, $2, $3, $4)",
        [skill.id, program.culture_id, skill.name, skill.description],
      );
      inserted.push({ table: "skills", id: skill.id });
    } else {
      assert.equal(existingSkill.rows[0].culture_id, program.culture_id);
      assert.equal(existingSkill.rows[0].name, skill.name);
      unchanged.push({ table: "skills", id: skill.id });
    }
  }

  const after = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS courses,
      (SELECT count(*)::int FROM public.lessons WHERE status = 'published') AS lessons,
      (SELECT count(*)::int FROM public.quizzes WHERE status = 'published') AS quizzes,
      (SELECT count(*)::int FROM public.partners WHERE status = 'verified') AS verified_partners,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.program_milestones) AS milestones,
      (SELECT count(*)::int FROM public.skills) AS skills
  `);

  assert.equal(after.rows[0].cultures, 20, "Published cultures must remain 20");
  assert.equal(after.rows[0].courses, 4, "Published courses must remain 4");
  assert.equal(after.rows[0].lessons, 36, "Published lessons must remain 36");
  assert.equal(after.rows[0].quizzes, 36, "Published quizzes must remain 36");
  assert.equal(
    after.rows[0].verified_partners,
    8,
    "Expected 8 verified demo partners",
  );
  assert.equal(
    after.rows[0].regeneration_programs,
    8,
    "Expected 8 published regeneration programs",
  );
  assert.equal(after.rows[0].milestones, 56, "Expected 56 milestones");
  assert.equal(after.rows[0].skills, 8, "Expected 8 skills");

  if (mode === "--preflight") {
    await client.query("ROLLBACK");
  } else {
    await client.query("COMMIT");
  }

  process.stdout.write(
    JSON.stringify(
      {
        mode,
        project,
        committed: mode === "--apply-development",
        before: before.rows[0],
        after: after.rows[0],
        inserted_rows: inserted.length,
        unchanged_rows: unchanged.length,
        summary,
      },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
