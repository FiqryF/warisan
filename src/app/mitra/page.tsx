import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Compass,
  Handshake,
  Users,
  Wallet,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerOverviewData } from "@/features/partner-dashboard/server/overview";
import { formatRupiah } from "@/features/experiences/engine";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";
import { partnerRoutes } from "@/config/partner-navigation";

export const metadata: Metadata = {
  title: "Ringkasan Dasbor Mitra | WARISAN",
};

function formatDateTimeId(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export default async function PartnerDashboardHomePage() {
  const { profile } = await requirePageAccount("partner");
  const overview = await readPartnerOverviewData(profile.id).catch(() => null);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-2 rounded-2xl border border-border bg-surface-sage p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              Mitra Terverifikasi
            </Badge>
            <span className="stitch-mono text-xs text-muted-foreground">
              {overview?.partner.name ?? profile.full_name}
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Ringkasan Dasbor Mitra
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-foreground">
            Pusat operasional pelestarian budaya: kelola konten budaya, materi
            pembelajaran, Program Regenerasi, Workshop, peserta, validasi
            kompetensi, serta pelaporan transaksi Sandbox milik Anda.
          </p>
        </header>

        {/* Quick Actions — route-based navigation */}
        <section
          aria-labelledby="tindakan-cepat-heading"
          className="grid gap-3"
        >
          <h2
            id="tindakan-cepat-heading"
            className="font-display text-lg font-bold text-primary"
          >
            Tindakan Cepat
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Tambah Konten Budaya",
                desc: "Buat draf arsip, lokasi, & referensi budaya",
                href: partnerRoutes.kontenBudaya.href,
                Icon: Compass,
              },
              {
                label: "Tambah Materi Pembelajaran",
                desc: "Susun kursus, pelajaran, & kuis bahasa daerah",
                href: partnerRoutes.pembelajaran.href,
                Icon: BookOpen,
              },
              {
                label: "Buat Program Regenerasi",
                desc: "Kelola program mentorship & milestone",
                href: partnerRoutes.regenerasi.href,
                Icon: Handshake,
              },
              {
                label: "Kelola Workshop & Sesi",
                desc: "Atur jadwal, kapasitas, & QR check-in",
                href: partnerRoutes.workshop.href,
                Icon: Calendar,
              },
              {
                label: "Kelola Peserta",
                desc: "Tinjau pengajuan regenerasi & kehadiran workshop",
                href: partnerRoutes.peserta.href,
                Icon: Users,
              },
              {
                label: "Evaluasi & Validasi Kompetensi",
                desc: "Nilai milestone & terbitkan validasi portofolio",
                href: partnerRoutes.evaluasi.href,
                Icon: Award,
              },
            ].map(({ label, desc, href, Icon }) => (
              <Link
                key={href}
                href={href}
                className="ui-focus group flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-4 transition hover:border-primary"
              >
                <div className="grid gap-1">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </span>
                  <span className="text-xs text-muted-foreground">{desc}</span>
                </div>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            ))}
          </div>
        </section>

        {/* Live Metrics from DB */}
        {overview ? (
          <>
            <section
              aria-labelledby="metrik-mitra-heading"
              className="grid gap-3"
            >
              <h2
                id="metrik-mitra-heading"
                className="font-display text-lg font-bold text-primary"
              >
                Metrik Operasional Aktual
              </h2>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Konten Budaya",
                    value: String(overview.metrics.cultures_count),
                    hint: "Draf & ajuan milik Anda",
                  },
                  {
                    label: "Materi Pembelajaran",
                    value: String(overview.metrics.courses_count),
                    hint: "Kursus bahasa daerah",
                  },
                  {
                    label: "Program Regenerasi",
                    value: String(overview.metrics.regeneration_programs_count),
                    hint: `${overview.metrics.pending_applications_count} pengajuan menunggu`,
                  },
                  {
                    label: "Workshop Budaya",
                    value: String(overview.metrics.workshops_count),
                    hint: `${overview.metrics.upcoming_sessions_count} sesi mendatang`,
                  },
                  {
                    label: "Total Peserta",
                    value: String(overview.metrics.total_participants_count),
                    hint: "Regenerasi diterima & booking workshop",
                  },
                  {
                    label: "Kompetensi Tervalidasi",
                    value: String(
                      overview.metrics.validated_competencies_count,
                    ),
                    hint: "Terhubung ke Portofolio peserta",
                  },
                  {
                    label: "Rating Rata-Rata Terbit",
                    value:
                      overview.metrics.average_rating !== null
                        ? `${overview.metrics.average_rating.toFixed(1)} / 5`
                        : "Belum ada",
                    hint: `${overview.metrics.published_reviews_count} ulasan terbit`,
                  },
                  {
                    label: "Tercatat (Sandbox)",
                    value: formatRupiah(
                      overview.metrics.financial.gross_recorded_idr,
                    ),
                    hint: `${overview.metrics.financial.confirmed_count} transaksi berhasil (bukan dana nyata)`,
                  },
                ].map((m) => (
                  <Card key={m.label} className="grid gap-1 bg-background p-4">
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

            {/* Activity Overview */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="grid content-start gap-3 bg-background p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-primary">
                    Pengajuan Peserta Terbaru
                  </h2>
                  <Link
                    href={partnerRoutes.peserta.href}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Kelola Semua
                  </Link>
                </div>
                {overview.activity.recent_applications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada pengajuan peserta pada program Anda saat ini.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {overview.activity.recent_applications.map((app) => (
                      <li
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {app.applicant_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {app.program_title}
                          </p>
                        </div>
                        <Badge className="bg-surface-sage text-primary">
                          {app.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="grid content-start gap-3 bg-background p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-primary">
                    Jadwal Kegiatan Mendatang &amp; Antrean Kerja
                  </h2>
                  <Link
                    href={partnerRoutes.workshop.href}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Buka Workshop
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-border bg-surface-sage p-2.5">
                    <p className="font-display text-lg font-bold text-primary">
                      {overview.activity.pending_moderation_count}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Menunggu Moderasi
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-sage p-2.5">
                    <p className="font-display text-lg font-bold text-primary">
                      {overview.activity.unevaluated_participants_count}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Belum Dievaluasi
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-sage p-2.5">
                    <p className="font-display text-lg font-bold text-primary">
                      {overview.activity.unread_notifications_count}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Notifikasi Baru
                    </p>
                  </div>
                </div>
                {overview.activity.upcoming_sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada jadwal sesi mendatang yang tercatat.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {overview.activity.upcoming_sessions.map((s) => (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {s.program_title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTimeId(s.starts_at)} WIB
                          </p>
                        </div>
                        <span className="stitch-mono text-xs text-primary">
                          {s.booked_count} / {s.capacity} kursi
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-sage p-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Wallet size={15} aria-hidden="true" className="text-primary" />
                Catatan Transparansi Sandbox: Seluruh angka transaksi berasal
                dari Midtrans Snap Sandbox dan bukan pendapatan uang nyata.
              </span>
              <Link
                href={partnerRoutes.transaksi.href}
                className="ui-focus font-semibold text-primary underline"
              >
                Lihat Pelaporan Transaksi &amp; Statistik
              </Link>
            </div>
          </>
        ) : (
          <EmptyState title="Data ringkasan mitra belum tersedia">
            <p>
              Lengkapi profil mitra atau buat kegiatan pertama Anda melalui menu
              Tindakan Cepat di atas.
            </p>
          </EmptyState>
        )}
      </div>
    </main>
  );
}
