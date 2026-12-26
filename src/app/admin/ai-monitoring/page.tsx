import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminAiMonitoringData } from "@/features/admin-dashboard/server/operations";
import { AdminAiLogsTable } from "@/features/admin-dashboard/components/admin-ai-logs-table";

export const metadata: Metadata = {
  title: "AI Monitoring | Admin WARISAN",
};

export default async function AdminAiMonitoringPage() {
  await requirePageAccount("admin");
  const data = await readAdminAiMonitoringData();

  const successRate =
    data.metrics.requests_total > 0
      ? Math.max(0, 100 - data.metrics.error_rate_percent)
      : 0;
  const totalFeedback =
    data.metrics.helpful_feedback_count + data.metrics.needs_improvement_count;
  const helpfulRatio =
    totalFeedback > 0
      ? Math.round((data.metrics.helpful_feedback_count / totalFeedback) * 100)
      : 0;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">AI &amp; Pengetahuan</p>
          <h1>AI Monitoring &amp; Umpan Balik Operasional</h1>
          <p>{data.privacy_note}</p>
        </div>
        <span className="admin-badge admin-badge-success">
          {data.config.provider} · {data.config.chat_model}
        </span>
      </header>

      <div className="admin-work-grid">
        <section
          aria-labelledby="ai-runtime-heading"
          className="admin-panel overflow-hidden"
        >
          <div className="admin-panel-header">
            <h2 id="ai-runtime-heading" className="admin-section-title">
              Konfigurasi Runtime Aktif
            </h2>
            <span
              className={
                data.config.web_search_enabled
                  ? "admin-badge admin-badge-success"
                  : "admin-badge admin-badge-neutral"
              }
            >
              {data.config.web_search_enabled
                ? "Web RAG Aktif"
                : "Web RAG Nonaktif"}
            </span>
          </div>
          <dl className="divide-y divide-border px-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-muted-foreground">
                Provider &amp; Model Chat
              </dt>
              <dd className="stitch-mono font-semibold text-primary">
                {data.config.provider} · {data.config.chat_model}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-muted-foreground">
                Model Embedding
              </dt>
              <dd className="stitch-mono font-semibold text-primary">
                {data.config.embedding_model}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-muted-foreground">
                Live Web Retrieval
              </dt>
              <dd className="stitch-mono text-foreground">
                {data.config.web_search_enabled
                  ? `${data.config.web_search_provider} (maks ${data.config.web_search_daily_limit}/hari)`
                  : "Nonaktif"}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-muted-foreground">
                Knowledge Base Aktif
              </dt>
              <dd className="stitch-mono font-semibold text-primary">
                {data.metrics.knowledge_sources_active} /{" "}
                {data.metrics.knowledge_sources_total} sumber (
                {data.metrics.knowledge_chunks_total} chunks)
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="ai-health-heading"
          className="admin-panel overflow-hidden"
        >
          <div className="admin-panel-header">
            <h2 id="ai-health-heading" className="admin-section-title">
              Kesehatan &amp; Rasio Umpan Balik
            </h2>
            <span className="stitch-mono text-xs text-muted-foreground">
              {data.metrics.requests_total} permintaan
            </span>
          </div>
          <div className="admin-panel-body grid gap-4">
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Tingkat keberhasilan permintaan
                </span>
                <span className="stitch-mono font-bold text-primary">
                  {data.metrics.requests_total > 0
                    ? `${successRate}% (error ${data.metrics.error_rate_percent}%)`
                    : "Belum ada data"}
                </span>
              </div>
              <span className="admin-bar-track" aria-hidden="true">
                <span style={{ inlineSize: `${successRate}%` }} />
              </span>
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Umpan balik membantu
                </span>
                <span className="stitch-mono font-bold text-primary">
                  +{data.metrics.helpful_feedback_count} / -
                  {data.metrics.needs_improvement_count}
                  {totalFeedback > 0 ? ` (${helpfulRatio}%)` : ""}
                </span>
              </div>
              <span
                className="admin-bar-track admin-bar-track-gold"
                aria-hidden="true"
              >
                <span style={{ inlineSize: `${helpfulRatio}%` }} />
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Rata-rata latensi</dt>
                <dd className="stitch-mono mt-0.5 text-sm font-bold text-primary">
                  {data.metrics.avg_latency_ms !== null
                    ? `${data.metrics.avg_latency_ms} ms`
                    : "N/A"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total token</dt>
                <dd className="stitch-mono mt-0.5 text-sm font-bold text-primary">
                  {data.metrics.total_input_tokens !== null
                    ? `${data.metrics.total_input_tokens} in / ${data.metrics.total_output_tokens ?? 0} out`
                    : "N/A"}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      <section aria-labelledby="ai-logs-heading" className="grid gap-3">
        <h2 id="ai-logs-heading" className="admin-section-title">
          Log Metadata Permintaan AI Terbaru
        </h2>
        <AdminAiLogsTable initialLogs={data.recent_logs} />
      </section>
    </main>
  );
}
