import "server-only";
import { z } from "zod";

const optionalValue = z.string().trim().min(1).optional();

const serverEnvSchema = z.object({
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
