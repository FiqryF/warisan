import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { resolveAiRuntimeConfig, type AiRuntimeConfig } from "@/lib/ai/config";
import { getAiTransport } from "@/lib/ai/provider";
import {
  getWebSearchTransport,
  type ExternalWebSource,
} from "@/lib/ai/web-search";
import {
  CONCURRENT_REQUEST_LIMIT,
  MAX_EXTERNAL_SOURCES,
  MAX_HISTORY_TURNS,
  MAX_KEYWORD_CANDIDATES,
  MAX_OUTPUT_TOKENS,
  MAX_QUESTION_CHARS,
  MAX_SEMANTIC_CANDIDATES,
  PROVIDER_TIMEOUT_MS,
  RATE_LIMIT_PER_DAY,
  RATE_LIMIT_PER_MINUTE,
  type AiChatRequestInput,
  type AiCitation,
  type AiFeedbackRequestInput,
  type AiQuotaSnapshot,
  type AiRecommendation,
  type AiRequestStatus,
  type AiRouteMode,
  type AiStreamEvent,
  type AiUsageResponseData,
} from "../schemas";
import {
  INSUFFICIENT_CONTEXT_MESSAGE,
  SECURITY_REFUSAL_MESSAGE,
  buildCulturalSystemPrompt,
  buildGroundedContextBlock,
  buildRetrievalQuery,
  extractAndValidateCitations,
  filterSensitiveOutput,
  formatVectorLiteral,
  fuseReciprocalRank,
  trimConversationHistory,
  type HybridCandidateRow,
  type RankedKnowledgeChunk,
} from "../engine";
import {
  FRIENDLY_OUT_OF_SCOPE_MESSAGE,
  SEMANTIC_PLANNER_SYSTEM_PROMPT,
  buildSemanticPlannerPrompt,
  classifyAndRouteRequest,
  parseSemanticPlanJson,
  type DomainRouteDecision,
} from "../domain-router";
import { resolveLiveFeatureIntegration } from "./feature-integration";

interface RpcClient {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: unknown;
    error: { message: string; code?: string } | null;
  }>;
}

function asRpc(admin: SupabaseClient<Database>): RpcClient {
  return admin as unknown as RpcClient;
}

function defaultQuotaSnapshot(maxWebPerDay = 15): AiQuotaSnapshot {
  const now = new Date();
  const nextUtcDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  return {
    minute_used: 0,
    minute_limit: RATE_LIMIT_PER_MINUTE,
    day_used: 0,
    day_limit: RATE_LIMIT_PER_DAY,
    in_flight: 0,
    concurrent_limit: CONCURRENT_REQUEST_LIMIT,
    reset_day_at: nextUtcDay.toISOString(),
    web_search_day_used: 0,
    web_search_day_limit: maxWebPerDay,
  };
}

async function countWebSearchesToday(
  admin: SupabaseClient<Database>,
  userId: string,
): Promise<number> {
  const now = new Date();
  const utcDayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString();
  const { data } = await admin
    .from("ai_request_logs")
    .select("source_references")
    .eq("user_id", userId)
    .gte("created_at", utcDayStart)
    .limit(50);

  let used = 0;
  for (const row of data ?? []) {
    const refs = row.source_references as Record<string, unknown> | null;
    if (refs && typeof refs === "object" && !Array.isArray(refs)) {
      if (refs.web_search_used === true) used += 1;
    }
  }
  return used;
}

export async function readUserAiQuota(
  admin: SupabaseClient<Database>,
  userId: string,
  maxWebPerDay = 15,
): Promise<AiQuotaSnapshot> {
  const [rpcRes, webUsed] = await Promise.all([
    asRpc(admin).rpc("warisan_read_ai_quota", { p_actor: userId }),
    countWebSearchesToday(admin, userId).catch(() => 0),
  ]);
  if (rpcRes.error || !rpcRes.data) {
    return {
      ...defaultQuotaSnapshot(maxWebPerDay),
      web_search_day_used: webUsed,
    };
  }
  const row = (Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data) as
    Partial<AiQuotaSnapshot> | undefined;
  if (!row) {
    return {
      ...defaultQuotaSnapshot(maxWebPerDay),
      web_search_day_used: webUsed,
    };
  }
  return {
    minute_used: Number(row.minute_used ?? 0),
    minute_limit: Number(row.minute_limit ?? RATE_LIMIT_PER_MINUTE),
    day_used: Number(row.day_used ?? 0),
    day_limit: Number(row.day_limit ?? RATE_LIMIT_PER_DAY),
    in_flight: Number(row.in_flight ?? 0),
    concurrent_limit: Number(row.concurrent_limit ?? CONCURRENT_REQUEST_LIMIT),
    reset_day_at: String(
      row.reset_day_at ?? defaultQuotaSnapshot(maxWebPerDay).reset_day_at,
    ),
    web_search_day_used: webUsed,
    web_search_day_limit: maxWebPerDay,
  };
}

export async function readAiUsageForUser(
  userId: string,
): Promise<AiUsageResponseData> {
  const configRes = resolveAiRuntimeConfig();
  const ws = configRes.ready ? configRes.config.webSearch : configRes.webSearch;
  const admin = createPrivilegedSupabaseClient();

  const [quota, sourcesRes, chunksRes] = await Promise.all([
    readUserAiQuota(admin, userId, ws.maxPerDay),
    admin
      .from("knowledge_sources")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("access_level", "public")
      .eq("verification_status", "verified"),
    admin.from("knowledge_chunks").select("id", { count: "exact", head: true }),
  ]);

  return {
    provider: configRes.ready ? configRes.config.provider : configRes.provider,
    chat_model: configRes.ready
      ? configRes.config.chatModel
      : configRes.chatModel,
    embedding_model: configRes.ready
      ? configRes.config.embeddingModel
      : configRes.embeddingModel,
    provider_ready: configRes.ready,
    unavailable_reason: configRes.ready ? null : configRes.message,
    web_search_enabled: ws.enabled,
    web_search_provider: ws.provider,
    knowledge_sources_count: sourcesRes.count ?? 0,
    knowledge_chunks_count: chunksRes.count ?? 0,
    quota,
    limits: {
      max_question_chars: MAX_QUESTION_CHARS,
      max_output_tokens: MAX_OUTPUT_TOKENS,
      max_history_turns: MAX_HISTORY_TURNS,
      timeout_ms: PROVIDER_TIMEOUT_MS,
      max_web_searches_per_day: ws.maxPerDay,
    },
  };
}

export async function submitAiFeedbackForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  input: AiFeedbackRequestInput,
): Promise<
  | { ok: true; data: { request_id: string; rating: number } }
  | {
      ok: false;
      code: "RESOURCE_NOT_FOUND" | "CONFLICT" | "SERVICE_UNAVAILABLE";
      message: string;
      status: number;
    }
> {
  const { data: existing, error: readErr } = await userClient
    .from("ai_request_logs")
    .select("request_id, user_id, status")
    .eq("request_id", input.request_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (readErr) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memeriksa catatan permintaan AI.",
      status: 503,
    };
  }
  if (!existing) {
    return {
      ok: false,
      code: "RESOURCE_NOT_FOUND",
      message:
        "Catatan permintaan AI tidak ditemukan atau bukan milik akun Anda.",
      status: 404,
    };
  }
  if (existing.status === "processing") {
    return {
      ok: false,
      code: "CONFLICT",
      message:
        "Umpan balik hanya dapat diberikan setelah respons selesai diproses.",
      status: 409,
    };
  }

  const { error: updateErr } = await userClient
    .from("ai_request_logs")
    .update({
      feedback_rating: input.rating,
      feedback_reason: input.reason ?? null,
    })
    .eq("request_id", input.request_id)
    .eq("user_id", userId);

  if (updateErr) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Umpan balik tidak dapat disimpan saat ini.",
      status: 503,
    };
  }

  return {
    ok: true,
    data: { request_id: input.request_id, rating: input.rating },
  };
}

async function resolveContextHint(
  admin: SupabaseClient<Database>,
  context: AiChatRequestInput["context"],
): Promise<{ cultureId: string | null; hint: string | null }> {
  if (!context) return { cultureId: null, hint: null };
  if (context.culture_id) {
    const { data } = await admin
      .from("cultures")
      .select("id, name")
      .eq("id", context.culture_id)
      .eq("status", "published")
      .maybeSingle();
    if (data) {
      return {
        cultureId: data.id,
        hint: `Konteks halaman budaya: ${data.name}`,
      };
    }
  }
  if (context.lesson_id) {
    const { data } = await admin
      .from("lessons")
      .select("id, title, course_id")
      .eq("id", context.lesson_id)
      .eq("status", "published")
      .maybeSingle();
    if (data) {
      return {
        cultureId: null,
        hint: `Konteks pelajaran bahasa daerah: ${data.title}`,
      };
    }
  }
  return { cultureId: null, hint: null };
}

async function finalizeAiLog(
  admin: SupabaseClient<Database>,
  requestId: string,
  payload: {
    status: Exclude<AiRequestStatus, "processing">;
    routeMode: AiRouteMode;
    webSearchUsed: boolean;
    errorCode?: string | null;
    inputTokens?: number | null;
    outputTokens?: number | null;
    embeddingTokens?: number | null;
    latencyMs: number;
    citations?: readonly AiCitation[];
  },
) {
  const sourceReferences = {
    route_mode: payload.routeMode,
    web_search_used: payload.webSearchUsed,
    citations: (payload.citations ?? []).map((c) => ({
      ref_id: c.ref_id,
      origin: c.origin,
      source_id: c.source_id,
      chunk_id: c.chunk_id,
    })),
  };
  await admin
    .from("ai_request_logs")
    .update({
      status: payload.status,
      error_code: payload.errorCode ?? null,
      input_tokens: payload.inputTokens ?? null,
      output_tokens:
        payload.outputTokens !== null && payload.outputTokens !== undefined
          ? Math.min(Math.max(0, payload.outputTokens), MAX_OUTPUT_TOKENS)
          : null,
      embedding_tokens: payload.embeddingTokens ?? null,
      latency_ms: Math.max(0, Math.trunc(payload.latencyMs)),
      source_references: sourceReferences,
    })
    .eq("request_id", requestId);
}

function classifyProviderError(err: unknown): {
  code: string;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const lower = raw.toLowerCase();
  if (lower.includes("abort") || lower.includes("timeout")) {
    return {
      code: "PROVIDER_TIMEOUT",
      message:
        "Permintaan ke layanan AI melebihi batas waktu 30 detik. Silakan coba lagi atau persempit pertanyaan Anda.",
    };
  }
  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit")
  ) {
    return {
      code: "PROVIDER_QUOTA_EXHAUSTED",
      message:
        "Kuota sementara layanan AI sedang penuh. Mohon tunggu beberapa saat lalu coba kembali, atau jelajahi Arsip Budaya secara langsung.",
    };
  }
  return {
    code: "AI_PROVIDER_ERROR",
    message:
      "Layanan Asisten Budaya AI mengalami gangguan sementara. Silakan coba lagi beberapa saat.",
  };
}

function encodeSseEvent(event: AiStreamEvent): Uint8Array {
  const payload = `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
  return new TextEncoder().encode(payload);
}

async function runWebRetrievalIfPermitted(params: {
  admin: SupabaseClient<Database>;
  userId: string;
  decision: DomainRouteDecision;
  config: AiRuntimeConfig;
  send: (ev: AiStreamEvent) => void;
  abortSignal: AbortSignal;
}): Promise<{
  externalSources: ExternalWebSource[];
  webQueries: string[];
  webSearchUsed: boolean;
  useNativeGoogleGrounding: boolean;
  fallbackNotice: string | null;
}> {
  const { admin, userId, decision, config, send, abortSignal } = params;
  if (
    decision.routeMode !== "internal_plus_web" ||
    !config.webSearch.enabled ||
    decision.expandedQueries.length === 0
  ) {
    return {
      externalSources: [],
      webQueries: [],
      webSearchUsed: false,
      useNativeGoogleGrounding: false,
      fallbackNotice: null,
    };
  }

  const webUsedToday = await countWebSearchesToday(admin, userId).catch(
    () => 0,
  );
  if (webUsedToday >= config.webSearch.maxPerDay) {
    return {
      externalSources: [],
      webQueries: [],
      webSearchUsed: false,
      useNativeGoogleGrounding: false,
      fallbackNotice:
        "Kuota pencarian sumber web tambahan hari ini telah tercapai; jawaban disusun dari basis pengetahuan internal WARISAN.",
    };
  }

  send({
    type: "stage",
    stage: "searching_web",
    label: "Menelusuri sumber tambahan terpercaya...",
  });

  if (config.webSearch.provider === "google") {
    return {
      externalSources: [],
      webQueries: decision.expandedQueries,
      webSearchUsed: true,
      useNativeGoogleGrounding: true,
      fallbackNotice: null,
    };
  }

  try {
    const webTransport = getWebSearchTransport();
    const res = await webTransport.search({
      queries: decision.expandedQueries,
      config: config.webSearch,
      maxSources: MAX_EXTERNAL_SOURCES,
      abortSignal,
    });
    return {
      externalSources: res.sources,
      webQueries: res.queries,
      webSearchUsed: true,
      useNativeGoogleGrounding: false,
      fallbackNotice: res.fallbackNotice,
    };
  } catch {
    return {
      externalSources: [],
      webQueries: [],
      webSearchUsed: false,
      useNativeGoogleGrounding: false,
      fallbackNotice:
        "Pencarian sumber web tambahan sementara tidak tersedia; jawaban tetap disusun berdasarkan Arsip WARISAN.",
    };
  }
}

async function runInternalRetrieval(params: {
  admin: SupabaseClient<Database>;
  input: AiChatRequestInput;
  decision: DomainRouteDecision;
  config: AiRuntimeConfig;
  abortSignal: AbortSignal;
}): Promise<{
  rankedChunks: RankedKnowledgeChunk[];
  embeddingTokens: number | null;
  recommendations: AiRecommendation[];
  livePlatformSnapshot: string | null;
}> {
  const { admin, input, decision, config, abortSignal } = params;
  const transport = getAiTransport();
  const pageCtx = await resolveContextHint(admin, input.context);
  const retrievalQuery = buildRetrievalQuery(
    input.message,
    input.history,
    pageCtx.hint,
  );

  const embedRes = await transport.embedText({
    text: retrievalQuery,
    taskType: "RETRIEVAL_QUERY",
    config,
    abortSignal,
  });

  const { data: rawCandidates, error: searchErr } = await asRpc(admin).rpc(
    "warisan_hybrid_search_knowledge",
    {
      p_query_text: retrievalQuery,
      p_query_embedding: formatVectorLiteral(embedRes.embedding),
      p_semantic_limit: MAX_SEMANTIC_CANDIDATES,
      p_keyword_limit: MAX_KEYWORD_CANDIDATES,
      p_culture_id: pageCtx.cultureId,
    },
  );

  if (searchErr) {
    throw new Error(`RETRIEVAL_ERROR: ${searchErr.message}`);
  }

  const rankedChunks = fuseReciprocalRank(
    (Array.isArray(rawCandidates) ? rawCandidates : []) as HybridCandidateRow[],
    {
      boostCultureId: pageCtx.cultureId,
      preferCatalog: decision.preferCatalog,
      excludeDemoCatalogs: !decision.preferCatalog,
      maxPerSource: 2,
    },
  );

  const featureIntegration = await resolveLiveFeatureIntegration({
    admin,
    message: input.message,
    rankedChunks,
    contextCultureId: pageCtx.cultureId,
    includeServiceSnapshot: decision.preferCatalog,
  });

  return {
    rankedChunks,
    embeddingTokens: embedRes.tokens,
    recommendations: featureIntegration.recommendations,
    livePlatformSnapshot: featureIntegration.livePlatformSnapshot,
  };
}

async function resolveSemanticDecision(params: {
  baseDecision: DomainRouteDecision;
  input: AiChatRequestInput;
  config: AiRuntimeConfig;
  abortSignal: AbortSignal;
}): Promise<DomainRouteDecision> {
  const { baseDecision, input, config, abortSignal } = params;
  const transport = getAiTransport();
  if (!baseDecision.needsSemanticCheck || !transport.planQuery) {
    return baseDecision;
  }

  const rawPlan = await transport.planQuery({
    system: SEMANTIC_PLANNER_SYSTEM_PROMPT,
    prompt: buildSemanticPlannerPrompt(input.message, input.history),
    config,
    abortSignal,
  });
  const plan = parseSemanticPlanJson(rawPlan);
  if (!plan) return baseDecision;

  if (plan.domain === "out_of_scope") {
    return {
      domainClass: "out_of_scope",
      routeMode: "rejected",
      reason: "semantic_out_of_scope",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply: FRIENDLY_OUT_OF_SCOPE_MESSAGE,
    };
  }

  if (plan.domain === "ambiguous" && plan.clarification) {
    return {
      domainClass: "ambiguous",
      routeMode: "conversational_no_retrieval",
      reason: "semantic_clarification_needed",
      expandedQueries: [],
      preferCatalog: false,
      needsSemanticCheck: false,
      staticReply: plan.clarification,
    };
  }

  if (plan.domain === "warisan_service") {
    return {
      domainClass: "in_scope",
      routeMode: "internal_only",
      reason: "semantic_warisan_service",
      expandedQueries: baseDecision.expandedQueries,
      preferCatalog: true,
      needsSemanticCheck: false,
    };
  }

  const queries =
    plan.searchQueries.length > 0
      ? plan.searchQueries
      : baseDecision.expandedQueries;

  return {
    domainClass:
      plan.domain === "contextually_relevant"
        ? "contextually_relevant"
        : "in_scope",
    routeMode:
      config.webSearch.enabled && plan.needsWeb
        ? "internal_plus_web"
        : "internal_only",
    reason: "semantic_cultural_synthesis",
    expandedQueries: queries,
    preferCatalog: false,
    needsSemanticCheck: false,
  };
}

export type StartChatStreamResult =
  | { ok: true; stream: ReadableStream<Uint8Array>; requestId: string }
  | {
      ok: false;
      code:
        | "AI_PROVIDER_UNAVAILABLE"
        | "RATE_LIMIT_EXCEEDED"
        | "AI_QUOTA_EXCEEDED"
        | "SERVICE_UNAVAILABLE";
      message: string;
      status: number;
      quota?: AiQuotaSnapshot;
    };

export async function startCulturalChatStream(params: {
  userId: string;
  input: AiChatRequestInput;
  requestId?: string;
  abortSignal?: AbortSignal;
}): Promise<StartChatStreamResult> {
  const requestId = params.requestId ?? randomUUID();
  const configRes = resolveAiRuntimeConfig();
  if (!configRes.ready) {
    return {
      ok: false,
      code: "AI_PROVIDER_UNAVAILABLE",
      message: configRes.message,
      status: 503,
    };
  }

  const { config } = configRes;
  const admin = createPrivilegedSupabaseClient();

  const { error: startErr } = await asRpc(admin).rpc(
    "warisan_start_ai_request",
    {
      p_actor: params.userId,
      p_request_id: requestId,
      p_provider: config.provider,
      p_model: config.chatModel,
    },
  );

  if (startErr) {
    const msg = startErr.message.toLowerCase();
    if (msg.includes("quota") || msg.includes("concurrency")) {
      const quota = await readUserAiQuota(
        admin,
        params.userId,
        config.webSearch.maxPerDay,
      );
      const isDaily = quota.day_used >= quota.day_limit;
      const isConcurrent = quota.in_flight >= quota.concurrent_limit;
      let friendly =
        "Batas 5 pertanyaan per menit tercapai. Mohon tunggu sebentar sebelum mengirim pertanyaan berikutnya.";
      if (isDaily) {
        friendly =
          "Kuota harian Asisten Budaya AI (30 pertanyaan/hari) telah tercapai. Kuota akan diperbarui pada awal hari UTC berikutnya.";
      } else if (isConcurrent) {
        friendly =
          "Permintaan Anda sebelumnya masih diproses. Mohon tunggu selesai atau hentikan respons sebelum mengirim pertanyaan baru.";
      }
      return {
        ok: false,
        code: isDaily ? "AI_QUOTA_EXCEEDED" : "RATE_LIMIT_EXCEEDED",
        message: friendly,
        status: 429,
        quota,
      };
    }
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Tidak dapat memulai sesi permintaan AI saat ini.",
      status: 503,
    };
  }

  const startedAt = Date.now();
  const transport = getAiTransport();
  const decision = classifyAndRouteRequest({
    message: params.input.message,
    history: params.input.history,
    hasPageContext: Boolean(
      params.input.context?.culture_id || params.input.context?.lesson_id,
    ),
    webSearchEnabled: config.webSearch.enabled,
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (ev: AiStreamEvent) => {
        try {
          controller.enqueue(encodeSseEvent(ev));
        } catch {
          // Client already disconnected.
        }
      };

      const finishStatic = async (opts: {
        status: Exclude<AiRequestStatus, "processing">;
        answer: string;
        routeMode: AiRouteMode;
        errorCode?: string | null;
        webFallbackNotice?: string | null;
      }) => {
        const latencyMs = Date.now() - startedAt;
        await finalizeAiLog(admin, requestId, {
          status: opts.status,
          routeMode: opts.routeMode,
          webSearchUsed: false,
          errorCode: opts.errorCode ?? null,
          latencyMs,
        });
        const quota = await readUserAiQuota(
          admin,
          params.userId,
          config.webSearch.maxPerDay,
        );
        send({ type: "delta", text: opts.answer });
        send({
          type: "done",
          request_id: requestId,
          status: opts.status,
          route_mode: opts.routeMode,
          web_search_used: false,
          web_search_queries: [],
          web_fallback_notice: opts.webFallbackNotice ?? null,
          answer: opts.answer,
          citations: [],
          recommendations: [],
          quota,
          latency_ms: latencyMs,
          ttft_ms: latencyMs,
        });
        controller.close();
      };

      const timeoutController = new AbortController();
      const timeoutId = setTimeout(
        () => timeoutController.abort(new Error("timeout")),
        PROVIDER_TIMEOUT_MS,
      );
      const onClientAbort = () =>
        timeoutController.abort(new Error("client_abort"));
      params.abortSignal?.addEventListener("abort", onClientAbort, {
        once: true,
      });

      try {
        const effectiveDecision = await resolveSemanticDecision({
          baseDecision: decision,
          input: params.input,
          config,
          abortSignal: timeoutController.signal,
        });

        send({
          type: "meta",
          request_id: requestId,
          provider: config.provider,
          model: config.chatModel,
          route_mode: effectiveDecision.routeMode,
        });

        // 1. Rejected (Security or Out of Scope) — ZERO retrieval, ZERO web search, ZERO LLM calls
        if (effectiveDecision.routeMode === "rejected") {
          const isSec = effectiveDecision.domainClass === "security_violation";
          await finishStatic({
            status: "out_of_scope",
            routeMode: "rejected",
            answer: isSec
              ? SECURITY_REFUSAL_MESSAGE
              : (effectiveDecision.staticReply ??
                FRIENDLY_OUT_OF_SCOPE_MESSAGE),
            errorCode: isSec ? "PROMPT_INJECTION_BLOCKED" : null,
          });
          return;
        }

        // 2. Simple conversational greeting/thanks/capabilities/clarification without retrieval
        if (
          effectiveDecision.routeMode === "conversational_no_retrieval" &&
          effectiveDecision.staticReply
        ) {
          await finishStatic({
            status: "completed",
            routeMode: "conversational_no_retrieval",
            answer: effectiveDecision.staticReply,
          });
          return;
        }

        let rankedChunks: RankedKnowledgeChunk[] = [];
        let embeddingTokens: number | null = null;
        let recommendations: AiRecommendation[] = [];
        let livePlatformSnapshot: string | null = null;
        let externalSources: ExternalWebSource[] = [];
        let webQueries: string[] = [];
        let webSearchUsed = false;
        let useNativeGoogleGrounding = false;
        let webFallbackNotice: string | null = null;

        if (effectiveDecision.routeMode !== "conversational_no_retrieval") {
          send({
            type: "stage",
            stage: "searching_internal",
            label: "Mencari referensi budaya WARISAN...",
          });

          const [internalRes, webRes] = await Promise.all([
            runInternalRetrieval({
              admin,
              input: params.input,
              decision: effectiveDecision,
              config,
              abortSignal: timeoutController.signal,
            }),
            runWebRetrievalIfPermitted({
              admin,
              userId: params.userId,
              decision: effectiveDecision,
              config,
              send,
              abortSignal: timeoutController.signal,
            }),
          ]);

          rankedChunks = internalRes.rankedChunks;
          embeddingTokens = internalRes.embeddingTokens;
          recommendations = internalRes.recommendations;
          livePlatformSnapshot = internalRes.livePlatformSnapshot;
          externalSources = webRes.externalSources;
          webQueries = webRes.webQueries;
          webSearchUsed = webRes.webSearchUsed;
          useNativeGoogleGrounding = webRes.useNativeGoogleGrounding;
          webFallbackNotice = webRes.fallbackNotice;

          if (
            rankedChunks.length === 0 &&
            externalSources.length === 0 &&
            !useNativeGoogleGrounding
          ) {
            await finishStatic({
              status: "insufficient_context",
              routeMode: effectiveDecision.routeMode,
              answer: INSUFFICIENT_CONTEXT_MESSAGE,
              webFallbackNotice,
            });
            return;
          }
        }

        send({
          type: "stage",
          stage: "generating",
          label: "Menyusun jawaban...",
        });

        const groundedContext = buildGroundedContextBlock(
          rankedChunks,
          livePlatformSnapshot,
          externalSources,
        );
        const safeHistory = trimConversationHistory(params.input.history);
        const userTurnContent = groundedContext
          ? `${groundedContext}\n\nPertanyaan pengguna:\n${params.input.message}`
          : params.input.message;

        const messages = [
          ...safeHistory,
          { role: "user" as const, content: userTurnContent },
        ];

        const streamWithFallback = async () => {
          try {
            return await transport.streamChat({
              system: buildCulturalSystemPrompt(),
              messages,
              maxOutputTokens: MAX_OUTPUT_TOKENS,
              enableGoogleSearch: useNativeGoogleGrounding,
              config,
              abortSignal: timeoutController.signal,
            });
          } catch (err) {
            // If native Google Search grounding fails (e.g. free-tier 429), fall back to internal RAG
            if (useNativeGoogleGrounding && rankedChunks.length > 0) {
              useNativeGoogleGrounding = false;
              webSearchUsed = false;
              webFallbackNotice =
                "Pencarian Google Grounding tidak tersedia pada tier API saat ini; jawaban tetap disusun dari Arsip WARISAN.";
              return await transport.streamChat({
                system: buildCulturalSystemPrompt(),
                messages,
                maxOutputTokens: MAX_OUTPUT_TOKENS,
                enableGoogleSearch: false,
                config,
                abortSignal: timeoutController.signal,
              });
            }
            throw err;
          }
        };

        const chatStream = await streamWithFallback();
        let accumulated = "";
        let ttftMs: number | null = null;
        for await (const delta of chatStream.textStream) {
          if (timeoutController.signal.aborted) break;
          if (!delta) continue;
          if (ttftMs === null) ttftMs = Date.now() - startedAt;
          const safeDelta = filterSensitiveOutput(delta);
          accumulated += safeDelta;
          send({ type: "delta", text: safeDelta });
        }

        const wasClientAborted = Boolean(params.abortSignal?.aborted);
        const latencyMs = Date.now() - startedAt;
        const [usage, nativeGrounding] = await Promise.all([
          chatStream.getUsage(),
          chatStream.getGrounding?.() ?? Promise.resolve(null),
        ]);

        if (nativeGrounding) {
          if (nativeGrounding.queries.length > 0) {
            webQueries = nativeGrounding.queries;
          }
          if (nativeGrounding.sources.length > 0) {
            externalSources = nativeGrounding.sources;
          }
        }

        const { cleanedAnswer, citations } = extractAndValidateCitations(
          filterSensitiveOutput(accumulated),
          rankedChunks,
          externalSources,
        );

        const isAbstention =
          cleanedAnswer.toLowerCase().includes("belum cukup") &&
          citations.length === 0;

        let finalStatus: Exclude<AiRequestStatus, "processing"> = "completed";
        if (wasClientAborted) finalStatus = "partial";
        else if (isAbstention) finalStatus = "insufficient_context";

        await finalizeAiLog(admin, requestId, {
          status: finalStatus,
          routeMode: effectiveDecision.routeMode,
          webSearchUsed,
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          embeddingTokens,
          latencyMs,
          citations,
        });

        const quota = await readUserAiQuota(
          admin,
          params.userId,
          config.webSearch.maxPerDay,
        );

        send({
          type: "done",
          request_id: requestId,
          status: finalStatus,
          route_mode: effectiveDecision.routeMode,
          web_search_used: webSearchUsed,
          web_search_queries: webSearchUsed ? webQueries : [],
          web_fallback_notice: webFallbackNotice,
          answer: cleanedAnswer,
          citations,
          recommendations,
          quota,
          latency_ms: latencyMs,
          ttft_ms: ttftMs,
        });
        controller.close();
      } catch (err) {
        const latencyMs = Date.now() - startedAt;
        const wasClientAborted = Boolean(params.abortSignal?.aborted);
        if (wasClientAborted) {
          await finalizeAiLog(admin, requestId, {
            status: "partial",
            routeMode: decision.routeMode,
            webSearchUsed: false,
            errorCode: "CLIENT_ABORTED",
            latencyMs,
          });
          controller.close();
          return;
        }

        const classified = classifyProviderError(err);
        await finalizeAiLog(admin, requestId, {
          status: "failed",
          routeMode: decision.routeMode,
          webSearchUsed: false,
          errorCode: classified.code,
          latencyMs,
        });
        send({
          type: "error",
          request_id: requestId,
          code: classified.code,
          message: classified.message,
        });
        controller.close();
      } finally {
        clearTimeout(timeoutId);
        params.abortSignal?.removeEventListener("abort", onClientAbort);
      }
    },
  });

  return { ok: true, stream, requestId };
}
