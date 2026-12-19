import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import { listAdminAuditLogs } from "@/features/admin-dashboard/server/overview";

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
  const action = url.searchParams.get("action") ?? "all";
  const entityType = url.searchParams.get("entity_type") ?? "all";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number(url.searchParams.get("page_size") ?? 20) || 20),
  );

  const data = await listAdminAuditLogs({ action, entityType, page, pageSize });

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
