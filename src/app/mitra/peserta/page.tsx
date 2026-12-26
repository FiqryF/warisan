import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";
import { PartnerParticipantsWorkspace } from "@/features/partner-dashboard/components/partner-participants-workspace";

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
      <PartnerPageHeader
        eyebrow="Operasional Peserta"
        title="Pusat Pengelolaan Peserta"
        description="Pantau pendaftar Program Regenerasi dan kehadiran sesi Workshop Anda dalam satu tampilan terstruktur. Data dibatasi hanya pada informasi operasional kegiatan milik Anda."
      />

      <PartnerParticipantsWorkspace
        applications={regenData.applications}
        workshopSessions={workshopSessions}
      />
    </main>
  );
}
