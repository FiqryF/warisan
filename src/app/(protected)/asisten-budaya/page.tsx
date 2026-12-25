import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { requirePageAccount } from "@/features/auth/server/account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAiUsageForUser } from "@/features/cultural-ai/server/service";
import { AssistantWorkspace } from "@/features/cultural-ai/components/assistant-workspace";
import { uuidSchema } from "@/features/cultural-ai/schemas";

export const metadata: Metadata = {
  title: "Asisten Budaya AI | WARISAN",
  description:
    "Asisten edukatif berbasis Retrieval-Augmented Generation (RAG) untuk menjelajahi budaya Indonesia, bahasa daerah, program regenerasi, dan workshop WARISAN.",
};

export const dynamic = "force-dynamic";

interface PageProps {
  readonly searchParams: Promise<{
    culture_id?: string;
    lesson_id?: string;
  }>;
}

export default async function AsistenBudayaPage({ searchParams }: PageProps) {
  const { profile } = await requirePageAccount("user");
  const params = await searchParams;
  const usage = await readAiUsageForUser(profile.id);

  let initialContext:
    | {
        culture_id?: string;
        culture_name?: string;
        lesson_id?: string;
        lesson_title?: string;
      }
    | undefined;

  const parsedCulture = params.culture_id
    ? uuidSchema.safeParse(params.culture_id)
    : null;
  const parsedLesson = params.lesson_id
    ? uuidSchema.safeParse(params.lesson_id)
    : null;

  if (parsedCulture?.success || parsedLesson?.success) {
    const client = await createRequestSupabaseClient();
    if (parsedCulture?.success) {
      const { data } = await client
        .from("cultures")
        .select("id, name")
        .eq("id", parsedCulture.data)
        .eq("status", "published")
        .maybeSingle();
      if (data) {
        initialContext = { culture_id: data.id, culture_name: data.name };
      }
    } else if (parsedLesson?.success) {
      const { data } = await client
        .from("lessons")
        .select("id, title")
        .eq("id", parsedLesson.data)
        .eq("status", "published")
        .maybeSingle();
      if (data) {
        initialContext = { lesson_id: data.id, lesson_title: data.title };
      }
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Asisten Budaya AI</h1>
        <p className="stitch-intro">
          Tanyakan sejarah, filosofi, bahasa daerah, persebaran budaya, Program
          Regenerasi, maupun Katalog Workshop dengan jawaban terkurasi berbasis
          referensi WARISAN.
        </p>
      </header>

      <AssistantWorkspace
        initialUsage={usage}
        initialContext={initialContext}
      />
    </main>
  );
}
