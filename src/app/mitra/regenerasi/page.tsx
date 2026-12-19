import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { requirePageAccount } from "@/features/auth/server/account";
import { ErrorState } from "@/components/ui/feedback";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { PartnerReviewBoard } from "@/features/regeneration/components/partner-review-board";
import { listPartnerProgramsByType } from "@/features/partner-dashboard/server/programs";
import { PartnerProgramsManager } from "@/features/partner-dashboard/components/partner-programs-manager";

export const metadata: Metadata = {
  title: "Kelola Program Regenerasi | Mitra WARISAN",
};

export default async function PartnerRegenerationPage() {
  const { profile } = await requirePageAccount("partner");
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
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Tinjauan Program Regenerasi
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
            Kelola kurikulum, milestone, seleksi pendaftaran, tinjauan bukti
            praktik, dan evaluasi kompetensi pada Program Regenerasi milik Anda.
          </p>
        </header>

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

        <PartnerProgramsManager
          mode="regeneration"
          initialItems={managed.items}
          cultures={managed.cultures}
        />
      </div>
    </main>
  );
}
