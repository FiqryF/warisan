import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { appOrigin } from "./origin";

export const LINK_COOKIE = "warisan-auth-link";
const GRANT_COOKIE = "warisan-recovery-grant";
const grant = z.object({ uid: z.uuid(), sid: z.uuid(), exp: z.number() });

export function authFingerprint(namespace: string, value: string) {
  const key = process.env.AUTH_FLOW_SECRET;
  if (!key || !/^[0-9a-f]{64}$/i.test(key))
    throw new Error("Auth flow key is unavailable.");
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(namespace + ":" + value)
    .digest("hex");
}

export function flowCookie(seconds: number) {
  return {
    httpOnly: true,
    secure: appOrigin().startsWith("https:"),
    sameSite: "lax" as const,
    path: "/",
    maxAge: seconds,
  };
}

export async function setRecoveryGrant(uid: string, sid: string) {
  const payload = Buffer.from(
    JSON.stringify(grant.parse({ uid, sid, exp: Date.now() + 600_000 })),
  ).toString("base64url");
  (await cookies()).set(
    GRANT_COOKIE,
    payload + "." + authFingerprint("recovery", payload),
    flowCookie(600),
  );
}

export async function clearRecoveryGrant() {
  (await cookies()).set(GRANT_COOKIE, "", flowCookie(0));
}

export async function confirmedRecovery(uid: string, sid: unknown) {
  const raw = (await cookies()).get(GRANT_COOKIE)?.value;
  if (!raw || raw.length > 900) return false;
  const [payload, mac, extra] = raw.split(".");
  if (!payload || !mac || extra !== undefined || !/^[a-f0-9]{64}$/.test(mac))
    return false;
  const expected = authFingerprint("recovery", payload);
  if (!timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(expected, "hex")))
    return false;
  try {
    const data = grant.safeParse(
      JSON.parse(Buffer.from(payload, "base64url").toString("utf8")),
    );
    return (
      data.success &&
      data.data.uid === uid &&
      data.data.sid === sid &&
      data.data.exp > Date.now()
    );
  } catch {
    return false;
  }
}
