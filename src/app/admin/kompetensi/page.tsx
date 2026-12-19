import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { listAdminCompetencyOversight } from "@/features/admin-dashboard/server/operations";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengawasan Evaluasi &amp; Kompetensi Budaya
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Pemantauan integritas validasi keterampilan Program Regenerasi.
            Wewenang penerbitan validasi tetap milik mentor yang ditugaskan;
            Admin hanya mengawasi dan menangani pencabutan administratif
            ber-audit.
          </p>
        </header>

        {items.length === 0 ? (
          <EmptyState title="Belum ada validasi kompetensi tercatat">
            <p>
              Validasi keterampilan yang diterbitkan mentor Program Regenerasi
              akan tampil di sini untuk pengawasan kualitas.
            </p>
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {items.map((item) => (
              <li key={item.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 bg-background p-4">
                  <div className="grid gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {item.status}
                      </Badge>
                      <span className="stitch-mono text-xs text-muted-foreground">
                        Level: {item.level}
                        {item.evaluation_score !== null
                          ? ` · Skor: ${item.evaluation_score}`
                          : ""}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-bold text-primary">
                      {item.skill_name} — {item.learner_name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Program: {item.program_title} · Mentor: {item.mentor_name}{" "}
                      · Divalidasi: {item.validated_at.slice(0, 10)}
                    </p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
