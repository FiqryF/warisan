import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChartNoAxesColumnIncreasing,
  BookOpen,
  FileCheck2,
  Handshake,
  MessageSquare,
  Users,
  Wallet,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminOverviewData } from "@/features/admin-dashboard/server/overview";
import { AdminBarChart } from "@/features/admin-dashboard/components/admin-bar-chart";
import { Card } from "@/components/ui/surfaces";
import { adminRoutes } from "@/config/admin-navigation";

export const metadata: Metadata = {
  title: "Ringkasan Dasbor Admin | WARISAN",
};

const number = new Intl.NumberFormat("id-ID");
const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function AdminDashboardHomePage() {
  await requirePageAccount("admin");
  const overview = await readAdminOverviewData().catch(() => null);
  const metrics = overview?.metrics;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-overview-header">
        <div className="grid gap-2">
          <h1>Ringkasan Dasbor Administrator</h1>
        </div>
        <Link
          href={adminRoutes.statistik.href}
          className="ui-focus admin-outline-link"
        >
          <ChartNoAxesColumnIncreasing size={16} aria-hidden="true" />
          Statistik platform
        </Link>
      </header>

      {overview && metrics ? (
        <>
          <dl className="admin-summary-grid" aria-label="Metrik utama platform">
            {[
              {
                label: "Pengguna aktif",
                value: number.format(metrics.active_users),
                hint: `Dari ${number.format(metrics.total_users)} akun terdaftar`,
                Icon: Users,
              },
              {
                label: "Mitra terverifikasi",
                value: number.format(metrics.verified_partners),
                hint: `Dari ${number.format(metrics.total_partners)} mitra`,
                Icon: Handshake,
              },
              {
                label: "Kursus bahasa daerah",
                value: number.format(metrics.total_courses),
                hint: `${number.format(metrics.validated_competencies)} kompetensi tervalidasi`,
                Icon: BookOpen,
              },
              {
                label: "Transaksi Sandbox",
                value: `Rp${number.format(metrics.financial.gross_recorded_idr)}`,
                hint: `${number.format(metrics.financial.confirmed_count)} transaksi berhasil`,
                Icon: Wallet,
              },
            ].map(({ label, value, hint, Icon }) => (
              <div key={label} className="admin-metric">
                <dt className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <Icon
                    size={17}
                    className="shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {label}
                </dt>
                <dd className="text-2xl font-extrabold tracking-tight text-primary">
                  {value}
                </dd>
                <dd className="text-xs text-muted-foreground">{hint}</dd>
              </div>
            ))}
          </dl>

          <div className="admin-insight-grid">
            <section aria-labelledby="admin-review-heading">
              <div className="admin-review-panel">
                <h2 id="admin-review-heading">Perlu ditinjau</h2>
                <ul className="admin-records">
                  {[
                    {
                      label: "Pengajuan mitra",
                      count: metrics.pending_partner_verifications,
                      href: adminRoutes.mitra.href,
                      Icon: Handshake,
                    },
                    {
                      label: "Moderasi konten",
                      count: metrics.pending_moderation_total,
                      href: null,
                      Icon: FileCheck2,
                    },
                    {
                      label: "Ulasan pengguna",
                      count: metrics.pending_reviews,
                      href: adminRoutes.ulasan.href,
                      Icon: MessageSquare,
                    },
                    {
                      label: "Pemeriksaan transaksi",
                      count: metrics.transactions_needs_review,
                      href: adminRoutes.transaksi.href,
                      Icon: Wallet,
                    },
                  ].map(({ label, count, href, Icon }) => {
                    const summary = (
                      <>
                        <span className="flex items-center gap-2">
                          <Icon
                            size={15}
                            className="shrink-0"
                            aria-hidden="true"
                          />
                          {label}
                        </span>
                        <span className="flex shrink-0 items-center gap-2 font-bold tabular-nums">
                          {number.format(count)}
                          <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </>
                    );
                    return (
                      <li key={label}>
                        {href ? (
                          <Link
                            href={href}
                            className="ui-focus admin-record-link text-sm"
                          >
                            {summary}
                          </Link>
                        ) : (
                          <details className="admin-queue-details">
                            <summary className="ui-focus admin-record-link text-sm">
                              {summary}
                            </summary>
                            {overview.operational.moderation_queue.length ? (
                              <ul className="admin-records">
                                {overview.operational.moderation_queue.map(
                                  (item) => (
                                    <li key={`${item.kind}-${item.id}`}>
                                      <Link
                                        href={item.href}
                                        className="ui-focus admin-record-link text-sm"
                                      >
                                        <span>
                                          {item.title}
                                          <small className="block text-muted-foreground">
                                            {item.kind}
                                          </small>
                                        </span>
                                        <ArrowRight
                                          size={14}
                                          className="shrink-0"
                                          aria-hidden="true"
                                        />
                                      </Link>
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="admin-empty">
                                Tidak ada konten yang menunggu moderasi.
                              </p>
                            )}
                            <div className="flex flex-wrap gap-x-3">
                              {[
                                adminRoutes.budaya,
                                adminRoutes.pembelajaran,
                                adminRoutes.kegiatan,
                              ].map((route) => (
                                <Link
                                  key={route.href}
                                  href={route.href}
                                  className="ui-focus admin-text-link"
                                >
                                  {route.label}
                                </Link>
                              ))}
                            </div>
                          </details>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
            <AdminBarChart
              title="Konten terbit"
              description="Jumlah arsip budaya, program regenerasi, dan workshop yang dipublikasikan."
              rows={[
                { label: "Arsip budaya", count: metrics.published_cultures },
                {
                  label: "Program regenerasi",
                  count: metrics.active_regeneration_programs,
                },
                { label: "Workshop", count: metrics.active_workshops },
              ]}
            />
          </div>
          <section aria-labelledby="admin-audit-heading">
            <div className="admin-audit-panel">
              <header className="flex flex-wrap items-center justify-between gap-x-3">
                <h2 id="admin-audit-heading">Aktivitas audit terbaru</h2>
                <Link
                  href={adminRoutes.auditLogs.href}
                  className="ui-focus inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
                >
                  Semua log
                </Link>
              </header>
              {overview.operational.recent_audits.length ? (
                <ul className="admin-records">
                  {overview.operational.recent_audits.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm"
                    >
                      <span className="min-w-0 break-words font-semibold text-primary">
                        {entry.action}
                        <small className="block font-normal text-muted-foreground">
                          {entry.entity_type}
                        </small>
                      </span>
                      <time
                        dateTime={entry.created_at}
                        className="text-xs text-muted-foreground"
                      >
                        {dateTime.format(new Date(entry.created_at))} WIB
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-empty">Belum ada catatan audit terbaru.</p>
              )}
            </div>
          </section>
        </>
      ) : (
        <Card role="alert">
          Ringkasan platform belum dapat dimuat. Muat ulang halaman untuk
          mencoba lagi.
        </Card>
      )}
    </main>
  );
}
