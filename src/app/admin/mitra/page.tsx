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
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Manajemen Pengguna</p>
          <h1>Verifikasi &amp; Pengelolaan Mitra Budaya</h1>
          <p>
            Tinjau dokumen privat pengajuan Mitra Budaya melalui tautan bertanda
            tangan 60 detik dan tetapkan keputusan atomik lengkap dengan audit
            log.
          </p>
        </div>
      </header>
      <AdminPartnersManager initialItems={items} />
    </main>
  );
}
