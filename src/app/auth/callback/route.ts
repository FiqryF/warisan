import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin, linkInput } from "@/features/auth/policy";
import {
  flowCookie,
  LINK_COOKIE,
  setRecoveryGrant,
} from "@/features/auth/server/flow";
import { appOrigin } from "@/features/auth/server/origin";
import { completeGoogleFlow } from "@/features/auth/server/google";

function navigate(path: string) {
  return NextResponse.redirect(new URL(path, appOrigin()), {
    status: 303,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (params.has("code") || params.has("error"))
    return navigate(await completeGoogleFlow(params));
  const entries = [...params];
  const data = linkInput.safeParse(Object.fromEntries(entries));
  if (entries.length !== 2 || !data.success)
    return navigate("/verifikasi-email?status=invalid");
  const response = navigate("/verifikasi-email?status=link");
  response.cookies.set(LINK_COOKIE, JSON.stringify(data.data), flowCookie(600));
  return response;
}

export async function POST(request: NextRequest) {
  if (!allowedOrigin(request.headers.get("origin"), appOrigin()))
    return new NextResponse("Permintaan tidak diizinkan.", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  const jar = await cookies();
  const pending = jar.get(LINK_COOKIE)?.value;
  jar.set(LINK_COOKIE, "", flowCookie(0));
  if (!pending) return navigate("/verifikasi-email?status=invalid");
  try {
    const parsed = linkInput.safeParse(JSON.parse(pending));
    if (!parsed.success) return navigate("/verifikasi-email?status=invalid");
    // Confirmation also uses the isolated cookie jar, so it cannot replace an ordinary login.
    const client = await createRequestSupabaseClient({
      writeCookies: true,
      recovery: true,
    });
    const { data, error } = await client.auth.verifyOtp(parsed.data);
    if (error || !data.user?.email_confirmed_at)
      return navigate(
        error?.status === 429 || (error?.status ?? 0) >= 500
          ? "/verifikasi-email?status=unavailable"
          : "/verifikasi-email?status=invalid",
      );
    if (parsed.data.type === "email") {
      await client.auth.signOut({ scope: "local" });
      return navigate("/verifikasi-email?status=confirmed");
    }
    const claims = await client.auth.getClaims();
    const id = claims.data?.claims.session_id;
    if (
      claims.error ||
      typeof id !== "string" ||
      claims.data?.claims.sub !== data.user.id
    ) {
      await client.auth.signOut({ scope: "local" });
      return navigate("/verifikasi-email?status=invalid");
    }
    await setRecoveryGrant(data.user.id, id);
    return navigate("/reset-password");
  } catch {
    return navigate("/verifikasi-email?status=unavailable");
  }
}
