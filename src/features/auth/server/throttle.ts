import "server-only";
import { isIP } from "node:net";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { authFingerprint } from "./flow";

export async function reserveAttempt(
  operation: "login" | "register" | "recover" | "resend",
  email: string,
  headers: Headers,
) {
  const forwarded =
    process.env.VERCEL === "1"
      ? headers.get("x-vercel-forwarded-for")?.trim()
      : undefined;
  const ip = forwarded && isIP(forwarded) ? forwarded : "shared-unattributed";
  const reserved = await createPrivilegedSupabaseClient().rpc(
    "reserve_auth_attempt",
    {
      operation,
      identity_key: authFingerprint("identity", email),
      ip_key: authFingerprint("ip", ip),
    },
  );
  if (reserved.error) throw new Error("Authentication throttle unavailable.");
  return reserved.data === true;
}
