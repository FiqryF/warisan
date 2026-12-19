import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { records as culturePreviewRecords } from "../../supabase/seed/culture-preview.mjs";
import { previewId } from "../../supabase/seed/validate-culture-preview.mjs";

const EMBED_DIMS = 768;
const UNIT_VAL = Number((1 / Math.sqrt(EMBED_DIMS)).toFixed(8));
const UNIT_VECTOR = Array.from({ length: EMBED_DIMS }, () => UNIT_VAL);

const aiLogs = new Map();

function json(body, status = 200) {
  return globalThis.Response.json(body, { status });
}

function readJsonBody(init) {
  const body = init?.body;
  if (body == null) return {};
  return JSON.parse(
    typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
  );
}

function parseEq(val) {
  return val?.startsWith("eq.") ? val.slice(3) : null;
}

function isSingle(input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  return (headers.get("accept") ?? "").includes("vnd.pgrst.object+json");
}

function formatRows(rows, single) {
  if (!single) return json(rows);
  if (rows.length === 0) return json(null, 200);
  return json(rows[0]);
}

function buildKnowledgeCandidates(queryText) {
  const lower = String(queryText ?? "").toLowerCase();
  const candidates = [];

  const angklung = culturePreviewRecords.find((r) => r.slug === "angklung");
  const saman = culturePreviewRecords.find((r) => r.slug === "tari-saman");
  const batik = culturePreviewRecords.find((r) => r.slug === "batik");
  const gamelan = culturePreviewRecords.find((r) => r.slug === "gamelan");

  const addCultureChunk = (rec, semRank, kwRank) => {
    if (!rec) return;
    const id = previewId("culture", rec.slug);
    candidates.push({
      chunk_id: previewId("chunk", rec.slug),
      source_id: previewId("source", rec.slug),
      source_title: `Arsip Budaya WARISAN — ${rec.name}`,
      publisher: rec.sources?.[0]?.publisher ?? "Arsip Budaya WARISAN",
      source_url: rec.sources?.[0]?.source_url ?? null,
      source_type: "cultural_archive",
      culture_id: id,
      chunk_index: 0,
      content: `${rec.name} berasal dari ${rec.region}. ${rec.description}`,
      token_count: 64,
      metadata: {
        external_key: `culture:${rec.slug}`,
        internal_route: `/arsip-budaya/${rec.slug}`,
      },
      semantic_rank: semRank,
      semantic_score: 0.91 - semRank * 0.02,
      keyword_rank: kwRank,
      keyword_score: 0.75 - kwRank * 0.05,
    });
  };

  if (lower.includes("saman")) addCultureChunk(saman, 1, 1);
  if (lower.includes("angklung") || lower.includes("jawa barat")) {
    addCultureChunk(angklung, 1, 1);
  }
  if (lower.includes("gamelan")) addCultureChunk(gamelan, 2, 2);
  if (lower.includes("batik") || lower.includes("kerajinan")) {
    addCultureChunk(batik, 1, 1);
  }
  if (lower.includes("sunda") || lower.includes("hatur nuhun")) {
    candidates.push({
      chunk_id: "00000000-0000-4000-8000-00000000c711",
      source_id: "00000000-0000-4000-8000-00000000s711",
      source_title: "Materi Pembelajaran Bahasa Daerah — Bahasa Sunda Dasar",
      publisher: "Balai Bahasa Provinsi Jawa Barat",
      source_url: "https://balaibahasajabar.kemdikbud.go.id/",
      source_type: "language_learning",
      culture_id: previewId("culture", "angklung"),
      chunk_index: 0,
      content:
        "Kursus Bahasa Sunda Dasar mencakup sapaan seperti Sampurasun, Rampes, Wilujeng enjing, dan Hatur nuhun yang berarti terima kasih.",
      token_count: 42,
      metadata: {
        external_key: "course:sunda",
        internal_route: "/belajar-bahasa/sunda",
      },
      semantic_rank: 1,
      semantic_score: 0.92,
      keyword_rank: 1,
      keyword_score: 0.8,
    });
  }

  return candidates;
}

function countUserQuota(actor) {
  const now = Date.now();
  const oneMinAgo = now - 60_000;
  const thirtySecAgo = now - 30_000;
  const dayStart = Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate(),
  );
  let minuteUsed = 0;
  let dayUsed = 0;
  let inFlight = 0;

  for (const log of aiLogs.values()) {
    if (log.user_id !== actor) continue;
    if (log.status !== "rate_limited") {
      if (log.created_ms >= oneMinAgo) minuteUsed += 1;
      if (log.created_ms >= dayStart) dayUsed += 1;
    }
    if (log.status === "processing" && log.created_ms >= thirtySecAgo) {
      inFlight += 1;
    }
  }
  return {
    minute_used: minuteUsed,
    minute_limit: 5,
    day_used: dayUsed,
    day_limit: 30,
    in_flight: inFlight,
    concurrent_limit: 1,
    reset_day_at: new Date(dayStart + 86_400_000).toISOString(),
  };
}

function buildGeminiSseStream(chunks, delayMs = 25) {
  const encoder = new globalThis.TextEncoder();
  return new globalThis.ReadableStream({
    async start(controller) {
      for (const text of chunks) {
        const frame = {
          candidates: [
            {
              content: {
                role: "model",
                parts: [{ text }],
              },
              finishReason: null,
            },
          ],
          usageMetadata: {
            promptTokenCount: 140,
            candidatesTokenCount: 48,
            totalTokenCount: 188,
          },
        };
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(frame)}\n\n`),
        );
        if (delayMs > 0) {
          await new Promise((resolve) =>
            globalThis.setTimeout(resolve, delayMs),
          );
        }
      }
      const endFrame = {
        candidates: [
          {
            content: { role: "model", parts: [{ text: "" }] },
            finishReason: "STOP",
          },
        ],
        usageMetadata: {
          promptTokenCount: 140,
          candidatesTokenCount: 48,
          totalTokenCount: 188,
        },
      };
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(endFrame)}\n\n`),
      );
      controller.close();
    },
  });
}

function extractUserPromptText(body) {
  const contents = Array.isArray(body.contents) ? body.contents : [];
  const last = contents.at(-1);
  const parts = Array.isArray(last?.parts) ? last.parts : [];
  const full = parts.map((p) => p.text ?? "").join("\n");
  const marker = "Pertanyaan pengguna:";
  const idx = full.lastIndexOf(marker);
  return idx >= 0 ? full.slice(idx + marker.length).trim() : full;
}

export function openWebFixture(url) {
  if (url.hostname === "id.wikipedia.org" && url.pathname === "/w/api.php") {
    return json({
      query: {
        pages: {
          101: {
            pageid: 101,
            index: 1,
            title: "Tari Saman",
            fullurl: "https://id.wikipedia.org/wiki/Tari_Saman",
            extract:
              "Tari Saman adalah tarian tradisional masyarakat suku Gayo di Aceh yang ditetapkan UNESCO sebagai Warisan Budaya Takbenda dan memadukan syair, tepukan tangan, serta kekompakan gerak.",
          },
          102: {
            pageid: 102,
            index: 2,
            title: "Batik Parang",
            fullurl: "https://id.wikipedia.org/wiki/Batik_Parang",
            extract:
              "Batik Parang adalah salah satu motif batik tertua di Jawa yang melambangkan kesinambungan dan keteguhan semangat perjuangan.",
          },
        },
      },
    });
  }
  if (url.hostname === "id.wikivoyage.org" && url.pathname === "/w/api.php") {
    return json({
      query: {
        pages: {
          201: {
            pageid: 201,
            index: 1,
            title: "Yogyakarta",
            fullurl: "https://id.wikivoyage.org/wiki/Yogyakarta",
            extract:
              "Yogyakarta merupakan pusat wisata budaya Jawa dengan Keraton, Taman Sari, serta tata krama kunjungan yang santun terhadap masyarakat setempat.",
          },
        },
      },
    });
  }
  if (url.hostname === "en.wikipedia.org" && url.pathname === "/w/api.php") {
    return json({
      query: {
        pages: {
          301: {
            pageid: 301,
            index: 1,
            title: "Saman (dance)",
            fullurl: "https://en.wikipedia.org/wiki/Saman_(dance)",
            extract:
              "Saman is one of the most popular dances in Indonesia, originating from the Gayo ethnic group of Gayo Lues, Aceh, and inscribed on the UNESCO Intangible Cultural Heritage list.",
          },
        },
      },
    });
  }
  if (url.hostname === "api.openalex.org" && url.pathname === "/works") {
    return json({
      results: [
        {
          id: "https://openalex.org/W439000001",
          title: "Filosofi dan Nilai Pendidikan Tari Saman Gayo",
          doi: "https://doi.org/10.12345/warisan.saman.2025",
          publication_year: 2025,
          primary_location: {
            source: { display_name: "Jurnal Kajian Budaya Nusantara" },
          },
          abstract_inverted_index: {
            Tari: [0],
            Saman: [1],
            mengajarkan: [2],
            kekompakan: [3],
            dan: [4],
            nilai: [5],
            religius: [6],
            masyarakat: [7],
            "Gayo.": [8],
          },
        },
      ],
    });
  }
  if (url.hostname === "en.wikipedia.org" && url.pathname === "/w/api.php") {
    return json({ query: { search: [] } });
  }
  return null;
}

export function geminiFixture(url, init) {
  if (url.hostname !== "generativelanguage.googleapis.com") return null;

  if (url.pathname.includes(":embedContent")) {
    return json({ embedding: { values: UNIT_VECTOR } });
  }
  if (url.pathname.includes(":batchEmbedContents")) {
    const body = readJsonBody(init);
    const count = Array.isArray(body.requests) ? body.requests.length : 1;
    return json({
      embeddings: Array.from({ length: count }, () => ({
        values: UNIT_VECTOR,
      })),
    });
  }
  if (url.pathname.includes(":generateContent")) {
    return json({
      candidates: [
        {
          content: {
            role: "model",
            parts: [
              {
                text: JSON.stringify({
                  domain: "in_scope",
                  needs_web: true,
                  clarification: null,
                  search_queries: [
                    "Tari Saman Gayo Aceh",
                    "Saman dance UNESCO",
                  ],
                }),
              },
            ],
          },
          finishReason: "STOP",
        },
      ],
    });
  }
  if (url.pathname.includes(":streamGenerateContent")) {
    const body = readJsonBody(init);
    const promptText = extractUserPromptText(body);
    if (promptText.includes("SIMULATE_PROVIDER_ERROR")) {
      return json(
        { error: { code: 503, message: "Simulated provider outage" } },
        503,
      );
    }
    if (promptText.includes("SIMULATE_SLOW_STREAM")) {
      const slowParts = Array.from(
        { length: 24 },
        (_, i) =>
          `Penjelasan bagian ${i + 1} mengenai Angklung dari Jawa Barat [S1]. `,
      );
      return new globalThis.Response(buildGeminiSseStream(slowParts, 120), {
        status: 200,
        headers: { "Content-Type": "text/event-stream; charset=utf-8" },
      });
    }
    const lower = promptText.toLowerCase();
    let answerParts = [
      "Berdasarkan arsip terverifikasi WARISAN, Angklung adalah alat musik tradisional berbahan bambu dari Jawa Barat yang dimainkan secara harmonis dengan digoyangkan [S1].",
    ];
    if (lower.includes("saman")) {
      answerParts = [
        "### Sejarah dan Filosofi Tari Saman\n\n",
        "Tari Saman berasal dari masyarakat suku Gayo di Aceh dan diakui UNESCO sebagai Warisan Budaya Takbenda [S1, W1].\n\n",
        "- **Nilai Kebersamaan**: Kekompakan gerak tangan dan syair mencerminkan gotong royong dan pendidikan budaya [S1, W2].\n",
        "- **Pelestarian**: Diwariskan lintas generasi melalui komunitas tari tradisional Aceh [W1].",
      ];
    } else if (lower.includes("sunda")) {
      answerParts = [
        "Anda dapat mulai belajar Bahasa Sunda melalui modul Bahasa Sunda Dasar di WARISAN [S1]. ",
        "Contoh sapaan dasar meliputi Sampurasun dan Hatur nuhun (terima kasih) [S1].",
      ];
    }
    return new globalThis.Response(buildGeminiSseStream(answerParts, 20), {
      status: 200,
      headers: { "Content-Type": "text/event-stream; charset=utf-8" },
    });
  }
  return null;
}

function handleStartAiRpc(body) {
  const quota = countUserQuota(body.p_actor);
  if (
    quota.minute_used >= quota.minute_limit ||
    quota.day_used >= quota.day_limit ||
    quota.in_flight >= quota.concurrent_limit
  ) {
    return json({ message: "AI quota or concurrency limit exceeded" }, 400);
  }
  const id = randomUUID();
  aiLogs.set(body.p_request_id, {
    id,
    user_id: body.p_actor,
    request_id: body.p_request_id,
    provider: body.p_provider,
    model_name: body.p_model,
    status: "processing",
    feedback_rating: null,
    feedback_reason: null,
    created_at: new Date().toISOString(),
    created_ms: Date.now(),
  });
  return json(id);
}

function handleAiRequestLogsRest(url, method, init, single) {
  const reqEq = parseEq(url.searchParams.get("request_id"));
  const userEq = parseEq(url.searchParams.get("user_id"));

  if (method === "PATCH") {
    const patch = readJsonBody(init);
    const row = reqEq ? aiLogs.get(reqEq) : null;
    if (!row || (userEq && row.user_id !== userEq)) {
      return json([], 200);
    }
    Object.assign(row, patch);
    return formatRows([row], single);
  }

  let rows = Array.from(aiLogs.values());
  if (reqEq) rows = rows.filter((r) => r.request_id === reqEq);
  if (userEq) rows = rows.filter((r) => r.user_id === userEq);
  return formatRows(rows, single);
}

export function aiFixture(url, input, init) {
  const { pathname } = url;
  const method = (init?.method ?? "GET").toUpperCase();
  const single = isSingle(input, init);

  if (pathname === "/rest/v1/rpc/__fixture_reset_ai_quota") {
    aiLogs.clear();
    return json({ ok: true });
  }
  if (pathname === "/rest/v1/rpc/warisan_start_ai_request") {
    return handleStartAiRpc(readJsonBody(init));
  }
  if (pathname === "/rest/v1/rpc/warisan_read_ai_quota") {
    const body = readJsonBody(init);
    return json([countUserQuota(body.p_actor)]);
  }
  if (pathname === "/rest/v1/rpc/warisan_hybrid_search_knowledge") {
    const body = readJsonBody(init);
    return json(buildKnowledgeCandidates(body.p_query_text));
  }
  if (pathname === "/rest/v1/knowledge_sources") {
    return new globalThis.Response(JSON.stringify([]), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Range": "0-0/40",
      },
    });
  }
  if (pathname === "/rest/v1/knowledge_chunks") {
    return new globalThis.Response(JSON.stringify([]), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Range": "0-0/96",
      },
    });
  }
  if (pathname === "/rest/v1/ai_request_logs") {
    return handleAiRequestLogsRest(url, method, init, single);
  }
  return null;
}
