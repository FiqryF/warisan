"use client";

import { useState, type SubmitEvent } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";
import type { AccountStatus } from "../schemas";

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

export function AdminUsersManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminUserItem[] }>) {
  const [items, setItems] = useState<AdminUserItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [nextStatus, setNextStatus] = useState<AccountStatus>("suspended");
  const [reason, setReason] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = items.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (statusFilter !== "all" && u.account_status !== statusFilter)
      return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  });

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
      setItems((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id ? { ...u, account_status: nextStatus } : u,
        ),
      );
      setNotice(
        `Status akun "${selectedUser.full_name}" berhasil diperbarui menjadi ${nextStatus} dan tercatat di audit log.`,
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
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="admin-user-search" className="sr-only">
          Cari nama atau email pengguna
        </label>
        <input
          id="admin-user-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau email..."
          className="ui-focus min-h-11 min-w-0 flex-1 basis-56 rounded-lg border border-input bg-background px-3 text-sm"
        />
        <label htmlFor="admin-user-role" className="sr-only">
          Filter peran
        </label>
        <select
          id="admin-user-role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Peran</option>
          <option value="user">User</option>
          <option value="partner">Partner</option>
          <option value="admin">Admin</option>
        </select>
        <label htmlFor="admin-user-status" className="sr-only">
          Filter status akun
        </label>
        <select
          id="admin-user-status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="suspended">Ditangguhkan</option>
          <option value="deactivated">Dinonaktifkan</option>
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

      {selectedUser && (
        <Card className="grid gap-4 border-primary/40 bg-surface-sage p-5">
          <div className="flex items-center gap-2 text-primary">
            <ShieldAlert size={18} aria-hidden="true" />
            <h2 className="font-display text-base font-bold">
              Tindakan Sensitif: Ubah Status Akun &quot;{selectedUser.full_name}
              &quot;
            </h2>
          </div>
          <form
            onSubmit={(e) => void handleStatusSubmit(e)}
            className="grid gap-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <label
                  htmlFor="target-status"
                  className="text-xs font-semibold"
                >
                  Status Baru
                </label>
                <select
                  id="target-status"
                  value={nextStatus}
                  onChange={(e) =>
                    setNextStatus(e.target.value as AccountStatus)
                  }
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="active">Aktif (active)</option>
                  <option value="suspended">Tangguhkan (suspended)</option>
                  <option value="deactivated">Nonaktifkan (deactivated)</option>
                </select>
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="admin-reauth-pw"
                  className="text-xs font-semibold"
                >
                  Konfirmasi Kata Sandi Admin (Reauthentication)
                </label>
                <input
                  id="admin-reauth-pw"
                  type="password"
                  required
                  minLength={6}
                  value={reauthPassword}
                  onChange={(e) => setReauthPassword(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid gap-1">
              <label htmlFor="status-reason" className="text-xs font-semibold">
                Alasan Administratif (wajib untuk audit log)
              </label>
              <input
                id="status-reason"
                required
                minLength={5}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy}
                className="ui-focus min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Memproses..." : "Konfirmasi Perubahan Status"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="ui-focus min-h-11 rounded-full border border-border bg-background px-5 text-sm font-semibold"
              >
                Batal
              </button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="Tidak ada pengguna yang cocok">
          <p>
            Ubah kata kunci atau filter peran/status untuk melihat data lain.
          </p>
        </EmptyState>
      ) : (
        <ul
          className="admin-records rounded-xl border border-border bg-background"
          role="list"
          aria-label="Direktori pengguna"
        >
          {filtered.map((u) => (
            <li
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="grid min-w-0 gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-primary">
                    {u.full_name}
                  </span>
                  {u.role && (
                    <Badge className="bg-surface-sage text-primary">
                      {u.role}
                    </Badge>
                  )}
                  {u.account_status && (
                    <Badge className="border border-border bg-background text-foreground">
                      {u.account_status_label || u.account_status}
                    </Badge>
                  )}
                  {u.is_official_admin && (
                    <Badge className="bg-primary text-primary-foreground">
                      Admin Resmi Terlindungi
                    </Badge>
                  )}
                </div>
                <p className="break-words text-xs text-muted-foreground">
                  {u.email} · Bergabung{" "}
                  {(u.created_at ?? "").slice(0, 10) || "—"}
                  {u.partner_status
                    ? ` · Status Mitra: ${u.partner_status}`
                    : ""}
                </p>
              </div>
              {!u.is_official_admin && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(u);
                    setNextStatus(
                      u.account_status === "active" ? "suspended" : "active",
                    );
                  }}
                  className="ui-focus admin-outline-link"
                >
                  Kelola Status
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
