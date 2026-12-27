"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  Info,
  Percent,
  Receipt,
  Search,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { RevenueReport } from "@/features/transactions/report";
import { PartnerRevenueAreaChart } from "./partner-charts";
import {
  PartnerEmptyPanel,
  PartnerPagination,
  PartnerStatusBadge,
} from "./partner-ui";

const integerFmt = new Intl.NumberFormat("id-ID");
const percentFmt = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 2,
});
const dateFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});
const STATUS_LABELS = new Map<string, string>([
  ["pending", "Menunggu pembayaran"],
  ["confirmed", "Terkonfirmasi"],
  ["expired", "Kedaluwarsa"],
  ["failed", "Gagal"],
  ["cancelled", "Dibatalkan"],
  ["review_required", "Perlu ditinjau"],
  ["refund_pending", "Menunggu refund"],
  ["refunded", "Dikembalikan"],
]);

function formatRupiah(amount: string | bigint) {
  return `Rp${integerFmt.format(BigInt(amount))}`;
}

const PAGE_SIZE = 12;

export function PartnerFinanceWorkspace({
  report,
}: Readonly<{
  report: RevenueReport;
}>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const q = search.trim().toLowerCase();
  const filteredHistory = report.history.filter((row) => {
    if (!q) return true;
    const statusLabel = (
      STATUS_LABELS.get(row.status) ?? row.status
    ).toLowerCase();
    return row.title.toLowerCase().includes(q) || statusLabel.includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedHistory = filteredHistory.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="grid gap-5">
      {/* Financial KPIs */}
      <dl aria-label="Ringkasan keuangan mitra" className="partner-kpi-grid">
        <div className="partner-kpi-card partner-kpi-card-hero">
          <dt className="partner-kpi-top">
            <span className="partner-kpi-label">Saldo Mitra Tersedia</span>
            <span className="partner-kpi-icon" aria-hidden="true">
              <Wallet size={17} />
            </span>
          </dt>
          <dd className="partner-kpi-value">
            {formatRupiah(report.partner_balance)}
          </dd>
          <dd className="partner-kpi-hint">Dana simulasi · Seluruh periode</dd>
        </div>
        <div className="partner-kpi-card">
          <dt className="partner-kpi-top">
            <span className="partner-kpi-label">Pendapatan Bersih</span>
            <span
              className="partner-kpi-icon partner-kpi-icon-emerald"
              aria-hidden="true"
            >
              <TrendingUp size={17} />
            </span>
          </dt>
          <dd className="partner-kpi-value">{formatRupiah(report.partner)}</dd>
          <dd className="partner-kpi-hint">Setelah komisi dan refund</dd>
        </div>
        <div className="partner-kpi-card">
          <dt className="partner-kpi-top">
            <span className="partner-kpi-label">Pendapatan Kotor</span>
            <span
              className="partner-kpi-icon partner-kpi-icon-slate"
              aria-hidden="true"
            >
              <Receipt size={17} />
            </span>
          </dt>
          <dd className="partner-kpi-value">{formatRupiah(report.gross)}</dd>
          <dd className="partner-kpi-hint">
            Total transaksi terkonfirmasi sebelum refund
          </dd>
        </div>
        <div className="partner-kpi-card">
          <dt className="partner-kpi-top">
            <span className="partner-kpi-label">Komisi Platform</span>
            <span
              className="partner-kpi-icon partner-kpi-icon-amber"
              aria-hidden="true"
            >
              <Percent size={17} />
            </span>
          </dt>
          <dd className="partner-kpi-value">
            {formatRupiah(report.commission)}
          </dd>
          <dd className="partner-kpi-hint">
            Total refund: {formatRupiah(report.refunds)}
          </dd>
        </div>
      </dl>

      {/* Revenue Chart + Payout Transparency Note */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="revenue-chart-title"
          className="partner-panel partner-panel-body"
        >
          <div>
            <h2 id="revenue-chart-title">Grafik pendapatan bulanan</h2>
            <p className="text-xs text-muted-foreground">
              Nilai bersih setelah komisi &amp; refund berdasarkan bulan
              pembayaran terkonfirmasi (maks. 12 bulan terakhir).
            </p>
          </div>
          <PartnerRevenueAreaChart
            months={report.months}
            emptyMessage="Belum ada pendapatan terverifikasi untuk filter periode dan status ini."
          />
        </section>

        <aside className="partner-panel partner-panel-body">
          <div className="flex items-center gap-2.5">
            <span className="partner-kpi-icon" aria-hidden="true">
              <Info size={16} />
            </span>
            <h2>Pencairan &amp; Pembagian Hasil</h2>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Setiap transaksi workshop yang terkonfirmasi dibagi otomatis antara
            bagian Mitra dan komisi platform sesuai tarif yang tercatat pada
            saat pembayaran.
          </p>
          <div className="grid gap-2 rounded-lg border border-border bg-surface-warm/70 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Status pencairan dana
              </span>
              <span className="partner-badge partner-badge-warning">
                Belum aktif
              </span>
            </div>
            <p className="leading-relaxed text-muted-foreground">
              Pencairan otomatis ke rekening bank belum tersedia untuk saldo
              simulasi saat ini.
            </p>
          </div>
          <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
            <ArrowDownRight
              size={14}
              className="text-primary"
              aria-hidden="true"
            />
            <span>Program Regenerasi tidak memungut biaya peserta.</span>
          </div>
        </aside>
      </div>

      {/* Transaction History */}
      <section aria-labelledby="revenue-history-title" className="grid gap-3">
        <div className="partner-section-header">
          <div>
            <h2 id="revenue-history-title">
              Riwayat transaksi ({filteredHistory.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Menampilkan hingga 150 transaksi terbaru beserta rincian alokasi
              komisi dan refund.
            </p>
          </div>
          {report.history.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari riwayat transaksi"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari workshop atau status..."
                className="partner-input pl-9"
              />
            </div>
          )}
        </div>

        {pagedHistory.length === 0 ? (
          <PartnerEmptyPanel
            icon={<Receipt size={20} />}
            title="Tidak ada pembayaran workshop untuk filter ini."
            description="Transaksi yang masuk dari reservasi workshop Anda akan tercatat otomatis di sini."
          />
        ) : (
          <>
            <div
              role="region"
              aria-labelledby="revenue-history-title"
              tabIndex={0}
              className="ui-focus partner-table-wrap hidden md:block"
            >
              <table className="partner-table">
                <thead>
                  <tr>
                    <th scope="col">Workshop</th>
                    <th scope="col">Status</th>
                    <th scope="col">Pembayaran</th>
                    <th scope="col">Komisi</th>
                    <th scope="col">Bagian Mitra</th>
                    <th scope="col">Refund</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedHistory.map((row) => (
                    <tr key={row.id}>
                      <th scope="row" className="min-w-48 font-semibold">
                        <span className="block text-foreground">
                          {row.title}
                        </span>
                        <span className="partner-mono block text-[11px] font-normal text-muted-foreground">
                          {dateFmt.format(new Date(row.created_at))}
                        </span>
                      </th>
                      <td>
                        <div className="grid gap-1">
                          <PartnerStatusBadge
                            status={row.status}
                            labelOverride={
                              STATUS_LABELS.get(row.status) ?? row.status
                            }
                          />
                          {row.commission_bps === null && (
                            <span className="text-[11px] text-muted-foreground">
                              Sebelum pembagian
                            </span>
                          )}
                          {row.commission_bps !== null &&
                            !row.recognized_at && (
                              <span className="text-[11px] text-muted-foreground">
                                Belum masuk saldo
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="partner-mono font-medium">
                        {formatRupiah(row.gross)}
                      </td>
                      <td className="partner-mono">
                        {row.commission === null
                          ? "—"
                          : formatRupiah(row.commission)}
                        {row.commission_bps !== null && (
                          <span className="block text-[11px] text-muted-foreground">
                            {percentFmt.format(row.commission_bps / 10000)}
                          </span>
                        )}
                      </td>
                      <td className="partner-mono font-semibold text-primary">
                        {row.partner === null ? "—" : formatRupiah(row.partner)}
                      </td>
                      <td className="partner-mono text-muted-foreground">
                        {formatRupiah(row.refund)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="grid gap-2.5 md:hidden" role="list">
              {pagedHistory.map((row) => (
                <li
                  key={row.id}
                  className="partner-panel grid gap-2.5 p-4 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">
                        {row.title}
                      </p>
                      <p className="partner-mono text-[11px] text-muted-foreground">
                        {dateFmt.format(new Date(row.created_at))}
                      </p>
                    </div>
                    <PartnerStatusBadge
                      status={row.status}
                      labelOverride={
                        STATUS_LABELS.get(row.status) ?? row.status
                      }
                    />
                  </div>
                  <dl className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Pembayaran</dt>
                      <dd className="partner-mono font-semibold">
                        {formatRupiah(row.gross)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Bagian Mitra</dt>
                      <dd className="partner-mono font-semibold text-primary">
                        {row.partner === null ? "—" : formatRupiah(row.partner)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Komisi</dt>
                      <dd className="partner-mono">
                        {row.commission === null
                          ? "—"
                          : formatRupiah(row.commission)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Refund</dt>
                      <dd className="partner-mono">
                        {formatRupiah(row.refund)}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            <PartnerPagination
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredHistory.length}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
