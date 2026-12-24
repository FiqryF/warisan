import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ClipboardCheck,
  UsersRound,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readPartnerOverviewData } from "@/features/partner-dashboard/server/overview";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { partnerRoutes } from "@/config/partner-navigation";

export const metadata: Metadata = { title: "Ringkasan Dasbor Mitra | WARISAN" };

const formatNumber = new Intl.NumberFormat("id-ID");
const day = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  timeZone: "Asia/Jakarta",
});
const month = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  timeZone: "Asia/Jakarta",
});
const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
const applicationLabels = new Map<string, string>(
  Object.entries(APPLICATION_STATUS_LABELS),
);

export default async function PartnerDashboardHomePage() {
  const { profile } = await requirePageAccount("partner");
  const overview = await readPartnerOverviewData(profile.id).catch(() => null);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page partner-overview"
    >
      <header className="partner-section-header">
        <div className="grid gap-1">
          <h1>Ringkasan Dasbor Mitra</h1>
          <p className="text-sm text-muted-foreground">
            {overview?.partner.name ?? profile.full_name}
          </p>
        </div>
        <Link
          href={partnerRoutes.statistik.href}
          className="ui-focus partner-action"
        >
          <ChartNoAxesColumnIncreasing size={17} aria-hidden="true" />
          Lihat statistik
        </Link>
      </header>

      {overview ? (
        <>
          <div className="partner-operations partner-panel">
            <section
              className="partner-panel-body"
              aria-labelledby="partner-agenda-title"
            >
              <header className="partner-section-header">
                <h2 id="partner-agenda-title">Jadwal mendatang</h2>
                <CalendarDays
                  size={19}
                  className="text-primary"
                  aria-hidden="true"
                />
              </header>
              {overview.activity.upcoming_sessions.length ? (
                <ul className="partner-records" role="list">
                  {overview.activity.upcoming_sessions.map((session) => {
                    const startsAt = new Date(session.starts_at);
                    return (
                      <li key={session.id} className="partner-agenda-row">
                        <div className="partner-date" aria-hidden="true">
                          <strong>{day.format(startsAt)}</strong>
                          <span>{month.format(startsAt)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {session.program_title}
                          </p>
                          <time
                            dateTime={session.starts_at}
                            className="text-xs text-muted-foreground"
                          >
                            {dateTime.format(startsAt)} WIB
                          </time>
                        </div>
                        <span className="partner-seat-count">
                          {session.booked_count} / {session.capacity} kursi
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="partner-empty">Belum ada sesi terjadwal.</p>
              )}
              <div className="flex flex-wrap gap-x-5">
                <Link
                  href={partnerRoutes.regenerasi.href}
                  className="ui-focus partner-text-link"
                >
                  Buka program regenerasi
                </Link>
                <Link
                  href={partnerRoutes.workshop.href}
                  className="ui-focus partner-text-link"
                >
                  Buka workshop
                </Link>
              </div>
            </section>

            <section
              className="partner-panel-body"
              aria-labelledby="partner-actions-title"
            >
              <h2 id="partner-actions-title">Perlu ditindaklanjuti</h2>
              <ul className="partner-records" role="list">
                {[
                  {
                    label: "Pengajuan peserta",
                    count: overview.metrics.pending_applications_count,
                    href: partnerRoutes.peserta.href,
                    Icon: UsersRound,
                  },
                  {
                    label: "Peserta belum dievaluasi",
                    count: overview.activity.unevaluated_participants_count,
                    href: partnerRoutes.evaluasi.href,
                    Icon: ClipboardCheck,
                  },
                ].map(({ label, count, href, Icon }) => (
                  <li key={href}>
                    <Link className="ui-focus partner-task-row" href={href}>
                      <Icon
                        size={17}
                        className="shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                      <strong>{formatNumber.format(count)}</strong>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="partner-moderation">
                <strong>
                  {formatNumber.format(
                    overview.activity.pending_moderation_count,
                  )}
                </strong>{" "}
                konten atau kegiatan menunggu moderasi Admin
              </p>
            </section>
          </div>

          <section
            className="partner-panel partner-panel-body"
            aria-labelledby="partner-recent-title"
          >
            <header className="partner-section-header">
              <h2 id="partner-recent-title">Pengajuan peserta terbaru</h2>
              <Link
                href={partnerRoutes.peserta.href}
                className="ui-focus partner-text-link"
              >
                Buka daftar peserta <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </header>
            {overview.activity.recent_applications.length ? (
              <ul className="partner-records" role="list">
                {overview.activity.recent_applications.map((item) => (
                  <li key={item.id} className="partner-application-row">
                    <div>
                      <p className="font-semibold">{item.applicant_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.program_title}
                      </p>
                    </div>
                    <span className="partner-status">
                      {applicationLabels.get(item.status) ??
                        "Status tidak tersedia"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="partner-empty">
                Belum ada pengajuan peserta pada program Anda.
              </p>
            )}
          </section>

          <section
            className="grid gap-2"
            aria-labelledby="partner-metrics-title"
          >
            <h2 id="partner-metrics-title">Kegiatan dan konten Anda</h2>
            <ul className="partner-metric-strip partner-panel" role="list">
              {[
                {
                  route: partnerRoutes.kontenBudaya,
                  count: overview.metrics.cultures_count,
                },
                {
                  route: partnerRoutes.pembelajaran,
                  count: overview.metrics.courses_count,
                },
                {
                  route: partnerRoutes.regenerasi,
                  count: overview.metrics.regeneration_programs_count,
                },
                {
                  route: partnerRoutes.workshop,
                  count: overview.metrics.workshops_count,
                },
              ].map(({ route, count }) => (
                <li key={route.href}>
                  <Link className="ui-focus partner-metric" href={route.href}>
                    <span>{route.label}</span>
                    <strong>{formatNumber.format(count)}</strong>
                  </Link>
                </li>
              ))}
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
