import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listPartnerLearningCourses } from "@/features/partner-dashboard/server/content";
import { PartnerLearningWorkspace } from "@/features/partner-dashboard/components/partner-learning-workspace";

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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengelolaan Materi Pembelajaran
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola draf kursus, pelajaran, dan soal latihan bahasa daerah sesuai
            alur moderasi tanpa mengganggu progres peserta existing.
          </p>
        </header>

        <PartnerLearningWorkspace
          initialItems={data.items}
          cultures={data.cultures}
        />
      </div>
    </main>
  );
}
