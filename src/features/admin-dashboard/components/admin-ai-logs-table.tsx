"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import {
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

export interface AdminAiLogItem {
  readonly request_id: string;
  readonly status: string;
  readonly provider: string;
  readonly model_name: string;
  readonly latency_ms: number | null;
  readonly input_tokens: number | null;
  readonly output_tokens: number | null;
  readonly error_code: string | null;
  readonly feedback_rating: number | null;
  readonly created_at: string;
}

type SortKey = "created_at" | "latency_ms" | "status";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatWib(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value.slice(0, 16).replace("T", " ")
    : `${dateFormat.format(parsed)} WIB`;
}

function logBadgeClass(status: string): string {
  if (status === "success" || status === "completed")
    return "admin-badge-success";
  if (status === "rate_limited") return "admin-badge-gold";
  return "admin-badge-danger";
}

export function AdminAiLogsTable({
  initialLogs,
}: Readonly<{ initialLogs: readonly AdminAiLogItem[] }>) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "status" ? "asc" : "desc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialLogs.filter((log) => {
      if (statusFilter !== "all" && log.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (log.provider ?? "").toLowerCase().includes(q) ||
        (log.model_name ?? "").toLowerCase().includes(q) ||
        (log.error_code ?? "").toLowerCase().includes(q) ||
        (log.request_id ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "latency_ms") {
        return ((a.latency_ms ?? 0) - (b.latency_ms ?? 0)) * mult;
      }
      return (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "") * mult;
    });
  }, [initialLogs, search, statusFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="grid gap-4">
      <div className="admin-toolbar">
        <label htmlFor="ai-log-search" className="sr-only">
          Cari model, provider, atau kode error
        </label>
        <input
          id="ai-log-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari provider, model, kode error, atau ID permintaan..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="ai-log-status" className="sr-only">
          Filter status permintaan AI
        </label>
        <select
          id="ai-log-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Status ({initialLogs.length})</option>
          <option value="completed">Completed</option>
          <option value="success">Success</option>
          <option value="rate_limited">Rate Limited</option>
          <option value="failed">Failed</option>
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

      {sorted.length === 0 ? (
        <EmptyState title="Belum ada log permintaan AI">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter status untuk melihat log lain."
              : "Metadata permintaan Asisten Budaya AI akan tercatat di sini."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[46rem]"
              aria-label="Log metadata permintaan AI"
            >
              <thead>
                <tr>
                  <th aria-sort={ariaSortValue(sortKey === "status", sortDir)}>
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "status"}
                      direction={sortDir}
                      onClick={() => toggleSort("status")}
                    />
                  </th>
                  <th>Provider &amp; Model</th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "latency_ms", sortDir)}
                  >
                    <AdminSortButton
                      label="Latensi"
                      active={sortKey === "latency_ms"}
                      direction={sortDir}
                      onClick={() => toggleSort("latency_ms")}
                    />
                  </th>
                  <th>Token (In / Out)</th>
                  <th>Umpan Balik</th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "created_at", sortDir)}
                  >
                    <AdminSortButton
                      label="Waktu (WIB)"
                      active={sortKey === "created_at"}
                      direction={sortDir}
                      onClick={() => toggleSort("created_at")}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.map((log) => (
                  <tr key={log.request_id}>
                    <td>
                      <div className="grid gap-1">
                        <span
                          className={cn(
                            "admin-badge",
                            logBadgeClass(log.status),
                          )}
                        >
                          {log.status}
                        </span>
                        {log.error_code && (
                          <span className="stitch-mono text-[11px] text-[#8f1d18]">
                            {log.error_code}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="font-semibold text-primary">
                        {log.provider}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {log.model_name}
                      </span>
                    </td>
                    <td className="stitch-mono text-xs text-foreground whitespace-nowrap">
                      {log.latency_ms ? `${log.latency_ms} ms` : "N/A"}
                    </td>
                    <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                      {log.input_tokens !== null
                        ? `${log.input_tokens} / ${log.output_tokens ?? 0}`
                        : "—"}
                    </td>
                    <td className="text-xs">
                      {log.feedback_rating === 1 ? (
                        <span className="admin-badge admin-badge-success">
                          Membantu
                        </span>
                      ) : log.feedback_rating === -1 ? (
                        <span className="admin-badge admin-badge-warning">
                          Perlu perbaikan
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatWib(log.created_at)}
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
            itemLabel="log"
          />
        </>
      )}
    </div>
  );
}
