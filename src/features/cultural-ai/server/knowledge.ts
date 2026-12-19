import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import {
  chunkKnowledgeText,
  computeContentHash,
  formatVectorLiteral,
  normalizeKnowledgeText,
} from "../engine";
import type { AiRuntimeConfig } from "@/lib/ai/config";
import type { AiProviderTransport } from "@/lib/ai/provider";
import { listPublishedCourses } from "@/features/learning/server/catalogue";
import { listPublishedRegenerationPrograms } from "@/features/regeneration/server/catalogue";
import { listPublishedWorkshops } from "@/features/experiences/server/catalogue";

export interface KnowledgeDocumentCandidate {
  readonly external_key: string;
  readonly title: string;
  readonly publisher: string;
  readonly source_url: string | null;
  readonly source_type:
    | "cultural_archive"
    | "language_learning"
    | "regeneration_catalog"
    | "workshop_catalog";
  readonly culture_id: string | null;
  readonly internal_route: string;
  readonly content: string;
  readonly is_demo_catalog: boolean;
  readonly provenance_note: string;
  readonly topics: string[];
}

export interface IngestionManifest {
  readonly candidates_total: number;
  readonly inserted_sources: number;
  readonly updated_sources: number;
  readonly skipped_unchanged: number;
  readonly total_chunks: number;
  readonly total_embeddings: number;
  readonly failures: Array<{ key: string; reason: string }>;
  readonly embedding_model: string;
  readonly dry_run: boolean;
}

async function buildCultureDocuments(
  admin: SupabaseClient<Database>,
): Promise<KnowledgeDocumentCandidate[]> {
  const [culturesRes, categoriesRes, locationsRes, sourcesRes] =
    await Promise.all([
      admin
        .from("cultures")
        .select("id, slug, name, category_id, description, history, philosophy")
        .eq("status", "published")
        .order("name", { ascending: true }),
      admin.from("culture_categories").select("id, name, slug"),
      admin
        .from("culture_locations")
        .select(
          "culture_id, location_name, city, province, latitude, longitude, coordinate_precision",
        )
        .eq("status", "published")
        .eq("access_level", "public"),
      admin
        .from("culture_sources")
        .select("culture_id, title, publisher, source_url")
        .eq("verification_status", "verified")
        .eq("access_level", "public"),
    ]);

  const categoryById = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const locationsByCulture = new Map<
    string,
    NonNullable<typeof locationsRes.data>
  >();
  for (const loc of locationsRes.data ?? []) {
    const list = locationsByCulture.get(loc.culture_id) ?? [];
    list.push(loc);
    locationsByCulture.set(loc.culture_id, list);
  }
  const sourcesByCulture = new Map<
    string,
    NonNullable<typeof sourcesRes.data>
  >();
  for (const src of sourcesRes.data ?? []) {
    const list = sourcesByCulture.get(src.culture_id) ?? [];
    list.push(src);
    sourcesByCulture.set(src.culture_id, list);
  }

  const docs: KnowledgeDocumentCandidate[] = [];
  for (const culture of culturesRes.data ?? []) {
    const categoryName =
      categoryById.get(culture.category_id) ?? "Warisan Budaya";
    const locs = locationsByCulture.get(culture.id) ?? [];
    const srcs = sourcesByCulture.get(culture.id) ?? [];
    if (srcs.length === 0) continue;

    const primarySource = srcs[0];
    const regionLabel =
      Array.from(new Set(locs.map((l) => l.province).filter(Boolean))).join(
        ", ",
      ) || "Indonesia";
    const locationLines = locs.map(
      (l) =>
        `${l.location_name} (${[l.city, l.province].filter(Boolean).join(", ")}; presisi ${l.coordinate_precision}; koordinat ${l.latitude}, ${l.longitude})`,
    );
    const referenceLines = srcs.map(
      (s) =>
        `${s.title}${s.publisher ? ` — ${s.publisher}` : ""}${s.source_url ? ` (${s.source_url})` : ""}`,
    );

    const sections = [
      `Judul Arsip Budaya: ${culture.name}`,
      `Kategori: ${categoryName}`,
      `Wilayah Asal: ${regionLabel}`,
      `Tautan Internal WARISAN: /arsip-budaya/${culture.slug}`,
      `Status Prioritas Regenerasi Budaya: Belum dinilai (DD-014 — WARISAN tidak mengarang status ancaman kepunahan).`,
      "",
      `Deskripsi Budaya:\n${culture.description}`,
      culture.history ? `\nSejarah dan Konteks:\n${culture.history}` : "",
      culture.philosophy
        ? `\nFilosofi dan Nilai Budaya:\n${culture.philosophy}`
        : "",
      locationLines.length > 0
        ? `\nPersebaran Geografis Publik (Peta Budaya WARISAN):\n- ${locationLines.join("\n- ")}`
        : "",
      `\nSumber Referensi Terverifikasi:\n- ${referenceLines.join("\n- ")}`,
    ];

    docs.push({
      external_key: `culture:${culture.slug}`,
      title: `Arsip Budaya WARISAN — ${culture.name}`,
      publisher: primarySource.publisher ?? "Arsip Budaya WARISAN",
      source_url: primarySource.source_url ?? null,
      source_type: "cultural_archive",
      culture_id: culture.id,
      internal_route: `/arsip-budaya/${culture.slug}`,
      content: normalizeKnowledgeText(sections.filter(Boolean).join("\n")),
      is_demo_catalog: false,
      provenance_note: `Disusun dari arsip budaya terbit WARISAN (${srcs.length} referensi terverifikasi).`,
      topics: [culture.name, categoryName, regionLabel],
    });
  }

  return docs;
}

async function buildLearningDocuments(
  admin: SupabaseClient<Database>,
): Promise<KnowledgeDocumentCandidate[]> {
  const courses = await listPublishedCourses(admin);
  const docs: KnowledgeDocumentCandidate[] = [];

  for (const course of courses) {
    const vocabLines: string[] = [];
    const expressionLines: string[] = [];
    const culturalNotes: string[] = [];

    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        for (const v of lesson.content.vocabulary ?? []) {
          vocabLines.push(
            `${v.term} = ${v.meaning}${v.usage ? ` (${v.usage})` : ""}`,
          );
          if (v.example && v.example_translation) {
            expressionLines.push(`${v.example} = ${v.example_translation}`);
          }
        }
        if (lesson.content.cultural_note) {
          culturalNotes.push(lesson.content.cultural_note);
        }
      }
    }

    const firstSource = course.sources[0];
    const sections = [
      `Kursus Bahasa Daerah WARISAN: ${course.title}`,
      `Bahasa Daerah: ${course.language.name} (${course.language.region})`,
      `Varian & Tingkat Tutur: ${course.language.variant} — ${course.language.register}`,
      `Tingkat Kesulitan: ${course.difficulty}`,
      `Tautan Internal WARISAN: /belajar-bahasa/${course.language.slug}`,
      `Catatan: Materi pengantar bahasa daerah untuk edukasi; bukan sertifikasi kemahiran formal.`,
      course.description ? `\nRingkasan Kursus:\n${course.description}` : "",
      `\nStruktur Unit Pembelajaran:\n- ${course.units.map((u) => `Unit ${u.number}: ${u.title} (${u.lessons.length} pelajaran)`).join("\n- ")}`,
      vocabLines.length > 0
        ? `\nKosakata Dasar Terkurasi:\n- ${vocabLines.slice(0, 60).join("\n- ")}`
        : "",
      expressionLines.length > 0
        ? `\nUngkapan & Percakapan Dasar:\n- ${expressionLines.slice(0, 30).join("\n- ")}`
        : "",
      culturalNotes.length > 0
        ? `\nCatatan Etika & Budaya Tutur:\n- ${Array.from(new Set(culturalNotes)).slice(0, 10).join("\n- ")}`
        : "",
    ];

    docs.push({
      external_key: `course:${course.language.slug}`,
      title: `Materi Pembelajaran Bahasa Daerah — ${course.title}`,
      publisher:
        firstSource?.publisher ?? "Modul Pembelajaran Bahasa Daerah WARISAN",
      source_url: firstSource?.url ?? null,
      source_type: "language_learning",
      culture_id: course.culture_id,
      internal_route: `/belajar-bahasa/${course.language.slug}`,
      content: normalizeKnowledgeText(sections.filter(Boolean).join("\n")),
      is_demo_catalog: false,
      provenance_note: `Disusun dari ${course.units.length} unit dan ${course.lessons.length} pelajaran terbit tanpa kunci jawaban kuis.`,
      topics: [course.language.name, course.language.region, "Bahasa Daerah"],
    });
  }

  return docs;
}

async function buildRegenerationDocuments(): Promise<
  KnowledgeDocumentCandidate[]
> {
  const { items } = await listPublishedRegenerationPrograms({
    sort: "title",
    page: 1,
    page_size: 50,
  });
  const docs: KnowledgeDocumentCandidate[] = [];

  for (const program of items) {
    const sections = [
      `Program Regenerasi Budaya WARISAN: ${program.title}`,
      `Status Katalog: ${program.demo_label ?? "Program Demonstrasi WARISAN"} (informasi jadwal & kuota bersifat pratinjau pengembangan, pendaftaran dilakukan manual oleh pengguna pada halaman program).`,
      `Budaya Terkait: ${program.culture.name} (${program.region})`,
      `Kategori: ${program.category}`,
      `Format & Durasi: ${program.format}, ${program.duration_weeks} minggu`,
      `Kapasitas Peserta: ${program.capacity ?? 0} peserta`,
      `Mentor Penyelenggara: ${program.mentor.partner_name} (${program.mentor.display_name})`,
      `Tautan Internal WARISAN: /regenerasi/${program.slug}`,
      "",
      `Ringkasan Program:\n${program.summary}`,
    ];

    docs.push({
      external_key: `regeneration:${program.slug}`,
      title: `Katalog Program Regenerasi — ${program.title}`,
      publisher: "Katalog Program Regenerasi WARISAN (Demonstrasi)",
      source_url: null,
      source_type: "regeneration_catalog",
      culture_id: program.culture.id,
      internal_route: `/regenerasi/${program.slug}`,
      content: normalizeKnowledgeText(sections.filter(Boolean).join("\n")),
      is_demo_catalog: true,
      provenance_note:
        "Informasi publik katalog Program Regenerasi terbit WARISAN (pratinjau demonstrasi Phase 7.8).",
      topics: [
        program.title,
        program.culture.name,
        program.region,
        "Regenerasi",
      ],
    });
  }

  return docs;
}

async function buildWorkshopDocuments(
  admin: SupabaseClient<Database>,
): Promise<KnowledgeDocumentCandidate[]> {
  const { items } = await listPublishedWorkshops(
    {
      price_type: "all",
      availability: "all",
      sort: "title_asc",
      page: 1,
      page_size: 50,
    },
    admin,
  );
  const docs: KnowledgeDocumentCandidate[] = [];

  for (const workshop of items) {
    const priceNote = workshop.is_free
      ? "Gratis (Rp0)"
      : `Berbayar (lihat harga & ketersediaan sesi terkini pada halaman workshop; simulasi Midtrans Sandbox)`;
    const sections = [
      `Katalog Workshop Budaya WARISAN: ${workshop.title}`,
      `Status Katalog: ${workshop.demo_label} (skenario demonstrasi pengembangan; reservasi tidak dilakukan otomatis oleh AI).`,
      `Budaya Terkait: ${workshop.culture.name} (${workshop.region})`,
      `Kategori: ${workshop.category}`,
      `Durasi Kegiatan: ${workshop.duration_hours} jam`,
      `Skema Biaya: ${priceNote}`,
      `Penyelenggara: ${workshop.organizer.organization_name}`,
      `Tautan Internal WARISAN: /workshop/${workshop.slug}`,
      "",
      `Deskripsi Workshop:\n${workshop.summary}`,
      workshop.activities.length > 0
        ? `\nRangkaian Aktivitas:\n- ${workshop.activities.join("\n- ")}`
        : "",
      workshop.expected_outcome
        ? `\nHasil yang Diharapkan:\n${workshop.expected_outcome}`
        : "",
    ];

    docs.push({
      external_key: `workshop:${workshop.slug}`,
      title: `Katalog Workshop Budaya — ${workshop.title}`,
      publisher: "Katalog Workshop WARISAN (Demonstrasi)",
      source_url: null,
      source_type: "workshop_catalog",
      culture_id: workshop.culture.id,
      internal_route: `/workshop/${workshop.slug}`,
      content: normalizeKnowledgeText(sections.filter(Boolean).join("\n")),
      is_demo_catalog: true,
      provenance_note:
        "Informasi publik katalog Workshop terbit WARISAN (pratinjau demonstrasi Phase 7.9; harga & kuota aktual dibaca langsung dari database).",
      topics: [
        workshop.title,
        workshop.culture.name,
        workshop.region,
        "Workshop",
      ],
    });
  }

  return docs;
}

export async function collectInternalKnowledgeCandidates(
  admin: SupabaseClient<Database>,
): Promise<KnowledgeDocumentCandidate[]> {
  const [cultures, learning, regeneration, workshops] = await Promise.all([
    buildCultureDocuments(admin),
    buildLearningDocuments(admin),
    buildRegenerationDocuments(),
    buildWorkshopDocuments(admin),
  ]);
  return [...cultures, ...learning, ...regeneration, ...workshops];
}

async function publishKnowledgeSourceLifecycle(
  admin: SupabaseClient<Database>,
  sourceId: string,
  reviewerAdminId: string,
) {
  const now = new Date().toISOString();
  const { error: pendingErr } = await admin
    .from("knowledge_sources")
    .update({ status: "pending_review" })
    .eq("id", sourceId);
  if (pendingErr) throw new Error(pendingErr.message);

  const { error: pubErr } = await admin
    .from("knowledge_sources")
    .update({
      status: "published",
      access_level: "public",
      verification_status: "verified",
      reviewed_by: reviewerAdminId,
      reviewed_at: now,
    })
    .eq("id", sourceId);
  if (pubErr) throw new Error(pubErr.message);
}

interface ExistingKnowledgeSourceRow {
  readonly id: string;
  readonly content_hash: string;
  readonly version: number;
  readonly status: string;
  readonly rights_metadata: Record<string, unknown> | null;
}

function buildRightsMetadata(doc: KnowledgeDocumentCandidate) {
  return {
    ai_allowed: true,
    external_key: doc.external_key,
    internal_route: doc.internal_route,
    is_demo_catalog: doc.is_demo_catalog,
    provenance_note: doc.provenance_note,
    topics: doc.topics,
  };
}

async function upsertSingleSource(params: {
  admin: SupabaseClient<Database>;
  doc: KnowledgeDocumentCandidate;
  existing: ExistingKnowledgeSourceRow | undefined;
  reviewerAdminId: string;
  config: AiRuntimeConfig;
  transport: AiProviderTransport;
}): Promise<{
  outcome: "inserted" | "updated" | "skipped";
  chunksCount: number;
}> {
  const { admin, doc, existing, reviewerAdminId, config, transport } = params;
  const contentHash = computeContentHash(doc.content);
  const chunks = chunkKnowledgeText(doc.content);

  if (existing && existing.content_hash === contentHash) {
    const { data: existingChunks } = await admin
      .from("knowledge_chunks")
      .select("id, embedding_model")
      .eq("source_id", existing.id);
    const sameModel =
      (existingChunks?.length ?? 0) === chunks.length &&
      (existingChunks ?? []).every(
        (c) => c.embedding_model === config.embeddingModel,
      );
    if (sameModel && existing.status === "published") {
      return { outcome: "skipped", chunksCount: existingChunks?.length ?? 0 };
    }
  }

  const embedRes = await transport.embedBatch({
    texts: chunks.map((c) => `${doc.title}\n\n${c.content}`),
    taskType: "RETRIEVAL_DOCUMENT",
    config,
  });

  const rightsMetadata = buildRightsMetadata(doc);
  let sourceId: string;
  let outcome: "inserted" | "updated";

  if (!existing) {
    const { data: created, error } = await admin
      .from("knowledge_sources")
      .insert({
        title: doc.title,
        publisher: doc.publisher,
        source_url: doc.source_url,
        source_type: doc.source_type,
        culture_id: doc.culture_id,
        content_hash: contentHash,
        access_level: "public",
        verification_status: "verified",
        reviewed_by: reviewerAdminId,
        reviewed_at: new Date().toISOString(),
        rights_metadata: rightsMetadata,
        version: 1,
        status: "draft",
      })
      .select("id")
      .single();
    if (error || !created) {
      throw new Error(error?.message ?? "Failed to create knowledge_source");
    }
    sourceId = created.id;
    await publishKnowledgeSourceLifecycle(admin, sourceId, reviewerAdminId);
    outcome = "inserted";
  } else {
    sourceId = existing.id;
    const { error } = await admin
      .from("knowledge_sources")
      .update({
        title: doc.title,
        publisher: doc.publisher,
        source_url: doc.source_url,
        source_type: doc.source_type,
        culture_id: doc.culture_id,
        content_hash: contentHash,
        rights_metadata: rightsMetadata,
        version: existing.version + 1,
      })
      .eq("id", sourceId);
    if (error) throw new Error(error.message);
    if (existing.status !== "published") {
      await publishKnowledgeSourceLifecycle(admin, sourceId, reviewerAdminId);
    }
    outcome = "updated";
  }

  const chunkPayload = chunks.map((chunk, idx) => ({
    chunk_index: chunk.chunk_index,
    content: chunk.content,
    search_text: `${doc.title} ${doc.topics.join(" ")} ${chunk.content}`,
    embedding: formatVectorLiteral(embedRes.embeddings[idx]),
    embedding_model: config.embeddingModel,
    token_count: chunk.token_count,
    metadata: {
      external_key: doc.external_key,
      internal_route: doc.internal_route,
      is_demo_catalog: doc.is_demo_catalog,
      topics: doc.topics,
    },
  }));

  const { error: rpcError } = await (
    admin as unknown as {
      rpc: (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ error: { message: string } | null }>;
    }
  ).rpc("warisan_replace_knowledge_chunks", {
    p_source_id: sourceId,
    p_chunks: chunkPayload,
  });

  if (rpcError) throw new Error(rpcError.message);
  return { outcome, chunksCount: chunks.length };
}

export async function ingestInternalKnowledgeBase(params: {
  admin: SupabaseClient<Database>;
  reviewerAdminId: string;
  config: AiRuntimeConfig;
  transport: AiProviderTransport;
  dryRun?: boolean;
}): Promise<IngestionManifest> {
  const { admin, reviewerAdminId, config, transport, dryRun = false } = params;
  const candidates = await collectInternalKnowledgeCandidates(admin);

  if (dryRun) {
    const totalChunks = candidates.reduce(
      (sum, doc) => sum + chunkKnowledgeText(doc.content).length,
      0,
    );
    return {
      candidates_total: candidates.length,
      inserted_sources: 0,
      updated_sources: 0,
      skipped_unchanged: 0,
      total_chunks: totalChunks,
      total_embeddings: 0,
      failures: [],
      embedding_model: config.embeddingModel,
      dry_run: true,
    };
  }

  const { data: existingRows } = await admin
    .from("knowledge_sources")
    .select("id, content_hash, version, status, rights_metadata");

  const existingByKey = new Map<string, ExistingKnowledgeSourceRow>();
  for (const row of existingRows ?? []) {
    const meta = row.rights_metadata as Record<string, unknown> | null;
    const key =
      typeof meta?.external_key === "string" ? meta.external_key : null;
    if (key) {
      existingByKey.set(key, {
        id: row.id,
        content_hash: row.content_hash,
        version: row.version,
        status: row.status,
        rights_metadata: meta,
      });
    }
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let totalChunks = 0;
  let totalEmbeddings = 0;
  const failures: Array<{ key: string; reason: string }> = [];

  for (const doc of candidates) {
    try {
      const res = await upsertSingleSource({
        admin,
        doc,
        existing: existingByKey.get(doc.external_key),
        reviewerAdminId,
        config,
        transport,
      });
      if (res.outcome === "inserted") {
        inserted += 1;
        totalEmbeddings += res.chunksCount;
      } else if (res.outcome === "updated") {
        updated += 1;
        totalEmbeddings += res.chunksCount;
      } else {
        skipped += 1;
      }
      totalChunks += res.chunksCount;
    } catch (err) {
      failures.push({
        key: doc.external_key,
        reason: err instanceof Error ? err.message : "Unknown ingestion error",
      });
    }
  }

  return {
    candidates_total: candidates.length,
    inserted_sources: inserted,
    updated_sources: updated,
    skipped_unchanged: skipped,
    total_chunks: totalChunks,
    total_embeddings: totalEmbeddings,
    failures,
    embedding_model: config.embeddingModel,
    dry_run: false,
  };
}
