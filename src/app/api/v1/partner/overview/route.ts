import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import { readPartnerOverviewData } from "@/features/partner-dashboard/server/overview";

export async function GET() {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };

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

  const data = await readPartnerOverviewData(guard.ctx.profile.id);
  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
