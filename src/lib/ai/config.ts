import "server-only";
import { readServerEnv } from "@/config/server-env";

export type AiProviderName = "gemini" | "mistral";
export type AiWebSearchProviderName =
  "open_web" | "google" | "tavily" | "brave";
export type AiWebSearchMode = "auto" | "off";

export const DEFAULT_GEMINI_CHAT_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";
export const DEFAULT_MISTRAL_CHAT_MODEL = "mistral-small-latest";
export const DEFAULT_WEB_SEARCH_MAX_PER_DAY = 15;

export interface AiWebSearchConfig {
  readonly enabled: boolean;
  readonly provider: AiWebSearchProviderName;
  readonly mode: AiWebSearchMode;
  readonly maxPerDay: number;
  readonly tavilyApiKey?: string;
  readonly braveApiKey?: string;
}

export interface AiRuntimeConfig {
  readonly provider: AiProviderName;
  readonly chatModel: string;
  readonly embeddingProvider: "gemini";
  readonly embeddingModel: string;
  readonly apiKey: string;
  readonly geminiEmbeddingApiKey: string;
  readonly webSearch: AiWebSearchConfig;
}

export type AiConfigResolution =
  | { readonly ready: true; readonly config: AiRuntimeConfig }
  | {
      readonly ready: false;
      readonly provider: AiProviderName;
      readonly chatModel: string;
      readonly embeddingModel: string;
      readonly webSearch: AiWebSearchConfig;
      readonly reason: "MISSING_API_KEY" | "MISSING_EMBEDDING_KEY";
      readonly message: string;
    };

function resolveWebSearchConfig(
  env: ReturnType<typeof readServerEnv>,
  provider: AiProviderName,
): AiWebSearchConfig {
  const mode: AiWebSearchMode = env.AI_WEB_SEARCH_MODE ?? "auto";
  const rawEnabled = env.AI_WEB_SEARCH_ENABLED !== "false" && mode !== "off";
  const wsProvider: AiWebSearchProviderName =
    env.AI_WEB_SEARCH_PROVIDER ?? "open_web";
  const maxPerDay =
    env.AI_WEB_SEARCH_MAX_PER_DAY ?? DEFAULT_WEB_SEARCH_MAX_PER_DAY;

  let providerAvailable = rawEnabled;
  if (wsProvider === "google" && provider !== "gemini") {
    providerAvailable = false;
  }
  if (wsProvider === "tavily" && !env.TAVILY_API_KEY) {
    providerAvailable = false;
  }
  if (wsProvider === "brave" && !env.BRAVE_SEARCH_API_KEY) {
    providerAvailable = false;
  }

  return {
    enabled: providerAvailable,
    provider: wsProvider,
    mode,
    maxPerDay,
    tavilyApiKey: env.TAVILY_API_KEY,
    braveApiKey: env.BRAVE_SEARCH_API_KEY,
  };
}

export function resolveAiRuntimeConfig(): AiConfigResolution {
  const env = readServerEnv();
  const provider: AiProviderName = env.AI_PROVIDER;
  const embeddingModel =
    env.GEMINI_EMBEDDING_MODEL ?? DEFAULT_GEMINI_EMBEDDING_MODEL;
  const webSearch = resolveWebSearchConfig(env, provider);

  if (provider === "mistral") {
    const chatModel =
      env.MISTRAL_CHAT_MODEL ?? env.MISTRAL_MODEL ?? DEFAULT_MISTRAL_CHAT_MODEL;
    if (!env.MISTRAL_API_KEY) {
      return {
        ready: false,
        provider,
        chatModel,
        embeddingModel,
        webSearch,
        reason: "MISSING_API_KEY",
        message:
          "Konfigurasi Mistral belum aktif di server. Hubungi pengelola untuk mengaktifkan layanan Asisten Budaya AI.",
      };
    }
    if (!env.GEMINI_API_KEY) {
      return {
        ready: false,
        provider,
        chatModel,
        embeddingModel,
        webSearch,
        reason: "MISSING_EMBEDDING_KEY",
        message:
          "Konfigurasi model embedding (Gemini 768 dimensi) belum aktif di server sehingga pencarian pengetahuan RAG sementara tidak tersedia.",
      };
    }
    return {
      ready: true,
      config: {
        provider: "mistral",
        chatModel,
        embeddingProvider: "gemini",
        embeddingModel,
        apiKey: env.MISTRAL_API_KEY,
        geminiEmbeddingApiKey: env.GEMINI_API_KEY,
        webSearch,
      },
    };
  }

  const chatModel =
    env.GEMINI_CHAT_MODEL ?? env.GEMINI_MODEL ?? DEFAULT_GEMINI_CHAT_MODEL;
  if (!env.GEMINI_API_KEY) {
    return {
      ready: false,
      provider: "gemini",
      chatModel,
      embeddingModel,
      webSearch,
      reason: "MISSING_API_KEY",
      message:
        "Layanan Asisten Budaya AI sementara belum dikonfigurasi pada server ini. Anda tetap dapat menjelajahi Arsip Budaya, Belajar Bahasa, Program Regenerasi, dan Workshop secara langsung.",
    };
  }

  return {
    ready: true,
    config: {
      provider: "gemini",
      chatModel,
      embeddingProvider: "gemini",
      embeddingModel,
      apiKey: env.GEMINI_API_KEY,
      geminiEmbeddingApiKey: env.GEMINI_API_KEY,
      webSearch,
    },
  };
}
