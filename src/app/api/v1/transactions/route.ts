import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { transactionListQuerySchema } from "@/features/transactions/schemas";
import { listUserTransactions } from "@/features/transactions/server/service";

export async function GET(request: Request) {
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
          message: "Autentikasi diperlukan untuk melihat riwayat transaksi.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const url = new URL(request.url);
  const parsed = transactionListQuerySchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    type: url.searchParams.get("type") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    page_size: url.searchParams.get("page_size") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter filter transaksi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const data = await listUserTransactions(
    client,
    account.profile.id,
    parsed.data,
  );
  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
