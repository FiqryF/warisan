import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatRupiah,
  formatTicketStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import { uuidSchema } from "@/features/experiences/schemas";
import { readWorkshopTicketForUser } from "@/features/experiences/server/catalogue";

export const metadata: Metadata = {
  title: "E-Tiket Workshop | WARISAN",
};

interface TicketPageProps {
  readonly params: Promise<{ ticketId: string }>;
}

function getTicketStatusTone(status: "valid" | "used" | "cancelled"): string {
  if (status === "valid") return "bg-primary text-primary-foreground";
  if (status === "used") return "bg-emerald-700 text-white";
  return "bg-destructive text-white";
}

export default async function WorkshopTicketPage({ params }: TicketPageProps) {
  const { profile } = await requirePageAccount("user");
  const { ticketId } = await params;
  if (!uuidSchema.safeParse(ticketId).success) notFound();

  const client = await createRequestSupabaseClient();
  const result = await readWorkshopTicketForUser(
    client,
    profile.id,
    profile.full_name,
    ticketId,
  );
  if (!result.ok) notFound();

  const ticket = result.data;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content mx-auto grid w-full max-w-2xl gap-6"
    >
      <div>
        <BackButton fallbackHref="/workshop" label="Kembali" />
      </div>
      <header className="grid gap-2 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={getTicketStatusTone(ticket.status)}>
            {formatTicketStatusLabel(ticket.status)}
          </Badge>
          <Badge>{ticket.workshop.demo_label}</Badge>
          {!ticket.workshop.is_free && (
            <Badge>Pembayaran Simulasi — Midtrans Sandbox</Badge>
          )}
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
          E-Tiket Workshop Budaya
        </h1>
        <p className="text-sm text-muted-foreground">
          Tunjukkan QR Code atau kode tiket manual ini kepada Mitra Budaya
          penyelenggara saat check-in kehadiran di lokasi.
        </p>
      </header>

      <Card className="grid min-w-0 gap-5 rounded-lg border-border bg-card p-4 sm:p-6">
        <div className="flex min-w-0 flex-col items-center gap-3 rounded-lg border border-border bg-[var(--bg-canvas)] p-4 text-center sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ticket.qr_svg)}`}
            alt={`QR Code e-tiket ${ticket.ticket_code}`}
            width={240}
            height={240}
            className="mx-auto h-auto w-full max-w-[200px] sm:max-w-[240px]"
          />
          <div className="grid min-w-0 gap-1">
            <span className="stitch-mono text-xs text-muted-foreground">
              Kode Tiket Manual (Fallback Aksesibel)
            </span>
            <p className="stitch-mono break-all text-lg font-extrabold tracking-wider text-primary sm:text-2xl sm:tracking-widest">
              {ticket.ticket_code}
            </p>
          </div>
          <p className="max-w-md text-xs text-muted-foreground">
            QR berisi token buram terverifikasi server tanpa data pribadi (PII)
            dan hanya berlaku untuk satu kali check-in.
          </p>
        </div>

        <dl className="grid gap-3 rounded-xl border border-border bg-background/80 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Nama Workshop
            </dt>
            <dd className="font-display text-lg font-extrabold text-primary">
              {ticket.workshop.title}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Nama Peserta
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {ticket.participant_name}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Penyelenggara
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {ticket.workshop.organizer_name}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Jadwal Sesi
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {formatWorkshopDateTime(ticket.workshop.starts_at)}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Lokasi Ilustratif
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {ticket.workshop.location_name ??
                `${ticket.workshop.city ?? ""}, ${ticket.workshop.province ?? ""}`}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Biaya Reservasi
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {formatRupiah(ticket.workshop.total_price)}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Status Kehadiran
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {ticket.checked_in_at
                ? `Hadir (${formatWorkshopDateTime(ticket.checked_in_at)})`
                : "Belum check-in"}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-muted-foreground">
          Jendela check-in (DD-017): dibuka 2 jam sebelum sesi dimulai hingga 1
          jam setelah sesi selesai. Tiket tidak dapat dipindahtangankan.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link
          href={`/workshop/reservasi/${ticket.booking_id}`}
          className="ui-focus font-semibold text-primary underline"
        >
          Kembali ke Detail Reservasi
        </Link>
        <Link
          href="/workshop"
          className="ui-focus font-semibold text-primary underline"
        >
          Katalog Workshop
        </Link>
        <Link
          href="/aktivitas"
          className="ui-focus font-semibold text-primary underline"
        >
          Aktivitas Saya
        </Link>
      </div>
    </main>
  );
}
