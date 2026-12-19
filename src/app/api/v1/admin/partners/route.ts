import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import { listAdminPartnersAndVerifications } from "@/features/admin-dashboard/server/users-partners";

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
  const status = url.searchParams.get("status") ?? "all";
  const items = await listAdminPartnersAndVerifications(guard.ctx, status);
  return NextResponse.json(
    { success: true, data: { items }, request_id: requestId },
    { status: 200, headers },
  );
}
