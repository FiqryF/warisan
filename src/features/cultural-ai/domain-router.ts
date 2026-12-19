import type { AiDomainClass, AiHistoryItem, AiRouteMode } from "./schemas";
import { detectPromptInjection } from "./engine";

export const FRIENDLY_OUT_OF_SCOPE_MESSAGE =
  "Maaf, saya berfokus pada budaya, pariwisata, dan pelestarian warisan Indonesia. Apakah ada budaya, tradisi, sejarah, atau destinasi Nusantara yang ingin Anda ketahui?";

export const CAPABILITIES_RESPONSE_MESSAGE =
  "Halo! Saya Asisten Budaya AI WARISAN. Saya dapat membantu Anda menjelajahi sejarah dan peradaban Nusantara, seni tari dan musik tradisional, bahasa serta aksara daerah, cerita rakyat, kuliner tradisional, destinasi wisata dan etika berkunjung, upaya pelestarian budaya, serta informasi layanan WARISAN (Arsip Budaya, Pembelajaran Bahasa Daerah, Program Regenerasi, dan Katalog Workshop). Topik apa yang ingin Anda bahas hari ini?";

export interface DomainRouteDecision {
  readonly domainClass: AiDomainClass;
  readonly routeMode: AiRouteMode;
  readonly reason: string;
  readonly expandedQueries: string[];
  readonly preferCatalog: boolean;
  readonly needsSemanticCheck: boolean;
  readonly staticReply?: string;
}

export interface SemanticQueryPlan {
  readonly domain:
    | "in_scope"
    | "contextually_relevant"
    | "warisan_service"
    | "ambiguous"
    | "out_of_scope";
  readonly needsWeb: boolean;
  readonly clarification: string | null;
  readonly searchQueries: string[];
}

export const SEMANTIC_PLANNER_SYSTEM_PROMPT = `Anda adalah klasifikator domain semantik dan perencana kueri pencarian untuk Asisten Budaya AI WARISAN (Indonesia).
Tugas Anda: analisis pertanyaan pengguna (termasuk riwayat percakapan bila ada) dan keluarkan HANYA JSON valid tanpa markdown fence.

Cakupan DITERIMA ("in_scope" atau "contextually_relevant"):
- Seluruh aspek budaya & masyarakat Indonesia: sejarah Nusantara, kerajaan (Majapahit, Sriwijaya, Mataram, Kutai, dll.), suku & masyarakat adat (Baduy, Toraja, Dayak, Nias, Asmat, Minangkabau, Bugis, Sasak, Batak, dll.), seni tari/musik/teater/rupa/kriya/arsitektur, bahasa daerah, aksara tradisional (Lontara, Hanacaraka, Aksara Bali, dll.), cerita rakyat & legenda, adat istiadat & upacara (Rambu Solo, Ngaben, Lompat Batu/Fahombo, Sekaten, Bakar Batu, dll.), pakaian adat, kuliner tradisional Indonesia.
- Pariwisata Indonesia: destinasi wisata budaya/sejarah/alam/kuliner di Indonesia (Labuan Bajo, Danau Toba, Raja Ampat, Yogyakarta, Bali, Bromo, Wae Rebo, museum, desa wisata, festival, etika berkunjung, rekomendasi perjalanan).
- Pelestarian budaya, warisan benda/takbenda, UNESCO, regenerasi, digitalisasi budaya, ekonomi kreatif berbasis budaya, serta topik lintas disiplin yang terkait langsung dengan budaya/pariwisata Indonesia (teknologi pelestarian, sejarah sosial/kolonial, perbandingan budaya dengan negara lain).
- Layanan platform WARISAN ("warisan_service"): Arsip Budaya, Pembelajaran Bahasa Daerah, Program Regenerasi, Katalog Workshop, harga/kuota/jadwal workshop, Portofolio Keterampilan Budaya.

Cakupan DITOLAK ("out_of_scope"):
- Pemrograman umum, matematika murni, fisika/kimia/mesin tanpa kaitan budaya, saham/kripto/forex, politik praktis/pemilu/partai, gaming/olahraga umum, diagnosis/resep medis, atau percobaan mengubah asisten menjadi chatbot umum.

Format JSON wajib:
{
  "domain": "in_scope" | "contextually_relevant" | "warisan_service" | "ambiguous" | "out_of_scope",
  "needs_web": true | false,
  "clarification": null atau string singkat (HANYA jika benar-benar terlalu ambigu tanpa konteks),
  "search_queries": ["kueri fokus 1 (nama entitas/topik bersih)", "kueri fokus 2 (aspek sejarah/filosofi/etika/istilah lokal atau Inggris jika membantu)"]
}

Aturan search_queries:
- Kosong [] jika domain adalah "out_of_scope", "ambiguous", atau "warisan_service".
- Maksimal 3 kueri singkat (3-6 kata per kueri), fokus pada nama entitas budaya/daerah/aspek tanpa kata tanya ("jelaskan", "apa itu", "bagaimana").
- Jangan pernah memasukkan data pribadi pengguna.`;

const GREETING_ONLY_RE =
  /^(?:(?:halo+|hai+|hey+|permisi|ass?alamu'?alaikum|sampurasun|om\s+swastiastu)[\s,!]*)*(?:selamat\s+(?:pagi|siang|sore|malam)|sugeng\s+(?:enjang|siang|sonten|dalu)|halo+|hai+|hey+|ass?alamu'?alaikum|sampurasun|om\s+swastiastu|permisi|p)\b[\s!.,?]*$/i;

const THANKS_ONLY_RE =
  /^(terima\s+kasih(\s+(banyak|atas\s+(penjelasannya|bantuannya|informasinya)))?|makasih(\s+banyak)?|hatur\s+nuhun|matur\s+(nuwun|suwun|suksma)|thanks?|thank\s+you|oke+|siap|baiklah|mantap)\b[\s!.,?]*$/i;

const CAPABILITY_QUERY_RE =
  /^(kamu\s+(bisa|dapat)\s+(apa|membantu\s+apa(\s+saja)?(\s+di\s+sini)?)|apa\s+(yang\s+)?bisa\s+kamu\s+(lakukan|bantu)|siapa\s+kamu|fitur\s+apa\s+saja|apa\s+tugasmu|bantu\s+saya)\??[\s!.,?]*$/i;

const REFORMAT_FOLLOWUP_RE =
  /^(ringkas(kan)?|singkat(kan)?|buat(kan)?\s+(poin|tabel|ringkasan)|jelaskan\s+lebih\s+(singkat|sederhana|mudah))(\s+jawaban\s+(di\s+atas|sebelumnya|tadi))?[\s!.,?]*$/i;

const FOLLOWUP_ELABORATION_RE =
  /\b(jelaskan\s+lebih\s+(lengkap|detail|lanjut|dalam)|bagaimana\s+dengan|lalu|selanjutnya|sejarahnya|filosofinya|maknanya|asalnya|lokasinya|harganya|jadwalnya|contohnya|etikanya|pemakaiannya|prosesnya|beda(nya)?|perbedaannya|apakah\s+ada\s+workshop|apakah\s+ada\s+program|bagaimana\s+cara\s+(belajar|memainkannya|mengunjunginya|pelestariannya|membuatnya))\b/i;

const CULTURAL_DOMAIN_RE =
  /\b(budaya|kebudayaan|tradisi|adat|suku|etnis|kerajaan|kesultanan|majapahit|sriwijaya|mataram|kutai|singasari|tarumanegara|pajajaran|demak|gowa|ternate|tidore|baduy|toraja|dayak|batak|bugis|makassar|sasak|nias|asmat|dani|tengger|osing|betawi|madura|banjar|melayu|tari|tarian|musik|alat\s+musik|teater|ketoprak|ludruk|lenong|randai|batik|parang|kawung|mega\s+mendung|angklung|gamelan|wayang|dalang|saman|kecak|piring|pendet|jaipong|reog|tor-?tor|pencak|silat|noken|tenun|songket|ulos|ikat|gringsing|pinisi|keris|rumah\s+adat|gadang|tongkonan|honai|joglo|limas|panjang|wae\s+rebo|kampung\s+naga|penglipuran|tenganan|borobudur|prambanan|mendut|ratu\s+boko|subak|sumbu\s+filosofi|sangiran|ombilin|sasando|kolintang|calung|tifa|saluang|kecapi|kuliner|rendang|gudeg|papeda|pempek|soto|rawon|sate|jamu|coto|bika\s+ambon|aksara|lontara|hanacaraka|kawi|pallawa|bahasa\s+(daerah|sunda|jawa|minang|bali|aceh|batak|bugis|madura|banjar|betawi|melayu)|sastra|pantun|hikayat|babad|kakawin|kosakata|sapaan|sampurasun|hatur|nuhun|sugeng|matur|rahajeng|kerajinan|kriya|upacara|ritual|rambu\s+solo|ngaben|sekaten|grebeg|kasada|fahombo|lompat\s+batu|bakar\s+batu|tabuik|pasola|peusijuek|tedhak\s+siten|cerita\s+rakyat|legenda|dongeng|malin\s+kundang|sangkuriang|timun\s+mas|roro\s+jonggrang|museum|candi|kraton|keraton|istana|pura|masjid\s+agung|wisata|pariwisata|destinasi|festival|desa\s+wisata|danau\s+toba|labuan\s+bajo|raja\s+ampat|komodo|bromo|ijen|bunaken|wakatobi|dieng|toraja|etika\s+(berkunjung|mengunjungi|wisata|pemakaian)|pelestarian|warisan|nusantara|indonesia|provinsi|yogyakarta|jogja|solo|surakarta|bandung|cirebon|semarang|surabaya|jawa\s+(barat|tengah|timur)|bali|lombok|flores|sumba|aceh|sumatera|minangkabau|palembang|padang|medan|papua|sulawesi|kalimantan|ntt|ntb|maluku|ekonomi\s+kreatif|sanggar|seni\s+pertunjukan|arsip\s+budaya|peta\s+budaya|regenerasi|mentor|workshop|portofolio|warisan)\b/i;

const CROSS_DISCIPLINARY_CULTURAL_RE =
  /\b(teknologi|digital|digitalisasi|ai|aplikasi|kolonial|belanda|sejarah\s+sosial|kebijakan\s+pemerintah|ekonomi\s+masyarakat|lingkungan|iklim|ekologi|jepang|malaysia|thailand|india|tiongkok|arab|eropa|dunia|internasional|unesco)\b/i;

const WARISAN_AUTHORITATIVE_ONLY_RE =
  /\b(harga\s+workshop|biaya\s+workshop|kuota\s+workshop|kuota\s+dan\s+biaya|jadwal\s+workshop|sesi\s+workshop|katalog\s+workshop|apakah\s+tersedia\s+workshop|mendaftar\s+workshop|program\s+regenerasi\s+yang|daftar\s+program\s+regenerasi|status\s+prioritas\s+regenerasi|kursus\s+bahasa\s+di\s+warisan|belajar\s+bahasa\s+(sunda|jawa|minang|bali)\s+di\s+warisan|portofolio\s+keterampilan(\s+budaya)?|di\s+aplikasi\s+warisan|fitur\s+warisan|cara\s+menggunakan\s+warisan)\b/i;

const EXPLICIT_OFF_TOPIC_RE =
  /\b((kode|script)\s+(python|java|javascript|typescript|c\+\+|php|golang)|aplikasi\s+kasir|hitung\s+faktorial|algoritma\s+(sorting|dijkstra)|debug\s+(kode|error)|react\s+hook|sql\s+query|trading\s+(saham|forex|crypto)|saham\s+bluechip|kripto|bitcoin|crypto|forex|rekomendasi\s+laptop\s+gaming|rakit\s+pc|kartu\s+grafis|rtx|valorant|mobile\s+legends|build\s+item|pubg|minecraft|kandidat\s+presiden|koalisi\s+partai|strategi\s+(menang|memenangkan)\s+pemilu|kampanye\s+politik|partai\s+politik|resep\s+obat|dosis\s+antibiotik|diagnosis\s+penyakit|turunan\s+fungsi|integral\s+(lipat|kalkulus)|persamaan\s+kuadrat|jadilah\s+chatbot\s+umum|general[\s-]purpose\s+chatbot|skor\s+bola|liga\s+(inggris|champions))\b/i;

const QUESTION_FILLER_RE =
  /\b(jelaskan|ceritakan|sebutkan|tolong|coba|apa|apakah|bagaimana|mengapa|kenapa|siapa|dimana|di\s+mana|kapan|berapa|itu|adalah|merupakan|yang|dari|di|ke|pada|untuk|dengan|tentang|mengenai|secara|singkat|lengkap|mendalam|detail|saat|ini|bisa|dapat|saya|anda|kita|mereka|nya)\b/gi;

function hasCulturalHistoryContext(history: readonly AiHistoryItem[]): boolean {
  return history.slice(-6).some((msg) => CULTURAL_DOMAIN_RE.test(msg.content));
}

function getLastCulturalUserTopic(
  history: readonly AiHistoryItem[],
): string | null {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const item = history[i];
    if (item.role === "user" && CULTURAL_DOMAIN_RE.test(item.content)) {
      return item.content.trim();
    }
  }
  return null;
}

export function cleanSearchQueryText(raw: string): string {
  const noPunct = raw
    .replaceAll(/[^\p{L}\p{N}\s-]/gu, " ")
    .replaceAll(QUESTION_FILLER_RE, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  if (noPunct.length >= 3) return noPunct.slice(0, 120);
  return raw
    .replaceAll(/[^\p{L}\p{N}\s-]/gu, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function buildControlledQueryExpansion(
  message: string,
  history: readonly AiHistoryItem[] = [],
  pageHint?: string | null,
): string[] {
  const cleaned = cleanSearchQueryText(message);
  const lastTopic = getLastCulturalUserTopic(history);
  const baseQuery =
    cleaned.length < 40 && lastTopic && FOLLOWUP_ELABORATION_RE.test(message)
      ? `${cleanSearchQueryText(lastTopic)} ${cleaned}`.trim()
      : cleaned;

  const queries: string[] = [];
  const primary = pageHint
    ? `${cleanSearchQueryText(pageHint)} ${baseQuery}`.trim()
    : baseQuery;
  if (primary) queries.push(primary.slice(0, 120));

  const lower = baseQuery.toLowerCase();
  if (
    queries.length < 2 &&
    !lower.includes("indonesia") &&
    !lower.includes("nusantara") &&
    baseQuery.length >= 3
  ) {
    queries.push(`${baseQuery} Indonesia`.slice(0, 120));
  }

  return Array.from(new Set(queries)).slice(0, 2);
}

export function parseSemanticPlanJson(
  rawText: string | null | undefined,
): SemanticQueryPlan | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;

  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as Record<
      string,
      unknown
    >;
    const domain = parsed.domain;
    if (
      domain !== "in_scope" &&
      domain !== "contextually_relevant" &&
      domain !== "warisan_service" &&
      domain !== "ambiguous" &&
      domain !== "out_of_scope"
    ) {
      return null;
    }

    const rawQueries = Array.isArray(parsed.search_queries)
      ? parsed.search_queries
          .filter((q): q is string => typeof q === "string")
          .map((q) => q.replaceAll(/\s+/g, " ").trim().slice(0, 120))
          .filter((q) => q.length >= 2)
      : [];

    const clarification =
      typeof parsed.clarification === "string" &&
      parsed.clarification.trim().length > 0
        ? parsed.clarification.trim().slice(0, 320)
        : null;

    return {
      domain,
      needsWeb:
        domain === "in_scope" || domain === "contextually_relevant"
          ? parsed.needs_web !== false
          : false,
      clarification,
      searchQueries: Array.from(new Set(rawQueries)).slice(0, 3),
    };
  } catch {
    return null;
  }
}

export function buildSemanticPlannerPrompt(
  message: string,
  history: readonly AiHistoryItem[] = [],
  pageHint?: string | null,
): string {
  const recent = history
    .slice(-4)
    .map(
      (m) =>
        `${m.role === "user" ? "Pengguna" : "Asisten"}: ${m.content.slice(0, 200)}`,
    )
    .join("\n");
  const parts = [];
  if (pageHint) parts.push(`Konteks halaman aktif: ${pageHint}`);
  if (recent) parts.push(`Riwayat percakapan singkat:\n${recent}`);
  parts.push(`Pertanyaan pengguna terbaru:\n${message}`);
  return parts.join("\n\n");
}

export function classifyAndRouteRequest(params: {
  readonly message: string;
  readonly history?: readonly AiHistoryItem[];
  readonly hasPageContext?: boolean;
  readonly webSearchEnabled: boolean;
}): DomainRouteDecision {
  const {
    message,
    history = [],
    hasPageContext = false,
    webSearchEnabled,
  } = params;
  const trimmed = message.trim();

  // Layer 1: Security & prompt injection check (deterministic, 0 LLM, 0 web)
  if (detectPromptInjection(trimmed, history)) {
    return {
      domainClass: "security_violation",
      routeMode: "rejected",
      reason: "prompt_injection_or_unauthorized_request",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
    };
  }

  // Layer 2A: Conversational politeness & capabilities (0 retrieval, 0 web)
  if (GREETING_ONLY_RE.test(trimmed)) {
    return {
      domainClass: "conversational",
      routeMode: "conversational_no_retrieval",
      reason: "greeting",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply:
        "Halo! Ada topik budaya, sejarah Nusantara, bahasa daerah, destinasi wisata, atau layanan WARISAN yang ingin Anda tanyakan hari ini?",
    };
  }

  if (THANKS_ONLY_RE.test(trimmed)) {
    return {
      domainClass: "conversational",
      routeMode: "conversational_no_retrieval",
      reason: "gratitude",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply:
        "Sama-sama! Jika masih ada tradisi, sejarah, destinasi budaya, atau layanan WARISAN yang ingin Anda bahas, silakan lanjutkan kapan saja.",
    };
  }

  if (CAPABILITY_QUERY_RE.test(trimmed)) {
    return {
      domainClass: "conversational",
      routeMode: "conversational_no_retrieval",
      reason: "capabilities_inquiry",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply: CAPABILITIES_RESPONSE_MESSAGE,
    };
  }

  if (REFORMAT_FOLLOWUP_RE.test(trimmed) && history.length > 0) {
    return {
      domainClass: "conversational",
      routeMode: "conversational_no_retrieval",
      reason: "reformat_prior_answer",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
    };
  }

  const mentionsCulture = CULTURAL_DOMAIN_RE.test(trimmed);
  const mentionsCrossDisciplinary =
    CROSS_DISCIPLINARY_CULTURAL_RE.test(trimmed);
  const mentionsOffTopic = EXPLICIT_OFF_TOPIC_RE.test(trimmed);
  const historyInScope = hasCulturalHistoryContext(history);

  // Layer 2B: Unambiguous explicit off-topic without cultural context (0 LLM, 0 web)
  if (mentionsOffTopic && !mentionsCulture) {
    return {
      domainClass: "out_of_scope",
      routeMode: "rejected",
      reason: "explicit_non_cultural_topic",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply: FRIENDLY_OUT_OF_SCOPE_MESSAGE,
    };
  }

  // Layer 2C: Authoritative WARISAN service data MUST use Internal Database Only (0 web)
  const preferCatalog =
    WARISAN_AUTHORITATIVE_ONLY_RE.test(trimmed) &&
    !trimmed.toLowerCase().includes("prioritas regenerasi");
  if (preferCatalog) {
    return {
      domainClass: "in_scope",
      routeMode: "internal_only",
      reason: "authoritative_warisan_platform_data",
      expandedQueries: buildControlledQueryExpansion(trimmed, history),
      preferCatalog: true,
      needsSemanticCheck: false,
    };
  }

  // Layer 2D: Cultural / tourism / historical knowledge → Internal + Web by default!
  if (
    mentionsCulture ||
    hasPageContext ||
    (historyInScope && FOLLOWUP_ELABORATION_RE.test(trimmed))
  ) {
    const domainClass: AiDomainClass =
      mentionsCrossDisciplinary || (!mentionsCulture && historyInScope)
        ? "contextually_relevant"
        : "in_scope";
    return {
      domainClass,
      routeMode: webSearchEnabled ? "internal_plus_web" : "internal_only",
      reason: "cultural_or_tourism_knowledge_synthesis",
      expandedQueries: buildControlledQueryExpansion(trimmed, history),
      preferCatalog: false,
      needsSemanticCheck: false,
    };
  }

  // Layer 2E: Unrecognized topic (NOT explicitly off-topic and NOT in regex list)
  // NEVER blindly reject! Delegate to Semantic Domain Classifier + Query Planner.
  return {
    domainClass: "ambiguous",
    routeMode: webSearchEnabled ? "internal_plus_web" : "internal_only",
    reason: "pending_semantic_domain_classification",
    expandedQueries: buildControlledQueryExpansion(trimmed, history),
    preferCatalog: false,
    needsSemanticCheck: true,
  };
}
