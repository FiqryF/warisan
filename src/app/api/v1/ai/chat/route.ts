import { randomUUID } from "node:crypto";
import { aiChatRequestSchema } from "@/features/cultural-ai/schemas";
import {
  aiError,
  aiHeaders,
  enforceAiMutationOrigin,
  readAiJsonBody,
  requireAiAccount,
} from "@/features/cultural-ai/server/api";
import { startCulturalChatStream } from "@/features/cultural-ai/server/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = randomUUID();

  const originError = enforceAiMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requireAiAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsedBody = await readAiJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const validated = aiChatRequestSchema.safeParse(parsedBody.body);
  if (!validated.success) {
    return aiError(
      "VALIDATION_ERROR",
      validated.error.issues[0]?.message ??
        "Permintaan chat Asisten Budaya AI tidak valid.",
      422,
      requestId,
    );
  }

  const started = await startCulturalChatStream({
    userId: auth.account.profile.id,
    input: validated.data,
    requestId,
    abortSignal: request.signal,
  });

  if (!started.ok) {
    return aiError(
      started.code,
      started.message,
      started.status,
      requestId,
      started.quota ? { quota: started.quota } : undefined,
    );
  }

  return new Response(started.stream, {
    status: 200,
    headers: {
      ...aiHeaders(requestId),
      "Content-Type": "text/event-stream; charset=utf-8",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
