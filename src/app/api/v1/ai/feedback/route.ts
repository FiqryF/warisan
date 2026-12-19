import { randomUUID } from "node:crypto";
import { aiFeedbackRequestSchema } from "@/features/cultural-ai/schemas";
import {
  aiError,
  aiSuccess,
  enforceAiMutationOrigin,
  readAiJsonBody,
  requireAiAccount,
} from "@/features/cultural-ai/server/api";
import { submitAiFeedbackForUser } from "@/features/cultural-ai/server/service";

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

  const validated = aiFeedbackRequestSchema.safeParse(parsedBody.body);
  if (!validated.success) {
    return aiError(
      "VALIDATION_ERROR",
      validated.error.issues[0]?.message ?? "Data umpan balik AI tidak valid.",
      422,
      requestId,
    );
  }

  const result = await submitAiFeedbackForUser(
    auth.client,
    auth.account.profile.id,
    validated.data,
  );

  if (!result.ok) {
    return aiError(result.code, result.message, result.status, requestId);
  }

  return aiSuccess(result.data, 200, requestId);
}
