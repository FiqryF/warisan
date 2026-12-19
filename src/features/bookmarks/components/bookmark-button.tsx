"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { BookmarkTargetType } from "../schemas";

interface BookmarkButtonProps {
  readonly targetType: BookmarkTargetType;
  readonly targetId: string;
  readonly initialSaved: boolean;
  readonly initialBookmarkId?: string | null;
  readonly label?: string;
}

export function BookmarkButton({
  targetType,
  targetId,
  initialSaved,
  initialBookmarkId = null,
  label,
}: BookmarkButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [bookmarkId, setBookmarkId] = useState<string | null>(
    initialBookmarkId,
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleToggle() {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      if (saved) {
        const url = bookmarkId
          ? `/api/v1/bookmarks/${bookmarkId}`
          : `/api/v1/bookmarks?target_type=${encodeURIComponent(targetType)}&target_id=${encodeURIComponent(targetId)}`;
        const res = await fetch(url, { method: "DELETE" });
        if (!res.ok) {
          setErrorMsg("Gagal menghapus dari koleksi.");
          return;
        }
        setSaved(false);
        setBookmarkId(null);
      } else {
        const res = await fetch("/api/v1/bookmarks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target_type: targetType,
            target_id: targetId,
          }),
        });
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          data?: { id?: string };
          error?: { message?: string };
        } | null;
        if (!res.ok || !json?.success) {
          setErrorMsg(json?.error?.message ?? "Gagal menyimpan ke koleksi.");
          return;
        }
        setSaved(true);
        setBookmarkId(json.data?.id ?? null);
      }
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui koleksi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        aria-pressed={saved}
        onClick={() => void handleToggle()}
        className={
          saved
            ? "ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-primary bg-primary/10 px-4 text-sm font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
            : "ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary disabled:opacity-50"
        }
      >
        {saved ? (
          <>
            <BookmarkCheck size={16} aria-hidden="true" />
            <span>{busy ? "Memproses..." : "Tersimpan di Koleksi"}</span>
          </>
        ) : (
          <>
            <Bookmark size={16} aria-hidden="true" />
            <span>
              {busy ? "Menyimpan..." : (label ?? "Simpan ke Koleksi")}
            </span>
          </>
        )}
      </button>
      {errorMsg && (
        <span role="alert" className="text-xs text-destructive">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
