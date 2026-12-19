import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { requirePageAccount } from "@/features/auth/server/account";
import { PartnerWorkshopCheckinBoard } from "@/features/experiences/components/partner-workshop-checkin";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";
import { listPartnerProgramsByType } from "@/features/partner-dashboard/server/programs";
import { PartnerProgramsManager } from "@/features/partner-dashboard/components/partner-programs-manager";

export const metadata: Metadata = {
  title: "Kelola Workshop & Check-in Mitra | WARISAN",
};

export default async function PartnerWorkshopCheckinPage() {
  const { profile } = await requirePageAccount("partner");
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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="stitch-display text-2xl font-extrabold text-primary sm:text-3xl">
            Check-in Kehadiran Workshop Budaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola workshop, jadwal sesi, kapasitas anti-overselling, serta
            validasi QR e-tiket dan kode tiket peserta milik Mitra Budaya Anda.
          </p>
        </header>

        <PartnerWorkshopCheckinBoard initialSessions={sessions} />

        <PartnerProgramsManager
          mode="experience"
          initialItems={managed.items}
          cultures={managed.cultures}
        />
      </div>
    </main>
  );
}
