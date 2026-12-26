import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerStatisticsData } from "@/features/partner-dashboard/server/overview";
import {
  PartnerEmptyPanel,
  PartnerPageHeader,
} from "@/features/partner-dashboard/components/partner-ui";
import {
  PartnerActivityAreaChart,
  PartnerDonutChart,
  PartnerHorizontalBarSvgChart,
  PartnerStatRadialGaugeGroup,
  PartnerVerticalColumnChart,
} from "@/features/partner-dashboard/components/partner-statistics-charts";

export const metadata: Metadata = {
  title: "Statistik & Dampak Pelestarian | Mitra WARISAN",
};

const integerFmt = new Intl.NumberFormat("id-ID");
const formatIdr = (amount: number) =>
  `Rp${integerFmt.format(Math.max(0, amount))}`;

const PERIOD_SUBTITLES: Record<"all" | "30d" | "90d", string> = {
  all: "Enam bulan terakhir dalam zona waktu WIB berdasarkan stempel waktu database aktual.",
  "30d":
    "Enam rentang 5 hari terakhir berdasarkan stempel waktu database aktual.",
  "90d":
    "Enam rentang 15 hari terakhir berdasarkan stempel waktu database aktual.",
};

export default async function PartnerStatisticsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ period?: string }>;
}>) {
  const { profile } = await requirePageAccount("partner");
  const sp = await searchParams;
  const period = sp.period === "30d" || sp.period === "90d" ? sp.period : "all";

  const stats = await readPartnerStatisticsData(profile.id, period);

  const assetSlices = stats
    ? [
        {
          label: "Program Regenerasi",
          count: stats.operational.regeneration_programs_count,
          color: "#1a3a2e",
        },
        {
          label: "Workshop Budaya",
          count: stats.operational.workshops_count,
          color: "#b4821a",
        },
        {
          label: "Arsip Budaya",
          count: stats.content_assets.cultures_count,
          color: "#2d6a4f",
        },
        {
          label: "Materi Bahasa",
          count: stats.content_assets.courses_count,
          color: "#6b9e86",
        },
      ]
    : [];

  const transactionSlices = stats
    ? [
        {
          label: "Lunas Terverifikasi",
          count: stats.operational.financial.confirmed_count,
          color: "#1a3a2e",
        },
        {
          label: "Reservasi Gratis",
          count: stats.operational.financial.free_confirmed_count,
          color: "#6b9e86",
        },
        {
          label: "Menunggu Pembayaran",
          count: stats.operational.financial.pending_count,
          color: "#b4821a",
        },
        {
          label: "Gagal / Batal",
          count: stats.operational.financial.failed_or_cancelled_count,
          color: "#a84627",
        },
      ]
    : [];

  const validationRate =
    stats && stats.regeneration_impact.accepted_count > 0
      ? Math.min(
          100,
          Math.round(
            (stats.regeneration_impact.verified_learners_count /
              stats.regeneration_impact.accepted_count) *
              100,
          ),
        )
      : 0;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Analitik & Dampak Budaya"
        title="Statistik Operasional & Dampak Pelestarian"
        description="Visualisasi grafik aktual atas tren aktivitas mitra, distribusi peserta, komposisi aset dan transaksi, serta rasio kinerja operasional."
        actions={
          <nav
            aria-label="Filter periode statistik"
            className="partner-segmented"
          >
            {(
              [
                ["all", "Seluruh Waktu"],
                ["30d", "30 Hari"],
                ["90d", "90 Hari"],
              ] as const
            ).map(([val, label]) => (
              <Link
                key={val}
                href={`/mitra/statistik?period=${val}`}
                aria-current={period === val ? "page" : undefined}
                className="ui-focus partner-segmented-item"
              >
                {label}
              </Link>
            ))}
          </nav>
        }
      />

      {period !== "all" && (
        <p className="rounded-lg border border-[#e6d19a] bg-[#fbf4e4] px-4 py-2.5 text-xs leading-5 text-[#7a5610]">
          Periode berlaku untuk pendaftar regenerasi, reservasi workshop,
          milestone disetujui, kompetensi tervalidasi, dan transaksi. Komposisi
          aset menampilkan katalog mitra saat ini.
        </p>
      )}

      {!stats ? (
        <PartnerEmptyPanel
          title="Statistik mitra belum tersedia"
          description="Mulai buat Program Regenerasi atau Workshop untuk melihat analitik dan dampak pelestarian Anda."
        />
      ) : (
        <>
          <PartnerActivityAreaChart
            title="Tren Aktivitas Mitra"
            description={PERIOD_SUBTITLES[period]}
            points={stats.activity_trend}
          />

          <div className="partner-work-grid">
            <PartnerVerticalColumnChart
              title="Distribusi Status Peserta Regenerasi"
              description="Komposisi status pendaftar pada periode terpilih."
              rows={stats.status_distribution}
              unit="peserta"
              emptyMessage="Belum ada data pendaftar pada periode ini."
            />
            <PartnerHorizontalBarSvgChart
              title="Partisipasi per Program & Workshop"
              description="Hingga delapan kegiatan mitra dengan pendaftar atau reservasi terbanyak."
              rows={stats.activities_breakdown.map((item) => ({
                label: item.label,
                count: item.count,
              }))}
              unit="peserta"
              emptyMessage="Belum ada kegiatan mitra untuk ditampilkan."
            />
          </div>

          <div className="partner-work-grid">
            <PartnerDonutChart
              title="Komposisi Aset & Kegiatan Mitra"
              description="Perbandingan program regenerasi, workshop, arsip budaya, dan materi bahasa."
              slices={assetSlices}
              totalLabel="Aset"
            />
            <PartnerDonutChart
              title="Komposisi Transaksi Workshop"
              description="Sebaran status pembayaran berbayar dan reservasi gratis pada periode terpilih."
              slices={transactionSlices}
              totalLabel="Transaksi"
            />
          </div>

          {stats.regeneration_impact.skills_breakdown.length > 0 && (
            <PartnerHorizontalBarSvgChart
              title="Keterampilan Budaya Tervalidasi"
              description="Jumlah validasi kompetensi yang telah diterbitkan untuk peserta."
              rows={stats.regeneration_impact.skills_breakdown.map((sk) => ({
                label: sk.skill_name,
                count: sk.validated_count,
              }))}
              unit="validasi"
              emptyMessage="Belum ada keterampilan yang divalidasi pada periode ini."
            />
          )}

          <PartnerStatRadialGaugeGroup
            title="Rasio Kinerja Operasional"
            gauges={[
              {
                label: "Penyelesaian program regenerasi",
                value: stats.regeneration_impact.completion_rate,
                caption: `${stats.regeneration_impact.completed_count} / ${stats.regeneration_impact.accepted_count} peserta diterima`,
                accent: "emerald",
              },
              {
                label: "Kehadiran peserta workshop",
                value: stats.operational.workshop_attendance_rate,
                caption: `${stats.operational.attended_workshop_count} / ${stats.operational.total_workshop_bookings} reservasi sah`,
                accent: "gold",
              },
              {
                label: "Validasi kompetensi peserta",
                value: validationRate,
                caption: `${stats.regeneration_impact.verified_learners_count} / ${stats.regeneration_impact.accepted_count} peserta tervalidasi`,
                accent: "emerald",
              },
            ]}
          />

          <dl
            className="partner-stat-summary-grid"
            aria-label="Ringkasan metrik mitra"
          >
            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">Peserta Regenerasi</dt>
              <dd className="partner-stat-metric-value">
                {stats.regeneration_impact.accepted_count} diterima ·{" "}
                {stats.regeneration_impact.completed_count} selesai
              </dd>
              <dd className="partner-stat-metric-hint">
                Total pendaftar: {stats.regeneration_impact.total_applicants} ·
                Aktif berjalan:{" "}
                {stats.regeneration_impact.active_in_progress_count}
              </dd>
            </div>

            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">
                Milestone &amp; Kompetensi
              </dt>
              <dd className="partner-stat-metric-value">
                {stats.regeneration_impact.verified_learners_count} tervalidasi
              </dd>
              <dd className="partner-stat-metric-hint">
                {stats.regeneration_impact.approved_milestones_count} milestone
                disetujui ·{" "}
                {stats.regeneration_impact.unique_validated_skills_count}{" "}
                keterampilan unik
              </dd>
            </div>

            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">
                Kegiatan &amp; Konten Budaya
              </dt>
              <dd className="partner-stat-metric-value">
                {stats.operational.workshops_count} workshop ·{" "}
                {stats.operational.regeneration_programs_count} program
              </dd>
              <dd className="partner-stat-metric-hint">
                {stats.content_assets.cultures_count} arsip budaya ·{" "}
                {stats.content_assets.courses_count} materi bahasa ·{" "}
                {stats.content_assets.published_programs_count} kegiatan terbit
              </dd>
            </div>

            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">Kehadiran Workshop</dt>
              <dd className="partner-stat-metric-value">
                {stats.operational.workshop_attendance_rate}% kehadiran
              </dd>
              <dd className="partner-stat-metric-hint">
                {stats.operational.attended_workshop_count} hadir dari{" "}
                {stats.operational.total_workshop_bookings} reservasi sah
              </dd>
            </div>

            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">
                Reputasi &amp; Ulasan
              </dt>
              <dd className="partner-stat-metric-value">
                {stats.operational.average_rating !== null
                  ? `${stats.operational.average_rating.toFixed(1)} / 5`
                  : "Belum ada"}
              </dd>
              <dd className="partner-stat-metric-hint">
                {stats.operational.published_reviews_count} ulasan terbit pada
                kegiatan mitra
              </dd>
            </div>

            <div className="partner-stat-metric">
              <dt className="partner-stat-metric-label">Transaksi Tercatat</dt>
              <dd className="partner-stat-metric-value">
                {formatIdr(stats.operational.financial.gross_recorded_idr)}
              </dd>
              <dd className="partner-stat-metric-hint">
                {stats.operational.financial.confirmed_count} pembayaran
                terkonfirmasi ·{" "}
                {stats.operational.financial.free_confirmed_count} reservasi
                gratis
              </dd>
            </div>
          </dl>
        </>
      )}
    </main>
  );
}
