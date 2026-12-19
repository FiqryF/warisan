import type { Metadata } from "next";
import { Award } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { PartnerReviewBoard } from "@/features/regeneration/components/partner-review-board";
import { ErrorState } from "@/components/ui/feedback";

export const metadata: Metadata = {
  title: "Evaluasi & Validasi Kompetensi | Mitra WARISAN",
};

export default async function PartnerEvaluationsPage() {
  const { profile } = await requirePageAccount("partner");
  const client = await createRequestSupabaseClient();

  let data: Awaited<ReturnType<typeof listPartnerApplications>> | null = null;
  let unavailable = false;
  try {
    data = await listPartnerApplications(client, profile.id);
  } catch {
    unavailable = true;
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <header className="grid gap-2 rounded-2xl border border-border bg-surface-sage p-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-primary">
            <Award size={16} aria-hidden="true" />
            <span>
              Cultural Regeneration Loop · Integrasi Portofolio Phase 7.10
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Evaluasi &amp; Validasi Kompetensi Peserta
          </h1>
          <p className="max-w-3xl text-sm text-foreground">
            Tinjau bukti praktik milestone peserta Program Regenerasi dan
            berikan evaluasi mentor untuk menerbitkan validasi keterampilan yang
            tampil di Portofolio Kompetensi peserta. Kehadiran Workshop tidak
            otomatis menghasilkan validasi kompetensi regenerasi.
          </p>
        </header>

        {unavailable || !data ? (
          <ErrorState title="Data evaluasi mitra sementara tidak tersedia">
            <p>Muat ulang halaman untuk mencoba lagi.</p>
          </ErrorState>
        ) : (
          <PartnerReviewBoard
            programs={data.programs}
            applications={data.applications}
          />
        )}
      </div>
    </main>
  );
}
