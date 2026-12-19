import "server-only";
import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin } from "@/features/auth/policy";
import { readAccount } from "@/features/auth/server/account";
import { appOrigin } from "@/features/auth/server/origin";

const MAX_BODY_BYTES = 32_768;

export type AiApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "RESOURCE_NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMIT_EXCEEDED"
  | "AI_QUOTA_EXCEEDED"
  | "AI_PROVIDER_UNAVAILABLE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE";

export function aiHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-Id": requestId,
  };
}

export function aiSuccess(
  data: unknown,
  status = 200,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: true, data, request_id: requestId },
    { status, headers: aiHeaders(requestId) },
  );
}

export function aiError(
  code: AiApiErrorCode,
  message: string,
  status: number,
  requestId: string = randomUUID(),
  details?: Record<string, unknown>,
) {
  return Response.json(
    {
      success: false,
      error: details ? { code, message, details } : { code, message },
      request_id: requestId,
    },
    { status, headers: aiHeaders(requestId) },
  );
}

export type AllowedAiAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export async function requireAiAccount(requestId: string): Promise<
  | { error: Response }
  | {
      client: Awaited<ReturnType<typeof createRequestSupabaseClient>>;
      account: AllowedAiAccount;
    }
> {
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);

  if (account.state === "guest") {
    return {
      error: aiError(
        "UNAUTHENTICATED",
        "Silakan masuk terlebih dahulu untuk menggunakan Asisten Budaya AI.",
        401,
        requestId,
      ),
    };
  }

  if (account.state === "unavailable") {
    return {
      error: aiError(
        "SERVICE_UNAVAILABLE",
        "Layanan verifikasi sesi sementara tidak tersedia.",
        503,
        requestId,
      ),
    };
  }

  if (account.state !== "allowed") {
    return {
      error: aiError(
        "FORBIDDEN",
        "Akun Anda belum aktif atau belum melengkapi persetujuan wajib untuk menggunakan Asisten Budaya AI.",
        403,
        requestId,
      ),
    };
  }

  return { client, account };
}

export function enforceAiMutationOrigin(
  request: Request,
  requestId: string,
): Response | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (!allowedOrigin(origin, appOrigin())) {
    return aiError(
      "FORBIDDEN",
      "Asal permintaan tidak diizinkan.",
      403,
      requestId,
    );
  }
  return null;
}

export async function readAiJsonBody(
  request: Request,
  requestId: string,
): Promise<{ body: unknown } | { error: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      error: aiError(
        "UNSUPPORTED_MEDIA_TYPE",
        "Permintaan harus menggunakan Content-Type application/json.",
        415,
        requestId,
      ),
    };
  }

  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader && Number(lengthHeader) > MAX_BODY_BYTES) {
    return {
      error: aiError(
        "PAYLOAD_TOO_LARGE",
        "Ukuran payload melebihi batas yang diizinkan.",
        413,
        requestId,
      ),
    };
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return {
      error: aiError(
        "PAYLOAD_TOO_LARGE",
        "Ukuran payload melebihi batas yang diizinkan.",
        413,
        requestId,
      ),
    };
  }

  try {
    return { body: JSON.parse(rawText) as unknown };
  } catch {
    return {
      error: aiError(
        "VALIDATION_ERROR",
        "Format JSON permintaan tidak valid.",
        400,
        requestId,
      ),
    };
  }
}
