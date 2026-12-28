import type { Metadata } from "next";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { ErrorState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/surfaces";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { PrintTicketButton } from "@/features/experiences/components/print-ticket-button";
import "./ticket.css";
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
  if (!result.ok) {
    if (result.code === "NOT_FOUND") notFound();

    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="user-content mx-auto grid w-full max-w-2xl gap-6"
      >
        <BackButton fallbackHref="/aktivitas" label="Kembali" />
        <ErrorState title="E-tiket belum dapat dimuat">
          <p>Muat ulang halaman untuk mencoba lagi.</p>
        </ErrorState>
      </main>
    );
  }

  const ticket = result.data;

  const { workshop } = ticket;
  const location =
    workshop.location_name ??
    ([workshop.city, workshop.province].filter(Boolean).join(", ") ||
      "Lihat detail reservasi");

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="workshop-ticket-page mx-auto grid w-full max-w-[64rem] gap-5 px-4 py-7 sm:px-8 sm:py-10"
    >
      <div className="workshop-ticket-actions flex flex-wrap items-center justify-between gap-3">
        <DiscoveryLink
          href={`/workshop/reservasi/${ticket.booking_id}`}
          variant="outline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Detail reservasi
        </DiscoveryLink>
        <PrintTicketButton />
      </div>

      <article
        className="workshop-ticket"
        aria-labelledby="workshop-ticket-title"
      >
        <header className="workshop-ticket-header flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Image
            src="/images/brand/logo-horizontal-beige.webp"
            alt="WARISAN"
            width={140}
            height={30}
            loading="eager"
            unoptimized
            className="h-auto w-[8.75rem] max-w-full"
          />
          <h1
            id="workshop-ticket-title"
            className="text-xs font-semibold tracking-wide"
          >
            E-Tiket Workshop Budaya
          </h1>
        </header>

        <div className="workshop-ticket-body grid md:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="min-w-0 p-5 sm:p-8">
            <Badge className={getTicketStatusTone(ticket.status)}>
              {formatTicketStatusLabel(ticket.status)}
            </Badge>
            <h2 className="mt-4 font-serif text-3xl leading-tight break-words sm:text-4xl">
              {workshop.title}
            </h2>

            <dl className="mt-6 grid gap-x-5 gap-y-4 border-t border-[var(--ticket-rule)] pt-5 text-sm sm:grid-cols-2 [&_dd]:mt-1 [&_dd]:font-semibold [&_dd]:break-words [&_dt]:text-xs [&_dt]:text-[#615c4d]">
              <div>
                <dt>Peserta</dt>
                <dd>{ticket.participant_name}</dd>
              </div>
              <div>
                <dt>Penyelenggara</dt>
                <dd>{workshop.organizer_name}</dd>
              </div>
              <div>
                <dt>Jadwal</dt>
                <dd>{formatWorkshopDateTime(workshop.starts_at)}</dd>
              </div>
              <div>
                <dt>Lokasi</dt>
                <dd>{location}</dd>
              </div>
              <div>
                <dt>Biaya reservasi</dt>
                <dd>
                  {workshop.is_free
                    ? "Gratis"
                    : formatRupiah(workshop.total_price)}
                </dd>
              </div>
              <div>
                <dt>Kehadiran</dt>
                <dd>
                  {ticket.checked_in_at
                    ? formatWorkshopDateTime(ticket.checked_in_at)
                    : "Belum check-in"}
                </dd>
              </div>
            </dl>
          </div>

          <section
            aria-label="Kode check-in"
            className="workshop-ticket-stub flex flex-col items-center justify-center gap-3 px-4 py-5 text-center"
          >
            <p className="text-sm font-semibold">QR check-in</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ticket.qr_svg)}`}
              alt={`QR Code e-tiket ${ticket.ticket_code}`}
              width={168}
              height={168}
              className="h-auto w-[10.5rem] max-w-full rounded-md border border-[var(--ticket-rule)] bg-white p-2"
            />
            <div>
              <p className="text-xs text-[#615c4d]">Kode tiket</p>
              <p className="mt-1 font-mono text-base font-bold tracking-wide break-all">
                {ticket.ticket_code}
              </p>
            </div>
          </section>
        </div>

        <footer className="border-t border-[var(--ticket-rule)] px-5 py-4 text-xs leading-relaxed text-[#615c4d] sm:px-8">
          Tunjukkan QR atau kode tiket kepada penyelenggara. Check-in dibuka 2
          jam sebelum sesi dimulai hingga 1 jam setelah sesi selesai. Tiket
          berlaku untuk satu kali check-in dan tidak dapat dipindahtangankan.
        </footer>
      </article>

      <nav
        aria-label="Navigasi e-tiket"
        className="workshop-ticket-actions flex flex-wrap gap-3"
      >
        <DiscoveryLink href="/aktivitas" variant="outline">
          Aktivitas Saya
        </DiscoveryLink>
        <DiscoveryLink href="/workshop" variant="outline">
          Katalog Workshop
        </DiscoveryLink>
      </nav>
    </main>
  );
}
