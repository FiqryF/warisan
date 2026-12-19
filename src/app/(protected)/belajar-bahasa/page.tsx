import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  History,
  Sparkles,
} from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Pembelajaran Bahasa Daerah | WARISAN",
};

function courseBadgeClassName(
  progressPercent: number,
  enrolled: boolean,
): string {
  if (progressPercent === 100) return "bg-primary text-primary-foreground";
  if (enrolled) return "bg-secondary text-primary";
  return "";
}

function courseBadgeLabel(progressPercent: number, enrolled: boolean): string {
  if (progressPercent === 100) return "Selesai";
  if (enrolled) return `Progres ${progressPercent}%`;
  return "Tersedia";
}

export default async function LearningCatalogPage() {
  const { profile } = await requirePageAccount("user");
  let overview: Awaited<ReturnType<typeof readUserLearningOverview>> | null =
    null;
  let unavailable = false;

  try {
    const client = await createRequestSupabaseClient();
    overview = await readUserLearningOverview(client, profile.id);
  } catch {
    unavailable = true;
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="ue-hero-dark grid gap-5 p-6 sm:p-8">
        <div className="grid gap-2">
          <p className="user-editorial-eyebrow">Bahasa Daerah Nusantara</p>
          <h1 className="stitch-display text-white">
            Pembelajaran Bahasa Daerah
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-emerald-100/90">
            Pelajari bahasa daerah Nusantara secara bertahap dengan materi
            kosakata, tingkat tutur, latihan interaktif, dan progres tersimpan.{" "}
            <Link
              href="/profil/portofolio"
              className="ui-focus font-semibold text-white underline underline-offset-4 hover:text-amber-200"
            >
              Lihat Pencapaian di Portofolio
            </Link>
          </p>
        </div>

        {!unavailable && overview && (
          <section
            aria-label="Ringkasan progres belajar"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="ue-glass-tile grid gap-1 p-4">
              <span className="stitch-mono text-[11px] uppercase tracking-wider text-emerald-100/80">
                Total XP
              </span>
              <p className="flex items-center gap-2 font-display text-2xl font-extrabold text-white">
                <Sparkles
                  size={20}
                  className="text-amber-400"
                  aria-hidden="true"
                />
                {overview.gamification.total_xp} XP
              </p>
            </div>
            <div className="ue-glass-tile grid gap-1 p-4">
              <span className="stitch-mono text-[11px] uppercase tracking-wider text-emerald-100/80">
                Streak Aktif (WIB)
              </span>
              <p className="flex items-center gap-2 font-display text-2xl font-extrabold text-white">
                <Flame
                  size={20}
                  className="text-amber-400"
                  aria-hidden="true"
                />
                {overview.gamification.streak.current_streak} hari
              </p>
              <span className="text-xs text-emerald-100/80">
                {overview.gamification.streak.learned_today
                  ? "Aktif belajar hari ini"
                  : "Selesaikan 1 latihan hari ini"}
              </span>
            </div>
            <div className="ue-glass-tile grid gap-1 p-4">
              <span className="stitch-mono text-[11px] uppercase tracking-wider text-emerald-100/80">
                Pelajaran Tuntas
              </span>
              <p className="flex items-center gap-2 font-display text-2xl font-extrabold text-white">
                <CheckCircle2
                  size={20}
                  className="text-emerald-200"
                  aria-hidden="true"
                />
                {overview.gamification.completed_lessons} /{" "}
                {overview.courses.reduce(
                  (sum, course) => sum + course.total_lessons,
                  0,
                )}
              </p>
            </div>
            <div className="ue-glass-tile grid gap-1 p-4">
              <span className="stitch-mono text-[11px] uppercase tracking-wider text-emerald-100/80">
                Unit Tuntas
              </span>
              <p className="flex items-center gap-2 font-display text-2xl font-extrabold text-white">
                <Award
                  size={20}
                  className="text-emerald-200"
                  aria-hidden="true"
                />
                {overview.gamification.completed_units} /{" "}
                {overview.courses.reduce(
                  (sum, course) => sum + course.total_units,
                  0,
                )}
              </p>
            </div>
          </section>
        )}
      </header>

      {unavailable || !overview ? (
        <ErrorState title="Katalog pembelajaran sementara tidak tersedia">
          <p>
            Terjadi kendala saat memuat data bahasa daerah dari database. Muat
            ulang halaman untuk mencoba lagi.
          </p>
          <p className="mt-3">
            <Link
              href="/belajar-bahasa"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Muat ulang
            </Link>
          </p>
        </ErrorState>
      ) : (
        <div className="grid gap-8">
          {overview.active_course && (
            <section aria-labelledby="lanjutkan-belajar-heading">
              <Card className="grid gap-4 border-primary/25 bg-secondary/60 p-5 sm:flex sm:items-center sm:justify-between">
                <div className="grid gap-1">
                  <p className="stitch-mono text-xs text-primary uppercase">
                    Sedang Dipelajari · {overview.active_course.language.region}
                  </p>
                  <h2
                    id="lanjutkan-belajar-heading"
                    className="font-display text-xl font-extrabold text-primary"
                  >
                    {overview.active_course.title}
                  </h2>
                  <p className="text-sm text-foreground">
                    {overview.active_course.completed_lessons} dari{" "}
                    {overview.active_course.total_lessons} pelajaran selesai (
                    {overview.active_course.progress_percent}%)
                    {overview.active_course.next_lesson_title
                      ? ` · Berikutnya: ${overview.active_course.next_lesson_title}`
                      : " · Semua pelajaran selesai"}
                  </p>
                </div>
                <Link
                  href={
                    overview.active_course.next_lesson_id
                      ? `/belajar-bahasa/${overview.active_course.slug}/pelajaran/${overview.active_course.next_lesson_id}`
                      : `/belajar-bahasa/${overview.active_course.slug}`
                  }
                  className="ui-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  Lanjutkan Belajar
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Card>
            </section>
          )}

          <section
            aria-labelledby="katalog-bahasa-heading"
            className="grid gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="katalog-bahasa-heading"
                className="flex items-center gap-2 font-display text-xl font-bold text-primary"
              >
                <BookOpen size={20} aria-hidden="true" />
                Pilih Bahasa Daerah ({overview.courses.length})
              </h2>
            </div>

            {overview.courses.length === 0 ? (
              <EmptyState title="Belum ada kursus bahasa daerah yang terbit">
                <p>
                  Materi bahasa daerah akan tampil di sini setelah
                  dipublikasikan.
                </p>
              </EmptyState>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {overview.courses.map((course) => (
                  <Card
                    key={course.id}
                    className="editorial-card flex flex-col justify-between gap-4 p-5 sm:p-6"
                  >
                    <div className="grid gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="stitch-mono text-xs text-muted-foreground">
                          {course.language.region}
                        </span>
                        <Badge
                          className={cn(
                            courseBadgeClassName(
                              course.progress_percent,
                              course.enrolled,
                            ),
                          )}
                        >
                          {courseBadgeLabel(
                            course.progress_percent,
                            course.enrolled,
                          )}
                        </Badge>
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-primary">
                        {course.title}
                      </h3>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {course.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <strong>Tingkat tutur:</strong>{" "}
                        {course.language.register}
                      </p>
                      <div className="grid gap-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-primary">
                          <span>
                            {course.total_units} unit · {course.total_lessons}{" "}
                            pelajaran
                          </span>
                          <span>
                            {course.completed_lessons}/{course.total_lessons}{" "}
                            tuntas
                          </span>
                        </div>
                        <progress
                          value={course.progress_percent}
                          max={100}
                          aria-label={`Progres ${course.title}`}
                          className="h-2 w-full overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                      <Link
                        href={`/arsip-budaya/${course.culture_slug}`}
                        className="ui-focus text-xs font-semibold text-muted-foreground hover:text-primary hover:underline"
                      >
                        Terkait: {course.culture_name}
                      </Link>
                      <Link
                        href={`/belajar-bahasa/${course.slug}`}
                        className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        {course.enrolled
                          ? "Lanjutkan Belajar"
                          : "Mulai Belajar"}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="pencapaian-heading" className="grid gap-4">
            <h2
              id="pencapaian-heading"
              className="flex items-center gap-2 font-display text-xl font-bold text-primary"
            >
              <Award size={20} aria-hidden="true" />
              Pencapaian Belajar
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {overview.gamification.achievements.map((item) => (
                <Card
                  key={item.id}
                  className={cn(
                    "grid gap-1 p-4",
                    item.unlocked
                      ? "border-primary/30 bg-surface-sage"
                      : "border-dashed border-border bg-background",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-primary">
                      {item.title}
                    </h3>
                    <Badge
                      className={cn(
                        item.unlocked
                          ? "bg-primary text-primary-foreground"
                          : "",
                      )}
                    >
                      {item.unlocked ? "Tercapai" : "Belum"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </Card>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="riwayat-belajar-heading"
            className="grid gap-4"
          >
            <h2
              id="riwayat-belajar-heading"
              className="flex items-center gap-2 font-display text-xl font-bold text-primary"
            >
              <History size={20} aria-hidden="true" />
              Riwayat Latihan Terbaru
            </h2>
            {overview.history.length === 0 ? (
              <EmptyState title="Belum ada riwayat latihan">
                <p>
                  Pilih salah satu bahasa daerah di atas dan selesaikan
                  pelajaran pertamamu untuk mulai mencatat riwayat belajar.
                </p>
              </EmptyState>
            ) : (
              <Card className="divide-y divide-border bg-background p-0">
                {overview.history.map((entry) => (
                  <div
                    key={entry.attempt_id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="grid gap-0.5">
                      <p className="stitch-mono text-xs text-muted-foreground">
                        {entry.language_name}
                        {entry.unit_title ? ` · ${entry.unit_title}` : ""}
                      </p>
                      <p className="font-display text-sm font-bold text-primary">
                        {entry.lesson_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Jakarta",
                        }).format(new Date(entry.completed_at))}{" "}
                        WIB
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        className={cn(
                          entry.passed
                            ? "bg-primary text-primary-foreground"
                            : "bg-accent-container text-accent-foreground",
                        )}
                      >
                        Skor {Math.round(entry.score)}% ·{" "}
                        {entry.passed ? "Lulus" : "Ulangi"}
                      </Badge>
                      {entry.language_slug && entry.lesson_id && (
                        <Link
                          href={`/belajar-bahasa/${entry.language_slug}/pelajaran/${entry.lesson_id}`}
                          className="ui-focus text-xs font-semibold text-primary underline"
                        >
                          Buka
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
