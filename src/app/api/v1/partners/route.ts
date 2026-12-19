import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { partnerListQuerySchema } from "@/features/partners/schemas";
import { listPublicPractitioners } from "@/features/partners/server/service";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    "X-Request-ID": requestId,
  };

  const url = new URL(request.url);
  const parsed = partnerListQuerySchema.safeParse({
    search: url.searchParams.get("search") ?? undefined,
    region: url.searchParams.get("region") ?? undefined,
    expertise: url.searchParams.get("expertise") ?? undefined,
    type: url.searchParams.get("type") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    page_size: url.searchParams.get("page_size") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter pencarian pelaku budaya tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const data = await listPublicPractitioners(parsed.data);
  return NextResponse.json(
    { success: true, data, request_id: requestId },
    { status: 200, headers },
  );
}
