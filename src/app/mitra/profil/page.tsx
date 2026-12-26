import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { readPartnerProfileAndVerification } from "@/features/partner-dashboard/server/content";
import { PartnerProfileWorkspace } from "@/features/partner-dashboard/components/partner-profile-workspace";
import {
  PartnerEmptyPanel,
  PartnerPageHeader,
} from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Profil & Verifikasi Mitra | WARISAN",
};

export default async function PartnerProfilePage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();

  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("owner_id", profile.id)
    .maybeSingle();

  const data = partner
    ? await readPartnerProfileAndVerification({
        client,
        admin,
        profile,
        partner,
      })
    : null;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Identitas & Kredibilitas"
        title="Profil & Verifikasi Mitra"
        description="Perbarui profil publik pelaku budaya Anda dan pantau status verifikasi resmi dari Administrator WARISAN."
      />

      {data ? (
        <PartnerProfileWorkspace initialData={data} />
      ) : (
        <PartnerEmptyPanel
          title="Data mitra tidak ditemukan"
          description="Hubungi administrator WARISAN apabila akun mitra Anda belum tertaut dengan profil organisasi."
        />
      )}
    </main>
  );
}
