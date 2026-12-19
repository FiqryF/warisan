import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import { readAdminPlatformStatistics } from "@/features/admin-dashboard/server/overview";

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const raw = url.searchParams.get("period");
  const period = raw === "30d" || raw === "90d" ? raw : "all";
  const data = await readAdminPlatformStatistics(period);

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
