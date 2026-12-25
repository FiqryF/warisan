import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  Compass,
  Flame,
  History,
  Layers,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import {
  NUSANTARA_MASCOTS,
  NusantaraMascot,
  resolveMascotId,
} from "@/features/learning/components/nusantara-mascot";
import { BackButton } from "@/components/ui/back-button";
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
      <BackButton fallbackHref="/beranda" label="Kembali" />
      <header className="studio-cover grid gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid gap-2.5">
            <p className="user-editorial-eyebrow flex items-center gap-1.5 text-[#f5b841]">
              <Sparkles size={14} aria-hidden="true" />
              Studio Bahasa WARISAN
            </p>
            <h1 className="stitch-display text-white">
              Pembelajaran Bahasa Daerah
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#f4e9de]">
              Belajar bahasa daerah Nusantara bersama sahabat satwa Indonesia
              dengan misi harian, latihan interaktif, dan progres tersimpan.{" "}
              <Link
                href="/profil/portofolio"
                className="ui-focus font-semibold text-[#f5b841] underline underline-offset-4 hover:text-white"
              >
                Lihat Pencapaian di Portofolio
              </Link>
            </p>
          </div>

          <div
            aria-label="Sahabat belajar Nusantara"
            className="flex flex-wrap items-center gap-2.5 sm:gap-3"
          >
            {(["sunda", "jawa", "minang", "bali"] as const).map((id) => {
              const info = NUSANTARA_MASCOTS[id];
              return (
                <div
                  key={id}
                  className="flex flex-col items-center gap-1 rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-center"
                >
                  <NusantaraMascot
                    id={id}
                    mood="happy"
                    size="sm"
                    className="drop-shadow-sm"
                  />
                  <span className="text-xs font-extrabold text-white">
                    {info.name}
                  </span>
                  <span className="stitch-mono text-[10px] text-[#f5b841]">
                    {info.species}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {!unavailable && overview && (
          <dl
            aria-label="Ringkasan progres belajar"
            className="studio-totals grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            {[
              [
                "Total XP",
                overview.gamification.total_xp + " XP",
                "Terus kumpulkan XP",
              ],
              [
                "Streak aktif (WIB)",
                overview.gamification.streak.current_streak + " hari",
                overview.gamification.streak.learned_today
                  ? "Aktif belajar hari ini"
                  : "Selesaikan 1 latihan hari ini",
              ],
              [
                "Pelajaran tuntas",
                overview.gamification.completed_lessons +
                  " / " +
                  overview.courses.reduce(
                    (sum, course) => sum + course.total_lessons,
                    0,
                  ),
                "Langkah demi langkah",
              ],
              [
                "Unit tuntas",
                overview.gamification.completed_units +
                  " / " +
                  overview.courses.reduce(
                    (sum, course) => sum + course.total_units,
                    0,
                  ),
                "Bonus +30 XP per unit",
              ],
            ].map(([label, value, note]) => (
              <div className="studio-total grid gap-1" key={label}>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#f5b841]">
                  {label === "Streak aktif (WIB)" && (
                    <Flame size={13} aria-hidden="true" />
                  )}
                  {label}
                </dt>
                <dd>
                  <strong>{value}</strong>
                  {note && (
                    <span className="mt-1 block text-xs text-[#f4e9de]">
                      {note}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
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
              <Card className="flex flex-col gap-4 rounded-2xl border-2 border-[#1a3a2e]/20 bg-[#fffaf0] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="shrink-0 rounded-2xl bg-[#f4e8d1] p-2">
                    <NusantaraMascot
                      id={resolveMascotId(overview.active_course.slug)}
                      mood="cheer"
                      size="md"
                    />
                  </div>
                  <div className="grid gap-1">
                    <p className="stitch-mono text-xs font-bold text-[#9a3918] uppercase">
                      Sedang Dipelajari ·{" "}
                      {overview.active_course.language.region}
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
                </div>
                <Link
                  href={
                    overview.active_course.next_lesson_id
                      ? `/belajar-bahasa/${overview.active_course.slug}/pelajaran/${overview.active_course.next_lesson_id}`
                      : `/belajar-bahasa/${overview.active_course.slug}`
                  }
                  className="ui-focus studio-tactile-btn shrink-0 justify-center"
                >
                  Lanjutkan Belajar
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
                {overview.courses.map((course) => {
                  const mascotId = resolveMascotId(course.slug);
                  const mascotInfo = NUSANTARA_MASCOTS[mascotId];
                  const mood =
                    course.progress_percent === 100
                      ? "celebrate"
                      : course.enrolled
                        ? "cheer"
                        : "happy";

                  return (
                    <Card
                      key={course.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#e4dfd4] bg-white p-5 transition-colors hover:border-[#2e7d52]/50 sm:p-6"
                    >
                      <div className="grid gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="shrink-0">
                              <NusantaraMascot
                                id={mascotId}
                                mood={mood}
                                size="sm"
                              />
                            </div>
                            <div className="grid gap-0.5">
                              <span className="stitch-mono text-xs text-muted-foreground">
                                {course.language.region}
                              </span>
                              <h3 className="font-display text-xl font-extrabold text-primary">
                                {course.title}
                              </h3>
                              <span className="text-xs font-semibold text-[#9a3918]">
                                Dipandu {mascotInfo.name} ({mascotInfo.species})
                              </span>
                            </div>
                          </div>
                          <Badge
                            className={cn(
                              "shrink-0 rounded-full",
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
                            className="h-3 w-full overflow-hidden rounded-full bg-[#e4dfd4] [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-[#2e7d52] [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-[#e4dfd4] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#2e7d52]"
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
                          className={cn(
                            "ui-focus",
                            course.enrolled
                              ? "studio-tactile-btn"
                              : "studio-tactile-btn-honey",
                          )}
                        >
                          {course.enrolled
                            ? "Lanjutkan Belajar"
                            : "Mulai Belajar"}
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="pencapaian-heading" className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="pencapaian-heading"
                className="flex items-center gap-2 font-display text-xl font-bold text-primary"
              >
                <Trophy
                  size={20}
                  aria-hidden="true"
                  className="text-[#d98a1e]"
                />
                Pencapaian Belajar
              </h2>
              <span className="stitch-mono rounded-full bg-[#fef3dc] px-3 py-1 text-xs font-bold text-[#8c3a1e]">
                {
                  overview.gamification.achievements.filter((a) => a.unlocked)
                    .length
                }{" "}
                / {overview.gamification.achievements.length} tercapai
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.gamification.achievements.map((item) => {
                const AchievementIcon =
                  item.id === "first_lesson"
                    ? Star
                    : item.id === "unit_master"
                      ? Layers
                      : item.id === "perfect_score"
                        ? Trophy
                        : item.id === "streak_3"
                          ? Flame
                          : Compass;

                return (
                  <Card
                    key={item.id}
                    className={cn(
                      "flex flex-col justify-between gap-4 rounded-2xl border-2 border-b-4 p-5 transition-transform duration-150",
                      item.unlocked
                        ? "border-[#2e7d52]/40 bg-[#f3faf6]"
                        : "border-[#e4dfd4] bg-white",
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={cn(
                          "grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2",
                          item.unlocked
                            ? "border-[#b87c14] bg-[#f5b841] text-[#1c1b18]"
                            : "border-[#e4dfd4] bg-[#f2efe7] text-[#645e55]",
                        )}
                        aria-hidden="true"
                      >
                        <AchievementIcon size={22} />
                      </div>
                      <div className="grid min-w-0 flex-1 gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-base font-extrabold text-primary">
                            {item.title}
                          </h3>
                          <Badge
                            className={cn(
                              "shrink-0 rounded-full",
                              item.unlocked
                                ? "bg-[#1a3a2e] text-[#faf8f3]"
                                : "bg-[#f2efe7] text-[#645e55]",
                            )}
                          >
                            {item.unlocked ? "Tercapai" : "Belum"}
                          </Badge>
                        </div>
                        <p className="text-xs leading-5 text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span
                          className={cn(
                            item.unlocked
                              ? "text-[#1a3a2e]"
                              : "text-muted-foreground",
                          )}
                        >
                          {item.current} / {item.target} {item.unit_label}
                        </span>
                        <span className="stitch-mono text-[11px] font-bold text-[#8c3a1e]">
                          {item.progress_percent}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Progres pencapaian ${item.title}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={item.progress_percent}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[#e4dfd4]"
                      >
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            item.unlocked ? "bg-[#2e7d52]" : "bg-[#f5b841]",
                          )}
                          style={{ width: `${item.progress_percent}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="riwayat-belajar-heading"
            className="grid gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="riwayat-belajar-heading"
                className="flex items-center gap-2 font-display text-xl font-bold text-primary"
              >
                <History
                  size={20}
                  aria-hidden="true"
                  className="text-[#2e7d52]"
                />
                Riwayat Latihan Terbaru
              </h2>
              {overview.history.length > 0 && (
                <span className="stitch-mono rounded-full bg-[#f2efe7] px-3 py-1 text-xs font-bold text-[#645e55]">
                  {overview.history.length} sesi tercatat
                </span>
              )}
            </div>
            {overview.history.length === 0 ? (
              <EmptyState title="Belum ada riwayat latihan">
                <p>
                  Pilih salah satu bahasa daerah di atas dan selesaikan
                  pelajaran pertamamu untuk mulai mencatat riwayat belajar.
                </p>
              </EmptyState>
            ) : (
              <div className="grid gap-3">
                {overview.history.map((entry) => {
                  const roundedScore = Math.round(entry.score);
                  const isPerfect = entry.passed && roundedScore === 100;
                  const mascotId = resolveMascotId(entry.language_slug);

                  return (
                    <Card
                      key={entry.attempt_id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-b-4 bg-white p-4 transition-colors sm:p-5",
                        isPerfect
                          ? "border-[#f5b841]/60 bg-[#fffdf7]"
                          : entry.passed
                            ? "border-[#2e7d52]/30"
                            : "border-[#e4dfd4]",
                      )}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="shrink-0">
                          <NusantaraMascot
                            id={mascotId}
                            mood={
                              isPerfect
                                ? "celebrate"
                                : entry.passed
                                  ? "happy"
                                  : "thinking"
                            }
                            size="sm"
                          />
                        </div>
                        <div className="grid gap-1">
                          <p className="stitch-mono text-xs font-semibold text-[#9a3918]">
                            {entry.language_name}
                            {entry.unit_title ? ` · ${entry.unit_title}` : ""}
                          </p>
                          <p className="font-display text-base font-extrabold text-primary">
                            {entry.lesson_title}
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock size={13} aria-hidden="true" />
                            {new Intl.DateTimeFormat("id-ID", {
                              dateStyle: "medium",
                              timeStyle: "short",
                              timeZone: "Asia/Jakarta",
                            }).format(new Date(entry.completed_at))}{" "}
                            WIB
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Badge
                          className={cn(
                            "rounded-full px-3.5 py-1.5 text-xs font-extrabold",
                            isPerfect
                              ? "bg-[#f5b841] text-[#1c1b18]"
                              : entry.passed
                                ? "bg-[#1a3a2e] text-[#faf8f3]"
                                : "bg-[#fdebe4] text-[#9a3918]",
                          )}
                        >
                          Skor {roundedScore}% ·{" "}
                          {entry.passed ? "Lulus" : "Ulangi"}
                        </Badge>
                        {entry.language_slug && entry.lesson_id && (
                          <Link
                            href={`/belajar-bahasa/${entry.language_slug}/pelajaran/${entry.lesson_id}`}
                            className="ui-focus inline-flex min-h-10 items-center justify-center rounded-full border-2 border-b-4 border-[#e4dfd4] bg-[#faf8f3] px-4 text-xs font-bold text-[#1a3a2e] transition-colors hover:border-[#2e7d52] hover:bg-[#eaf5ee]"
                          >
                            Buka
                          </Link>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
