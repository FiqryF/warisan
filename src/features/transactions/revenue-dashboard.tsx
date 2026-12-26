import { PaymentModeNotice } from "@/features/experiences/components/payment-mode-notice";
import { getPublicMidtransClientConfig } from "@/features/experiences/server/midtrans";
import { paymentStatuses, type RevenueReport } from "./report";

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
      className="grid gap-4 border-y border-border py-5"
    >
      <div>
        <h2 id="revenue-chart-title" className="text-lg font-bold text-primary">
          Grafik pendapatan bulanan
        </h2>
        <p className="text-sm text-muted-foreground">
          Setelah refund, menurut bulan pembayaran terkonfirmasi. Maksimal 12
          bulan tercatat.
        </p>
      </div>
      {series.length ? (
        <ul className="grid gap-3">
          {series.map((item) => (
            <li
              key={item.month}
              className="grid grid-cols-[5.5rem_1fr] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[6.5rem_1fr_auto]"
            >
              <span>
                {month.format(new Date(`${item.month}-01T00:00:00Z`))}
              </span>
              <div aria-hidden="true" className="h-3 rounded-sm bg-primary/10">
                <div
                  className="h-full rounded-sm bg-primary"
                  style={{
                    width: `${max ? Number((item.amount * BigInt(10000)) / max) / 100 : 0}%`,
                  }}
                />
              </div>
              <span className="col-start-2 font-semibold tabular-nums sm:col-start-auto">
                {formatRupiah(item.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada pendapatan terverifikasi untuk filter ini.
        </p>
      )}
    </section>
  );
}

export function WorkshopRevenueDashboard({
  admin = false,
  report,
  period,
  status,
}: {
  admin?: boolean;
  report: RevenueReport | null;
  period: string;
  status: string;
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
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="text-2xl font-extrabold text-primary sm:text-3xl">
            {admin
              ? "Transaksi dan pendapatan platform"
              : "Transaksi dan pendapatan Mitra"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Rekap pembayaran workshop dan pembagian pendapatan.
          </p>
        </header>
        <PaymentModeNotice
          context="summary"
          sandbox={getPublicMidtransClientConfig().sandbox_only}
        />

        <form
          action={admin ? "/admin/transaksi" : "/mitra/transaksi"}
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1 text-sm font-medium">
            Periode
            <select
              name="period"
              defaultValue={period}
              className="ui-focus min-h-10 rounded-md border border-border bg-background px-3"
            >
              <option value="">Semua periode</option>
              <option value="30">30 hari terakhir</option>
              <option value="90">90 hari terakhir</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Status pembayaran
            <select
              name="status"
              defaultValue={status}
              className="ui-focus min-h-10 rounded-md border border-border bg-background px-3"
            >
              <option value="">Semua status</option>
              {Object.entries(paymentStatuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="ui-focus min-h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            Terapkan filter
          </button>
        </form>

        {report ? (
          <>
            <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
              {metrics.map(([label, amount, hint]) => (
                <div
                  key={label}
                  className="grid content-start gap-1 bg-background p-4"
                >
                  <dt className="text-sm font-semibold">{label}</dt>
                  <dd className="break-all text-xl font-bold text-primary tabular-nums">
                    {formatRupiah(amount)}
                  </dd>
                  <dd className="text-xs text-muted-foreground">{hint}</dd>
                </div>
              ))}
            </dl>
            <RevenueChart report={report} admin={admin} />
            <section
              aria-labelledby="revenue-history-title"
              className="grid gap-3"
            >
              <div>
                <h2
                  id="revenue-history-title"
                  className="text-lg font-bold text-primary"
                >
                  Riwayat transaksi
                </h2>
                <p className="text-sm text-muted-foreground">
                  Maksimal 150 transaksi terbaru, menurut tanggal dibuat.
                  Pembagian menunjukkan alokasi awal sebelum refund.
                </p>
              </div>
              {report.history.length ? (
                <div
                  role="region"
                  aria-labelledby="revenue-history-title"
                  tabIndex={0}
                  className="ui-focus overflow-x-auto rounded-lg border border-border bg-background"
                >
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="bg-primary/5">
                      <tr>
                        {[
                          "Workshop",
                          "Status",
                          "Pembayaran",
                          "Komisi",
                          "Bagian Mitra",
                          "Refund",
                        ].map((heading) => (
                          <th
                            key={heading}
                            scope="col"
                            className="px-4 py-3 font-semibold"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.history.map((row) => (
                        <tr key={row.id}>
                          <th
                            scope="row"
                            className="min-w-44 px-4 py-3 font-semibold"
                          >
                            {row.title}
                            <span className="block text-xs font-normal text-muted-foreground">
                              {date.format(new Date(row.created_at))}
                              {admin ? ` · ${row.partner_name}` : ""}
                            </span>
                          </th>
                          <td className="px-4 py-3">
                            {paymentStatuses[
                              row.status as keyof typeof paymentStatuses
                            ] ?? row.status}
                            {row.commission_bps === null && (
                              <span className="block text-xs text-muted-foreground">
                                Transaksi sebelum pembagian
                              </span>
                            )}
                            {row.commission_bps !== null &&
                              !row.recognized_at && (
                                <span className="block text-xs text-muted-foreground">
                                  Belum masuk saldo
                                </span>
                              )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {formatRupiah(row.gross)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {row.commission === null
                              ? "—"
                              : formatRupiah(row.commission)}
                            {row.commission_bps !== null && (
                              <span className="block text-xs text-muted-foreground">
                                {percentage.format(row.commission_bps / 10000)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {row.partner === null
                              ? "—"
                              : formatRupiah(row.partner)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {formatRupiah(row.refund)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tidak ada pembayaran workshop untuk filter ini.
                </p>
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
      </div>
    </main>
  );
}
