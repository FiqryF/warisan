import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  adminModerationDecisionSchema,
  uuidSchema,
} from "@/features/admin-dashboard/schemas";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import {
  listAdminCultures,
  moderateAdminCulture,
} from "@/features/admin-dashboard/server/moderation";

export async function GET() {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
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
  const items = await listAdminCultures(guard.ctx);
  return NextResponse.json(
    { success: true, data: { items }, request_id: requestId },
    { status: 200, headers },
  );
}

export async function PATCH(request: Request) {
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

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const idCheck = uuidSchema.safeParse(body?.id);
  const parsed = adminModerationDecisionSchema.safeParse({
    decision: body?.decision,
    reason: body?.reason,
  });
  if (!idCheck.success || !parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "ID konten atau keputusan moderasi tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await moderateAdminCulture(guard.ctx, idCheck.data, parsed.data);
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
  revalidateTag("public-culture-map", { expire: 0 });
  return NextResponse.json(
    { success: true, data: res, request_id: requestId },
    { status: 200, headers },
  );
}
