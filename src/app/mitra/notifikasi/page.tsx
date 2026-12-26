import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { listUserNotifications } from "@/features/notifications/server/service";
import { NotificationsWorkspace } from "@/features/notifications/components/notifications-workspace";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

export const metadata: Metadata = {
  title: "Notifikasi Mitra | WARISAN",
};

export default async function PartnerNotificationsPage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();

  const initial = await listUserNotifications({
    client,
    userId: profile.id,
    filter: "all",
    page: 1,
    pageSize: 20,
  }).catch(() => ({
    items: [],
    unread_count: 0,
    total: 0,
    page: 1,
    page_size: 20,
  }));

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Pusat Pemberitahuan"
        title="Notifikasi Mitra"
        description="Pantau pemberitahuan pendaftaran peserta, aktivitas workshop, dan pembaruan status verifikasi mitra Anda."
      />

      <NotificationsWorkspace
        initialItems={initial.items}
        initialUnreadCount={initial.unread_count}
      />
    </main>
  );
}
