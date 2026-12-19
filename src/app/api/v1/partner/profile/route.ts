import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { partnerProfileUpdateSchema } from "@/features/partner-dashboard/schemas";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import {
  readPartnerProfileAndVerification,
  updatePartnerProfile,
} from "@/features/partner-dashboard/server/content";

function buildHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
}

export async function GET() {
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

  const data = await readPartnerProfileAndVerification(guard.ctx);
  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}

export async function PATCH(request: Request) {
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
  const parsed = partnerProfileUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Data profil mitra tidak valid.",
        },
        request_id: requestId,
      },
      { status: 400, headers },
    );
  }

  const res = await updatePartnerProfile(guard.ctx, parsed.data);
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
      data: { partner_id: res.partner_id },
      request_id: requestId,
    },
    { status: 200, headers },
  );
}
