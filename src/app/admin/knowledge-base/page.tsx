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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengelolaan AI Knowledge Base (RAG)
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Kelola kandidat sumber pengetahuan, persetujuan publikasi, ingestion
            idempoten ke `pgvector` (768 dimensi), serta penonaktifan sumber
            agar dikecualikan dari retrieval Asisten Budaya AI.
          </p>
        </header>
        <AdminKnowledgeManager initialItems={items} />
      </div>
    </main>
  );
}
