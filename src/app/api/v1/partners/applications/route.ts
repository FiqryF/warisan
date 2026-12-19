import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import {
  PARTNER_DOC_MAX_BYTES,
  partnerApplicationSchema,
} from "@/features/partners/schemas";
import {
  readOwnPartnerApplication,
  submitPartnerApplication,
} from "@/features/partners/server/service";

function buildHeaders(requestId: string) {
  return {
    "Cache-Control": "private, no-store",
    "X-Request-ID": requestId,
  };
}

export async function GET() {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: account.state === "guest" ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Autentikasi diperlukan.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const application = await readOwnPartnerApplication(
    client,
    account.profile.id,
  );
  return NextResponse.json(
    { success: true, data: { application }, request_id: requestId },
    { status: 200, headers },
  );
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  const headers = buildHeaders(requestId);

  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Asal permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      { status: 403, headers },
    );
  }

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: account.state === "guest" ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Autentikasi diperlukan untuk mengajukan menjadi mitra.",
        },
        request_id: requestId,
      },
      { status: account.state === "guest" ? 401 : 403, headers },
    );
  }

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  let rawPayload: Record<string, unknown> = {};
  let docBytes: Uint8Array | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await request.formData().catch(() => null);
    if (!fd) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Formulir tidak valid." },
          request_id: requestId,
        },
        { status: 400, headers },
      );
    }
    rawPayload = {
      name: fd.get("name"),
      type: fd.get("type"),
      region: fd.get("region"),
      expertise: fd.get("expertise"),
      description: fd.get("description"),
      ...(fd.get("community_name")
        ? { community_name: fd.get("community_name") }
        : {}),
      ...(fd.get("experience_summary")
        ? { experience_summary: fd.get("experience_summary") }
        : {}),
    };
    const docFile = fd.get("document");
    if (docFile instanceof File && docFile.size > 0) {
      if (docFile.size > PARTNER_DOC_MAX_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "Ukuran dokumen verifikasi maksimal 5 MB.",
            },
            request_id: requestId,
          },
          { status: 413, headers },
        );
      }
      docBytes = new Uint8Array(await docFile.arrayBuffer());
    }
  } else if (contentType.includes("application/json")) {
    const jsonBody = await request.json().catch(() => null);
    if (!jsonBody || typeof jsonBody !== "object") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Payload JSON tidak valid.",
          },
          request_id: requestId,
        },
        { status: 400, headers },
      );
    }
    rawPayload = jsonBody as Record<string, unknown>;
  } else {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Gunakan JSON atau multipart/form-data.",
        },
        request_id: requestId,
      },
      { status: 415, headers },
    );
  }

  const parsed = partnerApplicationSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ??
            "Periksa kembali data pengajuan mitra Anda.",
        },
        request_id: requestId,
      },
      { status: 422, headers },
    );
  }

  const res = await submitPartnerApplication({
    client,
    userId: account.profile.id,
    input: parsed.data,
    documentBytes: docBytes,
  });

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
    { success: true, data: res.application, request_id: requestId },
    { status: 201, headers },
  );
}
