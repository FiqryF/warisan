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
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Manajemen Konten</p>
          <h1>Moderasi Ulasan &amp; Laporan Pengguna</h1>
          <p>
            Terbitkan, tolak, atau arsipkan ulasan peserta tanpa mengubah teks
            asli pengguna. Hanya ulasan terbit dari kehadiran selesai yang
            dihitung dalam rating publik.
          </p>
        </div>
      </header>
      <AdminModerationBoard
        endpoint="/api/v1/admin/reviews"
        mode="review"
        layout="reviews"
        emptyTitle="Belum ada ulasan pada filter ini"
        initialItems={items.map((r) => ({
          id: r.id,
          title: r.program_title,
          subtitle: r.comment,
          status: r.status,
          status_label: r.status_label,
          rating: r.rating,
          dateLabel: r.created_at.slice(0, 10),
          meta: `Oleh ${r.reviewer_name} · Status booking: ${r.booking_status}`,
        }))}
      />
    </main>
  );
}
