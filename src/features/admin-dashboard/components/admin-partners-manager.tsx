"use client";

import { useMemo, useState, type SubmitEvent } from "react";
import { FileText, RotateCcw, ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import {
  PARTNER_STATUS_LABELS,
  PARTNER_TYPE_LABELS,
} from "@/features/partners/schemas";
import { cn } from "@/lib/utils/cn";
import {
  AdminConfirmDialog,
  AdminFeedbackBanner,
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

interface AdminPartnerItem {
  readonly partner_id: string;
  readonly owner_name: string;
  readonly name: string;
  readonly type: string;
  readonly description: string;
  readonly region: string;
  readonly expertise: string;
  readonly is_demo: boolean;
  readonly partner_status: string;
  readonly partner_status_label: string;
  readonly latest_verification: {
    readonly id: string;
    readonly status: string;
    readonly has_document: boolean;
    readonly created_at: string;
  } | null;
}

type SortKey = "name" | "region" | "partner_status";

function partnerBadgeClass(status: string): string {
  if (status === "verified") return "admin-badge-success";
  if (status === "pending") return "admin-badge-gold";
  if (status === "rejected" || status === "suspended")
    return "admin-badge-danger";
  return "admin-badge-neutral";
}

function formatPartnerLabel(status: string, fallback?: string): string {
  return PARTNER_STATUS_LABELS[status] ?? fallback ?? status;
}

const STATUS_TABS = [
  { value: "all", label: "Semua" },
  { value: "pending", label: "Menunggu Verifikasi" },
  { value: "verified", label: "Terverifikasi" },
  { value: "rejected", label: "Ditolak" },
  { value: "suspended", label: "Ditangguhkan" },
] as const;

export function AdminPartnersManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminPartnerItem[] }>) {
  const [items, setItems] = useState<AdminPartnerItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("partner_status");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<AdminPartnerItem | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | "suspend">(
    "approve",
  );
  const [reason, setReason] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [docBusyId, setDocBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingItems = items.filter((p) => p.partner_status === "pending");
  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  function countForTab(val: string): number {
    if (val === "all") return items.length;
    return items.filter((p) => p.partner_status === val).length;
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((p) => {
      if (statusFilter !== "all" && p.partner_status !== statusFilter)
        return false;
      if (!q) return true;
      return (
        (p.name ?? "").toLowerCase().includes(q) ||
        (p.owner_name ?? "").toLowerCase().includes(q) ||
        (p.region ?? "").toLowerCase().includes(q) ||
        (p.expertise ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    const statusOrder: Record<string, number> = {
      pending: 0,
      verified: 1,
      suspended: 2,
      rejected: 3,
    };
    return [...list].sort((a, b) => {
      if (sortKey === "partner_status") {
        return (
          ((statusOrder[a.partner_status] ?? 9) -
            (statusOrder[b.partner_status] ?? 9)) *
          mult
        );
      }
      return (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult;
    });
  }, [items, search, statusFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function handleOpenDoc(verificationId: string) {
    setErrorMsg(null);
    setDocBusyId(verificationId);
    try {
      const res = await fetch(
        `/api/v1/admin/verifications/${verificationId}/decision`,
        { cache: "no-store" },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { signed_url: string };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success || !json.data?.signed_url) {
        setErrorMsg(json?.error?.message ?? "Dokumen privat gagal dibuka.");
        return;
      }
      globalThis.open(json.data.signed_url, "_blank", "noopener,noreferrer");
    } catch {
      setErrorMsg("Gangguan jaringan saat membuka tautan dokumen.");
    } finally {
      setDocBusyId(null);
    }
  }

  async function handleDecision(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected?.latest_verification) return;
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/admin/verifications/${selected.latest_verification.id}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason,
            reauth_password: reauthPassword,
          }),
        },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { partner_status: string; verification_status: string };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success || !json.data) {
        setErrorMsg(json?.error?.message ?? "Keputusan verifikasi gagal.");
        return;
      }
      const nextP = json.data.partner_status;
      const nextV = json.data.verification_status;
      const nextLabel = formatPartnerLabel(nextP);
      setItems((prev) =>
        prev.map((p) =>
          p.partner_id === selected.partner_id
            ? {
                ...p,
                partner_status: nextP,
                partner_status_label: nextLabel,
                latest_verification: p.latest_verification
                  ? { ...p.latest_verification, status: nextV }
                  : null,
              }
            : p,
        ),
      );
      setNotice(
        `Status mitra "${selected.name}" diperbarui menjadi ${nextLabel}, audit tercatat, dan notifikasi telah dikirim.`,
      );
      setSelected(null);
      setReason("");
      setReauthPassword("");
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan keputusan verifikasi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      {pendingItems.length > 0 && (
        <section
          aria-label="Antrean prioritas verifikasi mitra"
          className="admin-panel-gold grid gap-3 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="admin-section-title text-[#7a5610]">
              {pendingItems.length} pengajuan menunggu keputusan verifikasi
            </h2>
            <span className="admin-badge admin-badge-gold">Prioritas</span>
          </div>
          <ul className="grid gap-2">
            {pendingItems.slice(0, 3).map((p) => (
              <li
                key={p.partner_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e6d19a] bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-primary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Pemohon: {p.owner_name} · {p.region} · {p.expertise}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.latest_verification?.has_document && (
                    <button
                      type="button"
                      disabled={docBusyId === p.latest_verification.id}
                      onClick={() =>
                        void handleOpenDoc(p.latest_verification!.id)
                      }
                      className="ui-focus admin-outline-link"
                    >
                      <FileText size={13} aria-hidden="true" />
                      {docBusyId === p.latest_verification.id
                        ? "Membuka..."
                        : "Dokumen (60 dtk)"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNotice(null);
                      setReason("");
                      setReauthPassword("");
                      setSelected(p);
                      setDecision("approve");
                    }}
                    className="ui-focus admin-btn-primary"
                  >
                    Tinjau &amp; Putuskan
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div role="group" aria-label="Filter status mitra" className="admin-tabs">
        {STATUS_TABS.map((tab) => (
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
            <span className="admin-tab-count">{countForTab(tab.value)}</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <label htmlFor="admin-partner-search" className="sr-only">
          Cari mitra, pemohon, wilayah, atau keahlian
        </label>
        <input
          id="admin-partner-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari nama mitra, pemohon, wilayah, atau keahlian..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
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
        <EmptyState title="Belum ada data mitra atau pengajuan">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter status untuk melihat data lainnya."
              : "Pengajuan Mitra Budaya dari pengguna akan tampil pada antrean ini."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[50rem]"
              aria-label="Direktori mitra budaya"
            >
              <thead>
                <tr>
                  <th aria-sort={ariaSortValue(sortKey === "name", sortDir)}>
                    <AdminSortButton
                      label="Mitra & Pemohon"
                      active={sortKey === "name"}
                      direction={sortDir}
                      onClick={() => toggleSort("name")}
                    />
                  </th>
                  <th aria-sort={ariaSortValue(sortKey === "region", sortDir)}>
                    <AdminSortButton
                      label="Jenis & Wilayah"
                      active={sortKey === "region"}
                      direction={sortDir}
                      onClick={() => toggleSort("region")}
                    />
                  </th>
                  <th>Keahlian</th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "partner_status",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "partner_status"}
                      direction={sortDir}
                      onClick={() => toggleSort("partner_status")}
                    />
                  </th>
                  <th>Dokumen</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((p) => {
                  const canReviewPending =
                    p.latest_verification?.status === "pending";
                  const canSuspend =
                    Boolean(p.latest_verification) &&
                    p.partner_status === "verified" &&
                    !canReviewPending;

                  return (
                    <tr key={p.partner_id}>
                      <td>
                        <div className="grid gap-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-primary">
                              {p.name}
                            </span>
                            {p.is_demo && (
                              <span className="admin-badge admin-badge-neutral">
                                Data uji
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Pemohon: {p.owner_name}
                          </span>
                        </div>
                      </td>
                      <td className="text-xs">
                        <span className="block font-medium text-foreground">
                          {PARTNER_TYPE_LABELS[p.type] ?? p.type}
                        </span>
                        <span className="text-muted-foreground">
                          {p.region}
                        </span>
                      </td>
                      <td className="text-xs text-foreground">{p.expertise}</td>
                      <td>
                        <span
                          className={cn(
                            "admin-badge",
                            partnerBadgeClass(p.partner_status),
                          )}
                        >
                          {formatPartnerLabel(
                            p.partner_status,
                            p.partner_status_label,
                          )}
                        </span>
                      </td>
                      <td>
                        {p.latest_verification?.has_document ? (
                          <button
                            type="button"
                            disabled={docBusyId === p.latest_verification.id}
                            onClick={() =>
                              void handleOpenDoc(p.latest_verification!.id)
                            }
                            className="ui-focus admin-text-link text-xs"
                          >
                            <FileText size={13} aria-hidden="true" />
                            {docBusyId === p.latest_verification.id
                              ? "Membuka..."
                              : "Tinjau (60 dtk)"}
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Tanpa berkas
                          </span>
                        )}
                      </td>
                      <td className="text-right">
                        {canReviewPending ? (
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setNotice(null);
                              setReason("");
                              setReauthPassword("");
                              setSelected(p);
                              setDecision("approve");
                            }}
                            className="ui-focus admin-btn-primary"
                          >
                            Putuskan
                          </button>
                        ) : canSuspend ? (
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setNotice(null);
                              setReason("");
                              setReauthPassword("");
                              setSelected(p);
                              setDecision("suspend");
                            }}
                            className="ui-focus admin-btn-danger"
                          >
                            Tangguhkan
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Selesai
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminPagination
            total={sorted.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="mitra"
          />
        </>
      )}

      <AdminConfirmDialog
        open={Boolean(selected?.latest_verification)}
        onClose={() => {
          setSelected(null);
          setReason("");
          setReauthPassword("");
        }}
        tone={decision === "approve" ? "default" : "danger"}
        title={
          selected ? `Keputusan Mitra: ${selected.name}` : "Keputusan Mitra"
        }
        description="Keputusan atomik mencatat peninjau, waktu WIB, audit log, dan mengirim notifikasi ke pemohon."
      >
        {selected?.latest_verification && (
          <form
            onSubmit={(e) => void handleDecision(e)}
            className="grid gap-3.5"
          >
            {selected.description && (
              <p className="rounded-lg bg-surface-warm p-3 text-xs leading-5 text-foreground">
                {selected.description}
              </p>
            )}
            <div className="flex items-start gap-2 rounded-lg border border-[#e6d19a] bg-[#fbf4e4] p-3 text-xs text-[#7a5610]">
              <ShieldAlert
                size={15}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Konfirmasi ulang kata sandi Admin diperlukan untuk tindakan
                verifikasi atau penangguhan mitra.
              </span>
            </div>
            <div className="grid gap-1">
              <label htmlFor="partner-dec" className="text-xs font-semibold">
                Keputusan
              </label>
              <select
                id="partner-dec"
                value={decision}
                onChange={(e) =>
                  setDecision(
                    e.target.value as "approve" | "reject" | "suspend",
                  )
                }
                className="admin-input w-full"
              >
                {selected.latest_verification.status === "pending" && (
                  <>
                    <option value="approve">
                      Setujui &amp; Promosikan ke Partner Terverifikasi
                    </option>
                    <option value="reject">Tolak Pengajuan</option>
                  </>
                )}
                {selected.partner_status === "verified" && (
                  <option value="suspend">Tangguhkan Mitra</option>
                )}
              </select>
            </div>
            <div className="grid gap-1">
              <label htmlFor="partner-reason" className="text-xs font-semibold">
                Alasan Keputusan (min. 5 karakter)
              </label>
              <input
                id="partner-reason"
                required
                minLength={5}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Catatan keputusan untuk pemohon & audit log..."
                className="admin-input w-full"
              />
            </div>
            <div className="grid gap-1">
              <label htmlFor="partner-reauth" className="text-xs font-semibold">
                Konfirmasi Kata Sandi Admin
              </label>
              <input
                id="partner-reauth"
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                className="admin-input w-full"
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
                  setSelected(null);
                  setReason("");
                  setReauthPassword("");
                }}
                className="ui-focus admin-outline-link"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className={
                  decision === "approve"
                    ? "ui-focus admin-btn-primary"
                    : "ui-focus admin-btn-danger-solid"
                }
              >
                {busy ? "Memproses..." : "Simpan Keputusan"}
              </button>
            </div>
          </form>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
