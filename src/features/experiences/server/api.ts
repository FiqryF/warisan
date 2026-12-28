import "server-only";
import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin } from "@/features/auth/policy";
import { readAccount } from "@/features/auth/server/account";
import { appOrigin } from "@/features/auth/server/origin";

const MAX_BODY_BYTES = 16384;

export type WorkshopErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "CAPACITY_EXCEEDED"
  | "DUPLICATE_BOOKING"
  | "SESSION_EXPIRED"
  | "BOOKING_EXPIRED"
  | "PAYMENT_NOT_CONFIGURED"
  | "PAYMENT_WEBHOOK_REQUIRED"
  | "PAYMENT_PRODUCTION_BLOCKED"
  | "PAYMENT_PROVIDER_ERROR"
  | "INVALID_SIGNATURE"
  | "CANCELLATION_NOT_ALLOWED"
  | "TICKET_NOT_ELIGIBLE"
  | "TICKET_ALREADY_USED"
  | "TICKET_CANCELLED"
  | "TICKET_WRONG_SESSION"
  | "ATTENDANCE_WINDOW_CLOSED"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE";

export function workshopHeaders(requestId: string, isPrivate = true) {
  return {
    "Cache-Control": isPrivate ? "private, no-store" : "no-store",
    "X-Request-Id": requestId,
  };
}

export function workshopSuccess(
  data: unknown,
  status = 200,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: true, data, request_id: requestId },
    { status, headers: workshopHeaders(requestId, isPrivate) },
  );
}

export function workshopError(
  code: WorkshopErrorCode,
  message: string,
  status: number,
  isPrivate = true,
  requestId: string = randomUUID(),
  details?: { suggested_session_id: string },
) {
  return Response.json(
    {
      success: false,
      error: { code, message, ...details },
      request_id: requestId,
    },
    { status, headers: workshopHeaders(requestId, isPrivate) },
  );
}

type AllowedAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export async function requireWorkshopAccount(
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
      error: workshopError(
        "UNAUTHENTICATED",
        "Silakan masuk terlebih dahulu untuk mengakses layanan workshop.",
        401,
        true,
        requestId,
      ),
    };
  }
  if (account.state === "unavailable") {
    return {
      error: workshopError(
        "SERVICE_UNAVAILABLE",
        "Layanan workshop sementara tidak tersedia.",
        503,
        true,
        requestId,
      ),
    };
  }
  if (account.state !== "allowed") {
    return {
      error: workshopError(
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
        error: workshopError(
          "FORBIDDEN",
          "Operasi check-in dan pengelolaan workshop hanya tersedia untuk Mitra Budaya terverifikasi.",
          403,
          true,
          requestId,
        ),
      };
    }
  } else if (requiredRole === "user" && account.profile.role !== "user") {
    return {
      error: workshopError(
        "FORBIDDEN",
        "Reservasi peserta workshop hanya tersedia untuk akun Pengguna.",
        403,
        true,
        requestId,
      ),
    };
  }

  return { client, account };
}

export function enforceWorkshopMutationOrigin(
  request: Request,
  requestId: string,
): Response | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (!allowedOrigin(origin, appOrigin())) {
    return workshopError(
      "FORBIDDEN",
      "Asal permintaan tidak diizinkan.",
      403,
      true,
      requestId,
    );
  }
  return null;
}

export async function readWorkshopJsonBody(
  request: Request,
  requestId: string,
): Promise<{ body: unknown } | { error: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      error: workshopError(
        "UNSUPPORTED_MEDIA_TYPE",
        "Permintaan harus menggunakan Content-Type application/json.",
        415,
        true,
        requestId,
      ),
    };
  }

  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader && Number(lengthHeader) > MAX_BODY_BYTES) {
    return {
      error: workshopError(
        "PAYLOAD_TOO_LARGE",
        "Ukuran payload melebihi batas yang diizinkan.",
        413,
        true,
        requestId,
      ),
    };
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return {
      error: workshopError(
        "PAYLOAD_TOO_LARGE",
        "Ukuran payload melebihi batas yang diizinkan.",
        413,
        true,
        requestId,
      ),
    };
  }

  try {
    return { body: JSON.parse(rawText) as unknown };
  } catch {
    return {
      error: workshopError(
        "VALIDATION_ERROR",
        "Format JSON permintaan tidak valid.",
        400,
        true,
        requestId,
      ),
    };
  }
}
