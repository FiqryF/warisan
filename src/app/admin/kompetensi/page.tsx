import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminCompetencyOversight } from "@/features/admin-dashboard/server/operations";
import { AdminCompetenciesManager } from "@/features/admin-dashboard/components/admin-competencies-manager";

export const metadata: Metadata = {
  title: "Pengawasan Evaluasi & Kompetensi | Admin WARISAN",
};

export default async function AdminCompetenciesPage() {
  await requirePageAccount("admin");
  const items = await listAdminCompetencyOversight();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Operasional</p>
          <h1>Pengawasan Evaluasi &amp; Kompetensi Budaya</h1>
          <p>
            Pantau integritas validasi keterampilan Program Regenerasi.
            Penerbitan tetap menjadi wewenang mentor yang ditugaskan; Admin
            menangani pencabutan administratif ber-audit dengan reautentikasi.
          </p>
        </div>
      </header>
      <AdminCompetenciesManager initialItems={items} />
    </main>
  );
}
