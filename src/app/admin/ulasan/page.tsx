import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminReviews } from "@/features/admin-dashboard/server/operations";
import { AdminModerationBoard } from "@/features/admin-dashboard/components/admin-moderation-board";

export const metadata: Metadata = {
  title: "Moderasi Ulasan & Laporan | Admin WARISAN",
};

export default async function AdminReviewsPage() {
  await requirePageAccount("admin");
  const items = await listAdminReviews();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Moderasi Ulasan &amp; Laporan Pengguna
          </h1>
          <p className="text-sm text-muted-foreground">
            Terbitkan, tolak, atau arsipkan ulasan peserta tanpa mengubah isi
            ulasan. Hanya ulasan terbit (`published`) dari kehadiran selesai
            yang masuk ke rata-rata rating publik.
          </p>
        </header>
        <AdminModerationBoard
          endpoint="/api/v1/admin/reviews"
          mode="review"
          emptyTitle="Belum ada ulasan pada filter ini"
          initialItems={items.map((r) => ({
            id: r.id,
            title: `${r.program_title} — ★ ${r.rating}/5 oleh ${r.reviewer_name}`,
            subtitle: r.comment,
            status: r.status,
            status_label: r.status_label,
            meta: `Status booking: ${r.booking_status} · ${r.created_at.slice(0, 10)}`,
          }))}
        />
      </div>
    </main>
  );
}
