import "server-only";
import { parsePublicEnv } from "@/config/public-env";

export function appOrigin() {
  return new URL(parsePublicEnv(process.env).NEXT_PUBLIC_APP_URL).origin;
}

export function authCallbackUrl() {
  return new URL("/auth/callback", appOrigin()).href;
}
