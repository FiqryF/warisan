import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminTransactions } from "@/features/admin-dashboard/server/operations";
import { formatRupiah } from "@/features/experiences/engine";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Pengawasan Transaksi Platform | Admin WARISAN",
};

export default async function AdminTransactionsPage() {
  await requirePageAccount("admin");
  const { items, summary } = await listAdminTransactions();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengawasan Transaksi Platform
          </h1>
          <p className="text-sm text-muted-foreground">
            Pemantauan menyeluruh transaksi Midtrans Snap Sandbox lintas mitra.
            Tidak tersedia manual payment override, payout otomatis, maupun
            refund otomatis.
          </p>
        </header>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-50 p-4 text-sm text-amber-950">
          <ShieldAlert
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <p className="text-xs leading-5">
            <strong>Transparansi Midtrans Snap Sandbox:</strong> Seluruh angka
            merupakan simulasi lingkungan pengembangan (komisi development Rp0),
            bukan pendapatan bisnis nyata dan bukan saldo yang dapat ditarik.
          </p>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pendapatan Kotor (Sandbox)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {formatRupiah(summary.gross_recorded_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {summary.confirmed_count} transaksi berhasil
            </dd>
          </Card>
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Komisi Platform (Dev)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {formatRupiah(summary.platform_fee_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Nilai bersih: {formatRupiah(summary.net_recorded_idr)}
            </dd>
          </Card>
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Menunggu Pembayaran
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {summary.pending_count}
            </dd>
          </Card>
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Gagal / Dibatalkan
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {summary.failed_or_cancelled_count}
            </dd>
          </Card>
        </dl>

        {items.length === 0 ? (
          <EmptyState title="Belum ada transaksi tercatat">
            <p>Transaksi Midtrans Sandbox peserta akan tampil di sini.</p>
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {items.map((tx) => (
              <li key={tx.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 bg-background p-4">
                  <div className="grid gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {tx.payment_status_label}
                      </Badge>
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {tx.payment_method_label} · Booking: {tx.booking_status}
                      </span>
                    </div>
                    <p className="font-display text-base font-bold text-primary">
                      {tx.workshop_title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Mitra: {tx.partner_name} · Peserta: {tx.participant_name}{" "}
                      · {tx.created_at.slice(0, 10)}
                    </p>
                  </div>
                  <p className="font-display text-lg font-extrabold text-primary">
                    {formatRupiah(tx.amount)}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
