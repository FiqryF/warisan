import "server-only";
import { createClient } from "@supabase/supabase-js";
import { readSupabaseUrl } from "@/config/public-env";
import { readSupabaseSecretKey } from "@/config/server-env";
import type { Database } from "@/types/database.generated";

export function createPrivilegedSupabaseClient() {
  return createClient<Database>(
    readSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    readSupabaseSecretKey(),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
