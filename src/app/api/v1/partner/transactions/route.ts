import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import { readPartnerTransactionsData } from "@/features/partner-dashboard/server/overview";

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "all";
  const rawPeriod = url.searchParams.get("period");
  const period = rawPeriod === "30d" || rawPeriod === "90d" ? rawPeriod : "all";

  const data = await readPartnerTransactionsData(guard.ctx.profile.id, {
    status,
    period,
  });

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
