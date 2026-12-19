import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Database,
  Handshake,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminOverviewData } from "@/features/admin-dashboard/server/overview";
import { formatRupiah } from "@/features/experiences/engine";
import { Badge, Card } from "@/components/ui/surfaces";
import { adminRoutes } from "@/config/admin-navigation";

export const metadata: Metadata = {
  title: "Ringkasan Dasbor Admin | WARISAN",
};

export default async function AdminDashboardHomePage() {
  const { profile } = await requirePageAccount("admin");
  const overview = await readAdminOverviewData().catch(() => null);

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
              Administrator Aktif
            </Badge>
            <span className="stitch-mono text-xs text-muted-foreground">
              {profile.full_name}
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Ringkasan Dasbor Administrator
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-foreground">
            Pusat pengawasan, verifikasi mitra, moderasi konten &amp; kegiatan,
            pemantauan transaksi Sandbox, pengelolaan Knowledge Base AI, dan
            audit integritas platform WARISAN.
          </p>
        </header>

        {/* Quick Actions */}
        <section aria-labelledby="admin-quick-actions" className="grid gap-3">
          <h2
            id="admin-quick-actions"
            className="font-display text-lg font-bold text-primary"
          >
            Akses Cepat Administrasi
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Verifikasi Mitra",
                desc: "Tinjau dokumen privat & keputusan atomik mitra",
                href: adminRoutes.mitra.href,
                Icon: Handshake,
              },
              {
                label: "Moderasi Arsip Budaya",
                desc: "Tinjau draf, sumber, dan publikasi peta budaya",
                href: adminRoutes.budaya.href,
                Icon: Compass,
              },
              {
                label: "Kelola Pengguna",
                desc: "Direktori akun, status, & proteksi Admin resmi",
                href: adminRoutes.pengguna.href,
                Icon: Users,
              },
              {
                label: "Moderasi Program & Workshop",
                desc: "Persetujuan kegiatan regenerasi dan workshop",
                href: adminRoutes.kegiatan.href,
                Icon: ShieldCheck,
              },
              {
                label: "Pantau Transaksi Sandbox",
                desc: "Pengawasan pembayaran Midtrans & ringkasan",
                href: adminRoutes.transaksi.href,
                Icon: Wallet,
              },
              {
                label: "Kelola Knowledge Base AI",
                desc: "Persetujuan sumber RAG, ingestion, & monitoring",
                href: adminRoutes.knowledgeBase.href,
                Icon: Database,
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

        {overview && (
          <>
            {/* Platform Metrics */}
            <section
              aria-labelledby="admin-platform-metrics"
              className="grid gap-3"
            >
              <h2
                id="admin-platform-metrics"
                className="font-display text-lg font-bold text-primary"
              >
                Metrik Platform Aktual
              </h2>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Pengguna Aktif / Total",
                    value: `${overview.metrics.active_users} / ${overview.metrics.total_users}`,
                    hint: "Seluruh peran terdaftar",
                  },
                  {
                    label: "Mitra Terverifikasi",
                    value: `${overview.metrics.verified_partners} / ${overview.metrics.total_partners}`,
                    hint: `${overview.metrics.pending_partner_verifications} pengajuan menunggu`,
                  },
                  {
                    label: "Budaya Terbit",
                    value: String(overview.metrics.published_cultures),
                    hint: `${overview.metrics.pending_moderation_total} item menunggu moderasi`,
                  },
                  {
                    label: "Kegiatan Aktif",
                    value: `${overview.metrics.active_regeneration_programs} Reg · ${overview.metrics.active_workshops} WS`,
                    hint: `${overview.metrics.total_courses} kursus bahasa daerah`,
                  },
                  {
                    label: "Total Peserta & Kompetensi",
                    value: `${overview.metrics.total_participants} / ${overview.metrics.validated_competencies}`,
                    hint: "Peserta aktif / kompetensi tervalidasi",
                  },
                  {
                    label: "Ulasan Menunggu Moderasi",
                    value: String(overview.metrics.pending_reviews),
                    hint: "Perlu tinjauan sebelum masuk rating publik",
                  },
                  {
                    label: "AI Knowledge Base & Log",
                    value: `${overview.metrics.knowledge_sources_active} / ${overview.metrics.knowledge_sources_total}`,
                    hint: `${overview.metrics.knowledge_chunks_total} chunks · ${overview.metrics.ai_requests_total} permintaan AI`,
                  },
                  {
                    label: "Transaksi Tercatat (Sandbox)",
                    value: formatRupiah(
                      overview.metrics.financial.gross_recorded_idr,
                    ),
                    hint: `${overview.metrics.financial.confirmed_count} berhasil · ${overview.metrics.transactions_needs_review} perlu pemeriksaan`,
                  },
                ].map((m) => (
                  <Card key={m.label} className="grid gap-1 bg-background p-4">
                    <dt className="stitch-mono text-xs text-muted-foreground">
                      {m.label}
                    </dt>
                    <dd className="font-display text-xl font-extrabold text-primary">
                      {m.value}
                    </dd>
                    <dd className="text-xs text-muted-foreground">{m.hint}</dd>
                  </Card>
                ))}
              </dl>
            </section>

            {/* Operational Queues */}
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="grid content-start gap-3 bg-background p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-primary">
                    Antrean Verifikasi Mitra
                  </h2>
                  <Link
                    href={adminRoutes.mitra.href}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Kelola
                  </Link>
                </div>
                {overview.operational.recent_verifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Tidak ada pengajuan mitra yang menunggu keputusan.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {overview.operational.recent_verifications.map((v) => (
                      <li
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {v.partner_name}
                        </span>
                        <Badge className="bg-surface-sage text-primary">
                          {v.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="grid content-start gap-3 bg-background p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-primary">
                    Antrean Moderasi Konten
                  </h2>
                  <Link
                    href={adminRoutes.budaya.href}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Tinjau
                  </Link>
                </div>
                {overview.operational.moderation_queue.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Seluruh antrean moderasi konten saat ini bersih.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {overview.operational.moderation_queue.map((q) => (
                      <li
                        key={`${q.kind}-${q.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {q.title}
                          </p>
                          <p className="text-muted-foreground">{q.kind}</p>
                        </div>
                        <Link
                          href={q.href}
                          className="ui-focus font-semibold text-primary underline"
                        >
                          Buka
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="grid content-start gap-3 bg-background p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-primary">
                    Aktivitas Audit Terbaru
                  </h2>
                  <Link
                    href={adminRoutes.auditLogs.href}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Semua Log
                  </Link>
                </div>
                {overview.operational.recent_audits.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada catatan audit terbaru.
                  </p>
                ) : (
                  <ul className="grid gap-2">
                    {overview.operational.recent_audits.map((a) => (
                      <li
                        key={a.id}
                        className="rounded-lg border border-border p-2.5 text-xs"
                      >
                        <p className="font-semibold text-primary">{a.action}</p>
                        <p className="text-muted-foreground">
                          {a.entity_type} ·{" "}
                          {a.created_at.slice(0, 16).replace("T", " ")}
                        </p>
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
