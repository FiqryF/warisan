import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("WARISAN"),
  NEXT_PUBLIC_APP_URL: z
    .url({ protocol: /^https?$/ })
    .default("http://localhost:3000"),
});

const supabaseUrlSchema = z.url({ protocol: /^https$/ });

export function readSupabaseUrl(value: string | undefined) {
  const result = supabaseUrlSchema.safeParse(value?.trim());
  const url = result.success ? new URL(result.data) : undefined;
  if (
    !url ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be an HTTPS project origin.",
    );
  return url.origin;
}

export function parseSupabasePublicEnv(env: {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
}) {
  const url = readSupabaseUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  const key = z
    .string()
    .regex(/^sb_publishable_[\w-]+$/)
    .safeParse(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim());
  if (!key.success)
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a publishable key.",
    );
  return { url, key: key.data };
}

export function parsePublicEnv(env: Record<string, string | undefined>) {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL,
  });

  if (!result.success) {
    const names = result.error.issues.map(({ path }) => path.join("."));
    throw new Error(
      `Invalid public environment variables: ${names.join(", ")}`,
    );
  }

  return result.data;
}
