import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("WARISAN"),
  NEXT_PUBLIC_APP_URL: z.httpUrl().default("http://localhost:3000"),
});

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
