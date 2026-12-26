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
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Manajemen Konten</p>
          <h1>Moderasi Program Regenerasi &amp; Workshop</h1>
          <p>
            Tinjau pengajuan Program Regenerasi dan Workshop (
            <code className="admin-code-chip">experience</code>) dari Mitra
            Budaya terverifikasi sebelum tayang di katalog pengguna.
          </p>
        </div>
      </header>
      <AdminModerationBoard
        endpoint="/api/v1/admin/programs"
        mode="publication"
        layout="table"
        typeOptions={[
          { value: "regeneration", label: "Program Regenerasi" },
          { value: "experience", label: "Workshop" },
        ]}
        emptyTitle="Belum ada program atau workshop pada filter ini"
        initialItems={items.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: `Penyelenggara: ${p.partner_name} · Budaya: ${p.culture_name}`,
          status: p.status,
          status_label: p.status_label,
          category: p.type_label,
          itemType: p.type,
          meta: `Kapasitas: ${p.capacity ?? "—"}`,
        }))}
      />
    </main>
  );
}
