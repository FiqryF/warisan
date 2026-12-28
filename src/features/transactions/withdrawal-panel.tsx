import { randomUUID } from "node:crypto";
import type { WithdrawalReport } from "./withdrawal-report";
import {
  WithdrawalRequestForm,
  WithdrawalReviewForm,
} from "./withdrawal-forms";

const statusLabels = {
  pending: "Menunggu tinjauan",
  approved: "Disetujui",
  rejected: "Ditolak",
};
const statusStyles = {
  pending: "admin-badge-gold",
  approved: "admin-badge-success",
  rejected: "admin-badge-danger",
};
const adminColumns =
  "grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_minmax(7rem,0.8fr)_minmax(8rem,0.8fr)_minmax(7rem,0.8fr)_minmax(5rem,auto)] sm:px-5";
const date = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});
const integer = new Intl.NumberFormat("id-ID");
const formatAmount = (value: string) => `Rp${integer.format(BigInt(value))}`;

function AdminWithdrawalQueue({ report }: { report: WithdrawalReport | null }) {
  const items = report?.history ?? [];
  const pending = items.filter((row) => row.status === "pending").length;
  return (
    <section
      className="admin-panel overflow-hidden"
      aria-labelledby="withdrawal-title"
    >
      <header className="admin-panel-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="withdrawal-title" className="admin-section-title">
            Pencairan simulasi
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Tinjau pengajuan Mitra dan lihat keputusan sebelumnya.
          </p>
        </div>
        {report && (
          <span
            className={`admin-badge ${pending > 0 ? "admin-badge-gold" : "admin-badge-neutral"}`}
          >
            {pending} menunggu
          </span>
        )}
      </header>
      {items.length > 0 ? (
        <>
          <div
            className={`hidden border-b border-border bg-muted/50 text-xs font-semibold text-muted-foreground md:grid ${adminColumns}`}
            aria-hidden="true"
          >
            <span>Mitra</span>
            <span>Nominal</span>
            <span>Tanggal pengajuan</span>
            <span>Status</span>
            <span className="min-w-20">Aksi</span>
          </div>
          <ul
            aria-label="Pengajuan pencairan simulasi"
            className="divide-y divide-border"
          >
            {items.map((row) => (
              <li key={row.id} className={`grid ${adminColumns}`}>
                <p className="min-w-0 break-words text-sm font-semibold">
                  {row.partner_name}
                </p>
                <p className="justify-self-end text-sm font-semibold text-primary tabular-nums md:justify-self-start">
                  {formatAmount(row.amount)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {date.format(new Date(row.requested_at))}
                </p>
                <span
                  className={`admin-badge justify-self-end md:justify-self-start ${statusStyles[row.status]}`}
                >
                  {statusLabels[row.status]}
                </span>
                {row.status === "pending" && (
                  <div className="col-span-2 flex justify-end md:col-span-1">
                    <WithdrawalReviewForm
                      id={row.id}
                      partnerName={row.partner_name}
                      amount={formatAmount(row.amount)}
                    />
                  </div>
                )}
                {row.review_note && (
                  <div className="col-span-2 flex flex-wrap gap-x-2 gap-y-1 border-t border-border pt-2 text-xs text-muted-foreground md:col-span-5">
                    <span className="font-medium">
                      {row.reviewed_at
                        ? `Ditinjau ${date.format(new Date(row.reviewed_at))}`
                        : "Catatan keputusan"}
                    </span>
                    <p className="wrap-anywhere">{row.review_note}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {items.length === 150 && (
            <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
              Menampilkan 150 pengajuan, dengan pengajuan menunggu di atas.
            </p>
          )}
        </>
      ) : (
        <p role="status" className="admin-empty p-5">
          {report
            ? "Belum ada pengajuan pencairan."
            : "Data pencairan belum tersedia. Muat ulang halaman untuk mencoba lagi."}
        </p>
      )}
    </section>
  );
}

export function WithdrawalPanel({
  admin,
  report,
}: {
  admin?: boolean;
  report: WithdrawalReport | null;
}) {
  if (admin) return <AdminWithdrawalQueue report={report} />;
  const totals = report?.totals;
  return (
    <section
      className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
      aria-labelledby="withdrawal-title"
    >
      <header>
        <h2 id="withdrawal-title" className="text-lg font-semibold">
          Pencairan simulasi
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Persetujuan hanya mencatat pengurangan saldo simulasi. Tidak ada
          transfer uang.
        </p>
      </header>
      {!report && (
        <p role="status" className="text-sm text-muted-foreground">
          Data pencairan belum tersedia. Muat ulang halaman untuk mencoba lagi.
        </p>
      )}
      {totals && (
        <>
          <dl className="grid grid-cols-1 gap-3 border-y border-border py-3 sm:grid-cols-3">
            {[
              ["Saldo tersedia", totals.available],
              ["Sedang ditahan", totals.pending],
              ["Pencairan disetujui", totals.approved],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">
                  {formatAmount(value)}
                </dd>
              </div>
            ))}
          </dl>
          {totals.deficit !== "0" && (
            <p role="status" className="text-sm text-destructive">
              Refund setelah persetujuan menyisakan kekurangan{" "}
              {formatAmount(totals.deficit)}. Pendapatan berikutnya menutup
              kekurangan ini terlebih dahulu.
            </p>
          )}
          {totals.available === "0" ? (
            <div
              role="status"
              className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm"
            >
              <p className="font-semibold">
                Belum ada saldo yang bisa dicairkan
              </p>
              <p className="mt-1 text-muted-foreground">
                {totals.pending !== "0"
                  ? "Saldo sedang ditahan untuk pengajuan yang menunggu keputusan Admin. Lihat statusnya di riwayat."
                  : "Saldo tersedia bertambah saat pembayaran workshop Sandbox milik Mitra terkonfirmasi dan pembagian pendapatannya tercatat."}
              </p>
            </div>
          ) : (
            <WithdrawalRequestForm
              id={randomUUID()}
              maximum={totals.available}
            />
          )}
        </>
      )}
      {report && (
        <div className="grid gap-2">
          <h3 className="text-sm font-semibold">Riwayat pencairan</h3>
          {report.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada pengajuan pencairan.
            </p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {report.history.map((row) => (
                <li key={row.id} className="grid gap-1 py-3 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">
                      {formatAmount(row.amount)}
                    </span>
                    <span
                      className={
                        row.status === "approved"
                          ? "font-semibold text-primary"
                          : "text-muted-foreground"
                      }
                    >
                      {statusLabels[row.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Diajukan {date.format(new Date(row.requested_at))}
                    {row.reviewed_at &&
                      ` · Ditinjau ${date.format(new Date(row.reviewed_at))}`}
                  </p>
                  {row.review_note && (
                    <p className="wrap-anywhere">{row.review_note}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {report.history.length === 150 && (
            <p className="text-xs text-muted-foreground">
              Menampilkan hingga 150 pengajuan, dengan pengajuan menunggu di
              atas.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
