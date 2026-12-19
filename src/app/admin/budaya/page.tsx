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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengelolaan &amp; Moderasi Arsip Budaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Verifikasi referensi dan publikasikan catatan budaya serta koordinat
            publik ke Arsip Budaya, Peta Leaflet, dan Pencarian Global (DD-014
            dipertahankan).
          </p>
        </header>
        <AdminModerationBoard
          endpoint="/api/v1/admin/cultures"
          mode="publication"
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
              meta: `${c.category_name} · ${c.sources_count} sumber · ${locationText}`,
            };
          })}
        />
      </div>
    </main>
  );
}
