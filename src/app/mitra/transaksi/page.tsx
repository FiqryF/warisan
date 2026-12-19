import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerTransactionsData } from "@/features/partner-dashboard/server/overview";
import { formatRupiah } from "@/features/experiences/engine";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Transaksi & Penghasilan Mitra | WARISAN",
};

export default async function PartnerTransactionsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string; period?: string }>;
}>) {
  const { profile } = await requirePageAccount("partner");
  const sp = await searchParams;
  const statusFilter = sp.status ?? "all";
  const periodFilter =
    sp.period === "30d" || sp.period === "90d" ? sp.period : "all";

  const { items, summary } = await readPartnerTransactionsData(profile.id, {
    status: statusFilter,
    period: periodFilter,
  });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Transaksi &amp; Penghasilan Mitra
          </h1>
          <p className="text-sm text-muted-foreground">
            Rekapitulasi transaksi workshop milik Anda. Status pembayaran
            diverifikasi otomatis oleh Midtrans Sandbox (baca-saja bagi Mitra).
          </p>
        </header>

        {/* Mandatory Midtrans Sandbox Transparency Banner */}
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-50 p-4 text-sm text-amber-950">
          <ShieldAlert
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <div className="grid gap-1">
            <strong className="font-bold">
              Transparansi Lingkungan Pengembangan (Midtrans Snap Sandbox)
            </strong>
            <p className="text-xs leading-5">
              Seluruh nominal di halaman ini merupakan pencatatan simulasi
              Midtrans Sandbox, <strong>bukan pendapatan uang nyata</strong> dan{" "}
              <strong>bukan saldo yang dapat ditarik</strong>. Mitra tidak
              memiliki wewenang memaksa status pembayaran atau menjalankan
              pencairan/refund otomatis.
            </p>
          </div>
        </div>

        {/* Financial Summary Cards */}
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pendapatan Kotor Tercatat (Sandbox)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {formatRupiah(summary.gross_recorded_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {summary.confirmed_count} transaksi berbayar berhasil
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pendapatan Bersih Tercatat (Sandbox)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {formatRupiah(summary.net_recorded_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Komisi platform development:{" "}
              {formatRupiah(summary.platform_fee_idr)}
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Menunggu Pembayaran
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {summary.pending_count}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Reservasi gratis terkonfirmasi: {summary.free_confirmed_count}
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Gagal / Dibatalkan
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {summary.failed_or_cancelled_count}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Tidak dihitung dalam pendapatan tercatat
            </dd>
          </Card>
        </dl>

        {/* Period & Status Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              ["all", "Semua Periode"],
              ["30d", "30 Hari Terakhir"],
              ["90d", "90 Hari Terakhir"],
            ] as const
          ).map(([val, label]) => (
            <Link
              key={val}
              href={`/mitra/transaksi?period=${val}&status=${statusFilter}`}
              className={
                periodFilter === val
                  ? "ui-focus rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground"
                  : "ui-focus rounded-full border border-border bg-background px-4 py-2 font-semibold text-foreground hover:border-primary"
              }
            >
              {label}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <EmptyState title="Belum ada transaksi workshop tercatat">
            <p>
              Transaksi reservasi peserta pada workshop milik Anda akan tampil
              otomatis di sini.
            </p>
          </EmptyState>
        ) : (
          <div className="grid gap-3">
            {items.map((row) => (
              <Card
                key={`${row.record_kind}-${row.id}`}
                className="flex flex-wrap items-center justify-between gap-3 bg-background p-4"
              >
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-surface-sage text-primary">
                      {row.payment_status_label}
                    </Badge>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {row.payment_method_label} · Booking: {row.booking_status}
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-primary">
                    {row.workshop_title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Peserta: {row.participant_name} · Sesi:{" "}
                    {row.session_starts_at.slice(0, 10)} · Tercatat:{" "}
                    {row.created_at.slice(0, 10)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold text-primary">
                    {formatRupiah(row.amount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {row.is_free ? "Gratis" : "Sandbox"}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
