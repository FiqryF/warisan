import "server-only";
import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin } from "@/features/auth/policy";
import { readAccount } from "@/features/auth/server/account";
import { appOrigin } from "@/features/auth/server/origin";

const MAX_BODY_BYTES = 16384;

export type RegenerationErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "CAPACITY_EXCEEDED"
  | "DUPLICATE_APPLICATION"
  | "ENROLLMENT_CLOSED"
  | "MILESTONE_LOCKED"
  | "COMPLETION_REQUIREMENTS_UNMET"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE";

export function regenerationHeaders(requestId: string, isPrivate = true) {
  return {
    "Cache-Control": isPrivate ? "private, no-store" : "no-store",
    "X-Request-Id": requestId,
  };
}

export function regenerationSuccess(
  data: unknown,
  status = 200,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: true, data, request_id: requestId },
    { status, headers: regenerationHeaders(requestId, isPrivate) },
  );
}

export function regenerationError(
  code: RegenerationErrorCode,
  message: string,
  status: number,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: false, error: { code, message }, request_id: requestId },
    { status, headers: regenerationHeaders(requestId, isPrivate) },
  );
}

type AllowedAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export async function requireRegenerationAccount(
  requestId: string,
  requiredRole?: "user" | "partner",
): Promise<
  | { error: Response }
  | {
      client: Awaited<ReturnType<typeof createRequestSupabaseClient>>;
      account: AllowedAccount;
    }
> {
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state === "guest") {
    return {
      error: regenerationError(
        "UNAUTHENTICATED",
        "Silakan masuk terlebih dahulu untuk melanjutkan.",
        401,
        true,
        requestId,
      ),
    };
  }
  if (account.state === "unavailable") {
    return {
      error: regenerationError(
        "SERVICE_UNAVAILABLE",
        "Layanan regenerasi sementara tidak tersedia.",
        503,
        true,
        requestId,
      ),
    };
  }
  if (account.state !== "allowed") {
    return {
      error: regenerationError(
        "FORBIDDEN",
        "Akun Anda belum memenuhi syarat untuk mengakses layanan ini.",
        403,
        true,
        requestId,
      ),
    };
  }
  if (requiredRole === "partner") {
    if (
      account.profile.role !== "partner" ||
      !account.profile.partner_verified
    ) {
      return {
        error: regenerationError(
          "FORBIDDEN",
          "Operasi ini hanya tersedia untuk Mitra Budaya terverifikasi.",
          403,
          true,
          requestId,
        ),
      };
    }
  } else if (requiredRole === "user" && account.profile.role !== "user") {
    return {
      error: regenerationError(
        "FORBIDDEN",
        "Operasi ini hanya tersedia untuk akun Peserta.",
        403,
        true,
        requestId,
      ),
    };
  }
  return { client, account };
}

export async function readRegenerationJsonBody(
  request: Request,
  requestId: string,
): Promise<{ error: Response } | { body: unknown }> {
  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return {
      error: regenerationError(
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
      error: regenerationError(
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
      error: regenerationError(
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
          error: regenerationError(
            "PAYLOAD_TOO_LARGE",
            "Ukuran permintaan melebihi batas 16 KiB.",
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
      error: regenerationError(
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
      error: regenerationError(
        "VALIDATION_ERROR",
        "Format JSON tidak valid.",
        400,
        true,
        requestId,
      ),
    };
  }
}
