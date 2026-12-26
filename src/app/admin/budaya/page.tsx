import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listAdminCultures } from "@/features/admin-dashboard/server/moderation";
import { AdminModerationBoard } from "@/features/admin-dashboard/components/admin-moderation-board";

export const metadata: Metadata = {
  title: "Moderasi Arsip Budaya | Admin WARISAN",
};

export default async function AdminCulturesPage() {
  const { profile, email } = await requirePageAccount("admin");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const items = await listAdminCultures({ client, admin, profile, email });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Manajemen Konten</p>
          <h1>Pengelolaan &amp; Moderasi Arsip Budaya</h1>
          <p>
            Verifikasi sumber referensi dan publikasikan catatan budaya serta
            koordinat publik ke Arsip Budaya, Peta Leaflet, dan Pencarian
            Global.
          </p>
        </div>
      </header>
      <AdminModerationBoard
        endpoint="/api/v1/admin/cultures"
        mode="publication"
        layout="table"
        emptyTitle="Belum ada catatan budaya pada filter ini"
        initialItems={items.map((c) => {
          const locationText = c.location
            ? `${c.location.location_name}, ${c.location.province}`
            : "Tanpa lokasi";
          return {
            id: c.id,
            title: c.name,
            subtitle: c.description.slice(0, 180),
            status: c.status,
            status_label: c.status_label,
            category: c.category_name,
            meta: `${c.sources_count} sumber · ${locationText}`,
          };
        })}
      />
    </main>
  );
}
