import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { readPartnerProfileAndVerification } from "@/features/partner-dashboard/server/content";
import { PartnerProfileWorkspace } from "@/features/partner-dashboard/components/partner-profile-workspace";
import { EmptyState } from "@/components/ui/feedback";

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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Profil &amp; Verifikasi Mitra
          </h1>
          <p className="text-sm text-muted-foreground">
            Perbarui profil publik pelaku budaya dan pantau catatan verifikasi
            resmi akun mitra Anda.
          </p>
        </header>

        {data ? (
          <PartnerProfileWorkspace initialData={data} />
        ) : (
          <EmptyState title="Data mitra tidak ditemukan">
            <p>
              Hubungi administrator WARISAN jika akun mitra Anda belum tertaut.
            </p>
          </EmptyState>
        )}
      </div>
    </main>
  );
}
