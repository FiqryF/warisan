import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { readApplicationDetailForActor } from "@/features/regeneration/server/catalogue";
import { ParticipantWorkspace } from "@/features/regeneration/components/participant-workspace";

export const metadata: Metadata = {
  title: "Ruang Belajar Peserta | WARISAN",
};

export default async function ParticipantWorkspacePage({
  params,
}: Readonly<{
  params: Promise<{ applicationId: string }>;
}>) {
  const { profile } = await requirePageAccount("user");
  const { applicationId } = await params;
  const client = await createRequestSupabaseClient();
  const detail = await readApplicationDetailForActor(
    client,
    profile,
    applicationId,
  );
  if (!detail || detail.user_id !== profile.id) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-5">
        <div>
          <Link
            href="/regenerasi"
            className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Kembali ke Program Regenerasi
          </Link>
        </div>

        <ParticipantWorkspace
          applicationId={detail.id}
          applicationStatus={detail.status}
          programTitle={detail.program.title}
          programSlug={detail.program.slug}
          mentorName={detail.program.mentor.display_name}
          progress={detail.progress}
          milestones={detail.milestones}
          evaluations={detail.evaluations}
        />
      </div>
    </main>
  );
}
