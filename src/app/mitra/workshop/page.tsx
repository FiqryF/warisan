import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { requirePageAccount } from "@/features/auth/server/account";
import { PartnerWorkshopCheckinBoard } from "@/features/experiences/components/partner-workshop-checkin";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";
import { listPartnerProgramsByType } from "@/features/partner-dashboard/server/programs";
import { PartnerProgramsManager } from "@/features/partner-dashboard/components/partner-programs-manager";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Kelola Workshop & Check-in Mitra | WARISAN",
};

export default async function PartnerWorkshopCheckinPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ buat?: string }>;
}>) {
  const { profile } = await requirePageAccount("partner");
  const sp = await searchParams;
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();

  const [sessions, partnerRes] = await Promise.all([
    listPartnerWorkshopSessions(profile.id).catch(() => []),
    admin
      .from("partners")
      .select("id, owner_id, name, type, description, contact_info, status")
      .eq("owner_id", profile.id)
      .maybeSingle(),
  ]);

  const managed = partnerRes.data
    ? await listPartnerProgramsByType(
        { client, admin, profile, partner: partnerRes.data },
        "experience",
      ).catch(() => ({ items: [], cultures: [] }))
    : { items: [], cultures: [] };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Manajemen Acara & Sesi"
        title="Workshop & Check-in Kehadiran"
        description="Kelola jadwal sesi, kapasitas kursi, tarif workshop, dan catat kehadiran peserta melalui kode QR atau kode tiket."
      />

      <PartnerWorkshopCheckinBoard initialSessions={sessions} />

      <PartnerProgramsManager
        mode="experience"
        initialItems={managed.items}
        cultures={managed.cultures}
        defaultCreateOpen={sp.buat === "1"}
      />
    </main>
  );
}
