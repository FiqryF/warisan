import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { uuidSchema } from "@/features/learning/schemas";
import { readLessonForUser } from "@/features/learning/server/catalogue";
import { LessonWorkspace } from "@/features/learning/components/lesson-workspace";
import { Alert } from "@/components/ui/feedback";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/surfaces";

export const metadata: Metadata = {
  title: "Pelajaran Bahasa Daerah | WARISAN",
};

export default async function LessonPage({
  params,
}: Readonly<{ params: Promise<{ slug: string; lessonId: string }> }>) {
  const { slug, lessonId } = await params;
  const { profile } = await requirePageAccount("user");

  if (!uuidSchema.safeParse(lessonId).success) notFound();

  const client = await createRequestSupabaseClient();
  const result = await readLessonForUser(client, profile.id, lessonId);

  if (result.kind === "not_found") notFound();

  if (result.kind === "locked") {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="user-content user-feature-page"
      >
        <div>
          <BackButton
            fallbackHref={`/belajar-bahasa/${result.course_slug}`}
            label="Kembali"
          />
        </div>
        <Card className="grid gap-4 p-6">
          <div className="flex items-center gap-2 text-primary">
            <Lock size={22} aria-hidden="true" />
            <h1 className="font-display text-2xl font-extrabold">
              Pelajaran Masih Terkunci
            </h1>
          </div>
          <Alert tone="warning">
            <p className="font-bold">Selesaikan pelajaran sebelumnya dahulu</p>
            <p>
              {result.required_lesson_title
                ? `Kamu perlu menuntaskan "${result.required_lesson_title}" sebelum membuka pelajaran ini.`
                : "Selesaikan pelajaran sebelumnya pada jalur belajar untuk membuka materi ini."}
            </p>
          </Alert>
          <div className="flex flex-wrap gap-3">
            {result.required_lesson_id && (
              <Link
                href={`/belajar-bahasa/${result.course_slug}/pelajaran/${result.required_lesson_id}`}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Buka Pelajaran Sebelumnya
              </Link>
            )}
            <Link
              href={`/belajar-bahasa/${result.course_slug}`}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border-strong bg-background px-5 text-sm font-semibold text-primary hover:bg-secondary"
            >
              Kembali ke Jalur Belajar
            </Link>
          </div>
        </Card>
      </main>
    );
  }

  if (result.course.slug !== slug) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref={`/belajar-bahasa/${slug}`} label="Kembali" />
      </div>
      <LessonWorkspace
        course={result.course}
        lesson={result.lesson}
        quiz={result.quiz}
        recentAttempts={result.recent_attempts}
        nextLesson={result.next_lesson}
      />
    </main>
  );
}
