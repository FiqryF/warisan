"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Globe,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { MarkdownAnswer } from "./markdown-answer";
import {
  MAX_HISTORY_TURNS,
  MAX_QUESTION_CHARS,
  SUGGESTED_CULTURAL_QUESTIONS,
  type AiCitation,
  type AiHistoryItem,
  type AiQuotaSnapshot,
  type AiRecommendation,
  type AiRequestStatus,
  type AiRouteMode,
  type AiSourceTier,
  type AiStreamEvent,
  type AiUsageResponseData,
} from "../schemas";

interface ChatTurnMessage {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly requestId?: string;
  readonly status?: Exclude<AiRequestStatus, "processing"> | "streaming";
  readonly stageLabel?: string;
  readonly routeMode?: AiRouteMode;
  readonly webSearchUsed?: boolean;
  readonly webSearchQueries?: string[];
  readonly webFallbackNotice?: string | null;
  readonly citations?: AiCitation[];
  readonly recommendations?: AiRecommendation[];
  readonly feedbackRating?: number;
  readonly feedbackSent?: boolean;
  readonly errorCode?: string;
}

interface AssistantWorkspaceProps {
  readonly initialUsage: AiUsageResponseData;
  readonly compact?: boolean;
  readonly initialContext?: {
    readonly culture_id?: string;
    readonly culture_name?: string;
    readonly lesson_id?: string;
    readonly lesson_title?: string;
  };
}

function parseSseFrames(buffer: string): {
  events: AiStreamEvent[];
  remainder: string;
} {
  const normalized = buffer.replaceAll("\r\n", "\n");
  const blocks = normalized.split("\n\n");
  const remainder = blocks.pop() ?? "";
  const events: AiStreamEvent[] = [];

  for (const block of blocks) {
    const dataLines = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim());
    if (dataLines.length === 0) continue;
    try {
      const parsed = JSON.parse(dataLines.join("\n")) as AiStreamEvent;
      if (parsed && typeof parsed === "object" && "type" in parsed) {
        events.push(parsed);
      }
    } catch {
      // Ignore malformed trailing frame
    }
  }
  return { events, remainder };
}

function buildClientMessageId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `msg-${Date.now().toString(36)}`;
}

function describeStatusBadge(
  status: ChatTurnMessage["status"],
  stageLabel?: string,
): { label: string; tone: string } | null {
  if (status === "streaming") {
    return {
      label: stageLabel || "Menyusun jawaban...",
      tone: "bg-secondary text-primary",
    };
  }
  if (status === "insufficient_context") {
    return {
      label: "Sumber Belum Cukup",
      tone: "bg-amber-100 text-amber-950",
    };
  }
  if (status === "out_of_scope") {
    return { label: "Di Luar Cakupan", tone: "bg-muted text-muted-foreground" };
  }
  if (status === "partial") {
    return { label: "Dihentikan", tone: "bg-muted text-muted-foreground" };
  }
  if (status === "failed") {
    return { label: "Gagal", tone: "bg-destructive/15 text-destructive" };
  }
  return null;
}

function describeCitationOrigin(
  origin: AiCitation["origin"],
  tier: AiSourceTier,
): { label: string; tone: string } {
  if (origin === "internal") {
    return {
      label: "Arsip WARISAN",
      tone: "bg-primary/10 text-primary",
    };
  }
  if (tier === "tier1_official") {
    return {
      label: "Sumber Resmi Web",
      tone: "bg-emerald-100 text-emerald-950",
    };
  }
  if (tier === "tier2_academic") {
    return {
      label: "Publikasi Ilmiah",
      tone: "bg-sky-100 text-sky-950",
    };
  }
  return {
    label: "Sumber Web",
    tone: "bg-secondary text-foreground",
  };
}

function buildHistoryForRequest(
  messages: readonly ChatTurnMessage[],
): AiHistoryItem[] {
  const completed: AiHistoryItem[] = [];
  for (const msg of messages) {
    if (!msg.content.trim()) continue;
    if (msg.role === "assistant" && msg.status === "failed") continue;
    completed.push({
      role: msg.role,
      content: msg.content.trim().slice(0, MAX_QUESTION_CHARS),
    });
  }
  return completed.slice(-(MAX_HISTORY_TURNS * 2));
}

interface AssistantMessageCardProps {
  readonly msg: ChatTurnMessage;
  readonly copiedId: string | null;
  readonly onCopy: (msg: ChatTurnMessage) => void;
  readonly onFeedback: (requestId: string, rating: 1 | 5) => void;
}

function CitationItemCard({ cit }: { readonly cit: AiCitation }) {
  const originMeta = describeCitationOrigin(cit.origin, cit.source_tier);
  return (
    <div className="grid min-w-0 gap-1 rounded-xl border border-border bg-background p-3 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge
          className={
            cit.origin === "internal"
              ? "bg-primary text-primary-foreground"
              : "bg-sky-900 text-white"
          }
        >
          [{cit.ref_id}]
        </Badge>
        <Badge className={originMeta.tone}>{originMeta.label}</Badge>
      </div>
      <span className="font-semibold text-foreground break-words">
        {cit.title}
      </span>
      {cit.publisher && (
        <span className="text-muted-foreground break-words">
          {cit.publisher}
        </span>
      )}
      <div className="mt-1 flex flex-wrap gap-3">
        {cit.internal_route && (
          <Link
            href={cit.internal_route}
            className="ui-focus font-semibold text-primary hover:underline"
          >
            Buka di WARISAN
          </Link>
        )}
        {cit.origin === "external" && cit.external_url && (
          <a
            href={cit.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-focus inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-primary hover:underline"
          >
            <span>Buka Sumber Web</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

function AssistantMessageCard({
  msg,
  copiedId,
  onCopy,
  onFeedback,
}: AssistantMessageCardProps) {
  const statusBadge = describeStatusBadge(msg.status, msg.stageLabel);
  const citations = msg.citations ?? [];
  const recommendations = msg.recommendations ?? [];
  const internalCitations = citations.filter((c) => c.origin === "internal");
  const externalCitations = citations.filter((c) => c.origin === "external");

  return (
    <article className="grid min-w-0 gap-3 rounded-2xl border border-border bg-surface-sage p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sparkles size={14} aria-hidden="true" />
          </span>
          <span className="font-display text-sm font-bold text-primary">
            Asisten Budaya AI
          </span>
          {statusBadge && (
            <Badge className={statusBadge.tone}>{statusBadge.label}</Badge>
          )}
          {msg.status !== "streaming" && msg.webSearchUsed && (
            <Badge className="inline-flex items-center gap-1 bg-sky-100 text-sky-950">
              <Globe size={11} aria-hidden="true" />
              <span>Internal + Web</span>
            </Badge>
          )}
        </div>

        {msg.content && msg.status !== "streaming" && (
          <button
            type="button"
            onClick={() => onCopy(msg)}
            className="ui-focus inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
          >
            {copiedId === msg.id ? (
              <>
                <Check size={14} aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={14} aria-hidden="true" />
                <span>Salin Jawaban</span>
              </>
            )}
          </button>
        )}
      </div>

      {msg.content ? (
        <MarkdownAnswer content={msg.content} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {msg.stageLabel ?? "Mencari referensi budaya WARISAN..."}
        </p>
      )}

      {msg.webFallbackNotice && msg.status !== "streaming" && (
        <output className="block rounded-xl border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          {msg.webFallbackNotice}
        </output>
      )}

      {citations.length > 0 && (
        <section
          aria-label="Referensi sumber jawaban"
          className="grid gap-2 border-t border-border pt-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="stitch-mono flex items-center gap-1.5 text-xs font-semibold text-primary">
              <BookOpen size={14} aria-hidden="true" />
              <span>Referensi Sumber ({citations.length})</span>
            </p>
            <span className="text-[11px] text-muted-foreground">
              {internalCitations.length > 0 &&
                `${internalCitations.length} internal WARISAN`}
              {internalCitations.length > 0 &&
                externalCitations.length > 0 &&
                " · "}
              {externalCitations.length > 0 &&
                `${externalCitations.length} hasil web langsung`}
            </span>
          </div>
          {internalCitations.length > 0 && (
            <div className="grid gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Arsip &amp; Materi Internal WARISAN
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {internalCitations.map((cit) => (
                  <CitationItemCard
                    key={`${cit.ref_id}-${cit.chunk_id}`}
                    cit={cit}
                  />
                ))}
              </div>
            </div>
          )}
          {externalCitations.length > 0 && (
            <div className="grid gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Referensi Web Eksternal (Pencarian Langsung)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {externalCitations.map((cit) => (
                  <CitationItemCard
                    key={`${cit.ref_id}-${cit.chunk_id}`}
                    cit={cit}
                  />
                ))}
              </div>
            </div>
          )}
          {msg.webSearchUsed &&
            msg.webSearchQueries &&
            msg.webSearchQueries.length > 0 && (
              <p className="text-[11px] text-muted-foreground break-words">
                Kueri penelusuran web:{" "}
                <span className="font-medium text-foreground">
                  {msg.webSearchQueries.join(" · ")}
                </span>
              </p>
            )}
        </section>
      )}

      {recommendations.length > 0 && (
        <section
          aria-label="Rekomendasi konten WARISAN terkait"
          className="grid gap-2 border-t border-border pt-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="stitch-mono text-xs font-semibold text-primary">
              Jelajahi Terkait di WARISAN
            </p>
            <span className="text-[11px] text-muted-foreground">
              Informatif — bukan pendaftaran atau reservasi otomatis
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {recommendations.map((rec) => (
              <Link
                key={`${rec.kind}-${rec.id}`}
                href={rec.href}
                className="ui-focus grid min-w-0 gap-1 rounded-xl border border-border bg-background p-3 transition-colors hover:border-primary"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold text-primary break-words">
                    {rec.title}
                  </span>
                  <Badge>{rec.badge}</Badge>
                </div>
                <span className="text-xs text-muted-foreground break-words">
                  {rec.subtitle}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {msg.requestId &&
        msg.status &&
        msg.status !== "streaming" &&
        msg.status !== "failed" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
            <span className="text-muted-foreground">
              {msg.feedbackSent
                ? "Terima kasih, umpan balik Anda tersimpan."
                : "Apakah jawaban ini membantu?"}
            </span>
            {!msg.feedbackSent && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onFeedback(msg.requestId!, 5)}
                  className="ui-focus inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  <ThumbsUp size={13} aria-hidden="true" />
                  <span>Membantu</span>
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(msg.requestId!, 1)}
                  className="ui-focus inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  <ThumbsDown size={13} aria-hidden="true" />
                  <span>Perlu Perbaikan</span>
                </button>
              </div>
            )}
          </div>
        )}
    </article>
  );
}

export function AssistantWorkspace({
  initialUsage,
  compact = false,
  initialContext,
}: AssistantWorkspaceProps) {
  const [usage, setUsage] = useState<AiUsageResponseData>(initialUsage);
  const [messages, setMessages] = useState<ChatTurnMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [activeContext, setActiveContext] = useState(initialContext);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, streaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const turnCount = messages.filter((m) => m.role === "user").length;
  const remainingDaily = Math.max(
    0,
    usage.quota.day_limit - usage.quota.day_used,
  );

  function updateAssistantMessage(
    id: string,
    updater: (prev: ChatTurnMessage) => ChatTurnMessage,
  ) {
    setMessages((prev) => prev.map((m) => (m.id === id ? updater(m) : m)));
  }

  function applyQuota(nextQuota: AiQuotaSnapshot) {
    setUsage((prev) => ({ ...prev, quota: nextQuota }));
  }

  function handleSseEvent(
    ev: ReturnType<typeof parseSseFrames>["events"][number],
    assistantMsgId: string,
    question: string,
  ): boolean {
    if (ev.type === "meta") {
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        requestId: ev.request_id,
        routeMode: ev.route_mode,
      }));
      return false;
    }
    if (ev.type === "stage") {
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        stageLabel: ev.label,
      }));
      return false;
    }
    if (ev.type === "delta") {
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        content: prev.content + ev.text,
      }));
      return false;
    }
    if (ev.type === "done") {
      applyQuota(ev.quota);
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        requestId: ev.request_id,
        content: ev.answer,
        status: ev.status,
        stageLabel: undefined,
        routeMode: ev.route_mode,
        webSearchUsed: ev.web_search_used,
        webSearchQueries: ev.web_search_queries,
        webFallbackNotice: ev.web_fallback_notice,
        citations: ev.citations,
        recommendations: ev.recommendations,
      }));
      return true;
    }
    if (ev.type === "error") {
      setErrorBanner(ev.message);
      setLastFailedPrompt(question);
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        requestId: ev.request_id,
        content: prev.content || ev.message,
        status: "failed",
        stageLabel: undefined,
        errorCode: ev.code,
      }));
      return true;
    }
    return false;
  }

  async function consumeSseStream(
    body: ReadableStream<Uint8Array>,
    assistantMsgId: string,
    question: string,
  ) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let receivedDone = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parsed = parseSseFrames(buffer);
      buffer = parsed.remainder;
      for (const ev of parsed.events) {
        if (handleSseEvent(ev, assistantMsgId, question)) {
          receivedDone = true;
        }
      }
    }

    if (!receivedDone) {
      updateAssistantMessage(assistantMsgId, (prev) => ({
        ...prev,
        status: prev.content ? "partial" : "failed",
      }));
    }
  }

  async function handleSendQuestion(rawQuestion?: string) {
    const question = (rawQuestion ?? draft).trim();
    if (!question || streaming) return;
    if (question.length < 2) {
      setErrorBanner("Pertanyaan minimal terdiri dari 2 karakter.");
      return;
    }
    if (question.length > MAX_QUESTION_CHARS) {
      setErrorBanner(
        `Pertanyaan melebihi batas maksimal ${MAX_QUESTION_CHARS} karakter.`,
      );
      return;
    }

    const history = buildHistoryForRequest(messages);
    const userMsgId = buildClientMessageId();
    const assistantMsgId = buildClientMessageId();

    setDraft("");
    setErrorBanner(null);
    setLastFailedPrompt(null);
    setStatusNotice(null);
    setStreaming(true);

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: question },
      {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        status: "streaming",
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const contextPayload =
        activeContext?.culture_id || activeContext?.lesson_id
          ? {
              ...(activeContext.culture_id
                ? { culture_id: activeContext.culture_id }
                : {}),
              ...(activeContext.lesson_id
                ? { lesson_id: activeContext.lesson_id }
                : {}),
            }
          : undefined;

      const response = await fetch("/api/v1/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: question,
          ...(contextPayload ? { context: contextPayload } : {}),
          history,
        }),
      });

      if (!response.ok || !response.body) {
        const errJson = (await response.json().catch(() => null)) as {
          error?: {
            code?: string;
            message?: string;
            details?: { quota?: AiQuotaSnapshot };
          };
        } | null;

        if (errJson?.error?.details?.quota) {
          applyQuota(errJson.error.details.quota);
        }
        const errMessage =
          errJson?.error?.message ??
          "Permintaan tidak dapat diproses oleh Asisten Budaya AI saat ini.";
        setErrorBanner(errMessage);
        setLastFailedPrompt(question);
        updateAssistantMessage(assistantMsgId, (prev) => ({
          ...prev,
          content: errMessage,
          status: "failed",
          errorCode: errJson?.error?.code ?? "REQUEST_FAILED",
        }));
        return;
      }

      await consumeSseStream(response.body, assistantMsgId, question);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      if (isAbort) {
        setStatusNotice("Respons streaming dihentikan atas permintaan Anda.");
        updateAssistantMessage(assistantMsgId, (prev) => ({
          ...prev,
          content:
            prev.content || "Respons dihentikan sebelum selesai diterima.",
          status: "partial",
        }));
      } else {
        const netMsg =
          "Koneksi terputus saat menghubungi Asisten Budaya AI. Periksa jaringan lalu coba lagi.";
        setErrorBanner(netMsg);
        setLastFailedPrompt(question);
        updateAssistantMessage(assistantMsgId, (prev) => ({
          ...prev,
          content: prev.content || netMsg,
          status: "failed",
        }));
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  function handleStopStreaming() {
    abortRef.current?.abort();
  }

  function handleNewConversation() {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages([]);
    setDraft("");
    setErrorBanner(null);
    setLastFailedPrompt(null);
    setStatusNotice(
      "Percakapan baru dimulai. Konteks sesi sebelumnya dihapus.",
    );
  }

  async function handleCopyAnswer(msg: ChatTurnMessage) {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setStatusNotice("Jawaban berhasil disalin ke papan klip.");
      setTimeout(
        () => setCopiedId((cur) => (cur === msg.id ? null : cur)),
        2500,
      );
    } catch {
      setErrorBanner("Gagal menyalin jawaban dari browser.");
    }
  }

  async function handleFeedback(requestId: string, rating: 1 | 5) {
    try {
      const res = await fetch("/api/v1/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: requestId, rating }),
      });
      if (!res.ok) {
        setErrorBanner("Umpan balik belum dapat disimpan saat ini.");
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.requestId === requestId
            ? { ...m, feedbackRating: rating, feedbackSent: true }
            : m,
        ),
      );
      setStatusNotice("Terima kasih, umpan balik Anda telah dicatat.");
    } catch {
      setErrorBanner("Terjadi gangguan jaringan saat mengirim umpan balik.");
    }
  }

  return (
    <div className={compact ? "grid min-w-0 gap-3.5" : "grid min-w-0 gap-5"}>
      {compact ? (
        <div className="grid gap-2 border-b border-border pb-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-muted-foreground tabular-nums">
              Kuota hari ini: {remainingDaily}/{usage.quota.day_limit}
            </span>
            <button
              type="button"
              onClick={handleNewConversation}
              disabled={messages.length === 0 && !streaming}
              className="ui-focus inline-flex items-center gap-1 font-semibold text-primary hover:underline disabled:opacity-40"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Percakapan Baru</span>
            </button>
          </div>
          {activeContext &&
            (activeContext.culture_name || activeContext.lesson_title) && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-sage px-2.5 py-1.5 text-xs">
                <span className="truncate font-medium text-primary">
                  Konteks:{" "}
                  {activeContext.culture_name ?? activeContext.lesson_title}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveContext(undefined)}
                  className="ui-focus shrink-0 font-semibold text-muted-foreground hover:text-primary"
                >
                  Hapus
                </button>
              </div>
            )}
          {!usage.provider_ready && (
            <p
              role="alert"
              className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950"
            >
              {usage.unavailable_reason ??
                "Layanan AI sementara belum tersedia di server."}
            </p>
          )}
        </div>
      ) : (
        <Card className="editorial-surface grid min-w-0 gap-2.5 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground">
                Budaya &amp; Pariwisata Indonesia
              </Badge>
              <Badge className="border border-border bg-surface-sage text-foreground">
                Sisa Kuota Hari Ini: {remainingDaily}/{usage.quota.day_limit}
              </Badge>
              {turnCount > 0 && (
                <Badge className="border border-border bg-surface-sage text-foreground">
                  Konteks Sesi: {Math.min(turnCount, MAX_HISTORY_TURNS)}/
                  {MAX_HISTORY_TURNS} putaran
                </Badge>
              )}
            </div>

            <button
              type="button"
              onClick={handleNewConversation}
              disabled={messages.length === 0 && !streaming}
              className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Percakapan Baru</span>
            </button>
          </div>

          <p className="text-xs leading-5 text-muted-foreground">
            Memadukan arsip WARISAN &amp; sumber web terpercaya tanpa menyimpan
            riwayat percakapan permanen ({usage.quota.minute_limit}/menit ·{" "}
            {usage.quota.day_limit}/hari · maks {MAX_HISTORY_TURNS} putaran).
          </p>

          {activeContext &&
            (activeContext.culture_name || activeContext.lesson_title) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-background px-3 py-2 text-xs">
                <span className="font-medium text-primary">
                  Konteks aktif:{" "}
                  {activeContext.culture_name ?? activeContext.lesson_title}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveContext(undefined)}
                  className="ui-focus font-semibold text-muted-foreground hover:text-primary hover:underline"
                >
                  Hapus konteks
                </button>
              </div>
            )}

          {!usage.provider_ready && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-50 p-3 text-xs text-amber-950"
            >
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p>
                {usage.unavailable_reason ??
                  "Layanan AI sementara belum tersedia di server."}
              </p>
            </div>
          )}
        </Card>
      )}

      {messages.length === 0 ? (
        <div
          className={
            compact
              ? "grid min-w-0 gap-3"
              : "ai-workspace-shell grid min-w-0 gap-4 rounded-2xl border border-border bg-background p-5 sm:p-6"
          }
        >
          <div className="grid gap-1">
            {!compact && (
              <p className="user-editorial-eyebrow">Eksplorasi Interaktif</p>
            )}
            <h2
              className={
                compact
                  ? "font-display text-sm font-bold text-foreground"
                  : "font-display text-lg font-extrabold text-primary"
              }
            >
              {compact
                ? "Pilih pertanyaan atau tulis pesan Anda"
                : "Mulai Eksplorasi Budaya Bersama Asisten WARISAN"}
            </h2>
            {!compact && (
              <p className="text-sm text-muted-foreground">
                Pilih salah satu pertanyaan contoh di bawah atau tulis
                pertanyaan Anda sendiri mengenai sejarah, filosofi, bahasa
                daerah, program regenerasi, maupun workshop budaya Nusantara.
              </p>
            )}
          </div>
          <div
            className={compact ? "grid gap-2" : "grid gap-2.5 sm:grid-cols-2"}
          >
            {(compact
              ? SUGGESTED_CULTURAL_QUESTIONS.slice(0, 3)
              : SUGGESTED_CULTURAL_QUESTIONS
            ).map((q) => (
              <button
                key={q}
                type="button"
                disabled={streaming || !usage.provider_ready}
                onClick={() => void handleSendQuestion(q)}
                className={
                  compact
                    ? "ui-focus flex min-h-10 items-center justify-between gap-2.5 rounded-xl border border-border bg-surface-warm px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-sage disabled:opacity-50"
                    : "ui-focus editorial-card flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-foreground disabled:opacity-50"
                }
              >
                <span>{q}</span>
                <Send
                  size={compact ? 13 : 15}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <section
          aria-label="Riwayat percakapan sesi aktif"
          aria-live="polite"
          className="grid min-w-0 gap-4"
        >
          {turnCount >= MAX_HISTORY_TURNS && (
            <output className="block rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs text-muted-foreground">
              Jendela konteks aktif telah mencapai {MAX_HISTORY_TURNS} putaran.
              Pertanyaan berikutnya tetap dapat dikirim menggunakan{" "}
              {MAX_HISTORY_TURNS} putaran terakhir, atau tekan{" "}
              <strong>Percakapan Baru</strong> untuk memulai konteks bersih.
            </output>
          )}

          {messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[90%] rounded-2xl bg-primary px-4 py-3 text-sm leading-6 text-primary-foreground sm:max-w-[78%]">
                  <p className="whitespace-pre-line break-words">
                    {msg.content}
                  </p>
                </div>
              </div>
            ) : (
              <AssistantMessageCard
                key={msg.id}
                msg={msg}
                copiedId={copiedId}
                onCopy={(m) => void handleCopyAnswer(m)}
                onFeedback={(reqId, r) => void handleFeedback(reqId, r)}
              />
            ),
          )}
          <div ref={bottomRef} />
        </section>
      )}

      {statusNotice && (
        <output className="block rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2 text-xs font-medium text-primary">
          {statusNotice}
        </output>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span className="font-medium">{errorBanner}</span>
          {lastFailedPrompt && !streaming && (
            <button
              type="button"
              onClick={() => void handleSendQuestion(lastFailedPrompt)}
              className="ui-focus inline-flex min-h-9 items-center gap-1.5 rounded-full bg-destructive px-3 text-xs font-semibold text-white hover:opacity-90"
            >
              <RefreshCw size={13} aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          )}
        </div>
      )}

      <Card
        className={
          compact
            ? "grid min-w-0 gap-2.5 border-primary/20 bg-background p-3 shadow-xs"
            : "ai-workspace-shell sticky bottom-[76px] z-10 grid min-w-0 gap-3 border-primary/20 bg-background/95 p-4 backdrop-blur lg:bottom-3"
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendQuestion();
          }}
          className="grid gap-3"
        >
          <label
            htmlFor="ai-question-input"
            className="text-xs font-semibold text-foreground"
          >
            Tanyakan seputar budaya Indonesia atau fitur WARISAN
          </label>
          <textarea
            id="ai-question-input"
            rows={3}
            maxLength={MAX_QUESTION_CHARS}
            value={draft}
            disabled={streaming || !usage.provider_ready}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSendQuestion();
              }
            }}
            placeholder="Contoh: Apa filosofi Tari Saman dan dari daerah mana asalnya?"
            className="ui-focus min-h-[84px] w-full resize-y rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-60"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="stitch-mono text-xs text-muted-foreground">
              {draft.length}/{MAX_QUESTION_CHARS} karakter
            </span>
            <div className="flex items-center gap-2">
              {streaming && (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="ui-focus inline-flex min-h-11 items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-4 text-sm font-semibold text-destructive hover:bg-destructive/15"
                >
                  <Square size={14} aria-hidden="true" />
                  <span>Hentikan</span>
                </button>
              )}
              <button
                type="submit"
                disabled={
                  streaming || !usage.provider_ready || draft.trim().length < 2
                }
                className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                <Send size={15} aria-hidden="true" />
                <span>{streaming ? "Memproses..." : "Kirim Pertanyaan"}</span>
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}
