import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { readPublishedRegenerationProgram } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
} from "@/features/regeneration/server/api";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!id || id.length > 160) {
    return regenerationError(
      "NOT_FOUND",
      "Program regenerasi tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }

  try {
    let userClient;
    let userId: string | undefined;
    try {
      const client = await createRequestSupabaseClient();
      const account = await readAccount(client);
      if (account.state === "allowed") {
        userClient = client;
        userId = account.profile.id;
      }
    } catch {
      // Guest viewer proceeds with public program projection.
    }

    const program = await readPublishedRegenerationProgram(
      id,
      userClient,
      userId,
    );
    if (!program) {
      return regenerationError(
        "NOT_FOUND",
        "Program regenerasi tidak ditemukan.",
        404,
        Boolean(userId),
        requestId,
      );
    }
    return regenerationSuccess(program, 200, Boolean(userId), requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Detail program regenerasi sementara tidak dapat dimuat.",
      503,
      false,
      requestId,
    );
  }
}
