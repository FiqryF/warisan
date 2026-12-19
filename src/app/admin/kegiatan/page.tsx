import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listAdminPrograms } from "@/features/admin-dashboard/server/moderation";
import { AdminModerationBoard } from "@/features/admin-dashboard/components/admin-moderation-board";

export const metadata: Metadata = {
  title: "Moderasi Program & Workshop | Admin WARISAN",
};

export default async function AdminProgramsPage() {
  const { profile, email } = await requirePageAccount("admin");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const items = await listAdminPrograms({ client, admin, profile, email });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Moderasi Program Regenerasi &amp; Workshop
          </h1>
          <p className="text-sm text-muted-foreground">
            Tinjau pengajuan Program Regenerasi dan Workshop (`experience`) dari
            Mitra Budaya terverifikasi sebelum tampil di katalog pengguna.
          </p>
        </header>
        <AdminModerationBoard
          endpoint="/api/v1/admin/programs"
          mode="publication"
          emptyTitle="Belum ada program atau workshop pada filter ini"
          initialItems={items.map((p) => ({
            id: p.id,
            title: p.title,
            subtitle: `Penyelenggara: ${p.partner_name} · Budaya: ${p.culture_name} · Kapasitas: ${p.capacity ?? "—"}`,
            status: p.status,
            status_label: p.status_label,
            meta: p.type_label,
          }))}
        />
      </div>
    </main>
  );
}
