import { randomUUID } from "node:crypto";
import {
  aiError,
  aiSuccess,
  requireAiAccount,
} from "@/features/cultural-ai/server/api";
import { readAiUsageForUser } from "@/features/cultural-ai/server/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireAiAccount(requestId);
  if ("error" in auth) return auth.error;

  try {
    const usage = await readAiUsageForUser(auth.account.profile.id);
    return aiSuccess(usage, 200, requestId);
  } catch {
    return aiError(
      "SERVICE_UNAVAILABLE",
      "Status penggunaan Asisten Budaya AI sementara tidak tersedia.",
      503,
      requestId,
    );
  }
}
