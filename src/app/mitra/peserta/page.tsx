import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";
import { partnerRoutes } from "@/config/partner-navigation";

export const metadata: Metadata = {
  title: "Pengelolaan Peserta | Mitra WARISAN",
};

export default async function PartnerParticipantsPage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();

  const [regenData, workshopSessions] = await Promise.all([
    listPartnerApplications(client, profile.id).catch(() => ({
      programs: [],
      applications: [],
    })),
    listPartnerWorkshopSessions(profile.id).catch(() => []),
  ]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pusat Pengelolaan Peserta
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau peserta Program Regenerasi dan peserta Workshop secara
            terpisah. Data dibatasi hanya pada informasi operasional kegiatan
            milik Anda (privasi peserta terlindungi).
          </p>
        </header>

        {/* Section 1: Program Regenerasi Participants */}
        <section
          aria-labelledby="peserta-regenerasi-heading"
          className="grid gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="peserta-regenerasi-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Peserta Program Regenerasi ({regenData.applications.length})
            </h2>
            <Link
              href={partnerRoutes.regenerasi.href}
              className="ui-focus text-xs font-semibold text-primary underline"
            >
              Buka Seleksi &amp; Tinjauan Lengkap
            </Link>
          </div>
          {regenData.applications.length === 0 ? (
            <EmptyState title="Belum ada pendaftar Program Regenerasi">
              <p>Pendaftar yang masuk pada program Anda akan tampil di sini.</p>
            </EmptyState>
          ) : (
            <ul className="grid gap-3">
              {regenData.applications.map((app) => (
                <li key={app.id}>
                  <Card className="grid gap-2 bg-background p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-bold text-primary">
                          {app.applicant_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.program_title} · Progres milestone:{" "}
                          {app.approved_milestones} / {app.total_milestones}
                        </p>
                      </div>
                      <Badge className="bg-surface-sage text-primary">
                        {app.status}
                      </Badge>
                    </div>
                    {app.motivation && (
                      <p className="text-xs text-foreground">
                        <strong>Motivasi:</strong> {app.motivation}
                      </p>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 2: Workshop Participants (Read-only payment & check-in summary) */}
        <section
          aria-labelledby="peserta-workshop-heading"
          className="grid gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="peserta-workshop-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Kehadiran &amp; Sesi Workshop ({workshopSessions.length} Sesi)
            </h2>
            <Link
              href={partnerRoutes.workshop.href}
              className="ui-focus text-xs font-semibold text-primary underline"
            >
              Buka Pemindai QR Check-in
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            Status pembayaran diverifikasi otomatis oleh server Midtrans Sandbox
            dan bersifat baca-saja bagi Mitra.
          </p>
          {workshopSessions.length === 0 ? (
            <EmptyState title="Belum ada sesi workshop tercatat">
              <p>
                Tambahkan sesi pada menu Workshop untuk mulai menerima
                reservasi.
              </p>
            </EmptyState>
          ) : (
            <ul className="grid gap-3">
              {workshopSessions.map((s) => (
                <li key={s.session_id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3 bg-background p-4">
                    <div>
                      <p className="font-display text-base font-bold text-primary">
                        {s.workshop_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {s.starts_at.slice(0, 16).replace("T", " ")} ·{" "}
                        {s.location_name ?? "Lokasi sesi"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge className="bg-surface-sage text-primary">
                        Terkonfirmasi: {s.confirmed_count} / {s.capacity}
                      </Badge>
                      <Badge className="border border-border bg-background text-foreground">
                        Hadir (Check-in): {s.checked_in_count}
                      </Badge>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
