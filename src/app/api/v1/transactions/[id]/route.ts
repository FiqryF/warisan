import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { readUserTransactionDetail } from "@/features/transactions/server/service";

const uuidSchema = z.uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: account.state === "guest" ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Autentikasi diperlukan.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "ID transaksi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const detail = await readUserTransactionDetail(
    client,
    account.profile.id,
    id,
  );
  if (!detail) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Transaksi tidak ditemukan pada akun Anda.",
        },
        request_id: requestId,
      },
      { status: 404, headers },
    );
  }

  return NextResponse.json(
    { success: true, data: detail, request_id: requestId },
    { status: 200, headers },
  );
}
