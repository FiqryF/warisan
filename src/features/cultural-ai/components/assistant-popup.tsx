"use client";

import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import type { AiUsageResponseData } from "@/features/cultural-ai/schemas";
import { AssistantWorkspace } from "./assistant-workspace";

const OPEN_EVENT = "warisan:open-ai-popup";

export interface AssistantPopupContext {
  readonly culture_id?: string;
  readonly culture_name?: string;
  readonly lesson_id?: string;
  readonly lesson_title?: string;
}

export function openCulturalAiPopup(context?: AssistantPopupContext) {
  if (globalThis.window === undefined) return;
  globalThis.window.dispatchEvent(
    new CustomEvent<AssistantPopupContext | undefined>(OPEN_EVENT, {
      detail: context,
    }),
  );
}

export function OpenAssistantPopupButton({
  children,
  className,
  context,
}: Readonly<{
  children: React.ReactNode;
  className?: string;
  context?: AssistantPopupContext;
}>) {
  return (
    <button
      type="button"
      onClick={() => openCulturalAiPopup(context)}
      className={className}
    >
      {children}
    </button>
  );
}

export function AssistantPopup() {
  const [open, setOpen] = useState(false);
  const [usage, setUsage] = useState<AiUsageResponseData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [context, setContext] = useState<AssistantPopupContext | undefined>();
  const loading = open && !usage && !loadError;

  useEffect(() => {
    function handleOpen(event: Event) {
      const custom = event as CustomEvent<AssistantPopupContext | undefined>;
      if (custom.detail) setContext(custom.detail);
      setOpen(true);
    }
    globalThis.window.addEventListener(OPEN_EVENT, handleOpen);
    return () => globalThis.window.removeEventListener(OPEN_EVENT, handleOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    globalThis.window.addEventListener("keydown", onKeyDown);
    return () => globalThis.window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open || usage) return;
    let cancelled = false;
    fetch("/api/v1/ai/usage", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          data?: AiUsageResponseData;
        } | null;
        if (!res.ok || !json?.success || !json.data) {
          throw new Error("USAGE_FAILED");
        }
        if (!cancelled) {
          setLoadError(null);
          setUsage(json.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            "Asisten Budaya AI sementara belum dapat dimuat. Silakan coba lagi.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, usage, retryCount]);

  return (
    <>
      {open && (
        <div
          id="warisan-ai-chatbot-box"
          role="dialog"
          aria-modal="false"
          aria-labelledby="ai-popup-title"
          className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-4 z-50 flex h-[min(35rem,68dvh)] max-h-[calc(100dvh-10.5rem)] w-[min(25rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] shadow-[0_12px_32px_rgb(28_27_24/0.12)] lg:bottom-[4.75rem] lg:right-5"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--accent-forest)] px-4 py-3 text-white">
            <div className="min-w-0">
              <h2
                id="ai-popup-title"
                className="font-serif text-base font-medium leading-tight tracking-tight text-[#faf8f3]"
              >
                Asisten Budaya AI
              </h2>
              <p className="truncate text-[11px] text-[#e4dfd4]/85">
                Tanya budaya &amp; pariwisata Nusantara
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup popup Asisten Budaya AI"
              className="ui-focus grid size-10 shrink-0 place-items-center rounded-full text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-white/15"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-3.5">
            {loading && (
              <output className="block py-6 text-center text-sm text-[var(--ink-secondary)]">
                Menyiapkan Asisten Budaya AI…
              </output>
            )}
            {loadError && !loading && (
              <div
                role="alert"
                className="grid gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
              >
                <p>{loadError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoadError(null);
                    setRetryCount((count) => count + 1);
                  }}
                  className="ui-focus w-fit rounded-full bg-[var(--accent-forest)] px-3.5 py-1.5 font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)]"
                >
                  Coba Lagi
                </button>
              </div>
            )}
            {usage && (
              <AssistantWorkspace
                initialUsage={usage}
                initialContext={context}
                compact
              />
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Tutup Asisten Budaya AI" : "Buka Asisten Budaya AI"}
        aria-expanded={open}
        aria-controls="warisan-ai-chatbot-box"
        className="ui-focus fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-50 inline-flex h-11 min-w-11 items-center gap-2 rounded-full border border-[var(--accent-forest)] bg-[var(--accent-forest)] px-4 text-sm font-semibold text-[#faf8f3] shadow-[0_6px_18px_rgb(26_58_46/0.22)] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)] lg:bottom-5 lg:right-5"
      >
        {open ? (
          <X size={17} aria-hidden="true" />
        ) : (
          <MessageCircle size={17} aria-hidden="true" />
        )}
        <span>Asisten AI</span>
      </button>
    </>
  );
}
