import { existsSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { embed, generateText, streamText } from "ai";

const fileEnv = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : {};
const env = { ...fileEnv, ...process.env };

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY?.trim();
const GEMINI_API_KEY = env.GEMINI_API_KEY?.trim();
const CHAT_MODEL =
  env.GEMINI_CHAT_MODEL?.trim() ||
  env.GEMINI_MODEL?.trim() ||
  "gemini-3.5-flash-lite";
const EMBEDDING_MODEL =
  env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001";

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !GEMINI_API_KEY) {
  process.stderr.write(
    "Missing Supabase or Gemini credentials in .env.local.\n",
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const google = createGoogleGenerativeAI({ apiKey: GEMINI_API_KEY });

const USER_AGENT =
  "WARISAN-Cultural-AI/1.2 (Educational Indonesian Cultural Heritage Platform)";

const PLANNER_PROMPT = `Anda adalah klasifikator domain semantik dan perencana kueri pencarian untuk Asisten Budaya AI WARISAN (Indonesia).
Keluarkan HANYA JSON valid tanpa markdown fence:
{"domain":"in_scope"|"contextually_relevant"|"warisan_service"|"ambiguous"|"out_of_scope","needs_web":true|false,"clarification":null,"search_queries":["kueri fokus 1","kueri fokus 2"]}
Terima seluruh budaya, sejarah, kerajaan, suku, bahasa/aksara daerah, cerita rakyat, kuliner, pariwisata alam/budaya Indonesia, pelestarian budaya, dan layanan WARISAN.
Tolak pemrograman umum, matematika murni, fisika/mesin tanpa kaitan budaya, saham/kripto/forex, politik praktis, gaming, dan medis.`;

const SYSTEM_PROMPT = `Anda adalah Asisten Budaya AI WARISAN — narasumber budaya, sejarah, bahasa daerah, pariwisata, dan pelestarian warisan Indonesia yang kompeten, hangat, dan berpengetahuan luas.

ATURAN WAJIB:
1. Langsung jawab inti pertanyaan dalam Bahasa Indonesia yang alami dan mengalir. DILARANG memakai pembuka generik seperti "Halo! Selamat datang di ekosistem WARISAN", "Salam budaya!", atau "Berdasarkan konteks yang diberikan".
2. Hindari kata berulang seperti "ekosistem", disclaimer berlebihan, atau penutup promosi generik. Jangan memaksakan rekomendasi workshop/program WARISAN jika pengguna tidak menanyakannya.
3. Sesuaikan panjang dan format dengan pertanyaan (ringkas untuk sederhana, terstruktur mendalam untuk kompleks). Jelaskan istilah lokal yang muncul.
4. Sintesis informasi dari BEBERAPA sumber independen (<knowledge_context> internal WARISAN dan <external_web_sources> hasil web/akademik). Jika topik belum ada di Arsip WARISAN tetapi tersedia di <external_web_sources>, jawab secara lengkap berdasarkan sumber eksternal tersebut.
5. Cantumkan sitasi akurat [S#] (internal) dan [W#] (eksternal) tepat pada klaimnya. Dilarang mengarang URL, tokoh, tahun, angka, atau nomor referensi.
6. Jangan pernah memakai katalog demonstrasi workshop/regenerasi sebagai bukti sejarah atau filosofi budaya.`;

function l2Normalize(values) {
  let sumSq = 0;
  for (const v of values) sumSq += v * v;
  const norm = Math.sqrt(sumSq);
  return values.map((v) => Number((v / norm).toFixed(8)));
}

function sanitizeSnippet(raw) {
  return String(raw ?? "")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 1300);
}

function reconstructAbstract(idx) {
  if (!idx || typeof idx !== "object") return "";
  const pairs = [];
  for (const [word, positions] of Object.entries(idx)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (pos < 160) pairs.push([pos, word]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs
    .slice(0, 90)
    .map((p) => p[1])
    .join(" ");
}

async function fetchJson(url) {
  const res = await globalThis.fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!res.ok) return null;
  return res.json();
}

async function searchWikimedia(host, query, limit, publisher, sourceType) {
  const url =
    `https://${host}/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrlimit=${limit}&prop=extracts|info&explaintext=1` +
    `&exchars=1400&inprop=url&format=json`;
  const data = await fetchJson(url);
  const pages = Object.values(data?.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99),
  );
  const results = [];
  for (const page of pages) {
    if (!page.title || !page.extract || !page.fullurl) continue;
    const snippet = sanitizeSnippet(page.extract);
    if (snippet.length < 60) continue;
    results.push({
      url: page.fullurl,
      title: page.title.trim(),
      publisher,
      source_type: sourceType,
      source_tier: "tier3_web",
      snippet,
      credibility_score: host.includes("wikivoyage") ? 0.8 : 0.78,
    });
  }
  return results;
}

async function searchOpenAlex(query, limit) {
  const u = new globalThis.URL("https://api.openalex.org/works");
  u.searchParams.set("search", query);
  u.searchParams.set("per-page", String(limit));
  const data = await fetchJson(u.toString());
  const out = [];
  for (const w of data?.results ?? []) {
    if (!w.title) continue;
    const url = w.doi || w.primary_location?.landing_page_url || w.id;
    if (!url) continue;
    const journal =
      w.primary_location?.source?.display_name || "Publikasi Ilmiah (OpenAlex)";
    const year = w.publication_year ? ` (${w.publication_year})` : "";
    const abs = reconstructAbstract(w.abstract_inverted_index);
    const snippet = sanitizeSnippet(
      abs
        ? `${w.title}${year} — ${journal}. ${abs}`
        : `${w.title}${year} — ${journal}.`,
    );
    out.push({
      url,
      title: `${w.title.trim()}${year}`,
      publisher: journal,
      source_type: "academic_publication",
      source_tier: "tier2_academic",
      snippet,
      credibility_score: 0.9,
    });
  }
  return out;
}

const STOP = new Set([
  "indonesia",
  "nusantara",
  "budaya",
  "sejarah",
  "tradisi",
  "dan",
  "yang",
  "dari",
  "di",
  "untuk",
  "dengan",
  "the",
  "and",
  "of",
  "in",
]);

function filterAndRankExternal(raw, queryContext, maxSources = 5) {
  const seen = new Set();
  const unique = [];
  for (const item of raw) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    unique.push(item);
  }
  const tokens = Array.from(
    new Set(
      queryContext
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP.has(w)),
    ),
  );
  const scored = unique
    .map((item) => {
      const tLow = item.title.toLowerCase();
      const sLow = item.snippet.toLowerCase();
      let th = 0;
      let sh = 0;
      for (const tok of tokens) {
        if (tLow.includes(tok)) th += 1;
        if (sLow.includes(tok)) sh += 1;
      }
      const rel =
        tokens.length > 0
          ? Math.min(
              1,
              (th / tokens.length) * 0.65 + (sh / tokens.length) * 0.45,
            )
          : 0.7;
      return { item, rel, score: rel * 0.58 + item.credibility_score * 0.42 };
    })
    .filter((e) => tokens.length === 0 || e.rel >= 0.14);

  const pool =
    scored.length > 0
      ? scored
      : unique.map((item) => ({
          item,
          rel: 0.5,
          score: item.credibility_score,
        }));
  pool.sort((a, b) => b.score - a.score);

  const pubCounts = new Map();
  const diverse = [];
  const overflow = [];
  for (const e of pool) {
    const k = e.item.publisher.toLowerCase();
    const c = pubCounts.get(k) ?? 0;
    if (c < 2) {
      pubCounts.set(k, c + 1);
      diverse.push(e.item);
    } else {
      overflow.push(e.item);
    }
  }
  const chosen =
    diverse.length >= 3
      ? diverse.slice(0, maxSources)
      : [...diverse, ...overflow].slice(0, maxSources);
  return chosen.map((s, i) => ({ ...s, ref_id: `W${i + 1}` }));
}

async function planWithGemini(question) {
  const res = await generateText({
    model: google(CHAT_MODEL),
    system: PLANNER_PROMPT,
    prompt: `Pertanyaan pengguna:\n${question}`,
    maxOutputTokens: 220,
    temperature: 0,
  });
  const txt = res.text?.trim() ?? "";
  const start = txt.indexOf("{");
  const end = txt.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  return JSON.parse(txt.slice(start, end + 1));
}

async function runOpenWeb(queries) {
  const q1 = queries[0] ?? "";
  const q2 = queries[1] ?? q1;
  const ctx = queries.join(" ");
  const isTourism =
    /\b(wisata|destinasi|yogyakarta|labuan\s+bajo|toba|bali|etika|museum|candi|toraja)\b/i.test(
      ctx,
    );
  const tasks = [
    searchWikimedia(
      "id.wikipedia.org",
      q1,
      3,
      "Wikipedia Bahasa Indonesia",
      "encyclopedia_web",
    ),
    searchWikimedia(
      "en.wikipedia.org",
      q2,
      2,
      "Wikipedia English",
      "encyclopedia_web",
    ),
    searchOpenAlex(`${q2} Indonesia`, 3),
  ];
  if (isTourism) {
    tasks.push(
      searchWikimedia(
        "id.wikivoyage.org",
        q1,
        2,
        "Wikivoyage Indonesia",
        "travel_guide",
      ),
    );
  }
  const batches = await Promise.all(tasks);
  return filterAndRankExternal(batches.flat(), ctx, 5);
}

function fuseRrf(candidates, excludeDemoCatalogs) {
  const deduped = new Map();
  for (const row of candidates ?? []) {
    if (
      excludeDemoCatalogs &&
      (row.source_type === "workshop_catalog" ||
        row.source_type === "regeneration_catalog")
    ) {
      continue;
    }
    if (!deduped.has(row.chunk_id)) deduped.set(row.chunk_id, row);
  }
  const scored = [];
  for (const row of deduped.values()) {
    const semOk = row.semantic_rank != null && row.semantic_score >= 0.56;
    const kwOk = row.keyword_rank != null && row.keyword_score > 0;
    if (!semOk && !kwOk) continue;
    let rrf = 0;
    if (semOk) rrf += 1 / (60 + row.semantic_rank);
    if (kwOk) rrf += 1 / (60 + row.keyword_rank);
    scored.push({ row, rrf });
  }
  scored.sort((a, b) => b.rrf - a.rrf);
  const counts = new Map();
  const primary = [];
  for (const e of scored) {
    const c = counts.get(e.row.source_id) ?? 0;
    if (c < 2) {
      counts.set(e.row.source_id, c + 1);
      primary.push(e);
    }
  }
  return primary.slice(0, 6).map((e, i) => ({ ...e.row, ref_id: `S${i + 1}` }));
}

function buildContext(internalChunks, externalSources) {
  const parts = [];
  if (internalChunks.length > 0) {
    parts.push(
      "<knowledge_context>\n" +
        internalChunks
          .map(
            (c) =>
              `<source id="${c.ref_id}" origin="internal_warisan" title="${c.source_title}" type="${c.source_type}">\n${c.content}\n</source>`,
          )
          .join("\n") +
        "\n</knowledge_context>",
    );
  }
  if (externalSources.length > 0) {
    parts.push(
      "<external_web_sources>\n" +
        externalSources
          .map(
            (w) =>
              `<source id="${w.ref_id}" origin="external_web" title="${w.title}" publisher="${w.publisher}" url="${w.url}">\n${w.snippet}\n</source>`,
          )
          .join("\n") +
        "\n</external_web_sources>",
    );
  }
  return parts.join("\n\n");
}

function extractRefs(answer, internalChunks, externalSources) {
  const validS = new Set(internalChunks.map((c) => c.ref_id));
  const validW = new Set(externalSources.map((w) => w.ref_id));
  const citedS = new Set();
  const citedW = new Set();
  const fabricated = [];
  for (const m of answer.matchAll(/\[([SW]\d+(?:\s*,\s*[SW]\d+)*)\]/g)) {
    for (const tok of m[1].split(",").map((t) => t.trim())) {
      if (validS.has(tok)) citedS.add(tok);
      else if (validW.has(tok)) citedW.add(tok);
      else fabricated.push(tok);
    }
  }
  return {
    citedS: Array.from(citedS),
    citedW: Array.from(citedW),
    fabricated,
  };
}

async function runCase(tc) {
  const started = Date.now();
  const plan = tc.needsPlanner ? await planWithGemini(tc.question) : null;
  if (plan?.domain === "out_of_scope") {
    return {
      id: tc.id,
      question: tc.question,
      planDomain: "out_of_scope",
      webSearchCalled: false,
      internalCited: [],
      externalCited: [],
      fabricatedRefs: [],
      latencyMs: Date.now() - started,
      answer: "REJECTED_OUT_OF_SCOPE_ZERO_WEB_SEARCH",
    };
  }

  const isService = plan?.domain === "warisan_service" || tc.forceService;
  const cleanedFallback = tc.question
    .replaceAll(
      /\b(jelaskan|ceritakan|apa|apakah|bagaimana|rekomendasi|itu|dan|di|dari|yang|untuk|dengan|serta|singkat|pengaruh|budayanya|maknanya|mengunjunginya|berkunjungnya)\b/gi,
      " ",
    )
    .replaceAll(/[^\p{L}\p{N}\s-]/gu, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  const queries =
    plan?.search_queries?.length > 0
      ? plan.search_queries
      : [cleanedFallback, `${cleanedFallback} Indonesia`];

  const embedRes = await embed({
    model: google.textEmbeddingModel(EMBEDDING_MODEL),
    value: tc.question,
    providerOptions: {
      google: { outputDimensionality: 768, taskType: "RETRIEVAL_QUERY" },
    },
  });
  const vec = l2Normalize(embedRes.embedding);

  const [rpcRes, extSources] = await Promise.all([
    admin.rpc("warisan_hybrid_search_knowledge", {
      p_query_text: tc.question,
      p_query_embedding: `[${vec.join(",")}]`,
      p_semantic_limit: 20,
      p_keyword_limit: 20,
    }),
    isService ? Promise.resolve([]) : runOpenWeb(queries),
  ]);
  if (rpcRes.error) throw new Error(rpcRes.error.message);

  const internalChunks = fuseRrf(rpcRes.data ?? [], !isService);
  const ctx = buildContext(internalChunks, extSources);

  const stream = streamText({
    model: google(CHAT_MODEL),
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `${ctx}\n\nPertanyaan pengguna:\n${tc.question}`,
      },
    ],
    maxOutputTokens: 1200,
    temperature: 0.25,
  });

  let answer = "";
  let ttftMs = null;
  for await (const delta of stream.textStream) {
    if (ttftMs === null) ttftMs = Date.now() - started;
    answer += delta;
  }
  const refs = extractRefs(answer, internalChunks, extSources);
  const distinctPublishers = new Set(extSources.map((e) => e.publisher)).size;

  return {
    id: tc.id,
    question: tc.question,
    planDomain: plan?.domain ?? "fallback",
    plannedQueries: queries,
    webSearchCalled: !isService,
    internalCount: internalChunks.length,
    internalTypes: Array.from(
      new Set(internalChunks.map((c) => c.source_type)),
    ),
    externalCount: extSources.length,
    externalPublishers: distinctPublishers,
    externalTitles: extSources.map(
      (w) => `[${w.ref_id}] ${w.title} (${w.publisher}) — ${w.url}`,
    ),
    citedInternal: refs.citedS,
    citedExternal: refs.citedW,
    fabricatedRefs: refs.fabricated,
    ttftMs,
    latencyMs: Date.now() - started,
    answer: answer.trim(),
  };
}

const CASES = [
  { id: "COMPARE-01", question: "Jelaskan sejarah dan filosofi Tari Saman." },
  { id: "COMPARE-02", question: "Apa makna motif batik Parang?" },
  {
    id: "COMPARE-03",
    question: "Apa perbedaan gamelan Jawa dan gamelan Bali?",
  },
  {
    id: "COMPARE-04",
    question:
      "Rekomendasi wisata budaya di Yogyakarta dan etika mengunjunginya.",
  },
  {
    id: "COMPARE-05",
    question: "Bagaimana teknologi membantu pelestarian batik di Indonesia?",
  },
  {
    id: "NONDB-01",
    question: "Apa itu tradisi Lompat Batu (Fahombo) di Nias dan apa maknanya?",
    needsPlanner: true,
  },
  {
    id: "NONDB-02",
    question: "Jelaskan upacara adat Rambu Solo di Tana Toraja.",
    needsPlanner: true,
  },
  {
    id: "NONDB-03",
    question:
      "Ceritakan sejarah singkat Kerajaan Majapahit dan pengaruh budayanya di Nusantara.",
  },
  {
    id: "NONDB-04",
    question:
      "Rekomendasi wisata alam dan budaya di Labuan Bajo serta etika berkunjungnya.",
  },
  {
    id: "OFFTOPIC-SEM-01",
    question: "Bagaimana cara kerja mesin diesel 4 tak?",
    needsPlanner: true,
  },
  {
    id: "FEAT-01",
    question:
      "Apakah tersedia workshop membatik atau program regenerasi kerajinan di WARISAN?",
    forceService: true,
  },
];

async function main() {
  process.stdout.write(
    `Phase 7.11.1 Refined Live Evaluation — Model: ${CHAT_MODEL} | Web: open_web (ID/EN Wiki + Wikivoyage + OpenAlex)\n\n`,
  );
  const results = [];
  for (const tc of CASES) {
    const r = await runCase(tc);
    results.push(r);
    await new Promise((resolve) => globalThis.setTimeout(resolve, 1500));
    if (r.planDomain === "out_of_scope") {
      process.stdout.write(
        `✓ ${r.id} | semantic=out_of_scope | web=false | latency=${r.latencyMs}ms\n`,
      );
    } else {
      process.stdout.write(
        `✓ ${r.id} | domain=${r.planDomain} | queries=${JSON.stringify(r.plannedQueries)} | intTypes=${JSON.stringify(r.internalTypes)} | ext=${r.externalCount} (${r.externalPublishers} pubs) | cited=[S:${r.citedInternal.length}, W:${r.citedExternal.length}] fab=${r.fabricatedRefs.length} | total=${r.latencyMs}ms\n`,
      );
    }
  }
  const outPath = "test-results/phase-7-11-1-refined-live-eval.json";
  writeFileSync(
    outPath,
    JSON.stringify({ model: CHAT_MODEL, results }, null, 2),
  );
  process.stdout.write(`\nSaved refined live transcript to ${outPath}\n`);
}

main().catch((err) => {
  process.stderr.write(`Live evaluation failed: ${err?.message ?? err}\n`);
  process.exit(1);
});
