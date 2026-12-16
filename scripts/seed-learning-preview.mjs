import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { learningCourses } from "../supabase/seed/learning-preview.mjs";
import { validateLearningPreview } from "../supabase/seed/validate-learning-preview.mjs";

const mode = process.argv[2];
assert.ok(
  process.argv.length === 3 &&
    ["--validate", "--preflight", "--apply-development"].includes(mode),
  "Choose --validate, --preflight or --apply-development",
);

const summary = validateLearningPreview(learningCourses);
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

const allowedTables = new Set(["courses", "lessons", "quizzes"]);
const changes = [];

async function upsertPublished(table, values) {
  assert.ok(allowedTables.has(table));
  const columns = Object.keys(values);
  const bindings = Object.values(values).map((entry) =>
    typeof entry === "object" && entry !== null ? JSON.stringify(entry) : entry,
  );
  const existing = await client.query(
    `SELECT ${columns.join(", ")}, status FROM public.${table} WHERE id = $1`,
    [values.id],
  );
  if (existing.rowCount) {
    assert.equal(existing.rowCount, 1, "Multiple existing rows in " + table);
    const prior = existing.rows[0];
    assert.equal(
      prior.status,
      "published",
      `Existing ${table} ${values.id} has unexpected status ${prior.status}`,
    );
    for (const column of columns) {
      if (typeof values[column] === "object" && values[column] !== null) {
        assert.deepStrictEqual(
          prior[column],
          values[column],
          `Conflict in ${table}.${column} for ${values.id}`,
        );
      } else if (column === "passing_score") {
        assert.equal(
          Number(prior[column]),
          Number(values[column]),
          `Conflict in ${table}.${column} for ${values.id}`,
        );
      } else {
        assert.equal(
          String(prior[column]),
          String(values[column]),
          `Conflict in ${table}.${column} for ${values.id}`,
        );
      }
    }
    return { action: "unchanged", table, id: values.id };
  }

  const placeholders = columns.map((_, index) => `$${index + 1}`);
  await client.query(
    `INSERT INTO public.${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`,
    bindings,
  );
  await client.query(
    `UPDATE public.${table} SET status = 'pending_review' WHERE id = $1`,
    [values.id],
  );
  await client.query(
    `UPDATE public.${table} SET status = 'published' WHERE id = $1`,
    [values.id],
  );
  changes.push({ action: "inserted", table, id: values.id });
  return { action: "inserted", table, id: values.id };
}

await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(770012)");

  const before = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses) AS courses,
      (SELECT count(*)::int FROM public.lessons) AS lessons,
      (SELECT count(*)::int FROM public.quizzes) AS quizzes
  `);

  for (const course of learningCourses) {
    const cultureCheck = await client.query(
      "SELECT id, slug, status FROM public.cultures WHERE id = $1",
      [course.culture_id],
    );
    assert.equal(
      cultureCheck.rowCount,
      1,
      `Missing parent culture ${course.culture_id} for ${course.slug}`,
    );
    assert.equal(
      cultureCheck.rows[0].status,
      "published",
      `Parent culture ${course.culture_id} is not published`,
    );

    await upsertPublished("courses", {
      id: course.id,
      culture_id: course.culture_id,
      title: course.title,
      description: course.description,
      difficulty: course.difficulty,
    });

    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        await upsertPublished("lessons", {
          id: lesson.id,
          course_id: course.id,
          title: lesson.title,
          content: {
            schema_version: 1,
            language: course.language,
            unit: {
              number: unit.number,
              slug: unit.slug,
              title: unit.title,
              summary: unit.summary,
            },
            lesson_number: lesson.lesson_number,
            ...lesson.content,
            sources: course.sources,
            audio_available: false,
            review_status: "editorial_reference_based",
          },
          sort_order: lesson.sort_order,
        });

        await upsertPublished("quizzes", {
          id: lesson.quiz_id,
          lesson_id: lesson.id,
          questions: {
            schema_version: 1,
            exercises: lesson.quiz.exercises,
          },
          passing_score: lesson.quiz.passing_score,
          version: 1,
        });
      }
    }
  }

  const after = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS courses,
      (SELECT count(*)::int FROM public.lessons WHERE status = 'published') AS lessons,
      (SELECT count(*)::int FROM public.quizzes WHERE status = 'published') AS quizzes
  `);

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
        summary,
        before: before.rows[0],
        after: after.rows[0],
        inserted_rows: changes.length,
        committed: mode === "--apply-development",
      },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
