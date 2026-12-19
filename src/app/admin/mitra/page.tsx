import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listAdminPartnersAndVerifications } from "@/features/admin-dashboard/server/users-partners";
import { AdminPartnersManager } from "@/features/admin-dashboard/components/admin-partners-manager";

export const metadata: Metadata = {
  title: "Verifikasi & Pengelolaan Mitra | Admin WARISAN",
};

export default async function AdminPartnersPage() {
  const { profile, email } = await requirePageAccount("admin");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const items = await listAdminPartnersAndVerifications(
    { client, admin, profile, email },
    "all",
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Verifikasi &amp; Pengelolaan Mitra Budaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Tinjau dokumen privat pengajuan Mitra Budaya (tautan bertanda tangan
            60 detik) dan lakukan persetujuan/penolakan atomik dengan audit log.
          </p>
        </header>
        <AdminPartnersManager initialItems={items} />
      </div>
    </main>
  );
}
