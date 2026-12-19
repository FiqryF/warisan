import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/features/admin-dashboard/server/guard";
import { listAdminUsers } from "@/features/admin-dashboard/server/users-partners";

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
  const data = await listAdminUsers(guard.ctx, {
    search: url.searchParams.get("q") ?? undefined,
    role: url.searchParams.get("role") ?? "all",
    status: url.searchParams.get("status") ?? "all",
    page: Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1),
    pageSize: Math.min(
      50,
      Math.max(1, Number(url.searchParams.get("page_size") ?? 20) || 20),
    ),
  });

  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
