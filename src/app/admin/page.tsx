import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  ClipboardList,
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
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Ringkasan Dasbor Admin | WARISAN",
};

const number = new Intl.NumberFormat("id-ID");
const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const AUDIT_ACTION_LABELS: Record<string, string> = {
  admin_user_status_updated: "Pembaruan status pengguna",
  admin_partner_approve: "Persetujuan mitra budaya",
  admin_partner_approved: "Persetujuan mitra budaya",
  admin_partner_reject: "Penolakan pengajuan mitra",
  admin_partner_rejected: "Penolakan pengajuan mitra",
  admin_partner_suspend: "Penangguhan mitra budaya",
  admin_partner_suspended: "Penangguhan mitra budaya",
  admin_partner_document_viewed: "Peninjauan dokumen mitra",
  admin_culture_publish: "Publikasi arsip budaya",
  admin_culture_reject: "Penolakan arsip budaya",
  admin_culture_archive: "Pengarsipan budaya",
  admin_culture_restore_draft: "Pengembalian arsip budaya ke draf",
  admin_course_publish: "Publikasi kursus pembelajaran",
  admin_course_reject: "Penolakan kursus pembelajaran",
  admin_course_archive: "Pengarsipan kursus pembelajaran",
  admin_course_restore_draft: "Pengembalian kursus ke draf",
  admin_program_publish: "Publikasi program / workshop",
  admin_program_reject: "Penolakan program / workshop",
  admin_program_archive: "Pengarsipan program / workshop",
  admin_program_restore_draft: "Pengembalian program ke draf",
  admin_review_moderated: "Moderasi ulasan peserta",
  admin_review_published: "Penerbitan ulasan peserta",
  admin_review_rejected: "Penolakan ulasan peserta",
  admin_review_archived: "Pengarsipan ulasan peserta",
  admin_competency_revoked: "Pencabutan validasi kompetensi",
  admin_knowledge_source_created: "Penambahan kandidat sumber AI",
  admin_knowledge_source_approve_publish: "Aktivasi sumber pengetahuan AI",
  admin_knowledge_source_deactivate: "Penonaktifan sumber pengetahuan AI",
  admin_knowledge_source_archive: "Pengarsipan sumber pengetahuan AI",
  admin_knowledge_source_ingested: "Ingestion sumber ke Knowledge Base",
};

const ENTITY_TYPE_LABELS: Record<string, string> = {
  profile: "Pengguna",
  partner: "Mitra Budaya",
  partner_verification: "Verifikasi Mitra",
  culture: "Arsip Budaya",
  course: "Kursus Bahasa",
  program: "Program / Workshop",
  review: "Ulasan",
  skill_validation: "Validasi Kompetensi",
  knowledge_source: "Sumber AI (RAG)",
};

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
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Pusat Tata Kelola WARISAN</p>
          <h1>Ringkasan Dasbor Administrator</h1>
          <p>
            Pantau antrean verifikasi mitra, moderasi konten budaya, kesehatan
            Asisten AI, dan aktivitas operasional platform secara langsung.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={adminRoutes.auditLogs.href}
            className="ui-focus admin-outline-link"
          >
            <ClipboardList size={15} aria-hidden="true" />
            Audit Logs
          </Link>
          <Link
            href={adminRoutes.statistik.href}
            className="ui-focus admin-btn-primary"
          >
            <ChartNoAxesColumnIncreasing size={15} aria-hidden="true" />
            Statistik Platform
          </Link>
        </div>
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
                hint: `Dari ${number.format(metrics.total_partners)} mitra budaya`,
                Icon: Handshake,
              },
              {
                label: "Kursus bahasa daerah",
                value: number.format(metrics.total_courses),
                hint: `${number.format(metrics.validated_competencies)} kompetensi tervalidasi`,
                Icon: BookOpen,
              },
              {
                label: "Transaksi workshop",
                value: `Rp${number.format(metrics.financial.gross_recorded_idr)}`,
                hint: `${number.format(metrics.financial.confirmed_count)} transaksi berhasil`,
                Icon: Wallet,
              },
            ].map(({ label, value, hint, Icon }) => (
              <div key={label} className="admin-metric">
                <dt className="admin-metric-label">
                  <Icon
                    size={15}
                    className="shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {label}
                </dt>
                <dd className="admin-metric-value">{value}</dd>
                <dd className="admin-metric-hint">{hint}</dd>
              </div>
            ))}
          </dl>

          <div className="admin-insight-grid">
            <section aria-labelledby="admin-review-heading">
              <div className="admin-review-panel">
                <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="admin-review-heading" className="admin-section-title">
                    Perlu ditinjau
                  </h2>
                  <span className="admin-badge admin-badge-gold">
                    {number.format(
                      metrics.pending_partner_verifications +
                        metrics.pending_moderation_total +
                        metrics.pending_reviews +
                        metrics.transactions_needs_review,
                    )}{" "}
                    antrean
                  </span>
                </header>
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
                        <span className="flex items-center gap-2.5 font-medium">
                          <Icon
                            size={16}
                            className="shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          {label}
                        </span>
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "admin-count-pill shrink-0",
                              count > 0
                                ? "admin-badge-gold"
                                : "admin-badge-neutral",
                            )}
                          >
                            {number.format(count)}
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-muted-foreground"
                            aria-hidden="true"
                          />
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
                              <ul className="admin-records pb-1">
                                {overview.operational.moderation_queue.map(
                                  (item) => (
                                    <li key={`${item.kind}-${item.id}`}>
                                      <Link
                                        href={item.href}
                                        className="ui-focus admin-record-link text-xs"
                                      >
                                        <span>
                                          {item.title}
                                          <small className="block text-muted-foreground">
                                            {item.kind}
                                          </small>
                                        </span>
                                      </Link>
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="admin-empty py-2 text-xs">
                                Tidak ada konten yang menunggu moderasi.
                              </p>
                            )}
                            <div className="flex flex-wrap gap-x-4 pb-2">
                              {[
                                adminRoutes.budaya,
                                adminRoutes.pembelajaran,
                                adminRoutes.kegiatan,
                              ].map((route) => (
                                <Link
                                  key={route.href}
                                  href={route.href}
                                  className="ui-focus admin-text-link text-xs"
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
            <div className="grid content-between">
              <AdminBarChart
                title="Konten terbit"
                description="Distribusi aktual arsip budaya, program regenerasi, dan workshop yang telah dipublikasikan."
                rows={[
                  { label: "Arsip budaya", count: metrics.published_cultures },
                  {
                    label: "Program regenerasi",
                    count: metrics.active_regeneration_programs,
                  },
                  { label: "Workshop", count: metrics.active_workshops },
                ]}
              />
              <dl
                className="admin-pulse-strip mx-5 mb-5"
                aria-label="Denyut operasional lainnya"
              >
                <div className="admin-pulse-item">
                  <dt>Peserta aktif</dt>
                  <dd>{number.format(metrics.total_participants)}</dd>
                </div>
                <div className="admin-pulse-item">
                  <dt>Sumber AI aktif</dt>
                  <dd>
                    {number.format(metrics.knowledge_sources_active)}/
                    {number.format(metrics.knowledge_sources_total)}
                  </dd>
                </div>
                <div className="admin-pulse-item">
                  <dt>Permintaan AI</dt>
                  <dd>{number.format(metrics.ai_requests_total)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <section aria-labelledby="admin-audit-heading">
            <div className="admin-audit-panel">
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="grid gap-0.5">
                  <h2 id="admin-audit-heading" className="admin-section-title">
                    Aktivitas audit terbaru
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Catatan append-only dari keputusan administratif dan
                    moderasi terakhir.
                  </p>
                </div>
                <Link
                  href={adminRoutes.auditLogs.href}
                  className="ui-focus admin-text-link"
                >
                  Semua log
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </header>
              {overview.operational.recent_audits.length ? (
                <ul className="grid gap-x-8 md:grid-cols-2">
                  {overview.operational.recent_audits.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border py-3 text-sm last:border-b-0"
                    >
                      <span className="min-w-0 break-words font-semibold text-primary">
                        {AUDIT_ACTION_LABELS[entry.action] ?? entry.action}
                        <small className="block font-normal text-muted-foreground">
                          {ENTITY_TYPE_LABELS[entry.entity_type] ??
                            entry.entity_type}
                        </small>
                      </span>
                      <time
                        dateTime={entry.created_at}
                        className="stitch-mono text-[11px] text-muted-foreground"
                      >
                        {dateTime.format(new Date(entry.created_at))} WIB
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-empty py-2">
                  Belum ada catatan audit terbaru.
                </p>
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
