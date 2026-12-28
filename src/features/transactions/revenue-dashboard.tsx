import { PaymentModeNotice } from "@/features/experiences/components/payment-mode-notice";
import { getPublicMidtransClientConfig } from "@/features/experiences/server/midtrans";
import { paymentStatuses, type RevenueReport } from "./report";
import type { ReactNode } from "react";

const integer = new Intl.NumberFormat("id-ID");
const percentage = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 2,
});
const date = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});
const month = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatRupiah(amount: string | bigint) {
  return `Rp${integer.format(BigInt(amount))}`;
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "confirmed":
      return "admin-badge admin-badge-success";
    case "pending":
    case "refund_pending":
    case "review_required":
      return "admin-badge admin-badge-gold";
    case "failed":
    case "cancelled":
      return "admin-badge admin-badge-danger";
    default:
      return "admin-badge admin-badge-neutral";
  }
}

function RevenueChart({
  report,
  admin,
}: {
  report: RevenueReport;
  admin: boolean;
}) {
  const series = report.months.map((item) => ({
    month: item.month,
    amount: BigInt(admin ? item.platform : item.partner),
  }));
  const max = series.reduce(
    (largest, item) => (item.amount > largest ? item.amount : largest),
    BigInt(0),
  );
  return (
    <section
      aria-labelledby="revenue-chart-title"
      className="admin-panel overflow-hidden"
    >
      <div className="admin-panel-header">
        <div className="grid gap-0.5">
          <h2 id="revenue-chart-title" className="admin-section-title">
            Grafik pendapatan bulanan
          </h2>
          <p className="text-xs leading-5 text-muted-foreground">
            Setelah refund, menurut bulan pembayaran terkonfirmasi. Maksimal 12
            bulan tercatat.
          </p>
        </div>
      </div>
      <div className="admin-panel-body">
        {series.length ? (
          <ul className="grid gap-3">
            {series.map((item) => (
              <li
                key={item.month}
                className="grid grid-cols-[5.5rem_1fr] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[6.5rem_1fr_auto]"
              >
                <span className="stitch-mono text-xs text-muted-foreground">
                  {month.format(new Date(`${item.month}-01T00:00:00Z`))}
                </span>
                <div
                  aria-hidden="true"
                  className="h-3 rounded-sm bg-primary/10"
                >
                  <div
                    className="h-full rounded-sm bg-primary"
                    style={{
                      width: `${max ? Number((item.amount * BigInt(10000)) / max) / 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="stitch-mono col-start-2 text-xs font-bold text-primary tabular-nums sm:col-start-auto">
                  {formatRupiah(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-empty py-6 text-center">
            Belum ada pendapatan terverifikasi untuk filter ini.
          </p>
        )}
      </div>
    </section>
  );
}

export function WorkshopRevenueDashboard({
  admin = false,
  report,
  period,
  status,
  withdrawals,
}: {
  admin?: boolean;
  report: RevenueReport | null;
  period: string;
  status: string;
  withdrawals?: ReactNode;
}) {
  const metrics = report
    ? [
        [
          admin ? "Saldo WARISAN" : "Saldo Mitra",
          admin ? report.platform_balance : report.partner_balance,
          "Seluruh periode",
        ],
        [
          admin ? "Total nilai transaksi terverifikasi" : "Pendapatan kotor",
          report.gross,
          "Sebelum refund",
        ],
        [
          admin ? "Total komisi platform" : "Potongan komisi platform",
          report.commission,
          "Setelah refund",
        ],
        [
          admin ? "Total pendapatan seluruh Mitra" : "Pendapatan bersih",
          report.partner,
          "Setelah komisi dan refund",
        ],
      ]
    : [];

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Operasional</p>
          <h1>
            {admin
              ? "Transaksi dan pendapatan platform"
              : "Transaksi dan pendapatan Mitra"}
          </h1>
          <p>Rekap pembayaran workshop dan pembagian pendapatan.</p>
        </div>
      </header>

      <PaymentModeNotice
        context="summary"
        sandbox={getPublicMidtransClientConfig().sandbox_only}
      />

      {withdrawals}

      <form
        action={admin ? "/admin/transaksi" : "/mitra/transaksi"}
        method="get"
        className="admin-toolbar"
      >
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Periode
          <select
            name="period"
            defaultValue={period}
            className="ui-focus admin-select min-w-44"
          >
            <option value="">Semua periode</option>
            <option value="30">30 hari terakhir</option>
            <option value="90">90 hari terakhir</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Status pembayaran
          <select
            name="status"
            defaultValue={status}
            className="ui-focus admin-select min-w-52"
          >
            <option value="">Semua status</option>
            {Object.entries(paymentStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="ui-focus admin-btn-primary">
          Terapkan filter
        </button>
      </form>

      {report ? (
        <>
          <dl
            aria-label="Ringkasan transaksi dan saldo"
            className="admin-summary-grid"
          >
            {metrics.map(([label, amount, hint]) => (
              <div key={label} className="admin-metric">
                <dt className="admin-metric-label">{label}</dt>
                <dd className="admin-metric-value break-all">
                  {formatRupiah(amount)}
                </dd>
                <dd className="admin-metric-hint">{hint}</dd>
              </div>
            ))}
          </dl>

          <RevenueChart report={report} admin={admin} />

          <section
            aria-labelledby="revenue-history-title"
            className="admin-panel overflow-hidden"
          >
            <div className="admin-panel-header">
              <div className="grid gap-0.5">
                <h2 id="revenue-history-title" className="admin-section-title">
                  Riwayat transaksi
                </h2>
                <p className="text-xs leading-5 text-muted-foreground">
                  Maksimal 150 transaksi terbaru, menurut tanggal dibuat.
                  Pembagian menunjukkan alokasi awal sebelum refund.
                </p>
              </div>
            </div>

            {report.history.length ? (
              <div
                role="region"
                aria-labelledby="revenue-history-title"
                tabIndex={0}
                className="ui-focus admin-table-wrap rounded-none border-x-0 border-b-0"
              >
                <table className="admin-table min-w-[46rem]">
                  <thead>
                    <tr>
                      {[
                        "Workshop",
                        "Status",
                        "Pembayaran",
                        "Komisi",
                        "Bagian Mitra",
                        "Refund",
                      ].map((heading) => (
                        <th key={heading} scope="col">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.history.map((row) => (
                      <tr key={row.id}>
                        <th scope="row" className="min-w-44 font-semibold">
                          <span className="block text-primary">
                            {row.title}
                          </span>
                          <span className="stitch-mono block text-[11px] font-normal text-muted-foreground">
                            {date.format(new Date(row.created_at))}
                            {admin ? ` · ${row.partner_name}` : ""}
                          </span>
                        </th>
                        <td>
                          <div className="grid gap-1">
                            <span className={statusBadgeClass(row.status)}>
                              {paymentStatuses[
                                row.status as keyof typeof paymentStatuses
                              ] ?? row.status}
                            </span>
                            {row.commission_bps === null && (
                              <span className="text-xs text-muted-foreground">
                                Transaksi sebelum pembagian
                              </span>
                            )}
                            {row.commission_bps !== null &&
                              !row.recognized_at && (
                                <span className="text-xs text-muted-foreground">
                                  Belum masuk saldo
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="stitch-mono text-xs font-medium tabular-nums">
                          {formatRupiah(row.gross)}
                        </td>
                        <td className="stitch-mono text-xs tabular-nums">
                          {row.commission === null
                            ? "—"
                            : formatRupiah(row.commission)}
                          {row.commission_bps !== null && (
                            <span className="block text-[11px] text-muted-foreground">
                              {percentage.format(row.commission_bps / 10000)}
                            </span>
                          )}
                        </td>
                        <td className="stitch-mono text-xs font-semibold text-primary tabular-nums">
                          {row.partner === null
                            ? "—"
                            : formatRupiah(row.partner)}
                        </td>
                        <td className="stitch-mono text-xs text-muted-foreground tabular-nums">
                          {formatRupiah(row.refund)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admin-panel-body">
                <p className="admin-empty py-6 text-center">
                  Tidak ada pembayaran workshop untuk filter ini.
                </p>
              </div>
            )}
          </section>
        </>
      ) : (
        <p
          role="status"
          className="rounded-lg border border-border bg-background p-4 text-sm"
        >
          Laporan pendapatan belum tersedia. Muat ulang halaman untuk mencoba
          lagi.
        </p>
      )}
    </main>
  );
}
