import type { Metadata } from "next";
import Link from "next/link";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";
import { Badge, Card } from "@/components/ui/surfaces";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { listApplicationsForUser } from "@/features/regeneration/server/catalogue";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatTicketStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import { listUserWorkshopBookings } from "@/features/experiences/server/catalogue";

export const metadata: Metadata = { title: "Aktivitas Saya | WARISAN" };

export default async function Page() {
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const [applications, workshopBookings] = await Promise.all([
    listApplicationsForUser(client, profile.id).catch(() => []),
    listUserWorkshopBookings(client, profile.id).catch(() => []),
  ]);

  return (
    <UserFeaturePage
      title="Aktivitas Saya"
      description="Pantau reservasi Katalog Workshop, e-tiket kehadiran, dan pendaftaran Program Regenerasi budaya Anda."
    >
      {workshopBookings.length > 0 && (
        <section
          aria-labelledby="aktivitas-workshop-heading"
          className="grid gap-3"
        >
          <h2
            id="aktivitas-workshop-heading"
            className="font-display text-xl font-bold text-primary"
          >
            Reservasi & E-Tiket Workshop ({workshopBookings.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {workshopBookings.map((booking) => (
              <Card key={booking.id} className="grid gap-2 bg-surface-sage p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {booking.workshop_region} ·{" "}
                    {formatRupiah(booking.total_price)}
                  </span>
                  <Badge>{formatBookingStatusLabel(booking.status)}</Badge>
                </div>
                <h3 className="font-display text-base font-bold text-primary">
                  {booking.workshop_title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {formatWorkshopDateTime(booking.starts_at)}
                </p>
                {booking.ticket && (
                  <p className="stitch-mono text-xs text-foreground">
                    Tiket {booking.ticket.ticket_code} ·{" "}
                    {formatTicketStatusLabel(booking.ticket.status)}
                  </p>
                )}
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href={`/workshop/reservasi/${booking.id}`}
                    className="ui-focus text-sm font-semibold text-primary underline"
                  >
                    Detail Reservasi
                  </Link>
                  {booking.ticket && (
                    <Link
                      href={`/workshop/tiket/${booking.ticket.id}`}
                      className="ui-focus text-sm font-semibold text-primary underline"
                    >
                      Buka E-Tiket QR
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      {applications.length > 0 && (
        <section
          aria-labelledby="aktivitas-regenerasi-heading"
          className="grid gap-3"
        >
          <h2
            id="aktivitas-regenerasi-heading"
            className="font-display text-xl font-bold text-primary"
          >
            Aktivitas Program Regenerasi ({applications.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {applications.map((app) => (
              <Card key={app.id} className="grid gap-2 bg-surface-sage p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {app.program?.region ?? "Program Regenerasi"}
                  </span>
                  <Badge>{APPLICATION_STATUS_LABELS[app.status]}</Badge>
                </div>
                <h3 className="font-display text-base font-bold text-primary">
                  {app.program?.title ?? "Program Regenerasi"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Milestone disetujui: {app.progress.approved_count}/
                  {app.progress.total_count} ({app.progress.progress_percent}%)
                </p>
                <div>
                  <Link
                    href={`/regenerasi/aplikasi/${app.id}`}
                    className="ui-focus text-sm font-semibold text-primary underline"
                  >
                    Buka Ruang Belajar / Status
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <div className="user-feature-actions">
        <DiscoveryLink href={userRoutes.workshop.href}>
          Jelajahi Katalog Workshop
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.regenerasi.href} variant="outline">
          Jelajahi Program Regenerasi
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.belajar.href} variant="outline">
          Mulai Belajar Bahasa
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.portofolio.href} variant="outline">
          Buka Portofolio Keterampilan
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.tersimpan.href} variant="text">
          Buka Tersimpan
        </DiscoveryLink>
      </div>
    </UserFeaturePage>
  );
}
