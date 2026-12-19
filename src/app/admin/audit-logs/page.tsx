import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminAuditLogs } from "@/features/admin-dashboard/server/overview";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Audit Logs | Admin WARISAN",
};

export default async function AdminAuditLogsPage() {
  await requirePageAccount("admin");
  const data = await listAdminAuditLogs({ page: 1, pageSize: 40 });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Audit Logs Administrasi (Append-Only)
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Rekam jejak permanen tindakan administratif dan mitra. Log bersifat
            append-only (tidak dapat diubah atau dihapus) serta bebas dari kata
            sandi, token, maupun rahasia sistem.
          </p>
        </header>

        {data.items.length === 0 ? (
          <EmptyState title="Belum ada catatan audit">
            <p>
              Aktivitas administratif sensitif akan tampil otomatis di sini.
            </p>
          </EmptyState>
        ) : (
          <ul className="grid gap-2">
            {data.items.map((log) => (
              <li key={log.id}>
                <Card className="grid gap-1 bg-background p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {log.action}
                      </Badge>
                      <span className="font-semibold text-foreground">
                        {log.actor_name} ({log.actor_role})
                      </span>
                      <span className="stitch-mono text-muted-foreground">
                        {log.entity_type} · {(log.entity_id ?? "—").slice(0, 8)}
                      </span>
                    </div>
                    <span className="stitch-mono text-muted-foreground">
                      {log.created_at.slice(0, 19).replace("T", " ")} UTC
                    </span>
                  </div>
                  {log.reason && (
                    <p className="text-foreground">
                      <strong>Alasan:</strong> {log.reason}
                    </p>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
