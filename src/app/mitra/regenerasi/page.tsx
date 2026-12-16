import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { ErrorState } from "@/components/ui/feedback";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import { PartnerReviewBoard } from "@/features/regeneration/components/partner-review-board";

export const metadata: Metadata = {
  title: "Kelola Program Regenerasi | Mitra WARISAN",
};

export default async function PartnerRegenerationPage() {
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
      className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/mitra"
          className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke Halaman Mitra
        </Link>
        <span className="stitch-mono text-xs text-muted-foreground">
          Mitra Terverifikasi · {profile.full_name}
        </span>
      </div>

      <header className="grid gap-2">
        <h1 className="font-display text-3xl font-extrabold text-primary">
          Tinjauan Program Regenerasi
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Antarmuka fungsional minimal untuk menyeleksi pendaftaran, menilai
          bukti praktik milestone, dan mencatat evaluasi kompetensi pada program
          yang Anda miliki atau ampu. Dasbor Mitra lengkap dijadwalkan pada
          Phase 7.13.
        </p>
      </header>

      {unavailable || !data ? (
        <ErrorState title="Data regenerasi mitra sementara tidak tersedia">
          <p>Muat ulang halaman untuk mencoba mengambil data kembali.</p>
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
