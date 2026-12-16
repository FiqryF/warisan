import "server-only";
import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin } from "@/features/auth/policy";
import { readAccount } from "@/features/auth/server/account";
import { appOrigin } from "@/features/auth/server/origin";

const MAX_BODY_BYTES = 16384;

export type PortfolioErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_MEDIA_PATH"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE";

export function portfolioHeaders(requestId: string, isPrivate = true) {
  return {
    "Cache-Control": isPrivate ? "private, no-store" : "no-store",
    "X-Request-Id": requestId,
  };
}

export function portfolioSuccess(
  data: unknown,
  status = 200,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: true, data, request_id: requestId },
    { status, headers: portfolioHeaders(requestId, isPrivate) },
  );
}

export function portfolioError(
  code: PortfolioErrorCode,
  message: string,
  status: number,
  isPrivate = true,
  requestId: string = randomUUID(),
) {
  return Response.json(
    { success: false, error: { code, message }, request_id: requestId },
    { status, headers: portfolioHeaders(requestId, isPrivate) },
  );
}

type AllowedAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export async function requirePortfolioAccount(requestId: string): Promise<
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
      error: portfolioError(
        "UNAUTHENTICATED",
        "Silakan masuk terlebih dahulu untuk mengakses portofolio keterampilan.",
        401,
        true,
        requestId,
      ),
    };
  }
  if (account.state === "unavailable") {
    return {
      error: portfolioError(
        "SERVICE_UNAVAILABLE",
        "Layanan portofolio sementara tidak tersedia.",
        503,
        true,
        requestId,
      ),
    };
  }
  if (account.state !== "allowed") {
    return {
      error: portfolioError(
        "FORBIDDEN",
        "Akun Anda belum memenuhi syarat untuk mengakses layanan ini.",
        403,
        true,
        requestId,
      ),
    };
  }
  if (account.profile.role !== "user") {
    return {
      error: portfolioError(
        "FORBIDDEN",
        "Portofolio keterampilan budaya pribadi hanya tersedia untuk akun Pengguna.",
        403,
        true,
        requestId,
      ),
    };
  }
  return { client, account };
}

export function enforcePortfolioMutationOrigin(
  request: Request,
  requestId: string,
): Response | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (!allowedOrigin(origin, appOrigin())) {
    return portfolioError(
      "FORBIDDEN",
      "Asal permintaan tidak diizinkan.",
      403,
      true,
      requestId,
    );
  }
  return null;
}

export async function readPortfolioJsonBody(
  request: Request,
  requestId: string,
): Promise<{ body: unknown } | { error: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      error: portfolioError(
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
      error: portfolioError(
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
      error: portfolioError(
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
      error: portfolioError(
        "VALIDATION_ERROR",
        "Format JSON permintaan tidak valid.",
        400,
        true,
        requestId,
      ),
    };
  }
}
