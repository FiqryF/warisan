import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listAdminLearningCourses } from "@/features/admin-dashboard/server/moderation";
import { AdminModerationBoard } from "@/features/admin-dashboard/components/admin-moderation-board";

export const metadata: Metadata = {
  title: "Moderasi Materi Pembelajaran | Admin WARISAN",
};

export default async function AdminLearningPage() {
  const { profile, email } = await requirePageAccount("admin");
  const client = await createRequestSupabaseClient();
  const admin = createPrivilegedSupabaseClient();
  const items = await listAdminLearningCourses({
    client,
    admin,
    profile,
    email,
  });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Manajemen Konten</p>
          <h1>Moderasi Materi Pembelajaran Bahasa Daerah</h1>
          <p>
            Tinjau dan setujui publikasi kursus, pelajaran, dan kuis tanpa
            mengubah progres peserta maupun mengekspos kunci jawaban.
          </p>
        </div>
      </header>
      <AdminModerationBoard
        endpoint="/api/v1/admin/courses"
        mode="publication"
        layout="table"
        emptyTitle="Belum ada kursus pembelajaran pada filter ini"
        initialItems={items.map((c) => ({
          id: c.id,
          title: c.title,
          subtitle: (c.description ?? "").slice(0, 180),
          status: c.status,
          status_label: c.status_label,
          category: c.culture_name,
          meta: `${c.difficulty} · ${c.lessons_count} pelajaran`,
        }))}
      />
    </main>
  );
}
