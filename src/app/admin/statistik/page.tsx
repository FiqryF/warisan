import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminPlatformStatistics } from "@/features/admin-dashboard/server/overview";
import { formatRupiah } from "@/features/experiences/engine";
import { Card } from "@/components/ui/surfaces";

export const metadata: Metadata = {
  title: "Statistik & Dampak Platform | Admin WARISAN",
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
            Agregasi aktual seluruh ekosistem WARISAN (Pengguna, Mitra, Arsip
            Budaya, Bahasa Daerah, Program Regenerasi, Workshop Sandbox, dan AI)
            tanpa klaim dampak fiktif.
          </p>
        </header>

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
              href={`/admin/statistik?period=${val}`}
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

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="grid gap-1 bg-background p-4">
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
          </Card>

          <Card className="grid gap-1 bg-background p-4">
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
          </Card>

          <Card className="grid gap-1 bg-background p-4">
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
          </Card>

          <Card className="grid gap-1 bg-surface-sage p-4">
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
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Workshop &amp; Transaksi (Sandbox)
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {formatRupiah(stats.workshops.financial.gross_recorded_idr)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {stats.workshops.published_workshops} workshop · kehadiran{" "}
              {stats.workshops.attendance_rate}% · rating{" "}
              {stats.workshops.average_rating ?? "—"}
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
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
          </Card>
        </dl>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="grid gap-3 bg-background p-5">
            <h2 className="font-display text-base font-bold text-primary">
              Distribusi Budaya Terbit per Kategori
            </h2>
            <ul className="grid gap-2">
              {stats.cultural.by_category.map((row) => (
                <li key={row.label} className="grid gap-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{row.label}</span>
                    <span>{row.count}</span>
                  </div>
                  <progress
                    max={Math.max(1, stats.cultural.published_cultures)}
                    value={row.count}
                    aria-label={`${row.label}: ${row.count}`}
                    className="h-2 w-full accent-primary"
                  />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="grid gap-3 bg-background p-5">
            <h2 className="font-display text-base font-bold text-primary">
              Sebaran Lokasi Publik Budaya per Provinsi
            </h2>
            <ul className="grid gap-2">
              {stats.cultural.by_province.map((row) => (
                <li key={row.label} className="grid gap-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{row.label}</span>
                    <span>{row.count} lokasi</span>
                  </div>
                  <progress
                    max={Math.max(1, stats.cultural.by_province[0]?.count ?? 1)}
                    value={row.count}
                    aria-label={`${row.label}: ${row.count} lokasi`}
                    className="h-2 w-full accent-primary"
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </main>
  );
}
