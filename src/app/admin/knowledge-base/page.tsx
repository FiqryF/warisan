import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminKnowledgeSources } from "@/features/admin-dashboard/server/operations";
import { AdminKnowledgeManager } from "@/features/admin-dashboard/components/admin-knowledge-manager";

export const metadata: Metadata = {
  title: "AI Knowledge Base Management | Admin WARISAN",
};

export default async function AdminKnowledgeBasePage() {
  await requirePageAccount("admin");
  const items = await listAdminKnowledgeSources();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">AI &amp; Pengetahuan</p>
          <h1>Pengelolaan AI Knowledge Base (RAG)</h1>
          <p>
            Kelola kandidat sumber pengetahuan, persetujuan publikasi, ingestion
            idempoten ke <code className="admin-code-chip">pgvector</code> (768
            dimensi), serta penonaktifan sumber agar dikecualikan dari retrieval
            Asisten Budaya AI.
          </p>
        </div>
      </header>
      <AdminKnowledgeManager initialItems={items} />
    </main>
  );
}
