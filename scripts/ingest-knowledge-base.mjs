import assert from "node:assert/strict";
import { createHash, X509Certificate } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const fileEnv = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : {};
const env = { ...fileEnv, ...process.env };

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY?.trim();
const GEMINI_API_KEY = env.GEMINI_API_KEY?.trim();
const EMBEDDING_MODEL =
  env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001";
const EMBEDDING_DIMS = 768;
const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const slugs = [
  ...new Set(
    args
      .filter((arg) => arg.startsWith("--culture="))
      .map((arg) => arg.slice(10)),
  ),
];
assert.ok(
  args.every(
    (arg) =>
      arg === "--dry-run" || /^--culture=[a-z0-9]+(?:-[a-z0-9]+)*$/.test(arg),
  ),
  "Use --dry-run and optional --culture=slug",
);

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  process.stderr.write(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.\n",
  );
  process.exit(1);
}
if (!DRY_RUN && !GEMINI_API_KEY) {
  process.stderr.write(
    "Missing GEMINI_API_KEY for live embedding ingestion.\n",
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function stripControlChars(input) {
  let out = "";
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    const isAllowed =
      code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    out += isAllowed ? input[i] : " ";
  }
  return out;
}

function normalizeText(raw) {
  return stripControlChars(
    String(raw ?? "").replaceAll(/<!--[\s\S]*?-->/g, " "),
  )
    .replaceAll(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replaceAll(/[ \t]+/g, " ").trim())
    .join("\n")
    .replaceAll(/\n{3,}/g, "\n\n")
    .trim();
}

function estimateTokens(text) {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words * 1.3), Math.ceil(cleaned.length / 4));
}

function chunkText(rawText, maxTokens = 500, overlapTokens = 80) {
  const normalized = normalizeText(rawText);
  if (!normalized) return [];
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks = [];
  let current = "";
  for (const para of paragraphs) {
    const candidate = current ? `${current}\n\n${para}` : para;
    if (current && estimateTokens(candidate) > maxTokens) {
      chunks.push({
        chunk_index: chunks.length,
        content: current.trim(),
        token_count: estimateTokens(current),
      });
      const words = current.trim().split(/\s+/).filter(Boolean);
      const overlapCount = Math.max(8, Math.floor(overlapTokens / 1.35));
      const overlap = words.slice(-overlapCount).join(" ");
      current = overlap ? `${overlap}\n\n${para}` : para;
    } else {
      current = candidate;
    }
  }
  if (current.trim()) {
    chunks.push({
      chunk_index: chunks.length,
      content: current.trim(),
      token_count: estimateTokens(current),
    });
  }
  return chunks;
}

function sha256(text) {
  return createHash("sha256").update(normalizeText(text)).digest("hex");
}

function l2Normalize(values) {
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMS) {
    throw new Error(
      `Expected ${EMBEDDING_DIMS} dims, received ${Array.isArray(values) ? values.length : "invalid"}`,
    );
  }
  let sumSq = 0;
  for (const v of values) sumSq += v * v;
  const norm = Math.sqrt(sumSq);
  if (norm === 0) throw new Error("Zero-norm embedding vector");
  return values.map((v) => Number((v / norm).toFixed(8)));
}

async function embedGeminiBatch(texts) {
  const requests = texts.map((text) => ({
    model: `models/${EMBEDDING_MODEL}`,
    content: { parts: [{ text }] },
    taskType: "RETRIEVAL_DOCUMENT",
    outputDimensionality: EMBEDDING_DIMS,
  }));
  const res = await globalThis.fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(EMBEDDING_MODEL)}:batchEmbedContents?key=${encodeURIComponent(GEMINI_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gemini batchEmbedContents failed with HTTP ${res.status}`);
  }
  const data = await res.json();
  const list = data.embeddings ?? [];
  if (list.length !== texts.length) {
    throw new Error(
      `Expected ${texts.length} embeddings, received ${list.length}`,
    );
  }
  return list.map((item) => l2Normalize(item.values));
}

function parseMetaComment(raw, prefix) {
  const text = String(raw ?? "");
  const start = text.indexOf(prefix);
  if (start === -1) return { summary: text.trim(), meta: {} };
  const end = text.indexOf("-->", start + prefix.length);
  if (end === -1) return { summary: text.trim(), meta: {} };
  const summary = text.slice(0, start).trim();
  const payload = text.slice(start + prefix.length, end).trim();
  const jsonSlice = payload.startsWith(":") ? payload.slice(1).trim() : payload;
  try {
    return { summary, meta: JSON.parse(jsonSlice) };
  } catch {
    return { summary, meta: {} };
  }
}

async function readCultureSources() {
  const pageSize = 500;
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin
      .from("culture_sources")
      .select("culture_id, title, publisher, source_url")
      .eq("verification_status", "verified")
      .eq("access_level", "public")
      .order("id")
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error("Failed to read verified culture sources");
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

async function buildCandidates() {
  const [
    culturesRes,
    catsRes,
    locsRes,
    sources,
    coursesRes,
    lessonsRes,
    programsRes,
    partnersRes,
    milestonesRes,
  ] = await Promise.all([
    admin
      .from("cultures")
      .select("id, slug, name, category_id, description, history, philosophy")
      .eq("status", "published")
      .order("name", { ascending: true }),
    admin.from("culture_categories").select("id, name"),
    admin
      .from("culture_locations")
      .select(
        "culture_id, location_name, city, province, latitude, longitude, coordinate_precision",
      )
      .eq("status", "published")
      .eq("access_level", "public"),
    readCultureSources(),
    admin
      .from("courses")
      .select("id, culture_id, title, description, difficulty")
      .eq("status", "published"),
    admin
      .from("lessons")
      .select("id, course_id, title, content, sort_order")
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    admin
      .from("programs")
      .select("id, culture_id, partner_id, type, title, description, capacity")
      .eq("status", "published"),
    admin.from("partners").select("id, name").eq("status", "verified"),
    admin
      .from("program_milestones")
      .select("program_id, title, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  const catById = new Map((catsRes.data ?? []).map((c) => [c.id, c.name]));
  const cultureById = new Map((culturesRes.data ?? []).map((c) => [c.id, c]));
  const partnerById = new Map(
    (partnersRes.data ?? []).map((p) => [p.id, p.name]),
  );

  const locsByCulture = new Map();
  for (const l of locsRes.data ?? []) {
    const arr = locsByCulture.get(l.culture_id) ?? [];
    arr.push(l);
    locsByCulture.set(l.culture_id, arr);
  }
  const srcsByCulture = new Map();
  for (const s of sources) {
    const arr = srcsByCulture.get(s.culture_id) ?? [];
    arr.push(s);
    srcsByCulture.set(s.culture_id, arr);
  }

  const docs = [];

  // 1. Published Cultures (20)
  for (const c of culturesRes.data ?? []) {
    const srcs = srcsByCulture.get(c.id) ?? [];
    if (srcs.length === 0) continue;
    const locs = locsByCulture.get(c.id) ?? [];
    const category = catById.get(c.category_id) ?? "Warisan Budaya";
    const regionLabel =
      Array.from(new Set(locs.map((l) => l.province).filter(Boolean))).join(
        ", ",
      ) || "Indonesia";
    const lines = [
      `Judul Arsip Budaya: ${c.name}`,
      `Kategori: ${category}`,
      `Wilayah Asal: ${regionLabel}`,
      `Tautan Internal WARISAN: /arsip-budaya/${c.slug}`,
      `Status Prioritas Regenerasi Budaya: Belum dinilai (DD-014 — WARISAN tidak mengarang status kepunahan).`,
      "",
      `Deskripsi:\n${c.description}`,
      c.history ? `\nSejarah dan Konteks:\n${c.history}` : "",
      c.philosophy ? `\nFilosofi dan Nilai Budaya:\n${c.philosophy}` : "",
      locs.length > 0
        ? `\nPersebaran Geografis Publik:\n- ${locs
            .map(
              (l) =>
                `${l.location_name} (${[l.city, l.province].filter(Boolean).join(", ")}; presisi ${l.coordinate_precision}; koordinat ${l.latitude}, ${l.longitude})`,
            )
            .join("\n- ")}`
        : "",
      `\nReferensi Terverifikasi:\n- ${srcs
        .map(
          (s) =>
            `${s.title}${s.publisher ? ` — ${s.publisher}` : ""}${s.source_url ? ` (${s.source_url})` : ""}`,
        )
        .join("\n- ")}`,
    ];
    docs.push({
      external_key: `culture:${c.slug}`,
      title: `Arsip Budaya WARISAN — ${c.name}`,
      publisher: srcs[0].publisher ?? "Arsip Budaya WARISAN",
      source_url: srcs[0].source_url ?? null,
      source_type: "cultural_archive",
      culture_id: c.id,
      internal_route: `/arsip-budaya/${c.slug}`,
      content: normalizeText(lines.filter(Boolean).join("\n")),
      is_demo_catalog: false,
      provenance_note: `Arsip budaya terbit dengan ${srcs.length} referensi terverifikasi.`,
      topics: [c.name, category, regionLabel],
    });
  }

  // 2. Published Language Courses (4)
  const lessonsByCourse = new Map();
  for (const les of lessonsRes.data ?? []) {
    const arr = lessonsByCourse.get(les.course_id) ?? [];
    arr.push(les);
    lessonsByCourse.set(les.course_id, arr);
  }
  for (const course of coursesRes.data ?? []) {
    const courseLessons = lessonsByCourse.get(course.id) ?? [];
    let langMeta = {
      slug: course.id,
      name: course.title,
      region: "Indonesia",
      register: "Standar",
      variant: "Umum",
    };
    let firstSrc = null;
    const vocab = [];
    const exprs = [];
    const notes = [];
    const unitTitles = new Set();

    for (const les of courseLessons) {
      let parsed = les.content;
      if (typeof parsed === "string") {
        try {
          parsed = JSON.parse(parsed);
        } catch {
          continue;
        }
      }
      if (!parsed || typeof parsed !== "object") continue;
      if (parsed.language) langMeta = parsed.language;
      if (!firstSrc && Array.isArray(parsed.sources) && parsed.sources[0]) {
        firstSrc = parsed.sources[0];
      }
      if (parsed.unit?.title)
        unitTitles.add(`Unit ${parsed.unit.number}: ${parsed.unit.title}`);
      for (const v of parsed.vocabulary ?? []) {
        vocab.push(`${v.term} = ${v.meaning}${v.usage ? ` (${v.usage})` : ""}`);
        if (v.example && v.example_translation) {
          exprs.push(`${v.example} = ${v.example_translation}`);
        }
      }
      if (parsed.cultural_note) notes.push(parsed.cultural_note);
    }

    const lines = [
      `Kursus Bahasa Daerah WARISAN: ${course.title}`,
      `Bahasa Daerah: ${langMeta.name} (${langMeta.region})`,
      `Varian & Tingkat Tutur: ${langMeta.variant ?? "Standar"} — ${langMeta.register ?? "Umum"}`,
      `Tingkat Kesulitan: ${course.difficulty}`,
      `Tautan Internal WARISAN: /belajar-bahasa/${langMeta.slug}`,
      `Catatan: Materi edukasi bahasa daerah; bukan sertifikasi kemahiran formal.`,
      course.description ? `\nRingkasan:\n${course.description}` : "",
      unitTitles.size > 0
        ? `\nDaftar Unit:\n- ${Array.from(unitTitles).join("\n- ")}`
        : "",
      vocab.length > 0
        ? `\nKosakata Dasar Terkurasi:\n- ${vocab.slice(0, 60).join("\n- ")}`
        : "",
      exprs.length > 0
        ? `\nUngkapan & Percakapan Dasar:\n- ${exprs.slice(0, 30).join("\n- ")}`
        : "",
      notes.length > 0
        ? `\nCatatan Etika & Budaya Tutur:\n- ${Array.from(new Set(notes)).slice(0, 10).join("\n- ")}`
        : "",
    ];
    docs.push({
      external_key: `course:${langMeta.slug}`,
      title: `Materi Pembelajaran Bahasa Daerah — ${course.title}`,
      publisher: firstSrc?.publisher ?? "Modul Bahasa Daerah WARISAN",
      source_url: firstSrc?.url ?? null,
      source_type: "language_learning",
      culture_id: course.culture_id,
      internal_route: `/belajar-bahasa/${langMeta.slug}`,
      content: normalizeText(lines.filter(Boolean).join("\n")),
      is_demo_catalog: false,
      provenance_note: `Disusun dari ${courseLessons.length} pelajaran terbit tanpa kunci jawaban kuis.`,
      topics: [langMeta.name, langMeta.region, "Bahasa Daerah"],
    });
  }

  // 3. Published Regeneration Programs (8) & Workshops (8)
  const milestonesByProg = new Map();
  for (const m of milestonesRes.data ?? []) {
    const arr = milestonesByProg.get(m.program_id) ?? [];
    arr.push(m.title);
    milestonesByProg.set(m.program_id, arr);
  }
  for (const prog of programsRes.data ?? []) {
    const culture = cultureById.get(prog.culture_id);
    const partnerName =
      partnerById.get(prog.partner_id) ?? "Mitra Budaya WARISAN";
    if (prog.type === "regeneration") {
      const { summary, meta } = parseMetaComment(
        prog.description,
        "<!-- warisan-regeneration-meta:",
      );
      const slug = meta.slug || prog.id;
      const ms = milestonesByProg.get(prog.id) ?? [];
      const lines = [
        `Program Regenerasi Budaya WARISAN: ${prog.title}`,
        `Status Katalog: ${meta.demo_label ?? "Program Demonstrasi WARISAN"} (pendaftaran dilakukan manual melalui halaman program).`,
        `Budaya Terkait: ${culture?.name ?? "Budaya Nusantara"} (${meta.region ?? culture?.region ?? "Indonesia"})`,
        `Kategori: ${meta.category ?? "Regenerasi Budaya"}`,
        `Durasi & Kapasitas: ${meta.duration_weeks ?? 8} minggu, kuota ${prog.capacity ?? 0} peserta`,
        `Mentor Penyelenggara: ${partnerName}`,
        `Tautan Internal WARISAN: /regenerasi/${slug}`,
        `\nRingkasan:\n${summary}`,
        ms.length > 0 ? `\nMilestone Pembelajaran:\n- ${ms.join("\n- ")}` : "",
      ];
      docs.push({
        external_key: `regeneration:${slug}`,
        title: `Katalog Program Regenerasi — ${prog.title}`,
        publisher: "Katalog Program Regenerasi WARISAN (Demonstrasi)",
        source_url: null,
        source_type: "regeneration_catalog",
        culture_id: prog.culture_id,
        internal_route: `/regenerasi/${slug}`,
        content: normalizeText(lines.filter(Boolean).join("\n")),
        is_demo_catalog: true,
        provenance_note:
          "Katalog Program Regenerasi terbit WARISAN (skenario demonstrasi).",
        topics: [
          prog.title,
          culture?.name ?? "Budaya",
          meta.region ?? "Indonesia",
          "Regenerasi",
        ],
      });
    } else if (prog.type === "experience") {
      const { summary, meta } = parseMetaComment(
        prog.description,
        "<!-- warisan-workshop-meta",
      );
      const slug = meta.slug || prog.id;
      const lines = [
        `Katalog Workshop Budaya WARISAN: ${prog.title}`,
        `Status Katalog: ${meta.demo_label ?? "Workshop Demonstrasi"} (harga & kuota sesi aktual dibaca langsung dari database; reservasi tidak dilakukan oleh AI).`,
        `Budaya Terkait: ${culture?.name ?? "Budaya Nusantara"} (${meta.region ?? culture?.region ?? "Indonesia"})`,
        `Kategori: ${meta.category ?? "Pengalaman Budaya"}`,
        `Durasi: ${meta.duration_hours ?? 2} jam`,
        `Penyelenggara: ${partnerName}`,
        `Tautan Internal WARISAN: /workshop/${slug}`,
        `\nRingkasan:\n${summary}`,
        Array.isArray(meta.activities) && meta.activities.length > 0
          ? `\nRangkaian Aktivitas:\n- ${meta.activities.join("\n- ")}`
          : "",
      ];
      docs.push({
        external_key: `workshop:${slug}`,
        title: `Katalog Workshop Budaya — ${prog.title}`,
        publisher: "Katalog Workshop WARISAN (Demonstrasi)",
        source_url: null,
        source_type: "workshop_catalog",
        culture_id: prog.culture_id,
        internal_route: `/workshop/${slug}`,
        content: normalizeText(lines.filter(Boolean).join("\n")),
        is_demo_catalog: true,
        provenance_note:
          "Katalog Workshop terbit WARISAN (skenario demonstrasi).",
        topics: [
          prog.title,
          culture?.name ?? "Budaya",
          meta.region ?? "Indonesia",
          "Workshop",
        ],
      });
    }
  }

  return docs;
}

const documents = await buildCandidates();
const candidates = slugs.length
  ? documents.filter((doc) =>
      slugs.some((slug) => doc.external_key === "culture:" + slug),
    )
  : documents;
if (slugs.length)
  assert.equal(
    candidates.length,
    slugs.length,
    "Each requested culture must be published and readable",
  );

if (DRY_RUN) {
  const byType = {};
  let totalChunks = 0;
  for (const doc of candidates) {
    byType[doc.source_type] = (byType[doc.source_type] ?? 0) + 1;
    totalChunks += chunkText(doc.content).length;
  }
  process.stdout.write(
    `${JSON.stringify(
      {
        dry_run: true,
        embedding_model: EMBEDDING_MODEL,
        candidates_total: candidates.length,
        by_type: byType,
        estimated_chunks: totalChunks,
      },
      null,
      2,
    )}\n`,
  );
  process.exit(0);
}

const pgProject = env.SUPABASE_PROJECT_REF?.trim();
const pgPassword = env.SUPABASE_DB_PASSWORD?.trim();
if (!pgProject || !pgPassword) {
  process.stderr.write(
    "Missing SUPABASE_PROJECT_REF or SUPABASE_DB_PASSWORD for knowledge ingestion.\n",
  );
  process.exit(1);
}

assert.equal(
  pgProject,
  "dodcgsuvunvkeihxmtmi",
  "Live ingestion is restricted to Supabase Development",
);
assert.equal(new URL(SUPABASE_URL).origin, `https://${pgProject}.supabase.co`);
const caResponse = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(caResponse.ok, "Development CA unavailable");
const ca = await caResponse.text();
const cert = new X509Certificate(ca);
assert.ok(cert.ca && cert.verify(cert.publicKey));
assert.equal(
  cert.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const pgClient = new pg.Client({
  connectionString: `postgresql://postgres.${pgProject}:${encodeURIComponent(pgPassword)}@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10_000,
});
await pgClient.connect();

let inserted = 0;
let updated = 0;
let skipped = 0;
let totalChunks = 0;
let totalEmbeddings = 0;
const failures = [];

try {
  const adminRes = await pgClient.query(
    `SELECT id FROM public.profiles WHERE role = 'admin' AND account_status = 'active' LIMIT 1`,
  );
  const adminProfile = adminRes.rows[0];
  if (!adminProfile) {
    throw new Error("No active admin profile found for reviewed_by.");
  }

  const existingSourcesRes = await pgClient.query(
    `SELECT id, content_hash, version, status, rights_metadata FROM public.knowledge_sources`,
  );
  const existingByKey = new Map();
  for (const row of existingSourcesRes.rows) {
    const key = row.rights_metadata?.external_key;
    if (typeof key === "string") existingByKey.set(key, row);
  }

  for (const doc of candidates) {
    try {
      const hash = sha256(doc.content);
      const chunks = chunkText(doc.content);
      const existing = existingByKey.get(doc.external_key);

      if (
        existing &&
        existing.content_hash === hash &&
        existing.status === "published"
      ) {
        const chunkCheck = await pgClient.query(
          `SELECT id, embedding_model FROM public.knowledge_chunks WHERE source_id = $1`,
          [existing.id],
        );
        const matches =
          chunkCheck.rows.length === chunks.length &&
          chunkCheck.rows.every((c) => c.embedding_model === EMBEDDING_MODEL);
        if (matches) {
          skipped += 1;
          totalChunks += chunkCheck.rows.length;
          continue;
        }
      }

      const embeddings = await embedGeminiBatch(
        chunks.map((c) => `${doc.title}\n\n${c.content}`),
      );
      const rightsMetadata = {
        ai_allowed: true,
        external_key: doc.external_key,
        internal_route: doc.internal_route,
        is_demo_catalog: doc.is_demo_catalog,
        provenance_note: doc.provenance_note,
        topics: doc.topics,
      };

      let sourceId;
      await pgClient.query("BEGIN");
      try {
        if (!existing) {
          const ins = await pgClient.query(
            `INSERT INTO public.knowledge_sources (
              title, publisher, source_url, source_type, culture_id,
              content_hash, access_level, verification_status,
              reviewed_by, reviewed_at, rights_metadata, version, status
            ) VALUES (
              $1, $2, $3, $4, $5,
              $6, 'public', 'verified',
              $7, now(), $8::jsonb, 1, 'draft'
            ) RETURNING id`,
            [
              doc.title,
              doc.publisher,
              doc.source_url,
              doc.source_type,
              doc.culture_id,
              hash,
              adminProfile.id,
              JSON.stringify(rightsMetadata),
            ],
          );
          sourceId = ins.rows[0].id;

          await pgClient.query(
            `UPDATE public.knowledge_sources SET status = 'pending_review' WHERE id = $1`,
            [sourceId],
          );
          await pgClient.query(
            `UPDATE public.knowledge_sources
             SET status = 'published', access_level = 'public', verification_status = 'verified',
                 reviewed_by = $2, reviewed_at = now()
             WHERE id = $1`,
            [sourceId, adminProfile.id],
          );
          inserted += 1;
        } else {
          sourceId = existing.id;
          await pgClient.query(
            `UPDATE public.knowledge_sources
             SET title = $2, publisher = $3, source_url = $4, source_type = $5,
                 culture_id = $6, content_hash = $7, rights_metadata = $8::jsonb,
                 version = $9
             WHERE id = $1`,
            [
              sourceId,
              doc.title,
              doc.publisher,
              doc.source_url,
              doc.source_type,
              doc.culture_id,
              hash,
              JSON.stringify(rightsMetadata),
              existing.version + 1,
            ],
          );
          updated += 1;
        }

        const chunkPayload = chunks.map((chunk, idx) => ({
          chunk_index: chunk.chunk_index,
          content: chunk.content,
          search_text: `${doc.title} ${doc.topics.join(" ")} ${chunk.content}`,
          embedding: `[${embeddings[idx].join(",")}]`,
          embedding_model: EMBEDDING_MODEL,
          token_count: chunk.token_count,
          metadata: {
            external_key: doc.external_key,
            internal_route: doc.internal_route,
            is_demo_catalog: doc.is_demo_catalog,
            topics: doc.topics,
          },
        }));

        await pgClient.query(
          `SELECT public.warisan_replace_knowledge_chunks($1::uuid, $2::jsonb)`,
          [sourceId, JSON.stringify(chunkPayload)],
        );
        await pgClient.query("COMMIT");
      } catch (txErr) {
        await pgClient.query("ROLLBACK").catch(() => {});
        throw txErr;
      }

      totalChunks += chunks.length;
      totalEmbeddings += embeddings.length;
    } catch (err) {
      failures.push({
        key: doc.external_key,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }
} finally {
  await pgClient.end();
}

process.stdout.write(
  `${JSON.stringify(
    {
      dry_run: false,
      embedding_model: EMBEDDING_MODEL,
      candidates_total: candidates.length,
      inserted_sources: inserted,
      updated_sources: updated,
      skipped_unchanged: skipped,
      total_chunks: totalChunks,
      total_embeddings: totalEmbeddings,
      failures,
    },
    null,
    2,
  )}\n`,
);
if (failures.length > 0) process.exit(1);
