import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ticket } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatTicketStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import { readUserTransactionDetail } from "@/features/transactions/server/service";

export const metadata: Metadata = { title: "Detail Transaksi | WARISAN" };

export default async function TransaksiDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { profile } = await requirePageAccount("user");
  const { id } = await params;
  const client = await createRequestSupabaseClient();
  const detail = await readUserTransactionDetail(client, profile.id, id);
  if (!detail) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <div>
          <Link
            href="/transaksi"
            className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Kembali ke Riwayat Transaksi</span>
          </Link>
        </div>

        <header className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              {detail.payment_status_label}
            </Badge>
            <Badge>
              {formatBookingStatusLabel(
                detail.booking_status as Parameters<
                  typeof formatBookingStatusLabel
                >[0],
              )}
            </Badge>
          </div>
          <h1 className="stitch-display">{detail.workshop_title}</h1>
          <p className="stitch-intro">
            Status pembayaran diverifikasi langsung oleh server WARISAN melalui
            Midtrans Sandbox / database reservasi.
          </p>
        </header>

        <Card className="grid gap-4 bg-surface-sage p-5 sm:p-6">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                ID Transaksi / Reservasi
              </dt>
              <dd className="stitch-mono text-xs text-foreground break-all">
                {detail.id}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Nominal Pembayaran
              </dt>
              <dd className="font-display text-lg font-extrabold text-primary">
                {detail.is_free ? "Gratis (Rp0)" : formatRupiah(detail.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Metode Pembayaran
              </dt>
              <dd className="text-sm font-semibold text-foreground">
                {detail.payment_method_label}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Jadwal Sesi Workshop
              </dt>
              <dd className="text-sm text-foreground">
                {formatWorkshopDateTime(detail.session_starts_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Waktu Dibuat
              </dt>
              <dd className="text-sm text-foreground">
                {formatWorkshopDateTime(detail.created_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Waktu Konfirmasi Pembayaran
              </dt>
              <dd className="text-sm text-foreground">
                {detail.paid_at
                  ? formatWorkshopDateTime(detail.paid_at)
                  : "Belum terkonfirmasi"}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            {detail.ticket && (
              <Link
                href={`/workshop/tiket/${detail.ticket.id}`}
                className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <Ticket size={15} aria-hidden="true" />
                <span>
                  Buka E-Tiket QR ({detail.ticket.ticket_code} ·{" "}
                  {formatTicketStatusLabel(
                    detail.ticket.status as Parameters<
                      typeof formatTicketStatusLabel
                    >[0],
                  )}
                  )
                </span>
              </Link>
            )}
            <Link
              href={`/workshop/reservasi/${detail.booking_id}`}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold text-primary hover:bg-muted"
            >
              Buka Halaman Reservasi
            </Link>
            {detail.workshop_slug && (
              <Link
                href={`/workshop/${detail.workshop_slug}`}
                className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
              >
                Lihat Detail Workshop
              </Link>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}
