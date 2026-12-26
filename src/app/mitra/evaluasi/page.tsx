import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { PartnerReviewBoard } from "@/features/regeneration/components/partner-review-board";
import { ErrorState } from "@/components/ui/feedback";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";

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
      <PartnerPageHeader
        eyebrow="Validasi Keterampilan Budaya"
        title="Evaluasi & Validasi Kompetensi Peserta"
        description="Tinjau bukti praktik milestone peserta Program Regenerasi dan berikan evaluasi mentor untuk menerbitkan validasi keterampilan di portofolio peserta. Kehadiran Workshop tidak otomatis menghasilkan validasi kompetensi."
      />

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
    </main>
  );
}
