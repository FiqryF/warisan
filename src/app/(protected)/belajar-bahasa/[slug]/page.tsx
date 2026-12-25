import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookMarked,
  CheckCircle2,
  Compass,
  ExternalLink,
  Lock,
  PlayCircle,
  RotateCcw,
} from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserCoursePath } from "@/features/learning/server/catalogue";
import {
  MascotCompanionBanner,
  resolveMascotId,
} from "@/features/learning/components/nusantara-mascot";
import { Badge, Card } from "@/components/ui/surfaces";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Jalur Belajar Bahasa Daerah | WARISAN",
};

export default async function LearningPathPage({
  params,
}: Readonly<{ params: Promise<{ slug: string }> }>) {
  const { slug } = await params;
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const path = await readUserCoursePath(client, profile.id, slug);
  if (!path) notFound();

  const nextLesson = path.units
    .flatMap((unit) => unit.lessons)
    .find((lesson) => lesson.id === path.next_lesson_id);
  const mascotId = resolveMascotId(path.slug);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <BackButton fallbackHref="/belajar-bahasa" label="Kembali" />

      <header className="studio-path-heading grid gap-5 rounded-2xl border-2 border-[#e4dfd4] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-1.5">
            <p className="stitch-mono text-xs font-bold text-[#9a3918] uppercase">
              {path.language.region} · {path.language.variant}
            </p>
            <h1 className="stitch-display">{path.title}</h1>
            <p className="max-w-2xl text-sm leading-6 text-foreground">
              {path.description}
            </p>
            <p className="text-xs text-muted-foreground">
              <strong>Tingkat tutur utama:</strong> {path.language.register}
            </p>
          </div>
          {nextLesson && (
            <Link
              href={`/belajar-bahasa/${path.slug}/pelajaran/${nextLesson.id}`}
              className="ui-focus studio-tactile-btn shrink-0"
            >
              {path.enrolled ? "Lanjutkan Pelajaran" : "Mulai Pelajaran 1"}
            </Link>
          )}
        </div>

        <MascotCompanionBanner
          id={mascotId}
          mood={path.progress_percent === 100 ? "celebrate" : "cheer"}
          message={
            path.progress_percent === 100
              ? `Luar biasa! Kamu sudah menuntaskan semua pelajaran di ${path.title}. Ulangi kapan saja untuk menjaga ingatan!`
              : path.enrolled
                ? `Progresmu sudah ${path.progress_percent}%! Yuk lanjutkan pelajaran berikutnya supaya streak-mu tetap menyala.`
                : `Selamat datang di ${path.title}! Mulai dari Pelajaran 1 dan raih XP pertamamu hari ini.`
          }
        />

        <div className="grid gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-primary">
            <span>
              {path.completed_lessons} dari {path.total_lessons} pelajaran
              selesai · {path.completed_units}/{path.total_units} unit tuntas
            </span>
            <span>{path.progress_percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`Progres ${path.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={path.progress_percent}
            className="h-3 w-full overflow-hidden rounded-full bg-[#e4dfd4]"
          >
            <div
              className="h-full rounded-full bg-[#2e7d52]"
              style={{ width: `${path.progress_percent}%` }}
            />
          </div>
        </div>
      </header>

      <div className="grid gap-6">
        {path.units.map((unit) => (
          <section
            key={unit.number}
            aria-labelledby={`unit-${unit.number}-heading`}
            className="studio-unit grid gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="stitch-mono text-xs text-primary uppercase">
                  Unit {unit.number}
                </p>
                <h2
                  id={`unit-${unit.number}-heading`}
                  className="font-display text-xl font-extrabold text-primary"
                >
                  {unit.title}
                </h2>
                <p className="text-sm text-muted-foreground">{unit.summary}</p>
              </div>
              <Badge
                className={cn(
                  unit.completed ? "bg-primary text-primary-foreground" : "",
                )}
              >
                {unit.completed
                  ? "Unit Tuntas (+30 XP)"
                  : `${unit.completed_lessons}/${unit.total_lessons} pelajaran`}
              </Badge>
            </div>

            <ol className="grid gap-3">
              {unit.lessons.map((lesson) => {
                const locked = lesson.state === "locked";
                const completed = lesson.state === "completed";
                return (
                  <li key={lesson.id}>
                    <Card
                      data-state={lesson.state}
                      className={cn(
                        "studio-lesson-row flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5",
                        locked
                          ? "border-dashed border-border bg-background"
                          : completed
                            ? "border-primary/30 bg-surface-sage/70"
                            : "border-primary/40 bg-background",
                      )}
                    >
                      <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="stitch-mono text-xs text-muted-foreground">
                            Pelajaran {lesson.sort_order} ·{" "}
                            {lesson.vocabulary_count} kosakata · ±
                            {lesson.estimated_minutes} mnt
                          </span>
                          {completed && (
                            <Badge className="bg-primary text-primary-foreground">
                              Selesai
                              {lesson.best_score !== null
                                ? ` · Skor terbaik ${Math.round(lesson.best_score)}%`
                                : ""}
                            </Badge>
                          )}
                          {lesson.state === "in_progress" && (
                            <Badge className="bg-accent-container text-accent-foreground">
                              Sedang dipelajari
                            </Badge>
                          )}
                          {lesson.state === "available" && (
                            <Badge className="bg-secondary text-primary">
                              Tersedia
                            </Badge>
                          )}
                          {locked && <Badge>Terkunci</Badge>}
                        </div>
                        <h3 className="font-display text-base font-bold text-primary">
                          {lesson.title}
                        </h3>
                        <p className="max-w-2xl text-sm text-muted-foreground">
                          {lesson.objective}
                        </p>
                      </div>

                      <div>
                        {locked ? (
                          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-background px-4 text-xs font-semibold text-foreground">
                            <Lock size={15} aria-hidden="true" />
                            Selesaikan pelajaran sebelumnya
                          </span>
                        ) : (
                          <Link
                            href={`/belajar-bahasa/${path.slug}/pelajaran/${lesson.id}`}
                            className={cn(
                              "ui-focus",
                              completed
                                ? "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[#e4dfd4] bg-white px-4 text-sm font-semibold text-primary hover:bg-[#f2efe7]"
                                : "studio-tactile-btn",
                            )}
                          >
                            {completed ? (
                              <>
                                <RotateCcw size={15} aria-hidden="true" />
                                Ulangi Pelajaran
                              </>
                            ) : (
                              <>
                                <PlayCircle size={16} aria-hidden="true" />
                                {lesson.state === "in_progress"
                                  ? "Lanjutkan"
                                  : "Mulai Pelajaran"}
                              </>
                            )}
                          </Link>
                        )}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      <Card className="grid gap-5 rounded-2xl border-2 border-b-4 border-[#e4dfd4] bg-[#fffdf7] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 border-[#b87c14]/40 bg-[#fef3dc] text-[#8c3a1e]"
              aria-hidden="true"
            >
              <BookMarked size={20} />
            </div>
            <div className="grid gap-1">
              <p className="stitch-mono text-xs font-bold uppercase text-[#9a3918]">
                Referensi &amp; Arsip Budaya
              </p>
              <h2 className="font-display text-lg font-extrabold text-primary">
                Rujukan Bahasa &amp; Keterkaitan Budaya
              </h2>
            </div>
          </div>

          <Link
            href={`/arsip-budaya/${path.culture_slug}`}
            className="ui-focus inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-b-4 border-[#2e7d52]/40 bg-[#eaf5ee] px-4 text-xs font-bold text-[#1a3a2e] transition-colors hover:bg-[#dcefe4]"
          >
            <Compass size={15} aria-hidden="true" className="text-[#2e7d52]" />
            Jelajahi Arsip: {path.culture_name}
          </Link>
        </div>

        <p className="rounded-xl bg-[#f2efe7] px-4 py-3 text-xs leading-5 text-muted-foreground">
          Kursus ini terhubung dengan arsip budaya{" "}
          <strong className="text-primary">{path.culture_name}</strong>. Materi
          disusun untuk pratinjau edukasi dari rujukan publik berikut (belum
          melalui validasi penutur asli bersertifikat; audio pelafalan belum
          tersedia).
        </p>

        <ul className="grid gap-3 sm:grid-cols-2">
          {path.sources.map((source) => (
            <li
              key={source.url}
              className="flex items-start gap-3 rounded-xl border-2 border-[#e4dfd4] bg-white p-4 transition-colors hover:border-[#2e7d52]/45"
            >
              <CheckCircle2
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-[#2e7d52]"
              />
              <div className="grid gap-1">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-focus inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-primary hover:underline"
                >
                  {source.title}
                  <ExternalLink
                    size={13}
                    aria-hidden="true"
                    className="shrink-0 text-[#2e7d52]"
                  />
                </a>
                <span className="stitch-mono text-xs text-muted-foreground">
                  {source.publisher}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
