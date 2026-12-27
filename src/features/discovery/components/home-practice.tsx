import Link from "next/link";
import { ArrowRight, Flame, Sparkles } from "lucide-react";

export type HomeLanguageCourse = {
  slug: string;
  name: string;
  region: string;
  nextLesson: string | null;
  progress: number;
  completed: number;
  total: number;
  enrolled: boolean;
  href: string;
};

function courseStatusLabel(course: HomeLanguageCourse): string {
  if (course.progress === 100 && course.total > 0) return "Selesai";
  if (course.completed > 0 || course.enrolled) return "Sedang dipelajari";
  return "Baru";
}

function courseTopicLabel(course: HomeLanguageCourse): string {
  if (course.progress === 100 && course.total > 0) {
    return "Semua topik telah dituntaskan";
  }
  if (course.completed > 0 && course.nextLesson) {
    return `Topik berikutnya: ${course.nextLesson}`;
  }
  if (course.nextLesson) {
    return `Topik awal: ${course.nextLesson}`;
  }
  return "Mulai dari pelajaran dasar";
}

export function HomePractice({
  courses,
  streak,
  xp,
  unavailable = false,
}: Readonly<{
  courses: readonly HomeLanguageCourse[];
  streak: number;
  xp: number;
  unavailable?: boolean;
}>) {
  const totalCompleted = courses.reduce((sum, c) => sum + c.completed, 0);
  const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);

  return (
    <div className="home-practice">
      <div className="home-practice-welcome">
        <p className="home-practice-eyebrow">
          Perkenalan Harian · Selamat Datang
        </p>
        <h3 className="home-practice-heading">
          Hai! Hari ini mau <em>belajar apa?</em>
        </h3>
        <p className="mt-3 max-w-[58ch] text-[15px] leading-[1.6] text-[#5e5a52]">
          Pilih bahasa daerah di bawah untuk melihat progres belajarmu, lalu
          klik tombol Lanjut Belajar kapan saja kamu siap masuk ke sesi latihan.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#eeb843] px-4 text-[13px] font-bold tabular-nums text-[#14261c]">
            <Sparkles size={14} aria-hidden="true" />
            {xp} XP
          </span>
          <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#142d22] px-4 text-[13px] font-semibold tabular-nums text-[#faf8f3]">
            <Flame size={14} className="text-[#eeb843]" aria-hidden="true" />
            {streak} hari beruntun
          </span>
        </div>
      </div>

      <div className="mt-9 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mt-11">
        <div className="grid gap-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#eeb843]">
            Progres Belajarmu
          </p>
          <p className="home-practice-subheading">
            Pilih bahasa dan pantau progresnya
          </p>
        </div>
        {!unavailable && courses.length > 0 && (
          <p className="text-[12.5px] font-medium tabular-nums text-[#c4d2c9]">
            Total: {totalCompleted} / {totalLessons} pelajaran selesai
          </p>
        )}
      </div>

      {unavailable || courses.length === 0 ? (
        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-white/15 bg-[#172f24] p-6 sm:flex-row sm:items-center sm:justify-between">
          <output className="text-sm text-[#e4dfd4]">
            {unavailable
              ? "Ringkasan pembelajaran bahasa daerah sementara tidak tersedia."
              : "Katalog pembelajaran bahasa daerah belum tersedia saat ini."}
          </output>
          <Link
            href="/belajar-bahasa"
            className="ui-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#eeb843] px-5 text-sm font-bold text-[#14261c] transition-colors hover:bg-[#f4c65d]"
          >
            Lanjut Belajar
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <div
            className={
              courses.length <= 3
                ? "mt-5 grid grid-cols-1 gap-4 md:grid-cols-3"
                : "mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            }
          >
            {courses.map((course) => (
              <Link
                key={course.slug}
                href={course.href}
                className="home-lang-card ui-focus"
              >
                <div className="min-h-[60px]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#b4c6bc]">
                      {course.region}
                    </span>
                    <span className="text-[12px] font-semibold tabular-nums text-[#d8e3dc]">
                      {course.progress}%
                    </span>
                  </div>
                  <span className="mt-1.5 block text-left text-[16px] font-bold leading-snug text-[#faf8f3]">
                    {course.name}
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[12px]">
                  <span className="tabular-nums text-[#b4c6bc]">
                    {course.completed} dari {course.total} pelajaran
                  </span>
                  <span className="shrink-0 font-semibold text-[#faf8f3]">
                    {courseStatusLabel(course)}
                  </span>
                </div>
                <progress
                  className="home-lang-meter mt-2"
                  max={100}
                  value={course.progress}
                  aria-label={`Progres ${course.name}`}
                />
                <span className="mt-3 block min-h-[2.8em] text-left text-[12px] leading-[1.45] text-[#b4c6bc]">
                  {courseTopicLabel(course)}
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              href="/belajar-bahasa"
              className="ui-focus inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#eeb843] px-6 text-[14px] font-bold text-[#14261c] transition-colors duration-150 hover:bg-[#f4c65d]"
            >
              Lanjut Belajar
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
