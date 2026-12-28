import { z } from "zod";
import { readAccount } from "@/features/auth/server/account";
import {
  readLessonForUser,
  readPublicLandingLanguages,
} from "@/features/learning/server/catalogue";
import { readPronunciation } from "@/features/learning/server/pronunciation";
import { uuidSchema } from "@/features/learning/schemas";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

const querySchema = z.object({
  index: z
    .string()
    .regex(/^(0|[1-9][0-9]?)$/)
    .transform(Number),
  preview: z.literal("1").nullable(),
});

const headers = { "Cache-Control": "private, no-store" };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const search = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({
    index: search.get("index"),
    preview: search.get("preview"),
  });
  if (!uuidSchema.safeParse(id).success || !parsed.success)
    return new Response(null, { status: 400, headers });

  try {
    let term: string | undefined;
    let language: string | undefined;
    if (parsed.data.preview === "1") {
      if (parsed.data.index !== 0)
        return new Response(null, { status: 404, headers });
      const { items, unavailable } = await readPublicLandingLanguages();
      if (unavailable) return new Response(null, { status: 503, headers });
      const preview = items.find((item) => item.lessonId === id);
      term = preview?.exercises[0]?.word;
      language = preview?.lang;
    } else {
      const client = await createRequestSupabaseClient();
      const account = await readAccount(client);
      if (account.state !== "allowed" || account.profile.role !== "user")
        return new Response(null, { status: 403, headers });
      const result = await readLessonForUser(client, account.profile.id, id);
      if (result.kind !== "ok")
        return new Response(null, {
          status: result.kind === "locked" ? 403 : 404,
          headers,
        });
      term = result.lesson.content.vocabulary[parsed.data.index]?.term;
      language = result.lesson.content.language.code;
    }

    if (!term || !language) return new Response(null, { status: 404, headers });
    const audio = await readPronunciation(language, term);
    if (!audio) return new Response(null, { status: 404, headers });
    return new Response(audio, {
      headers: { ...headers, "Content-Type": "audio/mpeg" },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
