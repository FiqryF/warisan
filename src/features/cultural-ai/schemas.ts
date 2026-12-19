import { z } from "zod";

export const uuidSchema = z.uuid();

export const MAX_QUESTION_CHARS = 2000;
export const MAX_HISTORY_TURNS = 6;
export const MAX_HISTORY_MESSAGES = MAX_HISTORY_TURNS * 2;
export const MAX_OUTPUT_TOKENS = 1200;
export const MAX_SEMANTIC_CANDIDATES = 20;
export const MAX_KEYWORD_CANDIDATES = 20;
export const MAX_CONTEXT_CHUNKS = 6;
export const MAX_EXTERNAL_SOURCES = 5;
export const EMBEDDING_DIMENSIONS = 768;
export const TARGET_CHUNK_TOKENS = 500;
export const CHUNK_OVERLAP_TOKENS = 80;
export const RATE_LIMIT_PER_MINUTE = 5;
export const RATE_LIMIT_PER_DAY = 30;
export const CONCURRENT_REQUEST_LIMIT = 1;
export const PROVIDER_TIMEOUT_MS = 30_000;

export const AI_REQUEST_STATUSES = [
  "processing",
  "completed",
  "insufficient_context",
  "out_of_scope",
  "partial",
  "failed",
  "rate_limited",
] as const;

export type AiRequestStatus = (typeof AI_REQUEST_STATUSES)[number];

export type AiRouteMode =
  | "conversational_no_retrieval"
  | "internal_only"
  | "internal_plus_web"
  | "rejected";

export type AiDomainClass =
  | "in_scope"
  | "contextually_relevant"
  | "conversational"
  | "ambiguous"
  | "out_of_scope"
  | "security_violation";

export type AiCitationOrigin = "internal" | "external";

export type AiSourceTier =
  "internal_warisan" | "tier1_official" | "tier2_academic" | "tier3_web";

export type AiSearchStage =
  "searching_internal" | "searching_web" | "generating";

export const aiHistoryItemSchema = z.strictObject({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(MAX_QUESTION_CHARS),
});

export type AiHistoryItem = z.infer<typeof aiHistoryItemSchema>;

export const aiChatContextSchema = z.strictObject({
  culture_id: uuidSchema.optional(),
  lesson_id: uuidSchema.optional(),
});

export type AiChatContext = z.infer<typeof aiChatContextSchema>;

export const aiChatRequestSchema = z.strictObject({
  message: z
    .string()
    .trim()
    .min(2, "Pertanyaan minimal 2 karakter.")
    .max(
      MAX_QUESTION_CHARS,
      `Pertanyaan maksimal ${MAX_QUESTION_CHARS} karakter.`,
    ),
  context: aiChatContextSchema.optional(),
  history: z.array(aiHistoryItemSchema).max(MAX_HISTORY_MESSAGES).default([]),
});

export type AiChatRequestInput = z.infer<typeof aiChatRequestSchema>;

export const aiFeedbackRequestSchema = z.strictObject({
  request_id: uuidSchema,
  rating: z.number().int().min(1).max(5),
  reason: z.string().trim().max(500).optional(),
});

export type AiFeedbackRequestInput = z.infer<typeof aiFeedbackRequestSchema>;

export interface AiCitation {
  readonly ref_id: string;
  readonly origin: AiCitationOrigin;
  readonly source_tier: AiSourceTier;
  readonly source_id: string;
  readonly chunk_id: string;
  readonly title: string;
  readonly publisher: string | null;
  readonly source_type: string;
  readonly external_url: string | null;
  readonly internal_route: string | null;
  readonly excerpt: string;
  readonly retrieved_at?: string | null;
}

export interface AiRecommendation {
  readonly kind: "culture" | "map" | "course" | "regeneration" | "workshop";
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly href: string;
  readonly badge: string;
}

export interface AiQuotaSnapshot {
  readonly minute_used: number;
  readonly minute_limit: number;
  readonly day_used: number;
  readonly day_limit: number;
  readonly in_flight: number;
  readonly concurrent_limit: number;
  readonly reset_day_at: string;
  readonly web_search_day_used?: number;
  readonly web_search_day_limit?: number;
}

export interface AiUsageResponseData {
  readonly provider: "gemini" | "mistral";
  readonly chat_model: string;
  readonly embedding_model: string;
  readonly provider_ready: boolean;
  readonly unavailable_reason: string | null;
  readonly web_search_enabled: boolean;
  readonly web_search_provider: "open_web" | "google" | "tavily" | "brave";
  readonly knowledge_sources_count: number;
  readonly knowledge_chunks_count: number;
  readonly quota: AiQuotaSnapshot;
  readonly limits: {
    readonly max_question_chars: number;
    readonly max_output_tokens: number;
    readonly max_history_turns: number;
    readonly timeout_ms: number;
    readonly max_web_searches_per_day: number;
  };
}

export type AiStreamEvent =
  | {
      readonly type: "meta";
      readonly request_id: string;
      readonly provider: "gemini" | "mistral";
      readonly model: string;
      readonly route_mode?: AiRouteMode;
    }
  | {
      readonly type: "stage";
      readonly stage: AiSearchStage;
      readonly label: string;
    }
  | {
      readonly type: "delta";
      readonly text: string;
    }
  | {
      readonly type: "done";
      readonly request_id: string;
      readonly status: Exclude<AiRequestStatus, "processing">;
      readonly route_mode: AiRouteMode;
      readonly web_search_used: boolean;
      readonly web_search_queries: string[];
      readonly web_fallback_notice: string | null;
      readonly answer: string;
      readonly citations: AiCitation[];
      readonly recommendations: AiRecommendation[];
      readonly quota: AiQuotaSnapshot;
      readonly latency_ms: number;
      readonly ttft_ms: number | null;
    }
  | {
      readonly type: "error";
      readonly request_id: string;
      readonly code: string;
      readonly message: string;
    };

export const SUGGESTED_CULTURAL_QUESTIONS = [
  "Jelaskan sejarah dan filosofi Tari Saman.",
  "Apa makna motif batik Parang?",
  "Apa perbedaan gamelan Jawa dan gamelan Bali?",
  "Rekomendasi wisata budaya di Yogyakarta dan etika mengunjunginya.",
  "Bagaimana saya bisa mulai belajar bahasa Sunda di WARISAN?",
  "Apakah tersedia workshop membatik atau program regenerasi kerajinan?",
] as const;
