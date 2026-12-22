import "server-only";
import { z } from "zod";
import type { RequestAuth } from "./account";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

const snapshot = z.object({
  remaining_ms: z.number().int().min(0).max(7200000),
  generation: z.string().min(1),
});
export async function inspectSession(
  client: RequestAuth,
  action: "check" | "touch" | "logout" = "check",
) {
  const { data, error, status } = await client.rpc("session_status", {
    action,
  });
  if (error) {
    if (status === 401) return null;
    throw new Error("Session verification unavailable");
  }
  return data === null ? null : snapshot.parse(data);
}

export async function privateUrlLifetime(limit: number) {
  const session = await inspectSession(await createRequestSupabaseClient());
  return Math.max(
    0,
    Math.min(limit, Math.floor((session?.remaining_ms ?? 0) / 1000) - 5),
  );
}
