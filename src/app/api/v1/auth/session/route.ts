import { NextResponse } from "next/server";
import { appOrigin } from "@/features/auth/server/origin";
import { inspectSession } from "@/features/auth/server/session";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

async function respond(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (status: number, code: string) =>
    NextResponse.json({ error: { code } }, { status, headers });
  const touch = request.method === "POST";
  if (touch && request.headers.get("origin") !== appOrigin())
    return fail(403, "FORBIDDEN");
  try {
    const client = await createRequestSupabaseClient({ writeCookies: true });
    const { data, error } = await client.auth.getClaims();
    if (error && (!error.status || error.status >= 500 || error.status === 429))
      return fail(503, "SERVICE_UNAVAILABLE");
    if (!data) return fail(401, "UNAUTHENTICATED");
    const session = await inspectSession(client, touch ? "touch" : "check");
    if (!session) {
      await client.auth.signOut({ scope: "local" });
      return fail(401, "SESSION_EXPIRED");
    }
    return NextResponse.json({ data: session }, { headers });
  } catch {
    return fail(503, "SERVICE_UNAVAILABLE");
  }
}
export { respond as GET, respond as POST };
