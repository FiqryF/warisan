import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  partnerSessionCreateSchema,
  partnerSessionUpdateSchema,
  uuidSchema,
} from "@/features/partner-dashboard/schemas";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import {
  createPartnerWorkshopSession,
  updatePartnerWorkshopSession,
} from "@/features/partner-dashboard/server/programs";

function buildHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ID", message: "ID workshop tidak valid." },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = partnerSessionCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data sesi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await createPartnerWorkshopSession(guard.ctx, id, parsed.data);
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ID", message: "ID workshop tidak valid." },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = partnerSessionUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Perubahan sesi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await updatePartnerWorkshopSession(guard.ctx, id, parsed.data);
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
    { status: 200, headers },
  );
}
