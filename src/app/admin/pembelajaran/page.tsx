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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Moderasi Materi Pembelajaran Bahasa Daerah
          </h1>
          <p className="text-sm text-muted-foreground">
            Tinjau dan setujui publikasi kursus, pelajaran, dan kuis tanpa
            mengubah progres peserta existing maupun mengekspos kunci jawaban.
          </p>
        </header>
        <AdminModerationBoard
          endpoint="/api/v1/admin/courses"
          mode="publication"
          emptyTitle="Belum ada kursus pembelajaran pada filter ini"
          initialItems={items.map((c) => ({
            id: c.id,
            title: c.title,
            subtitle: (c.description ?? "").slice(0, 180),
            status: c.status,
            status_label: c.status_label,
            meta: `${c.culture_name} · ${c.difficulty} · ${c.lessons_count} pelajaran`,
          }))}
        />
      </div>
    </main>
  );
}
