import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { partnerProgramCreateSchema } from "@/features/partner-dashboard/schemas";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import {
  createPartnerProgram,
  listPartnerProgramsByType,
} from "@/features/partner-dashboard/server/programs";

function buildHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
}

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);
  const guard = await requireVerifiedPartnerApi();
  if (!guard.ok) {
    return NextResponse.json(
      {
        success: false,
        error: { code: guard.code, message: guard.message },
        request_id: requestId,
      },
      { status: guard.status, headers },
    );
  }

  const url = new URL(request.url);
  const rawType = url.searchParams.get("type");
  const type = rawType === "experience" ? "experience" : "regeneration";
  const data = await listPartnerProgramsByType(guard.ctx, type);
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
          code: "FORBIDDEN_ORIGIN",
          message: "Origin permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      { status: 403, headers },
    );
  }

  const guard = await requireVerifiedPartnerApi();
  if (!guard.ok) {
    return NextResponse.json(
      {
        success: false,
        error: { code: guard.code, message: guard.message },
        request_id: requestId,
      },
      { status: guard.status, headers },
    );
  }

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = partnerProgramCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ??
            "Data program/workshop tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await createPartnerProgram(guard.ctx, parsed.data);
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
    { success: true, data: res, request_id: requestId },
    { status: 201, headers },
  );
}
