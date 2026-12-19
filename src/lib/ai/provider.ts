import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createMistral } from "@ai-sdk/mistral";
import { embed, embedMany, generateText, streamText } from "ai";
import type { AiRuntimeConfig } from "./config";
import {
  EMBEDDING_DIMENSIONS,
  MAX_OUTPUT_TOKENS,
  validateAndNormalizeEmbedding,
} from "@/features/cultural-ai/engine";
import {
  classifyExternalSourceTier,
  deduplicateAndRankExternalSources,
  normalizeCanonicalUrl,
  type ExternalWebSource,
} from "./web-search";

export type AiEmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export interface AiChatMessage {
  readonly role: "user" | "assistant";
  readonly content: string;
}

export interface AiStreamUsage {
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
}

export interface AiNativeGroundingResult {
  readonly queries: string[];
  readonly sources: ExternalWebSource[];
}

export interface AiStreamResult {
  readonly textStream: AsyncIterable<string>;
  readonly getUsage: () => Promise<AiStreamUsage>;
  readonly getGrounding?: () => Promise<AiNativeGroundingResult | null>;
}

export interface AiEmbedResult {
  readonly embedding: number[];
  readonly tokens: number | null;
}

export interface AiEmbedManyResult {
  readonly embeddings: number[][];
  readonly tokens: number | null;
}

export interface AiProviderTransport {
  embedText(params: {
    text: string;
    taskType: AiEmbeddingTaskType;
    config: AiRuntimeConfig;
    abortSignal?: AbortSignal;
  }): Promise<AiEmbedResult>;

  embedBatch(params: {
    texts: string[];
    taskType: AiEmbeddingTaskType;
    config: AiRuntimeConfig;
    abortSignal?: AbortSignal;
  }): Promise<AiEmbedManyResult>;

  streamChat(params: {
    system: string;
    messages: readonly AiChatMessage[];
    maxOutputTokens?: number;
    enableGoogleSearch?: boolean;
    config: AiRuntimeConfig;
    abortSignal?: AbortSignal;
  }): Promise<AiStreamResult>;

  planQuery?(params: {
    system: string;
    prompt: string;
    config: AiRuntimeConfig;
    abortSignal?: AbortSignal;
  }): Promise<string | null>;
}

function clampOutputTokens(tokens: number | undefined): number | null {
  if (typeof tokens !== "number" || !Number.isFinite(tokens) || tokens < 0) {
    return null;
  }
  return Math.min(Math.trunc(tokens), MAX_OUTPUT_TOKENS);
}

function normalizeTokenCount(tokens: number | undefined): number | null {
  if (typeof tokens !== "number" || !Number.isFinite(tokens) || tokens < 0) {
    return null;
  }
  return Math.trunc(tokens);
}

function extractNativeGoogleGrounding(
  sources: unknown,
  providerMetadata: unknown,
): AiNativeGroundingResult | null {
  const googleMeta = (
    providerMetadata as
      | {
          google?: {
            groundingMetadata?: {
              webSearchQueries?: string[];
              groundingChunks?: Array<{
                web?: { uri?: string; title?: string };
              }>;
            };
          };
        }
      | undefined
  )?.google?.groundingMetadata;

  const queries = Array.isArray(googleMeta?.webSearchQueries)
    ? googleMeta.webSearchQueries.filter(
        (q): q is string => typeof q === "string",
      )
    : [];

  const rawItems: Array<{ url: string; title: string }> = [];
  if (Array.isArray(sources)) {
    for (const s of sources) {
      const rec = s as { url?: string; title?: string };
      if (typeof rec.url === "string" && rec.url.startsWith("http")) {
        rawItems.push({ url: rec.url, title: rec.title ?? rec.url });
      }
    }
  }
  for (const ch of googleMeta?.groundingChunks ?? []) {
    if (ch.web?.uri && ch.web.uri.startsWith("http")) {
      rawItems.push({ url: ch.web.uri, title: ch.web.title ?? ch.web.uri });
    }
  }

  if (rawItems.length === 0 && queries.length === 0) return null;

  const now = new Date().toISOString();
  const normalized = rawItems
    .map((item) => {
      const canonical = normalizeCanonicalUrl(item.url);
      if (!canonical) return null;
      const host = new URL(canonical).hostname.replace(/^www\./, "");
      const tier = classifyExternalSourceTier(canonical, host);
      return {
        canonical_url: canonical,
        url: canonical,
        title: item.title,
        publisher: host,
        source_type: tier.source_type,
        source_tier: tier.source_tier,
        snippet: `Referensi hasil Google Search Grounding (${host}).`,
        retrieved_at: now,
        credibility_score: tier.credibility_score,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  return {
    queries,
    sources: deduplicateAndRankExternalSources(normalized, 4),
  };
}

const defaultAiTransport: AiProviderTransport = {
  async embedText({ text, taskType, config, abortSignal }) {
    const google = createGoogleGenerativeAI({
      apiKey: config.geminiEmbeddingApiKey,
    });
    const result = await embed({
      model: google.embeddingModel(config.embeddingModel),
      value: text,
      maxRetries: 1,
      abortSignal,
      providerOptions: {
        google: {
          outputDimensionality: EMBEDDING_DIMENSIONS,
          taskType,
        },
      },
    });
    return {
      embedding: validateAndNormalizeEmbedding(
        result.embedding,
        EMBEDDING_DIMENSIONS,
      ),
      tokens: normalizeTokenCount(result.usage?.tokens),
    };
  },

  async embedBatch({ texts, taskType, config, abortSignal }) {
    if (texts.length === 0) return { embeddings: [], tokens: 0 };
    const google = createGoogleGenerativeAI({
      apiKey: config.geminiEmbeddingApiKey,
    });
    const result = await embedMany({
      model: google.embeddingModel(config.embeddingModel),
      values: texts,
      maxRetries: 1,
      maxParallelCalls: 2,
      abortSignal,
      providerOptions: {
        google: {
          outputDimensionality: EMBEDDING_DIMENSIONS,
          taskType,
        },
      },
    });
    return {
      embeddings: result.embeddings.map((vec) =>
        validateAndNormalizeEmbedding(vec, EMBEDDING_DIMENSIONS),
      ),
      tokens: normalizeTokenCount(result.usage?.tokens),
    };
  },

  async streamChat({
    system,
    messages,
    maxOutputTokens = MAX_OUTPUT_TOKENS,
    enableGoogleSearch = false,
    config,
    abortSignal,
  }) {
    const googleProvider =
      config.provider === "gemini"
        ? createGoogleGenerativeAI({ apiKey: config.apiKey })
        : null;
    const model =
      config.provider === "mistral"
        ? createMistral({ apiKey: config.apiKey }).chat(config.chatModel)
        : googleProvider!.chat(config.chatModel);

    const boundedMaxTokens = Math.min(maxOutputTokens, MAX_OUTPUT_TOKENS);
    let capturedError: unknown = null;
    const result = streamText({
      model,
      system,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      maxOutputTokens: boundedMaxTokens,
      temperature: 0.25,
      maxRetries: 0,
      abortSignal,
      ...(enableGoogleSearch && googleProvider
        ? {
            tools: {
              google_search: googleProvider.tools.googleSearch({}),
            },
          }
        : {}),
      onError({ error }) {
        capturedError = error;
      },
    });

    async function* checkedTextStream() {
      for await (const part of result.fullStream) {
        if (part.type === "error") {
          throw part.error instanceof Error
            ? part.error
            : new Error(String(part.error ?? "AI provider error"));
        }
        if (part.type === "text-delta" && part.text) {
          yield part.text;
        }
      }
      if (capturedError) {
        throw capturedError instanceof Error
          ? capturedError
          : new Error(String(capturedError));
      }
    }

    return {
      textStream: checkedTextStream(),
      async getUsage() {
        try {
          const usage = await result.totalUsage;
          return {
            inputTokens: normalizeTokenCount(usage.inputTokens),
            outputTokens: clampOutputTokens(usage.outputTokens),
          };
        } catch {
          return { inputTokens: null, outputTokens: null };
        }
      },
      async getGrounding() {
        if (!enableGoogleSearch) return null;
        try {
          const [sources, providerMetadata] = await Promise.all([
            result.sources,
            result.providerMetadata,
          ]);
          return extractNativeGoogleGrounding(sources, providerMetadata);
        } catch {
          return null;
        }
      },
    };
  },

  async planQuery({ system, prompt, config, abortSignal }) {
    const plannerCtrl = new AbortController();
    const timer = setTimeout(() => plannerCtrl.abort(), 5_000);
    const onAbort = () => plannerCtrl.abort();
    abortSignal?.addEventListener("abort", onAbort, { once: true });

    try {
      const model =
        config.provider === "mistral"
          ? createMistral({ apiKey: config.apiKey }).chat(config.chatModel)
          : createGoogleGenerativeAI({ apiKey: config.apiKey }).chat(
              config.chatModel,
            );
      const res = await generateText({
        model,
        system,
        prompt,
        maxOutputTokens: 240,
        temperature: 0,
        maxRetries: 0,
        abortSignal: plannerCtrl.signal,
      });
      return res.text?.trim() || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      abortSignal?.removeEventListener("abort", onAbort);
    }
  },
};

let overrideTransport: AiProviderTransport | null = null;

export function setAiTransportOverride(transport: AiProviderTransport | null) {
  overrideTransport = transport;
}

export function getAiTransport(): AiProviderTransport {
  return overrideTransport ?? defaultAiTransport;
}
