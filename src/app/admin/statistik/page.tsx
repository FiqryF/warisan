import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminPlatformStatistics } from "@/features/admin-dashboard/server/overview";
import { AdminBarChart } from "@/features/admin-dashboard/components/admin-bar-chart";

export const metadata: Metadata = {
  title: "Statistik & Dampak Platform | Admin WARISAN",
};

const number = new Intl.NumberFormat("id-ID");

export default async function AdminStatisticsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ period?: string }>;
}>) {
  await requirePageAccount("admin");
  const sp = await searchParams;
  const period = sp.period === "30d" || sp.period === "90d" ? sp.period : "all";

  const stats = await readAdminPlatformStatistics(period);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Statistik &amp; Dampak Platform WARISAN
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Lihat sebaran budaya terbit, partisipasi program, dan aktivitas
            platform.
          </p>
        </header>

        <nav
          aria-label="Periode statistik"
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          {(
            [
              ["all", "Seluruh Waktu"],
              ["30d", "30 Hari Terakhir"],
              ["90d", "90 Hari Terakhir"],
            ] as const
          ).map(([val, label]) => (
            <Link
              key={val}
              href={`/admin/statistik?period=${val}`}
              aria-current={period === val ? "page" : undefined}
              className={
                period === val
                  ? "ui-focus inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-foreground"
                  : "ui-focus admin-outline-link"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        {period !== "all" && (
          <p className="text-sm text-muted-foreground">
            Periode berlaku untuk pendaftaran akun, pengajuan regenerasi,
            reservasi, transaksi, dan permintaan AI. Distribusi budaya
            menampilkan katalog terbit saat ini.
          </p>
        )}

        <div className="admin-work-grid">
          <AdminBarChart
            title="Budaya terbit per kategori"
            description="Jumlah entri terbit pada setiap kategori arsip."
            rows={[...stats.cultural.by_category].sort(
              (a, b) => b.count - a.count,
            )}
            unit="entri"
          />
          <AdminBarChart
            title="Lokasi budaya per provinsi"
            description="Hingga delapan provinsi dengan lokasi publik terbanyak."
            rows={stats.cultural.by_province}
            unit="lokasi"
          />
        </div>

        <dl
          className="admin-summary-grid admin-stat-metrics"
          aria-label="Metrik platform"
        >
          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pengguna &amp; Mitra
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {stats.users_and_partners.active_users} aktif ·{" "}
              {stats.users_and_partners.verified_partners} mitra
            </dd>
            <dd className="text-xs text-muted-foreground">
              Total pengguna: {stats.users_and_partners.total_users} · Menunggu
              verifikasi: {stats.users_and_partners.pending_partners}
            </dd>
          </div>

          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Arsip Budaya &amp; Referensi
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {stats.cultural.published_cultures} budaya terbit
            </dd>
            <dd className="text-xs text-muted-foreground">
              {stats.cultural.verified_sources} sumber terverifikasi ·{" "}
              {stats.cultural.published_assessments} penilaian prioritas terbit
            </dd>
          </div>

          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pembelajaran Bahasa Daerah
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {stats.learning.published_courses} kursus ·{" "}
              {stats.learning.learners_count} pembelajar
            </dd>
            <dd className="text-xs text-muted-foreground">
              {stats.learning.completed_lessons_count} pelajaran selesai (
              {stats.learning.completion_rate}%)
            </dd>
          </div>

          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Dampak Program Regenerasi
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {stats.regeneration.validated_competencies} kompetensi tervalidasi
            </dd>
            <dd className="text-xs text-muted-foreground">
              {stats.regeneration.published_programs} program ·{" "}
              {stats.regeneration.accepted} diterima ·{" "}
              {stats.regeneration.completed} selesai ·{" "}
              {stats.regeneration.approved_milestones} milestone disetujui
            </dd>
          </div>

          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Workshop &amp; Transaksi (Sandbox)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              Rp{number.format(stats.workshops.financial.gross_recorded_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {stats.workshops.published_workshops} workshop · kehadiran{" "}
              {stats.workshops.attendance_rate}% · rating{" "}
              {stats.workshops.average_rating ?? "—"}
            </dd>
          </div>

          <div className="admin-metric">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Aktivitas Asisten Budaya AI
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {stats.ai.total_requests} permintaan ({stats.ai.success_rate}%)
            </dd>
            <dd className="text-xs text-muted-foreground">
              Feedback: +{stats.ai.helpful_feedback} membantu / -
              {stats.ai.needs_improvement_feedback} perlu perbaikan
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
