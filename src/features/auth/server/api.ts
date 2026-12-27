import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AuthError } from "@supabase/supabase-js";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import {
  allowedOrigin,
  emailInput,
  loginInput,
  POLICY_VERSION,
  profileInput,
  resetInput,
  signupInput,
} from "../policy";
import { readAccount } from "./account";
import { inspectSession } from "./session";
import { clearRecoveryGrant, confirmedRecovery } from "./flow";
import { appOrigin, authCallbackUrl } from "./origin";
import { reserveAttempt } from "./throttle";

type Operation =
  "register" | "login" | "logout" | "forgot" | "reset" | "profile" | "update";
function credentials(
  operation: "register" | "login" | "forgot",
  value: unknown,
) {
  if (operation === "register")
    return { operation, result: signupInput.safeParse(value) };
  if (operation === "login")
    return { operation, result: loginInput.safeParse(value) };
  return { operation, result: emailInput.safeParse(value) };
}
const messages = {
  VALIDATION_ERROR: "Periksa kembali isian Anda.",
  UNAUTHENTICATED:
    "Email atau kata sandi tidak valid, atau email belum diverifikasi.",
  FORBIDDEN: "Anda tidak memiliki izin untuk melanjutkan.",
  RATE_LIMIT_EXCEEDED: "Terlalu banyak percobaan. Silakan coba lagi nanti.",
  SERVICE_UNAVAILABLE: "Layanan autentikasi sementara tidak tersedia.",
  UNSUPPORTED_MEDIA_TYPE: "Format permintaan harus JSON.",
  PAYLOAD_TOO_LARGE: "Ukuran permintaan melebihi batas.",
  RECOVERY_REQUIRED: "Buka tautan pemulihan yang masih berlaku.",
} as const;

function providerFailure(error: AuthError) {
  if (error.status === 429 || error.code?.includes("rate_limit")) return 429;
  if ((error.status ?? 0) >= 500 || !error.status) return 503;
  return 422;
}

async function readBody(
  request: Request,
): Promise<{ value?: unknown; status?: 400 | 413 | 415 }> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return { status: 415 };
  const stream = request.body?.getReader();
  if (!stream) return { status: 400 };
  const decoder = new TextDecoder();
  let bytes = 0,
    raw = "";
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) {
      await stream.cancel();
      return { status: 413 };
    }
    raw += decoder.decode(value, { stream: true });
  }
  try {
    return { value: JSON.parse(raw + decoder.decode()) };
  } catch {
    return { status: 400 };
  }
}

export async function authApi(request: Request, operation: Operation) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
  const ok = (data: unknown, status = 200) =>
    NextResponse.json(
      { success: true, data, request_id: requestId },
      { headers, status },
    );
  const fail = (status: number, code: keyof typeof messages) =>
    NextResponse.json(
      {
        success: false,
        error: { code, message: messages[code] },
        request_id: requestId,
      },
      {
        status,
        headers:
          status === 429
            ? {
                ...headers,
                "Retry-After": operation === "login" ? "60" : "300",
              }
            : headers,
      },
    );
  try {
    if (
      operation !== "profile" &&
      !allowedOrigin(request.headers.get("origin"), appOrigin())
    )
      return fail(403, "FORBIDDEN");
    const body =
      operation === "profile" || operation === "logout"
        ? {}
        : await readBody(request);
    if (body.status)
      return fail(
        body.status,
        body.status === 413
          ? "PAYLOAD_TOO_LARGE"
          : body.status === 415
            ? "UNSUPPORTED_MEDIA_TYPE"
            : "VALIDATION_ERROR",
      );

    if (
      operation === "register" ||
      operation === "login" ||
      operation === "forgot"
    ) {
      const parsed = credentials(operation, body.value);
      if (!parsed.result.success) return fail(422, "VALIDATION_ERROR");
      if (
        !(await reserveAttempt(
          operation === "forgot" ? "recover" : operation,
          parsed.result.data.email,
          request.headers,
        ))
      )
        return fail(429, "RATE_LIMIT_EXCEEDED");

      const client = await createRequestSupabaseClient({
        writeCookies: true,
      });
      if (parsed.operation === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(
          parsed.result.data.email,
          {
            redirectTo: authCallbackUrl(),
            captchaToken: parsed.result.data.captcha_token,
          },
        );
        if (error && error.code !== "user_not_found") {
          const status = providerFailure(error);
          return fail(
            status,
            status === 429
              ? "RATE_LIMIT_EXCEEDED"
              : status === 503
                ? "SERVICE_UNAVAILABLE"
                : "VALIDATION_ERROR",
          );
        }
        return ok({
          message:
            "Jika email memenuhi syarat, petunjuk pemulihan akan dikirim.",
        });
      }
      if (parsed.operation === "register") {
        const { data, error } = await client.auth.signUp({
          email: parsed.result.data.email,
          password: parsed.result.data.password,
          options: {
            captchaToken: parsed.result.data.captcha_token,
            emailRedirectTo: authCallbackUrl(),
            data: {
              full_name: parsed.result.data.full_name,
              signup_policy: POLICY_VERSION,
              signup_consent: true,
              age_18_confirmed: true,
            },
          },
        });
        if (
          error &&
          !["user_already_exists", "email_exists"].includes(error.code ?? "")
        ) {
          const status = providerFailure(error);
          return fail(
            status,
            status === 429
              ? "RATE_LIMIT_EXCEEDED"
              : status === 503
                ? "SERVICE_UNAVAILABLE"
                : "VALIDATION_ERROR",
          );
        }
        if (data.session) {
          await client.auth.signOut({ scope: "global" });
          return fail(503, "SERVICE_UNAVAILABLE");
        }
        return ok(
          {
            verification_required: true,
            redirect_to: "/verifikasi-email?status=pending",
          },
          201,
        );
      }
      if (parsed.operation === "login") {
        const { error } = await client.auth.signInWithPassword({
          email: parsed.result.data.email,
          password: parsed.result.data.password,
          options: { captchaToken: parsed.result.data.captcha_token },
        });
        if (error) {
          const status = providerFailure(error);
          return status === 429
            ? fail(429, "RATE_LIMIT_EXCEEDED")
            : status === 503
              ? fail(503, "SERVICE_UNAVAILABLE")
              : fail(401, "UNAUTHENTICATED");
        }
        const account = await readAccount(client);
        if (account.state !== "allowed") {
          await client.auth.signOut({ scope: "local" });
          return account.state === "unavailable"
            ? fail(503, "SERVICE_UNAVAILABLE")
            : fail(403, "FORBIDDEN");
        }
        return ok({
          redirect_to: account.destination,
          role: account.profile.role,
        });
      }
      return fail(422, "VALIDATION_ERROR");
    }

    if (operation === "reset") {
      const parsed = resetInput.safeParse(body.value);
      if (!parsed.success) return fail(422, "VALIDATION_ERROR");
      const recovery = await createRequestSupabaseClient({
        recovery: true,
        writeCookies: true,
      });
      const user = await recovery.auth.getUser();
      const claims = await recovery.auth.getClaims();
      if (
        user.error ||
        claims.error ||
        !user.data.user ||
        !(await confirmedRecovery(
          user.data.user.id,
          claims.data?.claims.session_id,
        ))
      )
        return fail(401, "RECOVERY_REQUIRED");
      const account = await readAccount(recovery);
      if (account.state !== "allowed" && account.state !== "password_required")
        return account.state === "unavailable"
          ? fail(503, "SERVICE_UNAVAILABLE")
          : fail(403, "FORBIDDEN");
      const { error } = await recovery.auth.updateUser({
        password: parsed.data.password,
      });
      if (error) {
        const status = providerFailure(error);
        return fail(
          status,
          status === 429
            ? "RATE_LIMIT_EXCEEDED"
            : status === 503
              ? "SERVICE_UNAVAILABLE"
              : "VALIDATION_ERROR",
        );
      }
      await clearRecoveryGrant();
      const revoked = await recovery.auth.signOut({ scope: "global" });
      if (revoked.error) return fail(503, "SERVICE_UNAVAILABLE");
      await (
        await createRequestSupabaseClient({ writeCookies: true })
      ).auth.signOut({ scope: "local" });
      return ok({ redirect_to: "/masuk?status=reset" });
    }

    const client = await createRequestSupabaseClient({
      writeCookies: true,
    });
    if (operation === "logout") {
      const claims = await client.auth.getClaims();
      if (claims.data) await inspectSession(client, "logout");
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error && error.name !== "AuthSessionMissingError")
        return fail(503, "SERVICE_UNAVAILABLE");
      await clearRecoveryGrant();
      const jar = await cookies();
      const secure =
        process.env.NEXT_PUBLIC_APP_URL?.startsWith("https:") ?? false;
      for (const { name } of jar.getAll()) {
        if (
          /^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/.test(name) ||
          name === "sb-warisan-google-code-verifier"
        ) {
          jar.set(name, "", {
            httpOnly: true,
            maxAge: 0,
            path: "/",
            sameSite: "lax",
            secure,
          });
        }
      }
      return new NextResponse(null, { status: 204, headers });
    }

    const account = await readAccount(client);
    if (account.state !== "allowed")
      return account.state === "guest"
        ? fail(401, "UNAUTHENTICATED")
        : account.state === "unavailable"
          ? fail(503, "SERVICE_UNAVAILABLE")
          : fail(403, "FORBIDDEN");
    const profile = { ...account.profile, email: account.email };
    if (operation === "profile") return ok(profile);
    const parsed = profileInput.safeParse(body.value);
    if (!parsed.success) return fail(422, "VALIDATION_ERROR");
    if (
      parsed.data.avatar_path &&
      !parsed.data.avatar_path.startsWith(account.profile.id + "/")
    )
      return fail(403, "FORBIDDEN");
    const { data, error } = await client
      .from("profiles")
      .update(parsed.data)
      .eq("id", account.profile.id)
      .select(
        "id, full_name, bio, avatar_path, portfolio_visibility, privacy_settings",
      )
      .single();
    if (error || !data) return fail(503, "SERVICE_UNAVAILABLE");
    return ok({ ...profile, ...data });
  } catch {
    return fail(503, "SERVICE_UNAVAILABLE");
  }
}
