import "server-only";
import { z } from "zod";

const optionalValue = z.string().trim().min(1).optional();

const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: optionalValue,
  SUPABASE_SERVICE_ROLE_KEY: optionalValue,
  AI_PROVIDER: z.enum(["gemini", "mistral"]).default("gemini"),
  GEMINI_API_KEY: optionalValue,
  GEMINI_MODEL: optionalValue,
  GEMINI_EMBEDDING_MODEL: optionalValue,
  MISTRAL_API_KEY: optionalValue,
  MISTRAL_MODEL: optionalValue,
  RESEND_API_KEY: optionalValue,
  EMAIL_FROM: optionalValue,
  SENTRY_DSN: z.httpUrl().optional(),
});

export function readSupabaseSecretKey() {
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (secret) {
    if (!/^sb_secret_[\w-]+$/.test(secret))
      throw new Error("SUPABASE_SECRET_KEY must be a server secret key.");
    return secret;
  }

  const legacy = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (legacy && isLegacyServiceRole(legacy)) return legacy;
  throw new Error(
    "Configure SUPABASE_SECRET_KEY for privileged server operations.",
  );
}

function isLegacyServiceRole(value: string) {
  if (!/^ey[\w-]+\.[\w-]+\.[\w-]+$/.test(value)) return false;
  try {
    const claims: unknown = JSON.parse(
      Buffer.from(value.split(".")[1], "base64url").toString("utf8"),
    );
    return (
      typeof claims === "object" &&
      claims !== null &&
      "role" in claims &&
      claims.role === "service_role"
    );
  } catch {
    return false;
  }
}

export function readServerEnv() {
  const input = Object.fromEntries(
    Object.keys(serverEnvSchema.shape).map((name) => [
      name,
      process.env[name]?.trim() || undefined,
    ]),
  );
  const result = serverEnvSchema.safeParse(input);

  if (!result.success) {
    const names = result.error.issues.map(({ path }) => path.join("."));
    throw new Error(
      `Invalid server environment variables: ${names.join(", ")}`,
    );
  }

  return result.data;
}
