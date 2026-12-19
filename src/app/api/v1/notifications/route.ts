import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { notificationListQuerySchema } from "@/features/notifications/schemas";
import { listUserNotifications } from "@/features/notifications/server/service";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    const status =
      account.state === "guest"
        ? 401
        : account.state === "unavailable"
          ? 503
          : 403;
    return NextResponse.json(
      {
        success: false,
        error: {
          code: status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Autentikasi diperlukan untuk mengakses notifikasi.",
        },
        request_id: requestId,
      },
      { status, headers },
    );
  }

  const url = new URL(request.url);
  const parsed = notificationListQuerySchema.safeParse({
    filter: url.searchParams.get("filter") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    page_size: url.searchParams.get("page_size") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Parameter tidak valid." },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const data = await listUserNotifications({
    client,
    userId: account.profile.id,
    filter: parsed.data.filter,
    page: parsed.data.page,
    pageSize: parsed.data.page_size,
  });

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
