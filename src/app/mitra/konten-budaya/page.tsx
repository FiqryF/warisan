import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listPartnerCultures } from "@/features/partner-dashboard/server/content";
import { PartnerCulturesWorkspace } from "@/features/partner-dashboard/components/partner-cultures-workspace";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Kelola Konten Budaya | Mitra WARISAN",
};

export default async function PartnerCulturesPage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("owner_id", profile.id)
    .maybeSingle();

  const data = partner
    ? await listPartnerCultures({ client, admin, profile, partner })
    : { items: [], categories: [] };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Arsip & Dokumentasi"
        title="Pengelolaan Konten Budaya"
        description="Susun draf catatan budaya lengkap dengan koordinat geografis dan sumber rujukan untuk diajukan ke moderasi Admin."
      />

      <PartnerCulturesWorkspace
        initialItems={data.items}
        categories={data.categories}
      />
    </main>
  );
}
