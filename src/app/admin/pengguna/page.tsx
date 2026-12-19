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
    { page: 1, pageSize: 50 },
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
            Pengelolaan Pengguna
          </h1>
          <p className="text-sm text-muted-foreground">
            Direktori akun dan kontrol status aktif/tangguhkan/nonaktifkan
            dengan verifikasi ulang kata sandi Admin dan perlindungan Admin
            resmi.
          </p>
        </header>
        <AdminUsersManager initialItems={data.items} />
      </div>
    </main>
  );
}
