import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { listUserNotifications } from "@/features/notifications/server/service";
import { NotificationsWorkspace } from "@/features/notifications/components/notifications-workspace";

export const metadata: Metadata = { title: "Notifikasi | WARISAN" };

export default async function NotifikasiPage() {
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const data = await listUserNotifications({
    client,
    userId: profile.id,
    filter: "all",
    page: 1,
    pageSize: 50,
  });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Notifikasi</h1>
        <p className="stitch-intro">
          Pantau pembaruan reservasi Workshop, status pembayaran Midtrans
          Sandbox, Program Regenerasi, dan pengajuan Mitra Budaya Anda.
        </p>
      </header>

      <NotificationsWorkspace
        initialItems={data.items}
        initialUnreadCount={data.unread_count}
      />
    </main>
  );
}
