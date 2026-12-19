"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export interface ModerationRowItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly status: string;
  readonly status_label: string;
  readonly meta?: string;
}

export function AdminModerationBoard({
  endpoint,
  mode,
  initialItems,
  emptyTitle,
}: Readonly<{
  endpoint: string;
  mode: "publication" | "review";
  initialItems: readonly ModerationRowItem[];
  emptyTitle: string;
}>) {
  const [items, setItems] = useState<ModerationRowItem[]>([...initialItems]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [reasonById, setReasonById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = items.filter(
    (it) => statusFilter === "all" || it.status === statusFilter,
  );

  async function runDecision(id: string, action: string) {
    const reason =
      (reasonById[id] ?? "").trim() || `Keputusan ${action} oleh Admin`;
    setBusyId(id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const url = mode === "review" ? `${endpoint}/${id}/status` : endpoint;
      const body =
        mode === "review"
          ? { status: action, reason }
          : { id, decision: action, reason };

      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { status?: string };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Keputusan moderasi gagal.");
        return;
      }
      const nextSt = json.data?.status ?? action;
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...it, status: nextSt, status_label: nextSt } : it,
        ),
      );
      setNotice(
        `Status item berhasil diperbarui menjadi "${nextSt}" dan tercatat di audit log.`,
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memproses moderasi.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="mod-status-filter" className="sr-only">
          Filter status moderasi
        </label>
        <select
          id="mod-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Status ({items.length})</option>
          {mode === "review" ? (
            <>
              <option value="pending">Menunggu Moderasi</option>
              <option value="published">Dipublikasikan</option>
              <option value="rejected">Ditolak</option>
              <option value="archived">Diarsipkan</option>
            </>
          ) : (
            <>
              <option value="pending_review">Menunggu Moderasi</option>
              <option value="draft">Draf</option>
              <option value="published">Dipublikasikan</option>
              <option value="rejected">Ditolak</option>
              <option value="archived">Diarsipkan</option>
            </>
          )}
        </select>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorMsg}
        </p>
      )}
      {notice && (
        <output className="flex items-center gap-2 rounded-lg border border-primary/30 bg-surface-sage p-3 text-sm text-primary">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{notice}</span>
        </output>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle}>
          <p>Ubah filter status untuk melihat item lainnya.</p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <li key={item.id}>
                <Card className="grid gap-3 bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-surface-sage text-primary">
                          {item.status_label}
                        </Badge>
                        {item.meta && (
                          <span className="stitch-mono text-xs text-muted-foreground">
                            {item.meta}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1 font-display text-base font-bold text-primary">
                        {item.title}
                      </h2>
                      <p className="text-xs text-foreground">{item.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`Catatan moderasi untuk ${item.title}`}
                      placeholder="Catatan moderasi (opsional)..."
                      value={reasonById[item.id] ?? ""}
                      onChange={(e) =>
                        setReasonById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      className="ui-focus min-h-10 flex-1 rounded-lg border border-input bg-background px-3 text-xs"
                    />
                    {mode === "review" ? (
                      <>
                        {item.status !== "published" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runDecision(item.id, "published")
                            }
                            className="ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                          >
                            Terbitkan
                          </button>
                        )}
                        {item.status !== "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runDecision(item.id, "rejected")
                            }
                            className="ui-focus min-h-10 rounded-full border border-destructive px-4 text-xs font-semibold text-destructive disabled:opacity-50"
                          >
                            Tolak
                          </button>
                        )}
                        {item.status !== "archived" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runDecision(item.id, "archived")
                            }
                            className="ui-focus min-h-10 rounded-full border border-border px-4 text-xs font-semibold"
                          >
                            Arsipkan
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {(item.status === "pending_review" ||
                          item.status === "draft") && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void runDecision(item.id, "publish")
                              }
                              className="ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                            >
                              Setujui &amp; Publikasikan
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void runDecision(item.id, "reject")
                              }
                              className="ui-focus min-h-10 rounded-full border border-destructive px-4 text-xs font-semibold text-destructive disabled:opacity-50"
                            >
                              Tolak / Revisi
                            </button>
                          </>
                        )}
                        {item.status === "published" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void runDecision(item.id, "archive")}
                            className="ui-focus min-h-10 rounded-full border border-border px-4 text-xs font-semibold"
                          >
                            Arsipkan
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
