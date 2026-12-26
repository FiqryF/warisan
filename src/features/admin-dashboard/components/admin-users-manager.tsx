"use client";

import { useMemo, useState, type SubmitEvent } from "react";
import { RotateCcw, Shield, ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import { ACCOUNT_STATUS_LABELS, type AccountStatus } from "../schemas";
import {
  AdminConfirmDialog,
  AdminFeedbackBanner,
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

interface AdminUserItem {
  readonly id: string;
  readonly full_name: string;
  readonly email: string;
  readonly role: string;
  readonly account_status: string;
  readonly account_status_label: string;
  readonly is_official_admin: boolean;
  readonly partner_status: string | null;
  readonly created_at: string;
}

type SortKey = "full_name" | "role" | "account_status" | "created_at";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  partner: "Mitra Budaya",
  user: "Pengguna",
};

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

function statusBadgeClass(status: string): string {
  if (status === "active") return "admin-badge-success";
  if (status === "suspended") return "admin-badge-warning";
  return "admin-badge-danger";
}

function roleBadgeClass(role: string): string {
  if (role === "admin") return "admin-badge-gold";
  if (role === "partner") return "admin-badge-success";
  return "admin-badge-neutral";
}

function formatDateSafe(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value.slice(0, 10)
    : dateFormat.format(parsed);
}

function initialsOf(name: string): string {
  return (
    (name ?? "")
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

export function AdminUsersManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminUserItem[] }>) {
  const [items, setItems] = useState<AdminUserItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [nextStatus, setNextStatus] = useState<AccountStatus>("suspended");
  const [reason, setReason] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeCount = items.filter((u) => u.account_status === "active").length;
  const partnerCount = items.filter((u) => u.role === "partner").length;
  const restrictedCount = items.filter(
    (u) => u.account_status !== "active",
  ).length;
  const hasFilters =
    search.trim().length > 0 || roleFilter !== "all" || statusFilter !== "all";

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
    const list = items.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.account_status !== statusFilter)
        return false;
      if (!q) return true;
      return (
        (u.full_name ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "created_at") {
        return (a.created_at ?? "").localeCompare(b.created_at ?? "") * mult;
      }
      return (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult;
    });
  }, [items, search, roleFilter, statusFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function handleStatusSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedUser) return;
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/users/${selectedUser.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account_status: nextStatus,
          reason,
          reauth_password: reauthPassword,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Status akun gagal diperbarui.");
        return;
      }
      const nextLabel = ACCOUNT_STATUS_LABELS[nextStatus] ?? nextStatus;
      setItems((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? {
                ...u,
                account_status: nextStatus,
                account_status_label: nextLabel,
              }
            : u,
        ),
      );
      setNotice(
        `Status akun "${selectedUser.full_name}" berhasil diperbarui menjadi ${nextLabel} dan tercatat di audit log.`,
      );
      setSelectedUser(null);
      setReason("");
      setReauthPassword("");
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status akun.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <dl className="admin-kpi-strip" aria-label="Ringkasan direktori pengguna">
        <div className="admin-kpi-card">
          <dt>Total akun</dt>
          <dd>{items.length}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Akun aktif</dt>
          <dd>{activeCount}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Akun mitra</dt>
          <dd>{partnerCount}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Dibatasi</dt>
          <dd>{restrictedCount}</dd>
        </div>
      </dl>

      <div className="admin-toolbar">
        <label htmlFor="admin-user-search" className="sr-only">
          Cari nama atau email pengguna
        </label>
        <input
          id="admin-user-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari nama atau email..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="admin-user-role" className="sr-only">
          Filter peran
        </label>
        <select
          id="admin-user-role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Peran</option>
          <option value="user">Pengguna (User)</option>
          <option value="partner">Mitra Budaya (Partner)</option>
          <option value="admin">Administrator (Admin)</option>
        </select>
        <label htmlFor="admin-user-status" className="sr-only">
          Filter status akun
        </label>
        <select
          id="admin-user-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="suspended">Ditangguhkan</option>
          <option value="deactivated">Dinonaktifkan</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("all");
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
        <EmptyState title="Tidak ada pengguna yang cocok">
          <p className="text-sm text-muted-foreground">
            Ubah kata kunci atau filter peran/status untuk melihat data lain.
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[46rem]"
              aria-label="Direktori pengguna platform"
            >
              <thead>
                <tr>
                  <th
                    aria-sort={ariaSortValue(sortKey === "full_name", sortDir)}
                  >
                    <AdminSortButton
                      label="Pengguna"
                      active={sortKey === "full_name"}
                      direction={sortDir}
                      onClick={() => toggleSort("full_name")}
                    />
                  </th>
                  <th aria-sort={ariaSortValue(sortKey === "role", sortDir)}>
                    <AdminSortButton
                      label="Peran"
                      active={sortKey === "role"}
                      direction={sortDir}
                      onClick={() => toggleSort("role")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "account_status",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "account_status"}
                      direction={sortDir}
                      onClick={() => toggleSort("account_status")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "created_at", sortDir)}
                  >
                    <AdminSortButton
                      label="Bergabung"
                      active={sortKey === "created_at"}
                      direction={sortDir}
                      onClick={() => toggleSort("created_at")}
                    />
                  </th>
                  <th className="text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="admin-row-avatar" aria-hidden="true">
                          {initialsOf(u.full_name)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-primary">
                              {u.full_name}
                            </span>
                            {u.is_official_admin && (
                              <span className="admin-badge admin-badge-gold">
                                <Shield size={11} aria-hidden="true" />
                                Admin Resmi
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="grid gap-1">
                        {u.role ? (
                          <span
                            className={cn(
                              "admin-badge",
                              roleBadgeClass(u.role),
                            )}
                          >
                            {ROLE_LABELS[u.role] ?? u.role}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                        {u.partner_status && (
                          <span className="text-[11px] text-muted-foreground">
                            Mitra: {u.partner_status}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {u.account_status ? (
                        <span
                          className={cn(
                            "admin-badge",
                            statusBadgeClass(u.account_status),
                          )}
                        >
                          {ACCOUNT_STATUS_LABELS[u.account_status] ??
                            u.account_status_label ??
                            u.account_status}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateSafe(u.created_at)}
                    </td>
                    <td className="text-right">
                      {u.is_official_admin ? (
                        <span className="text-xs text-muted-foreground">
                          Terlindungi
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg(null);
                            setNotice(null);
                            setReason("");
                            setReauthPassword("");
                            setSelectedUser(u);
                            setNextStatus(
                              u.account_status === "active"
                                ? "suspended"
                                : "active",
                            );
                          }}
                          className="ui-focus admin-outline-link"
                        >
                          Kelola Status
                        </button>
                      )}
                    </td>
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
            itemLabel="pengguna"
          />
        </>
      )}

      <AdminConfirmDialog
        open={Boolean(selectedUser)}
        onClose={() => {
          setSelectedUser(null);
          setReason("");
          setReauthPassword("");
        }}
        tone={nextStatus === "deactivated" ? "danger" : "warning"}
        title={
          selectedUser
            ? `Ubah Status Akun: ${selectedUser.full_name}`
            : "Ubah Status Akun"
        }
        description="Tindakan sensitif memerlukan alasan administratif dan konfirmasi ulang kata sandi Admin."
      >
        {selectedUser && (
          <form
            onSubmit={(e) => void handleStatusSubmit(e)}
            className="grid gap-3.5"
          >
            <div className="flex items-start gap-2.5 rounded-lg border border-[#e6d19a] bg-[#fbf4e4] p-3 text-xs text-[#7a5610]">
              <ShieldAlert
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Perubahan status <strong>{selectedUser.email}</strong> dicatat
                permanen di audit log dan mengirimkan notifikasi ke pengguna.
              </span>
            </div>
            <div className="grid gap-1">
              <label htmlFor="target-status" className="text-xs font-semibold">
                Status Baru
              </label>
              <select
                id="target-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as AccountStatus)}
                className="admin-input w-full"
              >
                <option value="active">Aktif</option>
                <option value="suspended">Ditangguhkan</option>
                <option value="deactivated">Dinonaktifkan</option>
              </select>
            </div>
            <div className="grid gap-1">
              <label htmlFor="status-reason" className="text-xs font-semibold">
                Alasan Administratif (min. 5 karakter)
              </label>
              <input
                id="status-reason"
                required
                minLength={5}
                placeholder="Contoh: Penangguhan sementara atas permintaan pemilik akun..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="admin-input w-full"
              />
            </div>
            <div className="grid gap-1">
              <label
                htmlFor="admin-reauth-pw"
                className="text-xs font-semibold"
              >
                Konfirmasi Kata Sandi Admin
              </label>
              <input
                id="admin-reauth-pw"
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
                  setSelectedUser(null);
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
                  nextStatus === "deactivated"
                    ? "ui-focus admin-btn-danger-solid"
                    : "ui-focus admin-btn-primary"
                }
              >
                {busy ? "Memproses..." : "Konfirmasi Perubahan"}
              </button>
            </div>
          </form>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
