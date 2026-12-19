import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { markAllNotificationsRead } from "@/features/notifications/server/service";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };

  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Asal permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      { status: 403, headers },
    );
  }

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: account.state === "guest" ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Akses tidak diizinkan.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const res = await markAllNotificationsRead(client, account.profile.id);
  if (!res.ok) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Gagal menandai seluruh notifikasi sebagai dibaca.",
        },
        request_id: requestId,
      },
      { status: 503, headers },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: { updated_at: res.updated_at },
      request_id: requestId,
    },
    { status: 200, headers },
  );
}
