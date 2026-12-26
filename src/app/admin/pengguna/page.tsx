import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listAdminUsers } from "@/features/admin-dashboard/server/users-partners";
import { AdminUsersManager } from "@/features/admin-dashboard/components/admin-users-manager";

export const metadata: Metadata = {
  title: "Pengelolaan Pengguna | Admin WARISAN",
};

export default async function AdminUsersPage() {
  const { profile, email } = await requirePageAccount("admin");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const data = await listAdminUsers(
    { client, admin, profile, email },
    { page: 1, pageSize: 100 },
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
          <h1>Pengelolaan Pengguna</h1>
          <p>
            Direktori akun dan kontrol status aktif, penangguhan, atau nonaktif
            dengan verifikasi ulang kata sandi Admin serta perlindungan akun
            Admin resmi.
          </p>
        </div>
      </header>
      <AdminUsersManager initialItems={data.items} />
    </main>
  );
}
