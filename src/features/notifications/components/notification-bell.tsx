"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DiscoveryIcon } from "@/components/shared/discovery-ui";
import type { NotificationItem } from "../schemas";

export function NotificationBellMenu({
  inboxHref = "/notifikasi",
}: Readonly<{ inboxHref?: string }> = {}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  async function loadNotifications() {
    try {
      const res = await fetch("/api/v1/notifications?page_size=6", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        success?: boolean;
        data?: { items: NotificationItem[]; unread_count: number };
      };
      if (json.success && json.data) {
        setItems(json.data.items);
        setUnreadCount(json.data.unread_count);
      }
    } catch {
      // Ignore transient network errors in topbar bell
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/notifications?page_size=6", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            success?: boolean;
            data?: { items: NotificationItem[]; unread_count: number };
          } | null,
        ) => {
          if (!active) return;
          if (json?.success && json.data) {
            setItems(json.data.items);
            setUnreadCount(json.data.unread_count);
          }
        },
      )
      .catch(() => {
        // Ignore transient network errors in topbar bell
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkRead(id: string) {
    const res = await fetch(`/api/v1/notifications/${id}/read`, {
      method: "PATCH",
    }).catch(() => null);
    if (!res?.ok) return;
    setItems((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read_at: new Date().toISOString() } : n,
      ),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  return (
    <details
      className="user-menu user-notifications"
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) {
          void loadNotifications();
        }
      }}
    >
      <summary
        className="ui-focus relative"
        aria-label={
          unreadCount > 0
            ? `Notifikasi (${unreadCount} belum dibaca)`
            : "Notifikasi"
        }
      >
        <DiscoveryIcon name="notifications" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </summary>
      <div className="user-dropdown grid gap-2">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-xs font-bold text-primary">
            Notifikasi ({unreadCount} baru)
          </span>
          <Link
            href={inboxHref}
            onClick={(e) =>
              e.currentTarget.closest("details")?.removeAttribute("open")
            }
            className="ui-focus text-xs font-semibold text-primary underline"
          >
            Lihat Semua
          </Link>
        </div>

        {!loaded ? (
          <p className="text-xs text-muted-foreground">Memuat notifikasi...</p>
        ) : items.length === 0 ? (
          <p className="text-xs leading-5 text-muted-foreground">
            Belum ada notifikasi aktivitas terbaru.
          </p>
        ) : (
          <ul className="grid gap-1.5">
            {items.map((item) => (
              <li
                key={item.id}
                className={
                  item.read_at
                    ? "rounded-lg p-2 text-xs text-muted-foreground"
                    : "rounded-lg bg-surface-sage p-2 text-xs text-foreground"
                }
              >
                <Link
                  href={item.href ?? inboxHref}
                  onClick={(e) => {
                    if (!item.read_at) void handleMarkRead(item.id);
                    e.currentTarget.closest("details")?.removeAttribute("open");
                  }}
                  className="ui-focus block"
                >
                  <p className="font-semibold text-primary">{item.title}</p>
                  <p className="line-clamp-2 text-[11px] text-muted-foreground">
                    {item.message}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
