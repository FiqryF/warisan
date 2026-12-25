import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { parseSupabasePublicEnv } from "@/config/public-env";
import type { Database } from "@/types/database.generated";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  try {
    const { url, key } = parseSupabasePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    const supabase = createServerClient<Database>(url, key, {
      cookieOptions: {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https:") ?? false,
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (values, headers) => {
          for (const { name, value } of values)
            request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of values)
            response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers ?? {}))
            response.headers.set(name, value);
        },
      },
    });
    const claims = await supabase.auth.getClaims();
    const path = request.nextUrl.pathname;
    const api = path.startsWith("/api/");
    const exempt =
      /^\/api\/v1\/(auth|culture-categories|cultures|maps|payments\/midtrans\/webhook)(\/|$)/.test(
        path,
      );
    if (claims.data && !exempt) {
      const { data, error } = await supabase.rpc("session_status", {
        action: "check",
      });
      if (error && api) {
        return NextResponse.json(
          {
            error: {
              code: "SESSION_VERIFICATION_UNAVAILABLE",
              message: "Verifikasi sesi sementara tidak tersedia.",
            },
          },
          {
            status: 503,
            headers: { "Cache-Control": "private, no-store" },
          },
        );
      }
      if (!error && data === null) {
        await supabase.auth.signOut({ scope: "local" });
        const expired = api
          ? NextResponse.json(
              {
                error: {
                  code: "SESSION_EXPIRED",
                  message: "Sesi Anda telah berakhir",
                },
              },
              { status: 401 },
            )
          : NextResponse.redirect(
              new URL("/masuk?status=expired", request.url),
              303,
            );
        for (const cookie of response.cookies.getAll())
          expired.cookies.set(cookie);
        for (const { name } of request.cookies.getAll()) {
          if (/^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/.test(name))
            expired.cookies.delete(name);
        }
        expired.headers.set("Cache-Control", "private, no-store");
        return expired;
      }
    }
  } catch {
    // Protected pages and services independently deny unverified requests.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/api/v1/:path*",
    "/notifikasi/:path*",
    "/transaksi/:path*",
    "/pelaku-budaya/:path*",
    "/pencarian/:path*",
    "/beranda/:path*",
    "/profil/:path*",
    "/arsip-budaya/:path*",
    "/regenerasi/:path*",
    "/workshop/:path*",
    "/belajar-bahasa/:path*",
    "/asisten-budaya/:path*",
    "/aktivitas/:path*",
    "/tersimpan/:path*",
    "/mitra/:path*",
    "/admin/:path*",
    "/masuk",
    "/daftar",
    "/lengkapi-pendaftaran",
    "/akses-ditolak",
  ],
};
