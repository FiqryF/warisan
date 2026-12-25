"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";

export interface BackButtonProps {
  readonly fallbackHref: string;
  readonly label?: string;
  readonly className?: string;
}

export function BackButton({
  fallbackHref,
  label = "Kembali",
  className,
}: BackButtonProps) {
  const router = useRouter();

  function handleBack() {
    if (globalThis.window !== undefined) {
      const hasHistory = globalThis.window.history.length > 1;
      let sameOriginReferrer = false;
      try {
        if (document.referrer) {
          sameOriginReferrer =
            new URL(document.referrer).origin ===
            globalThis.window.location.origin;
        }
      } catch {
        sameOriginReferrer = false;
      }
      if (hasHistory && sameOriginReferrer) {
        router.back();
        return;
      }
    }
    router.push(fallbackHref);
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={label}
      title={label}
      className={cn(
        "ui-focus fixed left-4 top-[72px] z-40 inline-grid size-11 shrink-0 place-items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 text-[var(--ink-primary)] shadow-[0_4px_14px_rgb(28_27_24/0.08)] transition-colors duration-150 ease-out hover:border-[var(--accent-forest)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-forest)] lg:left-6 lg:top-[92px]",
        className,
      )}
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </button>
  );
}
