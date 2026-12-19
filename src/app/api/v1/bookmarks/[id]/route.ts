import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { bookmarkIdSchema } from "@/features/bookmarks/schemas";
import { removeBookmarkById } from "@/features/bookmarks/server/service";

export async function DELETE(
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
          message: "Autentikasi diperlukan.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const { id } = await context.params;
  if (!bookmarkIdSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "ID koleksi tidak valid." },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await removeBookmarkById(client, account.profile.id, id);
  if (!res.ok) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Gagal menghapus item dari koleksi.",
        },
        request_id: requestId,
      },
      { status: 503, headers },
    );
  }

  return NextResponse.json(
    { success: true, data: { id, removed: true }, request_id: requestId },
    { status: 200, headers },
  );
}
