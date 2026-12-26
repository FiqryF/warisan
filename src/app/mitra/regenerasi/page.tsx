import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { requirePageAccount } from "@/features/auth/server/account";
import { ErrorState } from "@/components/ui/feedback";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { PartnerReviewBoard } from "@/features/regeneration/components/partner-review-board";
import { listPartnerProgramsByType } from "@/features/partner-dashboard/server/programs";
import { PartnerProgramsManager } from "@/features/partner-dashboard/components/partner-programs-manager";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Kelola Program Regenerasi | Mitra WARISAN",
};

export default async function PartnerRegenerationPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ buat?: string }>;
}>) {
  const { profile } = await requirePageAccount("partner");
  const sp = await searchParams;
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();

  let data: Awaited<ReturnType<typeof listPartnerApplications>> | null = null;
  let unavailable = false;
  try {
    data = await listPartnerApplications(client, profile.id);
  } catch {
    unavailable = true;
  }

  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("owner_id", profile.id)
    .maybeSingle();

  const managed = partner
    ? await listPartnerProgramsByType(
        { client, admin, profile, partner },
        "regeneration",
      ).catch(() => ({ items: [], cultures: [] }))
    : { items: [], cultures: [] };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Pembelajaran Berkelanjutan"
        title="Program Regenerasi"
        description="Kelola kurikulum, milestone, seleksi peserta, tinjauan bukti praktik, dan evaluasi kompetensi dalam program pendampingan budaya Anda."
      />

      <PartnerProgramsManager
        mode="regeneration"
        initialItems={managed.items}
        cultures={managed.cultures}
        defaultCreateOpen={sp.buat === "1"}
      />

      {unavailable || !data ? (
        <ErrorState title="Data regenerasi mitra sementara tidak tersedia">
          <p>Muat ulang halaman untuk mencoba mengambil data kembali.</p>
        </ErrorState>
      ) : (
        <PartnerReviewBoard
          programs={data.programs}
          applications={data.applications}
        />
      )}
    </main>
  );
}
