import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { readAdminAiMonitoringData } from "@/features/admin-dashboard/server/operations";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "AI Monitoring | Admin WARISAN",
};

export default async function AdminAiMonitoringPage() {
  await requirePageAccount("admin");
  const data = await readAdminAiMonitoringData();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            AI Monitoring &amp; Umpan Balik Operasional
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {data.privacy_note}
          </p>
        </header>

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Provider &amp; Model Aktif
            </dt>
            <dd className="font-display text-lg font-extrabold text-primary">
              {data.config.provider} · {data.config.chat_model}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Web Search:{" "}
              {data.config.web_search_enabled
                ? data.config.web_search_provider
                : "Nonaktif"}{" "}
              (maks {data.config.web_search_daily_limit}/hari)
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Permintaan &amp; Error Rate
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {data.metrics.requests_total} ({data.metrics.error_rate_percent}%)
            </dd>
            <dd className="text-xs text-muted-foreground">
              Rata-rata latensi:{" "}
              {data.metrics.avg_latency_ms !== null
                ? `${data.metrics.avg_latency_ms} ms`
                : "N/A"}
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Knowledge Base Aktif
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {data.metrics.knowledge_sources_active} /{" "}
              {data.metrics.knowledge_sources_total}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {data.metrics.knowledge_chunks_total} chunks terindeks (
              {data.config.embedding_model})
            </dd>
          </Card>

          <Card className="grid gap-1 bg-background p-4">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Umpan Balik &amp; Token
            </dt>
            <dd className="font-display text-xl font-extrabold text-primary">
              +{data.metrics.helpful_feedback_count} / -
              {data.metrics.needs_improvement_count}
            </dd>
            <dd className="text-xs text-muted-foreground">
              Token:{" "}
              {data.metrics.total_input_tokens !== null
                ? `${data.metrics.total_input_tokens} in / ${data.metrics.total_output_tokens ?? 0} out`
                : "N/A"}
            </dd>
          </Card>
        </dl>

        <section aria-labelledby="ai-logs-heading" className="grid gap-3">
          <h2
            id="ai-logs-heading"
            className="font-display text-lg font-bold text-primary"
          >
            Log Metadata Permintaan AI Terbaru
          </h2>
          {data.recent_logs.length === 0 ? (
            <EmptyState title="Belum ada log permintaan AI">
              <p>
                Metadata permintaan Asisten Budaya AI akan tercatat di sini.
              </p>
            </EmptyState>
          ) : (
            <ul className="grid gap-2">
              {data.recent_logs.map((log) => (
                <li key={log.request_id}>
                  <Card className="flex flex-wrap items-center justify-between gap-2 bg-background p-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {log.status}
                      </Badge>
                      <span className="font-semibold text-foreground">
                        {log.provider} / {log.model_name}
                      </span>
                      {log.error_code && (
                        <span className="text-destructive">
                          Error: {log.error_code}
                        </span>
                      )}
                    </div>
                    <span className="stitch-mono text-muted-foreground">
                      {log.latency_ms ? `${log.latency_ms} ms` : "N/A"} ·{" "}
                      {log.created_at.slice(0, 16).replace("T", " ")}
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
