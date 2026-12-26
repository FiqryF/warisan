import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listPartnerLearningCourses } from "@/features/partner-dashboard/server/content";
import { PartnerLearningWorkspace } from "@/features/partner-dashboard/components/partner-learning-workspace";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Kelola Materi Pembelajaran | Mitra WARISAN",
};

export default async function PartnerLearningPage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("owner_id", profile.id)
    .maybeSingle();

  const data = partner
    ? await listPartnerLearningCourses({ client, admin, profile, partner })
    : { items: [], cultures: [] };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Edukasi Bahasa Daerah"
        title="Pengelolaan Materi Pembelajaran"
        description="Kelola draf kursus, pelajaran, dan soal latihan bahasa daerah untuk ditinjau sebelum dipublikasikan ke peserta."
      />

      <PartnerLearningWorkspace
        initialItems={data.items}
        cultures={data.cultures}
      />
    </main>
  );
}
