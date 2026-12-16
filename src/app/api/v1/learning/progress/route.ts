import { randomUUID } from "node:crypto";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import {
  learningError,
  learningSuccess,
  requireLearningAccount,
} from "@/features/learning/server/api";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireLearningAccount(requestId);
  if ("error" in auth) return auth.error;

  try {
    const data = await readUserLearningOverview(
      auth.client,
      auth.account.profile.id,
    );
    return learningSuccess(data, 200, true, requestId);
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Progres pembelajaran sementara tidak tersedia.",
      503,
      true,
      requestId,
    );
  }
}
