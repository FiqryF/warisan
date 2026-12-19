"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import type { BookmarkListItem, BookmarkTargetType } from "../schemas";

interface BookmarksWorkspaceProps {
  readonly initialItems: BookmarkListItem[];
}

const FILTER_TABS: Array<{
  readonly value: "all" | BookmarkTargetType;
  readonly label: string;
}> = [
  { value: "all", label: "Semua" },
  { value: "culture", label: "Arsip Budaya" },
  { value: "regeneration", label: "Program Regenerasi" },
  { value: "workshop", label: "Workshop" },
  { value: "course", label: "Bahasa Daerah" },
];

export function BookmarksWorkspace({ initialItems }: BookmarksWorkspaceProps) {
  const [items, setItems] = useState<BookmarkListItem[]>(initialItems);
  const [activeTab, setActiveTab] = useState<"all" | BookmarkTargetType>("all");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visible =
    activeTab === "all"
      ? items
      : items.filter((item) => item.target_type === activeTab);

  async function handleRemove(id: string) {
    setRemovingId(id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/bookmarks/${id}`, { method: "DELETE" });
      if (!res.ok) {
        setErrorMsg("Item gagal dihapus dari koleksi Anda.");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      setNotice("Item dihapus dari Koleksi Saya.");
    } catch {
      setErrorMsg("Gangguan jaringan saat menghapus item koleksi.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div
        role="tablist"
        aria-label="Filter jenis koleksi"
        className="flex flex-wrap gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const count =
            tab.value === "all"
              ? items.length
              : items.filter((i) => i.target_type === tab.value).length;
          const isSelected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.value)}
              className={
                isSelected
                  ? "ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                  : "ui-focus min-h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-primary"
              }
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {notice && (
        <output className="block rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2 text-xs font-medium text-primary">
          {notice}
        </output>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2 text-xs font-medium text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {visible.length === 0 ? (
        <Card className="grid justify-items-center gap-3 bg-surface-sage p-8 text-center">
          <Bookmark size={28} className="text-primary" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-primary">
            Belum ada konten tersimpan pada kategori ini
          </h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Simpan Arsip Budaya, Program Regenerasi, atau Katalog Workshop yang
            ingin Anda pelajari kembali. Penyimpanan koleksi bukan pendaftaran
            atau reservasi otomatis.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link
              href="/arsip-budaya"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Jelajahi Arsip Budaya
            </Link>
            <Link
              href="/pencarian"
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-semibold text-primary hover:bg-muted"
            >
              Buka Pencarian Global
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <Card
              key={item.id}
              className="flex flex-col justify-between gap-4 bg-background p-5"
            >
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>{item.badge}</Badge>
                  <span className="text-xs text-muted-foreground">
                    Disimpan{" "}
                    {new Date(item.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <h2 className="font-display text-base font-extrabold text-primary">
                  {item.title}
                </h2>
                <p className="text-xs text-muted-foreground">{item.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {item.available && item.href ? (
                  <Link
                    href={item.href}
                    className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline"
                  >
                    <span>Buka Detail</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Konten tidak lagi tersedia
                  </span>
                )}
                <button
                  type="button"
                  disabled={removingId === item.id}
                  onClick={() => void handleRemove(item.id)}
                  className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>
                    {removingId === item.id ? "Menghapus..." : "Hapus"}
                  </span>
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
