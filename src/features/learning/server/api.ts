import "server-only";
import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin } from "@/features/auth/policy";
import { readAccount } from "@/features/auth/server/account";
import { appOrigin } from "@/features/auth/server/origin";

const MAX_BODY_BYTES = 8192;

export type LearningErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "LESSON_LOCKED"
  | "QUIZ_REQUIRED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "IDEMPOTENCY_CONFLICT"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE";

export function learningHeaders(requestId: string, isPrivate = true) {
  return {
    "Cache-Control": isPrivate ? "private, no-store" : "no-store",
    "X-Request-Id": requestId,
  };
}

export function learningSuccess(
  data: unknown,
  status = 200,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: true, data, request_id: requestId },
    { status, headers: learningHeaders(requestId, isPrivate) },
  );
}

export function learningError(
  code: LearningErrorCode,
  message: string,
  status: number,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: false, error: { code, message }, request_id: requestId },
    { status, headers: learningHeaders(requestId, isPrivate) },
  );
}

export async function requireLearningAccount(requestId: string) {
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state === "guest") {
    return {
      error: learningError(
        "UNAUTHENTICATED",
        "Silakan masuk terlebih dahulu untuk mengakses pembelajaran.",
        401,
        true,
        requestId,
      ),
    };
  }
  if (account.state === "unavailable") {
    return {
      error: learningError(
        "SERVICE_UNAVAILABLE",
        "Layanan pembelajaran sementara tidak tersedia.",
        503,
        true,
        requestId,
      ),
    };
  }
  if (account.state !== "allowed") {
    return {
      error: learningError(
        "FORBIDDEN",
        "Akun Anda belum memenuhi syarat untuk mengakses layanan ini.",
        403,
        true,
        requestId,
      ),
    };
  }
  return { client, account };
}

export async function readLearningJsonBody(
  request: Request,
  requestId: string,
) {
  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return {
      error: learningError(
        "FORBIDDEN",
        "Asal permintaan tidak diizinkan.",
        403,
        true,
        requestId,
      ),
    };
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      error: learningError(
        "UNSUPPORTED_MEDIA_TYPE",
        "Content-Type harus application/json.",
        415,
        true,
        requestId,
      ),
    };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return {
      error: learningError(
        "VALIDATION_ERROR",
        "Body JSON tidak ditemukan.",
        400,
        true,
        requestId,
      ),
    };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return {
          error: learningError(
            "PAYLOAD_TOO_LARGE",
            "Ukuran permintaan melebihi batas 8 KiB.",
            413,
            true,
            requestId,
          ),
        };
      }
      chunks.push(value);
    }
  } catch {
    return {
      error: learningError(
        "VALIDATION_ERROR",
        "Body permintaan tidak dapat dibaca.",
        400,
        true,
        requestId,
      ),
    };
  }

  try {
    const raw = Buffer.concat(chunks).toString("utf8");
    const parsed: unknown = JSON.parse(raw);
    return { body: parsed };
  } catch {
    return {
      error: learningError(
        "VALIDATION_ERROR",
        "Format JSON tidak valid.",
        400,
        true,
        requestId,
      ),
    };
  }
}
