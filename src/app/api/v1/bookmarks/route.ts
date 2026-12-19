import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  bookmarkCreateSchema,
  bookmarkListQuerySchema,
} from "@/features/bookmarks/schemas";
import {
  listUserBookmarks,
  removeBookmarkByTarget,
  saveBookmark,
} from "@/features/bookmarks/server/service";

function buildHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
}

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: account.state === "guest" ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Autentikasi diperlukan untuk melihat koleksi Anda.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const url = new URL(request.url);
  const parsed = bookmarkListQuerySchema.safeParse({
    type: url.searchParams.get("type") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Filter koleksi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const data = await listUserBookmarks(
    client,
    account.profile.id,
    parsed.data.type,
  );
  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);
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
          message: "Autentikasi diperlukan untuk menyimpan koleksi.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = bookmarkCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Data koleksi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await saveBookmark({
    client,
    userId: account.profile.id,
    targetType: parsed.data.target_type,
    targetId: parsed.data.target_id,
  });

  if (!res.ok) {
    return NextResponse.json(
      {
        success: false,
        error: { code: res.code, message: res.message },
        request_id: requestId,
      },
      { status: res.status, headers },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        id: res.id,
        created: res.created,
        target_type: parsed.data.target_type,
        target_id: parsed.data.target_id,
      },
      request_id: requestId,
    },
    { status: res.created ? 201 : 200, headers },
  );
}

export async function DELETE(request: Request) {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);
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

  const url = new URL(request.url);
  const parsed = bookmarkCreateSchema.safeParse({
    target_type: url.searchParams.get("target_type"),
    target_id: url.searchParams.get("target_id"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Target koleksi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await removeBookmarkByTarget(
    client,
    account.profile.id,
    parsed.data.target_type,
    parsed.data.target_id,
  );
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
    { success: true, data: { removed: true }, request_id: requestId },
    { status: 200, headers },
  );
}
