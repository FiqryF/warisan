import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { globalSearchQuerySchema } from "@/features/search/schemas";
import { runGlobalSearch } from "@/features/search/server/service";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    "X-Request-ID": requestId,
  };

  const url = new URL(request.url);
  const parsed = globalSearchQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    category: url.searchParams.get("category") ?? undefined,
    region: url.searchParams.get("region") || undefined,
    culture_category: url.searchParams.get("culture_category") || undefined,
    price_type: url.searchParams.get("price_type") ?? undefined,
    partner_type: url.searchParams.get("partner_type") || undefined,
    sort: url.searchParams.get("sort") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    page_size: url.searchParams.get("page_size") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter pencarian tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  try {
    const data = await runGlobalSearch(parsed.data);
    return NextResponse.json(
      { success: true, data, request_id: requestId },
      { status: 200, headers },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Layanan pencarian sementara tidak tersedia.",
        },
        request_id: requestId,
      },
      { status: 503, headers },
    );
  }
}
