"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { formatRupiah } from "@/features/experiences/engine";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import {
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

export interface AdminTransactionItem {
  readonly id: string;
  readonly workshop_title: string;
  readonly partner_name: string;
  readonly participant_name: string;
  readonly payment_status: string;
  readonly payment_status_label: string;
  readonly payment_method_label: string;
  readonly booking_status: string;
  readonly amount: number;
  readonly created_at: string;
}

type SortKey = "workshop_title" | "payment_status" | "created_at" | "amount";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatDateSafe(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value.slice(0, 10)
    : `${dateFormat.format(parsed)} WIB`;
}

function txBadgeClass(status: string): string {
  if (
    status === "paid" ||
    status === "settlement" ||
    status === "capture" ||
    status === "succeeded"
  ) {
    return "admin-badge-success";
  }
  if (status === "pending") return "admin-badge-gold";
  return "admin-badge-danger";
}

function txFilterGroup(status: string): "paid" | "pending" | "failed" {
  if (
    status === "paid" ||
    status === "settlement" ||
    status === "capture" ||
    status === "succeeded"
  ) {
    return "paid";
  }
  if (status === "pending") return "pending";
  return "failed";
}

export function AdminTransactionsTable({
  initialItems,
}: Readonly<{ initialItems: readonly AdminTransactionItem[] }>) {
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
      setSortDir(key === "created_at" || key === "amount" ? "desc" : "asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialItems.filter((tx) => {
      if (
        statusFilter !== "all" &&
        txFilterGroup(tx.payment_status) !== statusFilter
      )
        return false;
      if (!q) return true;
      return (
        (tx.workshop_title ?? "").toLowerCase().includes(q) ||
        (tx.partner_name ?? "").toLowerCase().includes(q) ||
        (tx.participant_name ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "amount") return (a.amount - b.amount) * mult;
      return (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult;
    });
  }, [initialItems, search, statusFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="grid gap-4">
      <div className="admin-toolbar">
        <label htmlFor="tx-search" className="sr-only">
          Cari workshop, mitra, atau peserta
        </label>
        <input
          id="tx-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari workshop, mitra, atau peserta..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="tx-status" className="sr-only">
          Filter status pembayaran
        </label>
        <select
          id="tx-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Status ({initialItems.length})</option>
          <option value="paid">Lunas / Berhasil</option>
          <option value="pending">Menunggu Pembayaran</option>
          <option value="failed">Gagal / Dibatalkan</option>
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
        <EmptyState title="Belum ada transaksi tercatat">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter status untuk melihat transaksi lainnya."
              : "Transaksi peserta akan tampil di sini."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[48rem]"
              aria-label="Riwayat transaksi platform"
            >
              <thead>
                <tr>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "workshop_title",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Workshop & Peserta"
                      active={sortKey === "workshop_title"}
                      direction={sortDir}
                      onClick={() => toggleSort("workshop_title")}
                    />
                  </th>
                  <th>Mitra</th>
                  <th>Metode &amp; Booking</th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "payment_status",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Status"
                      active={sortKey === "payment_status"}
                      direction={sortDir}
                      onClick={() => toggleSort("payment_status")}
                    />
                  </th>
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
                  <th
                    className="text-right"
                    aria-sort={ariaSortValue(sortKey === "amount", sortDir)}
                  >
                    <AdminSortButton
                      label="Nominal"
                      active={sortKey === "amount"}
                      direction={sortDir}
                      onClick={() => toggleSort("amount")}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <p className="font-semibold text-primary">
                        {tx.workshop_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Peserta: {tx.participant_name}
                      </p>
                    </td>
                    <td className="text-xs text-foreground">
                      {tx.partner_name}
                    </td>
                    <td className="text-xs text-muted-foreground">
                      <span className="block font-medium text-foreground">
                        {tx.payment_method_label}
                      </span>
                      Booking: {tx.booking_status}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "admin-badge",
                          txBadgeClass(tx.payment_status),
                        )}
                      >
                        {tx.payment_status_label}
                      </span>
                    </td>
                    <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateSafe(tx.created_at)}
                    </td>
                    <td className="stitch-mono text-right font-bold text-primary whitespace-nowrap">
                      {formatRupiah(tx.amount)}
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
            itemLabel="transaksi"
          />
        </>
      )}
    </div>
  );
}
