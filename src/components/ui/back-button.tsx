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
      className={cn(
        "ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-transparent px-2.5 py-1.5 -ml-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-150 ease-out hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]",
        className,
      )}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
