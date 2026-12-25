import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CreditCard, Ticket } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import { transactionListQuerySchema } from "@/features/transactions/schemas";
import { listUserTransactions } from "@/features/transactions/server/service";

export const metadata: Metadata = { title: "Riwayat Transaksi | WARISAN" };

export default async function TransaksiPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const { profile } = await requirePageAccount("user");
  const sp = await searchParams;
  const parsed = transactionListQuerySchema.safeParse({
    status: typeof sp.status === "string" ? sp.status : undefined,
    type: typeof sp.type === "string" ? sp.type : undefined,
    page: typeof sp.page === "string" ? sp.page : undefined,
    page_size: 20,
  });
  const query = parsed.success
    ? parsed.data
    : transactionListQuerySchema.parse({});

  const client = await createRequestSupabaseClient();
  const data = await listUserTransactions(client, profile.id, query);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Riwayat Transaksi</h1>
        <p className="stitch-intro">
          Pantau seluruh transaksi Workshop gratis maupun berbayar (Midtrans
          Sandbox) beserta akses e-tiket kehadiran milik Anda.
        </p>
      </header>

      <form
        method="get"
        className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4"
      >
        <select
          name="status"
          defaultValue={query.status}
          aria-label="Filter status transaksi"
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Menunggu Pembayaran</option>
          <option value="paid">Pembayaran Berhasil</option>
          <option value="free_confirmed">Gratis Terkonfirmasi</option>
          <option value="failed">Gagal</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="cancelled">Dibatalkan</option>
          <option value="refunded">Dana Dikembalikan</option>
        </select>
        <select
          name="type"
          defaultValue={query.type}
          aria-label="Filter jenis transaksi"
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
        >
          <option value="all">Gratis &amp; Berbayar</option>
          <option value="free">Gratis</option>
          <option value="paid">Berbayar (Midtrans Sandbox)</option>
        </select>
        <button
          type="submit"
          className="ui-focus min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Filter
        </button>
      </form>

      {data.items.length === 0 ? (
        <Card className="grid justify-items-center gap-3 bg-background p-8 text-center">
          <CreditCard size={28} className="text-primary" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-primary">
            Belum ada riwayat transaksi
          </h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Transaksi reservasi Workshop gratis maupun simulasi Midtrans Sandbox
            Anda akan tercatat otomatis di halaman ini.
          </p>
          <Link
            href="/workshop"
            className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Jelajahi Katalog Workshop
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((item) => (
            <Card
              key={`${item.record_kind}-${item.id}`}
              className="flex flex-col justify-between gap-3 bg-background p-5"
            >
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge className="bg-primary text-primary-foreground">
                    {item.payment_status_label}
                  </Badge>
                  <Badge>
                    {formatBookingStatusLabel(
                      item.booking_status as Parameters<
                        typeof formatBookingStatusLabel
                      >[0],
                    )}
                  </Badge>
                </div>
                <h2 className="font-display text-base font-extrabold text-primary">
                  {item.workshop_title}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {item.workshop_region} ·{" "}
                  {formatWorkshopDateTime(item.session_starts_at)}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">
                    {item.is_free ? "Gratis" : formatRupiah(item.amount)}
                  </span>
                  <span className="text-muted-foreground">
                    {item.payment_method_label}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <Link
                  href={`/transaksi/${item.id}`}
                  className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline"
                >
                  <span>Detail Transaksi</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                {item.ticket && (
                  <Link
                    href={`/workshop/tiket/${item.ticket.id}`}
                    className="ui-focus inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Ticket size={14} aria-hidden="true" />
                    <span>E-Tiket ({item.ticket.ticket_code})</span>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
