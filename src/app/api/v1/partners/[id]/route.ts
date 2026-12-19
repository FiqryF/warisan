import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readPublicPractitioner } from "@/features/partners/server/service";

const uuidSchema = z.uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const headers = {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    "X-Request-ID": requestId,
  };

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "ID pelaku budaya tidak valid.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const partner = await readPublicPractitioner(id);
  if (!partner) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message:
            "Profil pelaku budaya tidak ditemukan atau belum terverifikasi.",
        },
        request_id: requestId,
      },
      { status: 404, headers },
    );
  }

  return NextResponse.json(
    { success: true, data: partner, request_id: requestId },
    { status: 200, headers },
  );
}
