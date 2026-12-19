import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerStatisticsData } from "@/features/partner-dashboard/server/overview";
import { formatRupiah } from "@/features/experiences/engine";
import { Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Statistik & Dampak Pelestarian | Mitra WARISAN",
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

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Statistik Operasional &amp; Dampak Pelestarian
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Seluruh metrik dihitung langsung dari data aktual milik Anda. Jumlah
            pendaftar, kehadiran Workshop, dan peserta dengan kompetensi
            tervalidasi Program Regenerasi dipisahkan secara tegas.
          </p>
        </header>

        {/* Period Filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              ["all", "Seluruh Waktu"],
              ["30d", "30 Hari Terakhir"],
              ["90d", "90 Hari Terakhir"],
            ] as const
          ).map(([val, label]) => (
            <Link
              key={val}
              href={`/mitra/statistik?period=${val}`}
              className={
                period === val
                  ? "ui-focus rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground"
                  : "ui-focus rounded-full border border-border bg-background px-4 py-2 font-semibold text-foreground hover:border-primary"
              }
            >
              {label}
            </Link>
          ))}
        </div>

        {!stats ? (
          <EmptyState title="Statistik mitra belum tersedia">
            <p>
              Mulai buat kegiatan untuk melihat statistik dampak pelestarian.
            </p>
          </EmptyState>
        ) : (
          <>
            {/* Regeneration Impact Section */}
            <section
              aria-labelledby="dampak-regenerasi-heading"
              className="grid gap-3"
            >
              <h2
                id="dampak-regenerasi-heading"
                className="font-display text-xl font-bold text-primary"
              >
                Dampak Program Regenerasi Budaya
              </h2>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Peserta Diterima",
                    value: String(stats.regeneration_impact.accepted_count),
                    hint: `dari ${stats.regeneration_impact.total_applicants} total pendaftar`,
                  },
                  {
                    label: "Peserta Aktif / Selesai",
                    value: `${stats.regeneration_impact.active_in_progress_count} / ${stats.regeneration_impact.completed_count}`,
                    hint: `Tingkat penyelesaian: ${stats.regeneration_impact.completion_rate}%`,
                  },
                  {
                    label: "Milestone Disetujui",
                    value: String(
                      stats.regeneration_impact.approved_milestones_count,
                    ),
                    hint: "Bukti praktik terverifikasi mentor",
                  },
                  {
                    label: "Peserta Berkompetensi Tervalidasi",
                    value: String(
                      stats.regeneration_impact.verified_learners_count,
                    ),
                    hint: `${stats.regeneration_impact.unique_validated_skills_count} keterampilan unik tervalidasi`,
                  },
                ].map((m) => (
                  <Card
                    key={m.label}
                    className="grid gap-1 bg-surface-sage p-4"
                  >
                    <dt className="stitch-mono text-xs text-muted-foreground">
                      {m.label}
                    </dt>
                    <dd className="font-display text-2xl font-extrabold text-primary">
                      {m.value}
                    </dd>
                    <dd className="text-xs text-muted-foreground">{m.hint}</dd>
                  </Card>
                ))}
              </dl>
            </section>

            {/* Operational Statistics */}
            <section
              aria-labelledby="statistik-operasional-heading"
              className="grid gap-3"
            >
              <h2
                id="statistik-operasional-heading"
                className="font-display text-xl font-bold text-primary"
              >
                Statistik Operasional Workshop &amp; Transaksi
              </h2>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="grid gap-1 bg-background p-4">
                  <dt className="stitch-mono text-xs text-muted-foreground">
                    Workshop / Program Regenerasi
                  </dt>
                  <dd className="font-display text-2xl font-extrabold text-primary">
                    {stats.operational.workshops_count} /{" "}
                    {stats.operational.regeneration_programs_count}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    Total kegiatan tercatat
                  </dd>
                </Card>

                <Card className="grid gap-1 bg-background p-4">
                  <dt className="stitch-mono text-xs text-muted-foreground">
                    Kehadiran Workshop (Check-in)
                  </dt>
                  <dd className="font-display text-2xl font-extrabold text-primary">
                    {stats.operational.workshop_attendance_rate}%
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    {stats.operational.attended_workshop_count} dari{" "}
                    {stats.operational.total_workshop_bookings} booking sah
                  </dd>
                </Card>

                <Card className="grid gap-1 bg-background p-4">
                  <dt className="stitch-mono text-xs text-muted-foreground">
                    Rating Rata-Rata Terbit
                  </dt>
                  <dd className="font-display text-2xl font-extrabold text-primary">
                    {stats.operational.average_rating !== null
                      ? `${stats.operational.average_rating.toFixed(1)} / 5`
                      : "Belum ada"}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    {stats.operational.published_reviews_count} ulasan terbit
                  </dd>
                </Card>

                <Card className="grid gap-1 bg-background p-4">
                  <dt className="stitch-mono text-xs text-muted-foreground">
                    Tercatat (Sandbox)
                  </dt>
                  <dd className="font-display text-2xl font-extrabold text-primary">
                    {formatRupiah(
                      stats.operational.financial.gross_recorded_idr,
                    )}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    {stats.operational.financial.confirmed_count} transaksi
                    berhasil
                  </dd>
                </Card>
              </dl>
            </section>

            {/* Simple Real-Data Distribution Bar Chart */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="grid gap-3 bg-background p-5">
                <h2 className="font-display text-base font-bold text-primary">
                  Distribusi Status Peserta Regenerasi
                </h2>
                {stats.regeneration_impact.total_applicants === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada data pendaftar pada periode ini.
                  </p>
                ) : (
                  <ul className="grid gap-3">
                    {stats.status_distribution.map((row) => {
                      const pct = Math.round(
                        (row.count /
                          Math.max(
                            1,
                            stats.regeneration_impact.total_applicants,
                          )) *
                          100,
                      );
                      return (
                        <li key={row.label} className="grid gap-1 text-xs">
                          <div className="flex justify-between font-semibold">
                            <span>{row.label}</span>
                            <span>
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <progress
                            max={100}
                            value={pct}
                            aria-label={`${row.label}: ${pct}%`}
                            className="h-2.5 w-full overflow-hidden rounded-full accent-primary"
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card className="grid gap-3 bg-background p-5">
                <h2 className="font-display text-base font-bold text-primary">
                  Keterampilan Budaya yang Divalidasi
                </h2>
                {stats.regeneration_impact.skills_breakdown.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada keterampilan yang divalidasi pada periode ini.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {stats.regeneration_impact.skills_breakdown.map((sk) => (
                      <li
                        key={sk.skill_name}
                        className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                      >
                        <span className="font-semibold text-foreground">
                          {sk.skill_name}
                        </span>
                        <span className="stitch-mono text-xs font-bold text-primary">
                          {sk.validated_count} validasi
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
