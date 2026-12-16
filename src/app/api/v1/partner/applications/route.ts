import { randomUUID } from "node:crypto";
import { listPartnerApplications } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
  requireRegenerationAccount,
} from "@/features/regeneration/server/api";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireRegenerationAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  try {
    const data = await listPartnerApplications(
      auth.client,
      auth.account.profile.id,
    );
    return regenerationSuccess(data, 200, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Data pendaftaran program mitra sementara tidak dapat dimuat.",
      503,
      true,
      requestId,
    );
  }
}
