"use client";

import { useMemo, useState, type SubmitEvent } from "react";
import { RotateCcw, Star } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import {
  AdminConfirmDialog,
  AdminFeedbackBanner,
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

export interface ModerationRowItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly status: string;
  readonly status_label: string;
  readonly meta?: string;
  readonly category?: string;
  readonly itemType?: string;
  readonly rating?: number;
  readonly dateLabel?: string;
  readonly reviewerName?: string;
}

type SortKey = "title" | "status" | "category" | "rating" | "date";

const MODERATION_STATUS_LABELS: Record<string, string> = {
  draft: "Draf",
  pending: "Menunggu Moderasi",
  pending_review: "Menunggu Moderasi",
  published: "Dipublikasikan",
  rejected: "Ditolak",
  archived: "Diarsipkan",
};

const ACTION_LABELS: Record<string, string> = {
  publish: "Setujui & Publikasikan",
  published: "Terbitkan Ulasan",
  reject: "Tolak / Minta Revisi",
  rejected: "Tolak Ulasan",
  archive: "Arsipkan",
  archived: "Arsipkan Ulasan",
  restore_draft: "Kembalikan ke Draf",
};

function statusBadgeClass(status: string): string {
  if (status === "published") return "admin-badge-success";
  if (status === "pending" || status === "pending_review")
    return "admin-badge-gold";
  if (status === "rejected") return "admin-badge-danger";
  return "admin-badge-neutral";
}

export function AdminModerationBoard({
  endpoint,
  mode,
  layout = "table",
  initialItems,
  emptyTitle,
  typeOptions,
}: Readonly<{
  endpoint: string;
  mode: "publication" | "review";
  layout?: "table" | "reviews";
  initialItems: readonly ModerationRowItem[];
  emptyTitle: string;
  typeOptions?: readonly { value: string; label: string }[];
}>) {
  const [items, setItems] = useState<ModerationRowItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>(
    layout === "reviews" ? "date" : "status",
  );
  const [sortDir, setSortDir] = useState<SortDirection>(
    layout === "reviews" ? "desc" : "asc",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pendingAction, setPendingAction] = useState<{
    item: ModerationRowItem;
    action: string;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tabs =
    mode === "review"
      ? [
          { value: "all", label: "Semua" },
          { value: "pending", label: "Menunggu" },
          { value: "published", label: "Dipublikasikan" },
          { value: "rejected", label: "Ditolak" },
          { value: "archived", label: "Diarsipkan" },
        ]
      : [
          { value: "all", label: "Semua" },
          { value: "pending_review", label: "Menunggu" },
          { value: "draft", label: "Draf" },
          { value: "published", label: "Dipublikasikan" },
          { value: "rejected", label: "Ditolak" },
          { value: "archived", label: "Diarsipkan" },
        ];

  const countByStatus = (value: string) =>
    value === "all"
      ? items.length
      : items.filter((it) => it.status === value).length;

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    ratingFilter !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "rating" || key === "date" ? "desc" : "asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((it) => {
      if (statusFilter !== "all" && it.status !== statusFilter) return false;
      if (typeFilter !== "all" && it.itemType !== typeFilter) return false;
      if (ratingFilter !== "all" && typeof it.rating === "number") {
        if (ratingFilter === "5" && it.rating !== 5) return false;
        if (ratingFilter === "4" && it.rating !== 4) return false;
        if (ratingFilter === "low" && it.rating > 3) return false;
      }
      if (!q) return true;
      return (
        (it.title ?? "").toLowerCase().includes(q) ||
        (it.subtitle ?? "").toLowerCase().includes(q) ||
        (it.meta ?? "").toLowerCase().includes(q) ||
        (it.category ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    const statusOrder: Record<string, number> = {
      pending_review: 0,
      pending: 0,
      draft: 1,
      published: 2,
      rejected: 3,
      archived: 4,
    };
    return [...list].sort((a, b) => {
      if (sortKey === "status") {
        return (
          ((statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9)) * mult
        );
      }
      if (sortKey === "rating") {
        return ((a.rating ?? 0) - (b.rating ?? 0)) * mult;
      }
      if (sortKey === "date") {
        return (a.dateLabel ?? "").localeCompare(b.dateLabel ?? "") * mult;
      }
      if (sortKey === "category") {
        return (
          (a.category ?? a.meta ?? "").localeCompare(
            b.category ?? b.meta ?? "",
            "id",
          ) * mult
        );
      }
      return (a.title ?? "").localeCompare(b.title ?? "", "id") * mult;
    });
  }, [items, search, statusFilter, typeFilter, ratingFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  const avgRating = useMemo(() => {
    const rated = items.filter((it) => typeof it.rating === "number");
    if (rated.length === 0) return null;
    return (
      rated.reduce((sum, it) => sum + (it.rating ?? 0), 0) / rated.length
    ).toFixed(1);
  }, [items]);

  async function confirmDecision(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pendingAction) return;
    const { item, action } = pendingAction;
    const finalReason = reason.trim() || `Keputusan ${action} oleh Admin`;
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const url =
        mode === "review" ? `${endpoint}/${item.id}/status` : endpoint;
      const body =
        mode === "review"
          ? { status: action, reason: finalReason }
          : { id: item.id, decision: action, reason: finalReason };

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
      const nextLabel = MODERATION_STATUS_LABELS[nextSt] ?? nextSt;
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id
            ? { ...it, status: nextSt, status_label: nextLabel }
            : it,
        ),
      );
      setNotice(
        `Status "${item.title}" berhasil diperbarui menjadi ${nextLabel} dan tercatat di audit log.`,
      );
      setPendingAction(null);
      setReason("");
    } catch {
      setErrorMsg("Gangguan jaringan saat memproses moderasi.");
    } finally {
      setBusy(false);
    }
  }

  function openActionDialog(item: ModerationRowItem, action: string) {
    setErrorMsg(null);
    setNotice(null);
    setReason("");
    setPendingAction({ item, action });
  }

  function renderActionButtons(item: ModerationRowItem) {
    if (mode === "review") {
      return (
        <div className="flex flex-wrap justify-end gap-1.5">
          {item.status !== "published" && (
            <button
              type="button"
              onClick={() => openActionDialog(item, "published")}
              className="ui-focus admin-btn-primary"
            >
              Terbitkan
            </button>
          )}
          {item.status !== "rejected" && (
            <button
              type="button"
              onClick={() => openActionDialog(item, "rejected")}
              className="ui-focus admin-btn-danger"
            >
              Tolak
            </button>
          )}
          {item.status !== "archived" && (
            <button
              type="button"
              onClick={() => openActionDialog(item, "archived")}
              className="ui-focus admin-outline-link"
            >
              Arsipkan
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-wrap justify-end gap-1.5">
        {(item.status === "pending_review" || item.status === "draft") && (
          <>
            <button
              type="button"
              onClick={() => openActionDialog(item, "publish")}
              className="ui-focus admin-btn-primary"
            >
              Publikasikan
            </button>
            <button
              type="button"
              onClick={() => openActionDialog(item, "reject")}
              className="ui-focus admin-btn-danger"
            >
              Tolak
            </button>
          </>
        )}
        {item.status === "rejected" && (
          <button
            type="button"
            onClick={() => openActionDialog(item, "restore_draft")}
            className="ui-focus admin-outline-link"
          >
            Kembalikan ke Draf
          </button>
        )}
        {item.status === "published" && (
          <button
            type="button"
            onClick={() => openActionDialog(item, "archive")}
            className="ui-focus admin-outline-link"
          >
            Arsipkan
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {layout === "reviews" && (
        <dl className="admin-kpi-strip" aria-label="Ringkasan moderasi ulasan">
          <div className="admin-kpi-card">
            <dt>Total ulasan</dt>
            <dd>{items.length}</dd>
          </div>
          <div className="admin-kpi-card">
            <dt>Menunggu tinjauan</dt>
            <dd>{countByStatus("pending")}</dd>
          </div>
          <div className="admin-kpi-card">
            <dt>Dipublikasikan</dt>
            <dd>{countByStatus("published")}</dd>
          </div>
          <div className="admin-kpi-card">
            <dt>Rata-rata rating</dt>
            <dd>{avgRating ? `${avgRating} / 5` : "—"}</dd>
          </div>
        </dl>
      )}

      <div
        role="group"
        aria-label="Filter cepat status moderasi"
        className="admin-tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className="ui-focus admin-tab"
            aria-pressed={statusFilter === tab.value}
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
          >
            <span>{tab.label}</span>
            <span className="admin-tab-count">{countByStatus(tab.value)}</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <label htmlFor="mod-search" className="sr-only">
          Cari item moderasi
        </label>
        <input
          id="mod-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari judul, deskripsi, atau metadata..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        {typeOptions && typeOptions.length > 0 && (
          <>
            <label htmlFor="mod-type-filter" className="sr-only">
              Filter jenis kegiatan
            </label>
            <select
              id="mod-type-filter"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="admin-input"
            >
              <option value="all">Semua Jenis</option>
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </>
        )}
        {layout === "reviews" && (
          <>
            <label htmlFor="mod-rating-filter" className="sr-only">
              Filter rating ulasan
            </label>
            <select
              id="mod-rating-filter"
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setPage(1);
              }}
              className="admin-input"
            >
              <option value="all">Semua Rating</option>
              <option value="5">Bintang 5</option>
              <option value="4">Bintang 4</option>
              <option value="low">Bintang 1–3</option>
            </select>
          </>
        )}
        {layout === "reviews" && (
          <>
            <label htmlFor="mod-review-sort" className="sr-only">
              Urutkan ulasan
            </label>
            <select
              id="mod-review-sort"
              value={`${sortKey}-${sortDir}`}
              onChange={(e) => {
                const [k, d] = e.target.value.split("-") as [
                  SortKey,
                  SortDirection,
                ];
                setSortKey(k);
                setSortDir(d);
                setPage(1);
              }}
              className="admin-input"
            >
              <option value="date-desc">Terbaru</option>
              <option value="rating-desc">Rating Tertinggi</option>
              <option value="rating-asc">Rating Terendah</option>
              <option value="status-asc">Status</option>
            </select>
          </>
        )}
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setTypeFilter("all");
              setRatingFilter("all");
              setPage(1);
            }}
            className="ui-focus admin-outline-link"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Atur ulang
          </button>
        )}
      </div>

      <AdminFeedbackBanner
        error={errorMsg}
        notice={notice}
        onDismissError={() => setErrorMsg(null)}
        onDismissNotice={() => setNotice(null)}
      />

      {sorted.length === 0 ? (
        <EmptyState title={emptyTitle}>
          <p className="text-sm text-muted-foreground">
            Ubah filter status atau kata kunci untuk melihat item lainnya.
          </p>
        </EmptyState>
      ) : layout === "reviews" ? (
        <>
          <ul className="admin-panel divide-y divide-border overflow-hidden">
            {paged.map((item) => (
              <li
                key={item.id}
                className="grid gap-3 p-4 transition-colors hover:bg-surface-warm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status && (
                        <span
                          className={cn(
                            "admin-badge",
                            statusBadgeClass(item.status),
                          )}
                        >
                          {MODERATION_STATUS_LABELS[item.status] ??
                            item.status_label ??
                            item.status}
                        </span>
                      )}
                      {typeof item.rating === "number" && (
                        <span className="admin-badge admin-badge-gold">
                          <Star
                            size={11}
                            fill="currentColor"
                            aria-hidden="true"
                          />
                          {item.rating}/5
                        </span>
                      )}
                      {item.dateLabel && (
                        <span className="stitch-mono text-[11px] text-muted-foreground">
                          {item.dateLabel}
                        </span>
                      )}
                    </div>
                    <h2 className="font-semibold text-primary">{item.title}</h2>
                    {item.meta && (
                      <p className="text-xs text-muted-foreground">
                        {item.meta}
                      </p>
                    )}
                  </div>
                  {renderActionButtons(item)}
                </div>
                <blockquote className="border-l-2 border-[#c49a3c] bg-surface-warm px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                  {item.subtitle || "(Tidak ada komentar tertulis)"}
                </blockquote>
              </li>
            ))}
          </ul>
          <AdminPagination
            total={sorted.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="ulasan"
          />
        </>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[48rem]"
              aria-label="Tabel moderasi konten"
            >
              <thead>
                <tr>
                  <th aria-sort={ariaSortValue(sortKey === "title", sortDir)}>
                    <AdminSortButton
                      label="Judul & Ringkasan"
                      active={sortKey === "title"}
                      direction={sortDir}
                      onClick={() => toggleSort("title")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "category", sortDir)}
                  >
                    <AdminSortButton
                      label="Detail"
                      active={sortKey === "category"}
                      direction={sortDir}
                      onClick={() => toggleSort("category")}
                    />
                  </th>
                  <th aria-sort={ariaSortValue(sortKey === "status", sortDir)}>
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "status"}
                      direction={sortDir}
                      onClick={() => toggleSort("status")}
                    />
                  </th>
                  <th className="text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => (
                  <tr key={item.id}>
                    <td className="max-w-md">
                      <p className="font-semibold text-primary">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </td>
                    <td className="text-xs text-muted-foreground">
                      {item.category && (
                        <span className="block font-semibold text-foreground">
                          {item.category}
                        </span>
                      )}
                      <span>{item.meta}</span>
                    </td>
                    <td>
                      {item.status ? (
                        <span
                          className={cn(
                            "admin-badge",
                            statusBadgeClass(item.status),
                          )}
                        >
                          {MODERATION_STATUS_LABELS[item.status] ??
                            item.status_label ??
                            item.status}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="text-right">{renderActionButtons(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            total={sorted.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="entri"
          />
        </>
      )}

      <AdminConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => {
          setPendingAction(null);
          setReason("");
        }}
        tone={
          pendingAction?.action === "reject" ||
          pendingAction?.action === "rejected"
            ? "danger"
            : "default"
        }
        title={
          pendingAction
            ? `${ACTION_LABELS[pendingAction.action] ?? "Konfirmasi Moderasi"}: ${pendingAction.item.title}`
            : "Konfirmasi Moderasi"
        }
        description="Keputusan moderasi akan memperbarui status publikasi dan dicatat permanen di audit log."
      >
        {pendingAction && (
          <form
            onSubmit={(e) => void confirmDecision(e)}
            className="grid gap-3"
          >
            <div className="grid gap-1">
              <label
                htmlFor="mod-reason-input"
                className="text-xs font-semibold"
              >
                Catatan Moderasi (opsional)
              </label>
              <textarea
                id="mod-reason-input"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tambahkan konteks atau catatan revisi untuk audit log..."
                className="admin-input h-auto py-2.5"
              />
            </div>
            {errorMsg && (
              <p
                role="alert"
                className="rounded-md bg-[#fdeceb] px-3 py-2 text-xs font-medium text-[#8f1d18]"
              >
                {errorMsg}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  setReason("");
                }}
                className="ui-focus admin-outline-link"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className={
                  pendingAction.action === "reject" ||
                  pendingAction.action === "rejected"
                    ? "ui-focus admin-btn-danger-solid"
                    : "ui-focus admin-btn-primary"
                }
              >
                {busy
                  ? "Memproses..."
                  : (ACTION_LABELS[pendingAction.action] ?? "Konfirmasi")}
              </button>
            </div>
          </form>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
