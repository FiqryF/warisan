"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, Check, CheckCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import type { NotificationItem } from "../schemas";

interface NotificationsWorkspaceProps {
  readonly initialItems: NotificationItem[];
  readonly initialUnreadCount: number;
}

export function NotificationsWorkspace({
  initialItems,
  initialUnreadCount,
}: NotificationsWorkspaceProps) {
  const [items, setItems] = useState<NotificationItem[]>(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busyAll, setBusyAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visible =
    filter === "unread" ? items.filter((item) => !item.read_at) : items;

  async function handleMarkRead(id: string) {
    setErrorMsg(null);
    const res = await fetch(`/api/v1/notifications/${id}/read`, {
      method: "PATCH",
    }).catch(() => null);
    if (!res?.ok) {
      setErrorMsg("Gagal menandai notifikasi sebagai dibaca.");
      return;
    }
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: now } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function handleMarkAllRead() {
    setBusyAll(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/notifications/read-all", {
        method: "POST",
      });
      if (!res.ok) {
        setErrorMsg("Gagal menandai seluruh notifikasi sebagai dibaca.");
        return;
      }
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((n) => ({ ...n, read_at: n.read_at ?? now })),
      );
      setUnreadCount(0);
      setNotice("Seluruh notifikasi telah ditandai sebagai dibaca.");
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui notifikasi.");
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter notifikasi"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            onClick={() => setFilter("all")}
            className={
              filter === "all"
                ? "ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                : "ui-focus min-h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground"
            }
          >
            Semua ({items.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "unread"}
            onClick={() => setFilter("unread")}
            className={
              filter === "unread"
                ? "ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                : "ui-focus min-h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground"
            }
          >
            Belum Dibaca ({unreadCount})
          </button>
        </div>

        <button
          type="button"
          disabled={unreadCount === 0 || busyAll}
          onClick={() => void handleMarkAllRead()}
          className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-semibold text-primary hover:bg-muted disabled:opacity-50"
        >
          <CheckCheck size={14} aria-hidden="true" />
          <span>{busyAll ? "Memproses..." : "Tandai Semua Dibaca"}</span>
        </button>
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
        <Card className="grid justify-items-center gap-2 bg-surface-sage p-8 text-center">
          <Bell size={28} className="text-primary" aria-hidden="true" />
          <p className="font-display text-base font-extrabold text-primary">
            {filter === "unread"
              ? "Semua notifikasi sudah dibaca"
              : "Belum ada notifikasi aktivitas"}
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            Notifikasi otomatis muncul saat Anda mendaftar Program Regenerasi,
            memesan Workshop, menyelesaikan pembayaran Sandbox, atau mengajukan
            Mitra Budaya.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {visible.map((item) => (
            <Card
              key={item.id}
              className={
                item.read_at
                  ? "grid gap-2 bg-background p-4"
                  : "grid gap-2 border-primary/40 bg-surface-sage p-4"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!item.read_at && (
                    <Badge className="bg-primary text-primary-foreground">
                      Baru
                    </Badge>
                  )}
                  <h2 className="font-display text-sm font-extrabold text-primary">
                    {item.title}
                  </h2>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(item.created_at).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-sm text-foreground">{item.message}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {item.href && (
                  <Link
                    href={item.href}
                    className="ui-focus inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline"
                  >
                    <span>Buka Halaman Terkait</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                )}
                {!item.read_at && (
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(item.id)}
                    className="ui-focus inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    <Check size={13} aria-hidden="true" />
                    <span>Tandai Dibaca</span>
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
