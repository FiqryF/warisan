import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  reviewCreateSchema,
  reviewListQuerySchema,
} from "@/features/reviews/schemas";
import {
  createVerifiedReview,
  readProgramReviews,
} from "@/features/reviews/server/service";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };

  const url = new URL(request.url);
  const parsed = reviewListQuerySchema.safeParse({
    program_id: url.searchParams.get("program_id"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter program_id tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  let viewerUserId: string | null = null;
  try {
    const client = await createRequestSupabaseClient();
    const account = await readAccount(client);
    if (account.state === "allowed") {
      viewerUserId = account.profile.id;
    }
  } catch {
    viewerUserId = null;
  }

  const data = await readProgramReviews({
    programId: parsed.data.program_id,
    viewerUserId,
  });

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}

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
          message: "Autentikasi diperlukan untuk mengirimkan ulasan.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Data ulasan tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await createVerifiedReview({
    client,
    userId: account.profile.id,
    input: parsed.data,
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
    { success: true, data: res.review, request_id: requestId },
    { status: 201, headers },
  );
}
