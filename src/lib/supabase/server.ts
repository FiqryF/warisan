import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { parseSupabasePublicEnv } from "@/config/public-env";
import type { Database } from "@/types/database.generated";

export const googleAuthStorageKey = "sb-warisan-google";

export async function createRequestSupabaseClient({
  writeCookies = false,
  recovery = false,
  google = false,
} = {}) {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  const jar = await cookies();

  return createServerClient<Database>(url, key, {
    cookieOptions: {
      name: google
        ? googleAuthStorageKey
        : recovery
          ? "sb-warisan-recovery"
          : undefined,
      httpOnly: true,
      secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https:") ?? false,
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: writeCookies
        ? (values) => {
            for (const { name, value, options } of values) {
              // Keep the OAuth verifier, but never persist the OAuth exchange session.
              if (google && name !== googleAuthStorageKey + "-code-verifier")
                continue;
              jar.set(name, value, options);
            }
          }
        : undefined,
    },
  });
}
