import "server-only";
import { isIP } from "node:net";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { authFingerprint } from "./flow";

function resolveTrustedClientIp(headers: Headers): string {
  if (process.env.VERCEL === "1") {
    const vercelIp = headers.get("x-vercel-forwarded-for")?.trim();
    if (vercelIp && isIP(vercelIp)) return vercelIp;
  }
  if (process.env.TRUST_CLOUDFLARE_IP === "true") {
    const cfIp = headers.get("cf-connecting-ip")?.trim();
    if (cfIp && isIP(cfIp)) return cfIp;
  }
  return "shared-unattributed";
}

export async function reserveAttempt(
  operation: "login" | "register" | "recover" | "resend",
  email: string,
  headers: Headers,
) {
  const ip = resolveTrustedClientIp(headers);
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
