import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listPartnerCultures } from "@/features/partner-dashboard/server/content";
import { PartnerCulturesWorkspace } from "@/features/partner-dashboard/components/partner-cultures-workspace";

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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengelolaan Konten Budaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Susun draf catatan budaya, koordinat geografis tervalidasi, dan
            sumber rujukan untuk diajukan ke moderasi Admin WARISAN.
          </p>
        </header>

        <PartnerCulturesWorkspace
          initialItems={data.items}
          categories={data.categories}
        />
      </div>
    </main>
  );
}
