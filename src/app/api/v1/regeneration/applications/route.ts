import { randomUUID } from "node:crypto";
import { listApplicationsForUser } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
  requireRegenerationAccount,
} from "@/features/regeneration/server/api";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireRegenerationAccount(requestId);
  if ("error" in auth) return auth.error;

  try {
    const items = await listApplicationsForUser(
      auth.client,
      auth.account.profile.id,
    );
    return regenerationSuccess(
      { items, total: items.length },
      200,
      true,
      requestId,
    );
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Daftar pendaftaran program sementara tidak dapat dimuat.",
      503,
      true,
      requestId,
    );
  }
}
