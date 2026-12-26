"use client";

import { useMemo, useState, type SubmitEvent } from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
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

export interface AdminCompetencyItem {
  readonly id: string;
  readonly skill_name: string;
  readonly level: string;
  readonly status: string;
  readonly validated_at: string;
  readonly learner_name: string;
  readonly mentor_name: string;
  readonly program_title: string;
  readonly evaluation_score: number | null;
  readonly evaluation_result: string | null;
}

type SortKey = "skill_name" | "learner_name" | "validated_at" | "status";

const VALIDATION_STATUS_LABELS: Record<string, string> = {
  validated: "Valid",
  valid: "Valid",
  revoked: "Dicabut",
};

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

function formatDateSafe(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value.slice(0, 10)
    : dateFormat.format(parsed);
}

export function AdminCompetenciesManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminCompetencyItem[] }>) {
  const [items, setItems] = useState<AdminCompetencyItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("validated_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<AdminCompetencyItem | null>(null);
  const [reason, setReason] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const revokedCount = items.filter((i) => i.status === "revoked").length;
  const validCount = items.length - revokedCount;
  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "validated_at" ? "desc" : "asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter === "valid" && item.status === "revoked") return false;
      if (statusFilter === "revoked" && item.status !== "revoked") return false;
      if (!q) return true;
      return (
        (item.skill_name ?? "").toLowerCase().includes(q) ||
        (item.learner_name ?? "").toLowerCase().includes(q) ||
        (item.mentor_name ?? "").toLowerCase().includes(q) ||
        (item.program_title ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort(
      (a, b) => (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult,
    );
  }, [items, search, statusFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function handleRevoke(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/competencies/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revoke",
          reason,
          reauth_password: reauthPassword,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(
          json?.error?.message ?? "Gagal mencabut validasi kompetensi.",
        );
        return;
      }
      setItems((prev) =>
        prev.map((it) =>
          it.id === selected.id ? { ...it, status: "revoked" } : it,
        ),
      );
      setNotice(
        `Validasi "${selected.skill_name}" milik ${selected.learner_name} berhasil dicabut dan tercatat di audit log.`,
      );
      setSelected(null);
      setReason("");
      setReauthPassword("");
    } catch {
      setErrorMsg("Gangguan jaringan saat mencabut validasi kompetensi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <dl
        className="admin-kpi-strip"
        aria-label="Ringkasan validasi kompetensi"
      >
        <div className="admin-kpi-card">
          <dt>Total validasi</dt>
          <dd>{items.length}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Aktif / valid</dt>
          <dd>{validCount}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Dicabut</dt>
          <dd>{revokedCount}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Program terkait</dt>
          <dd>{new Set(items.map((i) => i.program_title)).size}</dd>
        </div>
      </dl>

      <div className="admin-toolbar">
        <label htmlFor="comp-search" className="sr-only">
          Cari kompetensi, peserta, mentor, atau program
        </label>
        <input
          id="comp-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari keterampilan, peserta, mentor, atau program..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="comp-status" className="sr-only">
          Filter status validasi
        </label>
        <select
          id="comp-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Status ({items.length})</option>
          <option value="valid">Valid ({validCount})</option>
          <option value="revoked">Dicabut ({revokedCount})</option>
        </select>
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
        <EmptyState title="Belum ada validasi kompetensi tercatat">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter status untuk melihat data lainnya."
              : "Validasi keterampilan yang diterbitkan mentor Program Regenerasi akan tampil di sini untuk pengawasan kualitas."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[48rem]"
              aria-label="Buku besar validasi kompetensi"
            >
              <thead>
                <tr>
                  <th
                    aria-sort={ariaSortValue(sortKey === "skill_name", sortDir)}
                  >
                    <AdminSortButton
                      label="Keterampilan & Program"
                      active={sortKey === "skill_name"}
                      direction={sortDir}
                      onClick={() => toggleSort("skill_name")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "learner_name",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Peserta & Mentor"
                      active={sortKey === "learner_name"}
                      direction={sortDir}
                      onClick={() => toggleSort("learner_name")}
                    />
                  </th>
                  <th>Level &amp; Skor</th>
                  <th aria-sort={ariaSortValue(sortKey === "status", sortDir)}>
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "status"}
                      direction={sortDir}
                      onClick={() => toggleSort("status")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "validated_at",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Divalidasi"
                      active={sortKey === "validated_at"}
                      direction={sortDir}
                      onClick={() => toggleSort("validated_at")}
                    />
                  </th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => {
                  const isRevoked = item.status === "revoked";
                  return (
                    <tr key={item.id}>
                      <td>
                        <p className="font-semibold text-primary">
                          {item.skill_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.program_title}
                        </p>
                      </td>
                      <td className="text-xs">
                        <span className="block font-medium text-foreground">
                          {item.learner_name}
                        </span>
                        <span className="text-muted-foreground">
                          Mentor: {item.mentor_name}
                        </span>
                      </td>
                      <td className="stitch-mono text-xs text-muted-foreground">
                        {item.level}
                        {item.evaluation_score !== null
                          ? ` · ${item.evaluation_score}`
                          : ""}
                      </td>
                      <td>
                        <span
                          className={cn(
                            "admin-badge",
                            isRevoked
                              ? "admin-badge-danger"
                              : "admin-badge-success",
                          )}
                        >
                          {VALIDATION_STATUS_LABELS[item.status] ?? item.status}
                        </span>
                      </td>
                      <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateSafe(item.validated_at)}
                      </td>
                      <td className="text-right">
                        {isRevoked ? (
                          <span className="text-xs text-muted-foreground">
                            Dicabut
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setNotice(null);
                              setReason("");
                              setReauthPassword("");
                              setSelected(item);
                            }}
                            className="ui-focus admin-btn-danger"
                          >
                            Cabut
                          </button>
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
            itemLabel="validasi"
          />
        </>
      )}

      <AdminConfirmDialog
        open={Boolean(selected)}
        onClose={() => {
          setSelected(null);
          setReason("");
          setReauthPassword("");
        }}
        tone="danger"
        title={
          selected
            ? `Cabut Validasi: ${selected.skill_name}`
            : "Cabut Validasi Kompetensi"
        }
        description="Pencabutan administratif bersifat permanen pada portofolio peserta dan dicatat di audit log."
      >
        {selected && (
          <form onSubmit={(e) => void handleRevoke(e)} className="grid gap-3.5">
            <div className="flex items-start gap-2 rounded-lg border border-[#f3bbb7] bg-[#fdeceb] p-3 text-xs text-[#8f1d18]">
              <ShieldAlert
                size={15}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Anda akan mencabut validasi kompetensi milik{" "}
                <strong>{selected.learner_name}</strong> pada program{" "}
                <strong>{selected.program_title}</strong>.
              </span>
            </div>
            <div className="grid gap-1">
              <label htmlFor="comp-reason" className="text-xs font-semibold">
                Alasan Pencabutan (min. 10 karakter)
              </label>
              <input
                id="comp-reason"
                required
                minLength={10}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan alasan pencabutan untuk audit log..."
                className="admin-input w-full"
              />
            </div>
            <div className="grid gap-1">
              <label htmlFor="comp-reauth" className="text-xs font-semibold">
                Konfirmasi Kata Sandi Admin
              </label>
              <input
                id="comp-reauth"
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
                className="ui-focus admin-btn-danger-solid"
              >
                {busy ? "Memproses..." : "Konfirmasi Cabut Validasi"}
              </button>
            </div>
          </form>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
