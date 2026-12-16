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
    await supabase.auth.getClaims();
  } catch {
    // Protected pages and services independently deny unverified requests.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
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
    "/api/v1/profiles/:path*",
    "/api/v1/learning/:path*",
    "/api/v1/quizzes/:path*",
    "/api/v1/lessons/:path*",
    "/api/v1/courses/:path*",
    "/api/v1/regeneration/:path*",
    "/api/v1/mentors/:path*",
    "/api/v1/partner/:path*",
    "/api/v1/workshops/:path*",
    "/api/v1/bookings/:path*",
    "/api/v1/tickets/:path*",
    "/api/v1/portfolio/:path*",
  ],
};
