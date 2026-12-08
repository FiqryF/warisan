import { createBrowserClient } from "@supabase/ssr";
import { parseSupabasePublicEnv } from "@/config/public-env";
import type { Database } from "@/types/database.generated";

export function createBrowserSupabaseClient() {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return createBrowserClient<Database>(url, key);
}
