import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { notificationIdSchema } from "@/features/notifications/schemas";
import { markNotificationRead } from "@/features/notifications/server/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!notificationIdSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "ID notifikasi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await markNotificationRead(client, account.profile.id, id);
  if (!res.ok) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: res.status === 404 ? "NOT_FOUND" : "SERVICE_UNAVAILABLE",
          message:
            res.status === 404
              ? "Notifikasi tidak ditemukan."
              : "Gagal memperbarui status notifikasi.",
        },
        request_id: requestId,
      },
      { status: res.status, headers },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: { id, read_at: res.read_at },
      request_id: requestId,
    },
    { status: 200, headers },
  );
}
