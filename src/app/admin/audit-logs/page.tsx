import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminAuditLogs } from "@/features/admin-dashboard/server/overview";
import { AdminAuditLogsList } from "@/features/admin-dashboard/components/admin-audit-logs-list";

export const metadata: Metadata = {
  title: "Audit Logs | Admin WARISAN",
};

export default async function AdminAuditLogsPage() {
  await requirePageAccount("admin");
  const data = await listAdminAuditLogs({ page: 1, pageSize: 100 });

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Administrasi</p>
          <h1>Audit Logs Administrasi (Append-Only)</h1>
          <p>
            Rekam jejak permanen tindakan administratif dan mitra. Log bersifat
            append-only (tidak dapat diubah atau dihapus) serta bebas dari kata
            sandi, token, maupun rahasia sistem.
          </p>
        </div>
        <span className="admin-badge admin-badge-neutral">Append-Only</span>
      </header>
      <AdminAuditLogsList initialItems={data.items} />
    </main>
  );
}
