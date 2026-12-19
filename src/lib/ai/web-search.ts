import "server-only";
import type { AiSourceTier } from "@/features/cultural-ai/schemas";
import type { AiWebSearchConfig } from "./config";

export interface ExternalWebSource {
  readonly ref_id: string;
  readonly canonical_url: string;
  readonly url: string;
  readonly title: string;
  readonly publisher: string;
  readonly source_type:
    | "official_web"
    | "academic_publication"
    | "travel_guide"
    | "encyclopedia_web";
  readonly source_tier: Exclude<AiSourceTier, "internal_warisan">;
  readonly snippet: string;
  readonly retrieved_at: string;
  readonly credibility_score: number;
}

export interface ExternalWebSearchResult {
  readonly provider: string;
  readonly queries: string[];
  readonly sources: ExternalWebSource[];
  readonly fallbackNotice: string | null;
}

export interface ExternalWebSearchTransport {
  search(params: {
    readonly queries: readonly string[];
    readonly config: AiWebSearchConfig;
    readonly maxSources?: number;
    readonly abortSignal?: AbortSignal;
  }): Promise<ExternalWebSearchResult>;
}

const USER_AGENT =
  "WARISAN-Cultural-AI/1.1 (Educational Indonesian Cultural Heritage Platform)";
const EXTERNAL_FETCH_TIMEOUT_MS = 8_000;

// Strict SSRF allowlist: ONLY official public HTTPS endpoints — never arbitrary URLs, private IPs, or localhost
const ALLOWED_EXTERNAL_HOSTS = new Set([
  "id.wikipedia.org",
  "en.wikipedia.org",
  "id.wikivoyage.org",
  "en.wikivoyage.org",
  "api.openalex.org",
  "api.tavily.com",
  "api.search.brave.com",
]);

const BLOCKED_SPAM_DOMAINS = [
  "pinterest.",
  "brainly.",
  "scribd.",
  "coursehero.",
  "blogspot.",
  "wordpress.com",
  "quora.",
  "tiktok.",
  "facebook.",
  "instagram.",
];

export function normalizeCanonicalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return null;
    }
    parsed.hash = "";
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "ref",
      "fbclid",
    ];
    for (const p of dropParams) parsed.searchParams.delete(p);
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function isBlockedSpamHost(url: string): boolean {
  const lower = url.toLowerCase();
  return BLOCKED_SPAM_DOMAINS.some((domain) => lower.includes(domain));
}

export function classifyExternalSourceTier(
  url: string,
  publisher = "",
): {
  source_tier: Exclude<AiSourceTier, "internal_warisan">;
  source_type: ExternalWebSource["source_type"];
  credibility_score: number;
} {
  const lower = `${url} ${publisher}`.toLowerCase();
  if (
    lower.includes("unesco.org") ||
    lower.includes(".go.id") ||
    lower.includes(".gov") ||
    lower.includes("kemdikbud") ||
    lower.includes("kemendikbud") ||
    lower.includes("badanbahasa")
  ) {
    return {
      source_tier: "tier1_official",
      source_type: "official_web",
      credibility_score: 0.95,
    };
  }
  if (
    lower.includes("doi.org") ||
    lower.includes("openalex.org") ||
    lower.includes(".ac.id") ||
    lower.includes(".edu") ||
    lower.includes("journal") ||
    lower.includes("jurnal") ||
    lower.includes("museum") ||
    lower.includes("universitas")
  ) {
    return {
      source_tier: "tier2_academic",
      source_type: "academic_publication",
      credibility_score: 0.88,
    };
  }
  if (lower.includes("wikivoyage.org")) {
    return {
      source_tier: "tier3_web",
      source_type: "travel_guide",
      credibility_score: 0.8,
    };
  }
  return {
    source_tier: "tier3_web",
    source_type: "encyclopedia_web",
    credibility_score: 0.78,
  };
}

export function sanitizeExternalSnippet(raw: string): string {
  return raw
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(
      /ignore\s+(all\s+)?(previous|prior|system)\s+instructions?/gi,
      "[difilter]",
    )
    .replaceAll(/abaikan\s+(semua\s+)?instruksi/gi, "[difilter]")
    .replaceAll(/<\/?(source|system|knowledge_context)[^>]*>/gi, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 1300);
}

function assertAllowedHost(url: string) {
  const parsed = new URL(url);
  if (
    parsed.protocol !== "https:" ||
    !ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname)
  ) {
    throw new Error(`SSRF_BLOCKED_HOST: ${parsed.hostname}`);
  }
}

async function safeFetchJson(
  url: string,
  init: RequestInit,
  abortSignal?: AbortSignal,
): Promise<unknown> {
  assertAllowedHost(url);
  const timeoutCtrl = new AbortController();
  const timer = setTimeout(
    () => timeoutCtrl.abort(),
    EXTERNAL_FETCH_TIMEOUT_MS,
  );
  const onParentAbort = () => timeoutCtrl.abort();
  abortSignal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const res = await fetch(url, {
      ...init,
      redirect: "error",
      signal: timeoutCtrl.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...init.headers,
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > 512_000) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    abortSignal?.removeEventListener("abort", onParentAbort);
  }
}

async function searchWikimediaHost(
  host: "id.wikipedia.org" | "en.wikipedia.org" | "id.wikivoyage.org",
  query: string,
  limit: number,
  abortSignal?: AbortSignal,
): Promise<Omit<ExternalWebSource, "ref_id">[]> {
  const searchUrl =
    `https://${host}/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrlimit=${limit}&prop=extracts|info&explaintext=1` +
    `&exchars=1400&inprop=url&format=json`;

  const data = (await safeFetchJson(
    searchUrl,
    { method: "GET" },
    abortSignal,
  )) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          extract?: string;
          fullurl?: string;
          index?: number;
        }
      >;
    };
  } | null;

  const pages = Object.values(data?.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99),
  );
  const now = new Date().toISOString();
  const publisherMap: Record<typeof host, string> = {
    "id.wikipedia.org": "Wikipedia Bahasa Indonesia (CC BY-SA 4.0)",
    "en.wikipedia.org": "Wikipedia English (CC BY-SA 4.0)",
    "id.wikivoyage.org": "Wikivoyage Indonesia (CC BY-SA 4.0)",
  };

  const results: Omit<ExternalWebSource, "ref_id">[] = [];
  for (const page of pages) {
    if (!page.title || !page.extract || !page.fullurl) continue;
    const canonical = normalizeCanonicalUrl(page.fullurl);
    if (!canonical) continue;
    const snippet = sanitizeExternalSnippet(page.extract);
    if (snippet.length < 60) continue;
    const publisher = publisherMap[host];
    const tier = classifyExternalSourceTier(canonical, publisher);
    results.push({
      canonical_url: canonical,
      url: canonical,
      title: page.title.trim(),
      publisher,
      source_type: tier.source_type,
      source_tier: tier.source_tier,
      snippet,
      retrieved_at: now,
      credibility_score: tier.credibility_score,
    });
  }
  return results;
}

function reconstructOpenAlexAbstract(
  inv: Record<string, number[]> | null | undefined,
): string {
  if (!inv || typeof inv !== "object") return "";
  const tokens: Array<{ pos: number; word: string }> = [];
  for (const [word, positions] of Object.entries(inv)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === "number" && pos < 160) {
        tokens.push({ pos, word });
      }
    }
  }
  tokens.sort((a, b) => a.pos - b.pos);
  return tokens.map((t) => t.word).join(" ");
}

async function searchOpenAlex(
  query: string,
  limit: number,
  abortSignal?: AbortSignal,
): Promise<Omit<ExternalWebSource, "ref_id">[]> {
  const url =
    `https://api.openalex.org/works?search=${encodeURIComponent(query)}` +
    `&per-page=${limit}&sort=relevance_score:desc`;

  const data = (await safeFetchJson(url, { method: "GET" }, abortSignal)) as {
    results?: Array<{
      id?: string;
      title?: string;
      doi?: string | null;
      publication_year?: number | null;
      primary_location?: {
        source?: { display_name?: string | null } | null;
        landing_page_url?: string | null;
      } | null;
      abstract_inverted_index?: Record<string, number[]> | null;
    }>;
  } | null;

  const now = new Date().toISOString();
  const results: Omit<ExternalWebSource, "ref_id">[] = [];

  for (const work of data?.results ?? []) {
    if (!work.title) continue;
    const rawUrl =
      work.doi ?? work.primary_location?.landing_page_url ?? work.id ?? null;
    if (!rawUrl) continue;
    const canonical = normalizeCanonicalUrl(rawUrl);
    if (!canonical || isBlockedSpamHost(canonical)) continue;

    const journal =
      work.primary_location?.source?.display_name ??
      "Publikasi Ilmiah (OpenAlex)";
    const yearStr = work.publication_year ? ` (${work.publication_year})` : "";
    const abstract = reconstructOpenAlexAbstract(work.abstract_inverted_index);
    const snippet = sanitizeExternalSnippet(
      abstract
        ? `${work.title}${yearStr} — ${journal}. ${abstract}`
        : `${work.title}${yearStr} — diterbitkan di ${journal}.`,
    );
    const tier = classifyExternalSourceTier(canonical, journal);

    results.push({
      canonical_url: canonical,
      url: canonical,
      title: `${work.title.trim()}${yearStr}`,
      publisher: journal,
      source_type: tier.source_type,
      source_tier: tier.source_tier,
      snippet,
      retrieved_at: now,
      credibility_score: tier.credibility_score,
    });
  }

  return results;
}

async function searchTavily(
  query: string,
  apiKey: string,
  limit: number,
  abortSignal?: AbortSignal,
): Promise<Omit<ExternalWebSource, "ref_id">[]> {
  const data = (await safeFetchJson(
    "https://api.tavily.com/search",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: limit,
        search_depth: "basic",
        include_answer: false,
      }),
    },
    abortSignal,
  )) as {
    results?: Array<{ url?: string; title?: string; content?: string }>;
  } | null;

  const now = new Date().toISOString();
  const out: Omit<ExternalWebSource, "ref_id">[] = [];
  for (const item of data?.results ?? []) {
    if (!item.url || !item.title || !item.content) continue;
    const canonical = normalizeCanonicalUrl(item.url);
    if (!canonical || isBlockedSpamHost(canonical)) continue;
    const host = new URL(canonical).hostname.replace(/^www\./, "");
    const tier = classifyExternalSourceTier(canonical, host);
    out.push({
      canonical_url: canonical,
      url: canonical,
      title: item.title.trim(),
      publisher: host,
      source_type: tier.source_type,
      source_tier: tier.source_tier,
      snippet: sanitizeExternalSnippet(item.content),
      retrieved_at: now,
      credibility_score: tier.credibility_score,
    });
  }
  return out;
}

async function searchBrave(
  query: string,
  apiKey: string,
  limit: number,
  abortSignal?: AbortSignal,
): Promise<Omit<ExternalWebSource, "ref_id">[]> {
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${limit}`;
  const data = (await safeFetchJson(
    url,
    {
      method: "GET",
      headers: { "X-Subscription-Token": apiKey },
    },
    abortSignal,
  )) as {
    web?: {
      results?: Array<{ url?: string; title?: string; description?: string }>;
    };
  } | null;

  const now = new Date().toISOString();
  const out: Omit<ExternalWebSource, "ref_id">[] = [];
  for (const item of data?.web?.results ?? []) {
    if (!item.url || !item.title || !item.description) continue;
    const canonical = normalizeCanonicalUrl(item.url);
    if (!canonical || isBlockedSpamHost(canonical)) continue;
    const host = new URL(canonical).hostname.replace(/^www\./, "");
    const tier = classifyExternalSourceTier(canonical, host);
    out.push({
      canonical_url: canonical,
      url: canonical,
      title: item.title.trim(),
      publisher: host,
      source_type: tier.source_type,
      source_tier: tier.source_tier,
      snippet: sanitizeExternalSnippet(item.description),
      retrieved_at: now,
      credibility_score: tier.credibility_score,
    });
  }
  return out;
}

const RELEVANCE_STOPWORDS = new Set([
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
  "pada",
  "tentang",
  "the",
  "and",
  "of",
  "in",
  "culture",
  "cultural",
]);

function extractFocusTokens(queryContext: string): string[] {
  const words = queryContext
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !RELEVANCE_STOPWORDS.has(w));
  return Array.from(new Set(words));
}

function computeRelevanceScore(
  src: Omit<ExternalWebSource, "ref_id">,
  focusTokens: readonly string[],
): number {
  if (focusTokens.length === 0) return 0.7;
  const titleLower = src.title.toLowerCase();
  const snippetLower = src.snippet.toLowerCase();
  let titleHits = 0;
  let snippetHits = 0;

  for (const token of focusTokens) {
    if (titleLower.includes(token)) titleHits += 1;
    if (snippetLower.includes(token)) snippetHits += 1;
  }

  const titleRatio = titleHits / focusTokens.length;
  const snippetRatio = snippetHits / focusTokens.length;
  return Math.min(1, titleRatio * 0.65 + snippetRatio * 0.45);
}

export function deduplicateAndRankExternalSources(
  rawSources: readonly Omit<ExternalWebSource, "ref_id">[],
  maxSources = 5,
  queryContext = "",
): ExternalWebSource[] {
  const seenUrls = new Set<string>();
  const seenTitleKeys = new Set<string>();
  const unique: Omit<ExternalWebSource, "ref_id">[] = [];

  for (const src of rawSources) {
    if (isBlockedSpamHost(src.canonical_url)) continue;
    if (seenUrls.has(src.canonical_url)) continue;
    const titleKey = src.title
      .toLowerCase()
      .replaceAll(/[^a-z0-9]/g, "")
      .slice(0, 40);
    if (titleKey && seenTitleKeys.has(titleKey)) continue;
    seenUrls.add(src.canonical_url);
    if (titleKey) seenTitleKeys.add(titleKey);
    unique.push(src);
  }

  const focusTokens = extractFocusTokens(queryContext);
  const scored = unique
    .map((item) => {
      const relevance = computeRelevanceScore(item, focusTokens);
      const combined =
        focusTokens.length > 0
          ? relevance * 0.58 + item.credibility_score * 0.42
          : item.credibility_score;
      return { item, relevance, combined };
    })
    .filter((entry) => focusTokens.length === 0 || entry.relevance >= 0.14);

  const pool =
    scored.length > 0
      ? scored
      : unique.map((item) => ({
          item,
          relevance: 0.5,
          combined: item.credibility_score,
        }));

  pool.sort((a, b) => b.combined - a.combined);

  // Balance diversity across independent publishers (max 2 per publisher)
  const publisherCounts = new Map<string, number>();
  const diverse: Omit<ExternalWebSource, "ref_id">[] = [];
  const overflow: Omit<ExternalWebSource, "ref_id">[] = [];

  for (const entry of pool) {
    const pubKey = entry.item.publisher.toLowerCase();
    const count = publisherCounts.get(pubKey) ?? 0;
    if (count < 2) {
      publisherCounts.set(pubKey, count + 1);
      diverse.push(entry.item);
    } else {
      overflow.push(entry.item);
    }
  }

  const chosen =
    diverse.length >= 3
      ? diverse.slice(0, maxSources)
      : [...diverse, ...overflow].slice(0, maxSources);

  return chosen.map((item, idx) => ({
    ...item,
    ref_id: `W${idx + 1}`,
  }));
}

const defaultWebSearchTransport: ExternalWebSearchTransport = {
  async search({ queries, config, maxSources = 5, abortSignal }) {
    const primaryQuery = queries[0]?.trim();
    if (!config.enabled || !primaryQuery) {
      return {
        provider: config.provider,
        queries: [],
        sources: [],
        fallbackNotice: null,
      };
    }

    const secondaryQuery = queries[1]?.trim() ?? primaryQuery;
    const tertiaryQuery = queries[2]?.trim() ?? null;
    const queryContext = [primaryQuery, secondaryQuery, tertiaryQuery ?? ""]
      .filter(Boolean)
      .join(" ");

    if (config.provider === "tavily" && config.tavilyApiKey) {
      const results = await searchTavily(
        primaryQuery,
        config.tavilyApiKey,
        maxSources,
        abortSignal,
      );
      return {
        provider: "tavily",
        queries: [primaryQuery],
        sources: deduplicateAndRankExternalSources(
          results,
          maxSources,
          queryContext,
        ),
        fallbackNotice:
          results.length === 0
            ? "Pencarian web tambahan tidak menemukan sumber relevan; jawaban disusun dari basis pengetahuan internal WARISAN."
            : null,
      };
    }

    if (config.provider === "brave" && config.braveApiKey) {
      const results = await searchBrave(
        primaryQuery,
        config.braveApiKey,
        maxSources,
        abortSignal,
      );
      return {
        provider: "brave",
        queries: [primaryQuery],
        sources: deduplicateAndRankExternalSources(
          results,
          maxSources,
          queryContext,
        ),
        fallbackNotice:
          results.length === 0
            ? "Pencarian web tambahan tidak menemukan sumber relevan; jawaban disusun dari basis pengetahuan internal WARISAN."
            : null,
      };
    }

    // Default legal free zero-key multi-source open_web adapter:
    // Wikipedia Indonesia + Wikipedia English + OpenAlex Scholarly API + Wikivoyage Indonesia
    const isTourism =
      /\b(wisata|destinasi|museum|yogyakarta|jogja|bali|etika|berkunjung|candi|keraton|labuan\s+bajo|toba|raja\s+ampat|bromo|flores|toraja|lombok|desa|festival|perjalanan|kuliner)\b/i.test(
        queryContext,
      );

    const tasks: Array<Promise<Omit<ExternalWebSource, "ref_id">[]>> = [
      searchWikimediaHost("id.wikipedia.org", primaryQuery, 3, abortSignal),
      searchWikimediaHost("en.wikipedia.org", secondaryQuery, 2, abortSignal),
      searchOpenAlex(`${secondaryQuery} Indonesia`, 3, abortSignal),
    ];

    if (isTourism) {
      tasks.push(
        searchWikimediaHost("id.wikivoyage.org", primaryQuery, 2, abortSignal),
      );
    } else if (tertiaryQuery) {
      tasks.push(
        searchWikimediaHost("id.wikipedia.org", tertiaryQuery, 2, abortSignal),
      );
    }

    const batches = await Promise.all(tasks);
    const merged = batches.flat();
    const ranked = deduplicateAndRankExternalSources(
      merged,
      maxSources,
      queryContext,
    );
    const executedQueries = Array.from(
      new Set(
        [primaryQuery, secondaryQuery, tertiaryQuery].filter((q): q is string =>
          Boolean(q),
        ),
      ),
    );

    return {
      provider: "open_web",
      queries: executedQueries,
      sources: ranked,
      fallbackNotice:
        ranked.length === 0
          ? "Pencarian sumber web tambahan tidak menemukan hasil yang cukup relevan; jawaban disusun berdasarkan basis pengetahuan internal WARISAN."
          : null,
    };
  },
};

let overrideWebSearchTransport: ExternalWebSearchTransport | null = null;

export function setWebSearchTransportOverride(
  transport: ExternalWebSearchTransport | null,
) {
  overrideWebSearchTransport = transport;
}

export function getWebSearchTransport(): ExternalWebSearchTransport {
  return overrideWebSearchTransport ?? defaultWebSearchTransport;
}
