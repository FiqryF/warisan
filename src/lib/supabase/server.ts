import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { parseSupabasePublicEnv } from "@/config/public-env";
import type { Database } from "@/types/database.generated";

export async function createRequestSupabaseClient({
  writeCookies = false,
} = {}) {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  const jar = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: writeCookies
        ? (values) => {
            for (const { name, value, options } of values)
              jar.set(name, value, options);
          }
        : undefined,
    },
  });
}
