import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminPlatformStatistics } from "@/features/admin-dashboard/server/overview";
import {
  AdminActivityAreaChart,
  AdminDonutChart,
  AdminHorizontalBarSvgChart,
  AdminRadialGaugeGroup,
  AdminVerticalColumnChart,
} from "@/features/admin-dashboard/components/admin-statistics-charts";

export const metadata: Metadata = {
  title: "Statistik & Dampak Platform | Admin WARISAN",
};

const number = new Intl.NumberFormat("id-ID");

const PERIOD_SUBTITLES: Record<"all" | "30d" | "90d", string> = {
  all: "Enam bulan terakhir dalam zona waktu WIB berdasarkan stempel waktu database aktual.",
  "30d":
    "Enam rentang 5 hari terakhir berdasarkan stempel waktu database aktual.",
  "90d":
    "Enam rentang 15 hari terakhir berdasarkan stempel waktu database aktual.",
};

export default async function AdminStatisticsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ period?: string }>;
}>) {
  await requirePageAccount("admin");
  const sp = await searchParams;
  const period = sp.period === "30d" || sp.period === "90d" ? sp.period : "all";

  const stats = await readAdminPlatformStatistics(period);

  const ecosystemSlices = [
    {
      label: "Arsip Budaya Terbit",
      count: stats.cultural.published_cultures,
      color: "#1a3a2e",
    },
    {
      label: "Sumber Terverifikasi",
      count: stats.cultural.verified_sources,
      color: "#2d6a4f",
    },
    {
      label: "Kursus Bahasa Terbit",
      count: stats.learning.published_courses,
      color: "#b4821a",
    },
    {
      label: "Program & Workshop",
      count:
        stats.regeneration.published_programs +
        stats.workshops.published_workshops,
      color: "#6b9e86",
    },
  ];

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Administrasi</p>
          <h1>Statistik &amp; Dampak Platform WARISAN</h1>
          <p>
            Visualisasi grafik aktual atas tren aktivitas, sebaran arsip budaya
            terbit, komposisi pengguna, dan rasio kinerja operasional.
          </p>
        </div>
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
                  ? "ui-focus admin-btn-primary"
                  : "ui-focus admin-outline-link"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {period !== "all" && (
        <p className="rounded-lg border border-[#e6d19a] bg-[#fbf4e4] px-4 py-2.5 text-xs leading-5 text-[#7a5610]">
          Periode berlaku untuk pendaftaran akun, pengajuan regenerasi,
          reservasi, transaksi, dan permintaan AI. Distribusi budaya menampilkan
          katalog terbit saat ini.
        </p>
      )}

      <AdminActivityAreaChart
        title="Tren Aktivitas Platform"
        description={PERIOD_SUBTITLES[period]}
        points={stats.activity_trend}
      />

      <div className="admin-work-grid">
        <AdminVerticalColumnChart
          title="Budaya terbit per kategori"
          description="Jumlah entri terbit pada setiap kategori arsip budaya."
          rows={[...stats.cultural.by_category].sort(
            (a, b) => b.count - a.count,
          )}
          unit="entri"
        />
        <AdminHorizontalBarSvgChart
          title="Lokasi budaya per provinsi"
          description="Hingga delapan provinsi dengan lokasi publik terbanyak."
          rows={stats.cultural.by_province}
          unit="lokasi"
        />
      </div>

      <div className="admin-work-grid">
        <AdminDonutChart
          title="Komposisi Peran Pengguna"
          description="Proporsi akun terdaftar berdasarkan peran dalam platform."
          slices={stats.users_by_role}
          totalLabel="Akun"
        />
        <AdminDonutChart
          title="Komposisi Aset Ekosistem"
          description="Perbandingan arsip budaya, sumber rujukan, kursus, dan kegiatan aktif."
          slices={ecosystemSlices}
          totalLabel="Aset"
        />
      </div>

      <AdminRadialGaugeGroup
        title="Rasio Kinerja Operasional"
        gauges={[
          {
            label: "Penyelesaian pelajaran bahasa",
            value: stats.learning.completion_rate,
            caption: `${stats.learning.completed_lessons_count} / ${stats.learning.total_progress_records} progres`,
            accent: "emerald",
          },
          {
            label: "Kehadiran peserta workshop",
            value: stats.workshops.attendance_rate,
            caption: `${stats.workshops.attended_count} / ${stats.workshops.confirmed_bookings} reservasi`,
            accent: "gold",
          },
          {
            label: "Keberhasilan permintaan AI",
            value: stats.ai.success_rate,
            caption: `${stats.ai.completed_requests} / ${stats.ai.total_requests} permintaan`,
            accent: "emerald",
          },
        ]}
      />

      <dl
        className="admin-summary-grid admin-stat-metrics"
        aria-label="Metrik platform"
      >
        <div className="admin-metric">
          <dt className="admin-metric-label">Pengguna &amp; Mitra</dt>
          <dd className="admin-metric-value">
            {stats.users_and_partners.active_users} aktif ·{" "}
            {stats.users_and_partners.verified_partners} mitra
          </dd>
          <dd className="admin-metric-hint">
            Total pengguna: {stats.users_and_partners.total_users} · Menunggu
            verifikasi: {stats.users_and_partners.pending_partners}
          </dd>
        </div>

        <div className="admin-metric">
          <dt className="admin-metric-label">Arsip Budaya &amp; Referensi</dt>
          <dd className="admin-metric-value">
            {stats.cultural.published_cultures} budaya terbit
          </dd>
          <dd className="admin-metric-hint">
            {stats.cultural.verified_sources} sumber terverifikasi ·{" "}
            {stats.cultural.published_assessments} penilaian prioritas terbit
          </dd>
        </div>

        <div className="admin-metric">
          <dt className="admin-metric-label">Pembelajaran Bahasa Daerah</dt>
          <dd className="admin-metric-value">
            {stats.learning.published_courses} kursus ·{" "}
            {stats.learning.learners_count} pembelajar
          </dd>
          <dd className="admin-metric-hint">
            {stats.learning.completed_lessons_count} pelajaran selesai (
            {stats.learning.completion_rate}%)
          </dd>
        </div>

        <div className="admin-metric">
          <dt className="admin-metric-label">Dampak Program Regenerasi</dt>
          <dd className="admin-metric-value">
            {stats.regeneration.validated_competencies} kompetensi
          </dd>
          <dd className="admin-metric-hint">
            {stats.regeneration.published_programs} program ·{" "}
            {stats.regeneration.accepted} diterima ·{" "}
            {stats.regeneration.completed} selesai ·{" "}
            {stats.regeneration.approved_milestones} milestone disetujui
          </dd>
        </div>

        <div className="admin-metric">
          <dt className="admin-metric-label">Workshop dan transaksi</dt>
          <dd className="admin-metric-value">
            Rp{number.format(stats.workshops.financial.gross_recorded_idr)}
          </dd>
          <dd className="admin-metric-hint">
            {stats.workshops.published_workshops} workshop · kehadiran{" "}
            {stats.workshops.attendance_rate}% · rating{" "}
            {stats.workshops.average_rating ?? "—"}
          </dd>
        </div>

        <div className="admin-metric">
          <dt className="admin-metric-label">Aktivitas Asisten Budaya AI</dt>
          <dd className="admin-metric-value">
            {stats.ai.total_requests} permintaan
          </dd>
          <dd className="admin-metric-hint">
            Berhasil: {stats.ai.success_rate}% · Umpan balik: +
            {stats.ai.helpful_feedback} / -{stats.ai.needs_improvement_feedback}
          </dd>
        </div>
      </dl>
    </main>
  );
}
