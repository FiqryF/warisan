import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  Plus,
  ShieldAlert,
  Star,
  UsersRound,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerOverviewData } from "@/features/partner-dashboard/server/overview";
import { readWorkshopRevenue } from "@/features/transactions/report";
import {
  readWithdrawalReport,
  simulatedWithdrawalsEnabled,
} from "@/features/transactions/withdrawal-report";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { partnerRoutes } from "@/config/partner-navigation";
import {
  PartnerStatCard,
  PartnerStatusBadge,
} from "@/features/partner-dashboard/components/partner-ui";
import { PartnerRevenueAreaChart } from "@/features/partner-dashboard/components/partner-charts";

export const metadata: Metadata = { title: "Ringkasan Dasbor Mitra | WARISAN" };

const formatNumber = new Intl.NumberFormat("id-ID");
const formatRupiah = (amount: string | bigint | number) =>
  `Rp${formatNumber.format(BigInt(amount))}`;
const dayFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  timeZone: "Asia/Jakarta",
});
const monthFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  timeZone: "Asia/Jakarta",
});
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
const applicationLabels = new Map<string, string>(
  Object.entries(APPLICATION_STATUS_LABELS),
);

export default async function PartnerDashboardHomePage() {
  const { profile } = await requirePageAccount("partner");
  const [overview, revenueData, withdrawals] = await Promise.all([
    readPartnerOverviewData(profile.id).catch(() => null),
    readWorkshopRevenue({ role: "partner", ownerId: profile.id }, {}).catch(
      () => null,
    ),
    readWithdrawalReport(profile.id).catch(() => null),
  ]);

  const report = revenueData?.report ?? null;
  const available = simulatedWithdrawalsEnabled()
    ? withdrawals?.totals?.available
    : report?.partner_balance;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page partner-overview"
    >
      {/* Hero Studio Band: Deep Forest Balance Card + 2x2 Semantic KPIs */}
      <section className="partner-hero-band" aria-label="Ringkasan utama mitra">
        <div className="partner-hero-card">
          <div className="relative z-10 grid gap-3">
            <p className="partner-eyebrow partner-eyebrow-light">
              Studio Mitra · {overview?.partner.name ?? profile.full_name}
            </p>
            <h1>Ringkasan Dasbor Mitra</h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#cfe0d7]">
              Pantau saldo kegiatan, antrean peserta, jadwal budaya mendatang,
              dan dampak pelestarian dalam satu ruang kerja.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href={`${partnerRoutes.workshop.href}?buat=1`}
                className="ui-focus partner-hero-btn-primary"
              >
                <Plus size={15} aria-hidden="true" />
                Workshop Baru
              </Link>
              <Link
                href={`${partnerRoutes.regenerasi.href}?buat=1`}
                className="ui-focus partner-hero-btn-ghost"
              >
                <Plus size={15} aria-hidden="true" />
                Program Regenerasi
              </Link>
            </div>
          </div>

          <div className="partner-hero-balance-row relative z-10">
            <div className="grid gap-1">
              <span className="text-xs font-medium text-[#b8cfc3]">
                Saldo Tersedia (Dana simulasi)
              </span>
              <strong className="font-display text-2xl font-bold tracking-tight text-[#faf8f3] tabular-nums">
                {available === undefined ? "—" : formatRupiah(available)}
              </strong>
            </div>
            <div className="grid gap-1">
              <span className="text-xs font-medium text-[#b8cfc3]">
                Pendapatan Bersih
              </span>
              <strong className="font-display text-2xl font-bold tracking-tight text-[#e5a95c] tabular-nums">
                {formatRupiah(
                  report?.partner ??
                    String(overview?.metrics.financial.net_recorded_idr ?? 0),
                )}
              </strong>
            </div>
          </div>
        </div>

        <div className="partner-hero-kpis">
          <PartnerStatCard
            label="Total Peserta"
            value={formatNumber.format(
              overview?.metrics.total_participants_count ?? 0,
            )}
            hint={`${formatNumber.format(overview?.metrics.validated_competencies_count ?? 0)} kompetensi tervalidasi`}
            icon={<UsersRound size={17} />}
            tone="emerald"
            href={partnerRoutes.peserta.href}
          />
          <PartnerStatCard
            label="Kegiatan Aktif"
            value={formatNumber.format(
              overview?.metrics.active_activities_count ?? 0,
            )}
            hint={`${formatNumber.format(overview?.metrics.regeneration_programs_count ?? 0)} regenerasi · ${formatNumber.format(overview?.metrics.workshops_count ?? 0)} workshop`}
            icon={<CalendarDays size={17} />}
            tone="terracotta"
            href={partnerRoutes.statistik.href}
          />
          <PartnerStatCard
            label="Rating Kegiatan"
            value={
              overview && overview.metrics.average_rating !== null
                ? `${overview.metrics.average_rating.toFixed(1)} / 5`
                : "—"
            }
            hint={`${formatNumber.format(overview?.metrics.published_reviews_count ?? 0)} ulasan terbit`}
            icon={<Star size={17} />}
            tone="amber"
            href={partnerRoutes.statistik.href}
          />
          <PartnerStatCard
            label="Sesi Mendatang"
            value={formatNumber.format(
              overview?.metrics.upcoming_sessions_count ?? 0,
            )}
            hint={`${formatNumber.format(overview?.metrics.pending_applications_count ?? 0)} pengajuan menunggu`}
            icon={<ClipboardCheck size={17} />}
            tone="slate"
            href={partnerRoutes.workshop.href}
          />
        </div>
      </section>

      {overview ? (
        <>
          {/* Revenue Chart + Action Center */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <section
              className="partner-panel partner-panel-body"
              aria-labelledby="partner-revenue-chart-title"
            >
              <header className="partner-section-header">
                <div>
                  <h2 id="partner-revenue-chart-title">
                    Perkembangan pendapatan
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Pendapatan bersih bulanan dari workshop terkonfirmasi.
                  </p>
                </div>
                <Link
                  href={partnerRoutes.transaksi.href}
                  className="ui-focus partner-inline-link"
                >
                  Detail keuangan
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </header>
              <PartnerRevenueAreaChart
                months={report?.months ?? []}
                emptyMessage="Belum ada pendapatan terverifikasi. Grafik akan terisi otomatis saat reservasi workshop berbayar terkonfirmasi."
              />
            </section>

            <section
              className="partner-panel partner-panel-body"
              aria-labelledby="partner-actions-title"
            >
              <header className="partner-section-header">
                <div>
                  <h2 id="partner-actions-title">Perlu ditindaklanjuti</h2>
                  <p className="text-xs text-muted-foreground">
                    Tugas operasional yang membutuhkan perhatian Anda.
                  </p>
                </div>
              </header>

              <ul className="grid gap-1.5" role="list">
                {[
                  {
                    label: "Pengajuan peserta",
                    count: overview.metrics.pending_applications_count,
                    href: partnerRoutes.peserta.href,
                    Icon: UsersRound,
                    tone: "partner-kpi-icon-slate",
                  },
                  {
                    label: "Peserta belum dievaluasi",
                    count: overview.activity.unevaluated_participants_count,
                    href: partnerRoutes.evaluasi.href,
                    Icon: ClipboardCheck,
                    tone: "partner-kpi-icon-amber",
                  },
                  {
                    label: "Menunggu moderasi Admin",
                    count: overview.activity.pending_moderation_count,
                    href: partnerRoutes.kontenBudaya.href,
                    Icon: ShieldAlert,
                    tone: "partner-kpi-icon-terracotta",
                  },
                ].map(({ label, count, href, Icon, tone }) => (
                  <li key={label}>
                    <Link className="ui-focus partner-task-row" href={href}>
                      <span className={`partner-kpi-icon ${tone}`}>
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="truncate">{label}</span>
                      <span
                        className={
                          count > 0
                            ? "partner-task-count partner-task-count-alert"
                            : "partner-task-count"
                        }
                      >
                        {formatNumber.format(count)}
                      </span>
                      <ChevronRight
                        size={15}
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Upcoming Schedule + Recent Applicants */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <section
              className="partner-panel partner-panel-body"
              aria-labelledby="partner-agenda-title"
            >
              <header className="partner-section-header">
                <div>
                  <h2 id="partner-agenda-title">Jadwal mendatang</h2>
                  <p className="text-xs text-muted-foreground">
                    Sesi kegiatan terdekat beserta tingkat keterisian kursi.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={partnerRoutes.regenerasi.href}
                    className="ui-focus partner-inline-link"
                  >
                    Regenerasi
                  </Link>
                  <Link
                    href={partnerRoutes.workshop.href}
                    className="ui-focus partner-inline-link"
                  >
                    Workshop
                  </Link>
                </div>
              </header>
              {overview.activity.upcoming_sessions.length ? (
                <ul className="partner-records" role="list">
                  {overview.activity.upcoming_sessions.map((session) => {
                    const startsAt = new Date(session.starts_at);
                    const pct =
                      session.capacity > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (session.booked_count / session.capacity) * 100,
                            ),
                          )
                        : 0;
                    return (
                      <li key={session.id} className="partner-agenda-row">
                        <div className="partner-date" aria-hidden="true">
                          <span>{monthFmt.format(startsAt)}</span>
                          <strong>{dayFmt.format(startsAt)}</strong>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {session.program_title}
                          </p>
                          <time
                            dateTime={session.starts_at}
                            className="partner-mono text-[11px] text-muted-foreground"
                          >
                            {dateTimeFmt.format(startsAt)} WIB
                          </time>
                        </div>
                        <div className="partner-seat-meta">
                          <div className="flex justify-between gap-2 text-[11px] text-muted-foreground">
                            <span>Keterisian</span>
                            <span className="partner-mono font-semibold text-foreground">
                              {session.booked_count}/{session.capacity}
                            </span>
                          </div>
                          <div
                            className="partner-progress-track"
                            aria-hidden="true"
                          >
                            <span
                              className="partner-progress-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed border-border bg-[#fbfaf7] px-4 py-6 text-center text-sm text-muted-foreground">
                  Belum ada sesi terjadwal mendatang. Tambahkan sesi melalui
                  halaman Workshop.
                </p>
              )}
            </section>

            <section
              className="partner-panel partner-panel-body"
              aria-labelledby="partner-recent-title"
            >
              <header className="partner-section-header">
                <div>
                  <h2 id="partner-recent-title">Pengajuan peserta terbaru</h2>
                  <p className="text-xs text-muted-foreground">
                    Pendaftar terakhir pada program regenerasi Anda.
                  </p>
                </div>
                <Link
                  href={partnerRoutes.peserta.href}
                  className="ui-focus partner-inline-link"
                >
                  Semua peserta
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </header>
              {overview.activity.recent_applications.length ? (
                <ul className="partner-records" role="list">
                  {overview.activity.recent_applications.map((item) => {
                    const initial =
                      item.applicant_name.trim().charAt(0).toUpperCase() || "P";
                    return (
                      <li key={item.id} className="partner-application-row">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-sage text-xs font-bold text-primary"
                            aria-hidden="true"
                          >
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {item.applicant_name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.program_title}
                            </p>
                          </div>
                        </div>
                        <PartnerStatusBadge
                          status={item.status}
                          labelOverride={
                            applicationLabels.get(item.status) ?? item.status
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed border-border bg-[#fbfaf7] px-4 py-6 text-center text-sm text-muted-foreground">
                  Belum ada pengajuan peserta pada program Anda.
                </p>
              )}
            </section>
          </div>

          {/* Portfolio & Content Strip */}
          <section
            className="grid gap-3"
            aria-labelledby="partner-metrics-title"
          >
            <div className="partner-section-header">
              <h2 id="partner-metrics-title">Performa konten &amp; kegiatan</h2>
              <Link
                href={partnerRoutes.statistik.href}
                className="ui-focus partner-inline-link"
              >
                Lihat statistik dampak
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <ul className="partner-metric-strip" role="list">
              {[
                {
                  route: partnerRoutes.kontenBudaya,
                  count: overview.metrics.cultures_count,
                  tone: "partner-kpi-icon-terracotta",
                },
                {
                  route: partnerRoutes.pembelajaran,
                  count: overview.metrics.courses_count,
                  tone: "partner-kpi-icon-slate",
                },
                {
                  route: partnerRoutes.regenerasi,
                  count: overview.metrics.regeneration_programs_count,
                  tone: "partner-kpi-icon-emerald",
                },
                {
                  route: partnerRoutes.workshop,
                  count: overview.metrics.workshops_count,
                  tone: "partner-kpi-icon-amber",
                },
              ].map(({ route, count, tone }) => {
                const Icon = route.icon;
                return (
                  <li key={route.href}>
                    <Link className="ui-focus partner-metric" href={route.href}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          {route.label}
                        </span>
                        <span
                          className={`partner-kpi-icon ${tone}`}
                          aria-hidden="true"
                        >
                          <Icon size={15} />
                        </span>
                      </div>
                      <strong>{formatNumber.format(count)}</strong>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      ) : (
        <p
          role="status"
          className="partner-panel partner-panel-body text-sm text-muted-foreground"
        >
          Ringkasan Mitra belum dapat dimuat. Muat ulang halaman untuk mencoba
          lagi.
        </p>
      )}
    </main>
  );
}
