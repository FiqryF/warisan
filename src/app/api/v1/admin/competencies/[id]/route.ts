import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  adminCompetencyRevokeSchema,
  uuidSchema,
} from "@/features/admin-dashboard/schemas";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import { revokeAdminCompetencyValidation } from "@/features/admin-dashboard/server/operations";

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
          code: "FORBIDDEN_ORIGIN",
          message: "Origin permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      { status: 403, headers },
    );
  }
  const guard = await requireAdminApi();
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
        error: {
          code: "INVALID_ID",
          message: "ID validasi kompetensi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = adminCompetencyRevokeSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ??
            "Payload pencabutan kompetensi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await revokeAdminCompetencyValidation(guard.ctx, id, parsed.data);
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
