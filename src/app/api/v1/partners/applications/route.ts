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

async function parsePartnerApplicationInput(request: Request): Promise<
  | {
      ok: true;
      rawPayload: Record<string, unknown>;
      docBytes: Uint8Array | null;
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("multipart/form-data")) {
    const fd = await request.formData().catch(() => null);
    if (!fd) {
      return {
        ok: false,
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Formulir tidak valid.",
      };
    }
    const rawPayload: Record<string, unknown> = {
      name: fd.get("name"),
      type: fd.get("type"),
      region: fd.get("region"),
      expertise: fd.get("expertise"),
      description: fd.get("description"),
    };
    const community = fd.get("community_name");
    if (community) rawPayload.community_name = community;
    const experience = fd.get("experience_summary");
    if (experience) rawPayload.experience_summary = experience;

    let docBytes: Uint8Array | null = null;
    const docFile = fd.get("document");
    if (docFile instanceof File && docFile.size > 0) {
      if (docFile.size > PARTNER_DOC_MAX_BYTES) {
        return {
          ok: false,
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          message: "Ukuran dokumen verifikasi maksimal 5 MB.",
        };
      }
      docBytes = new Uint8Array(await docFile.arrayBuffer());
    }
    return { ok: true, rawPayload, docBytes };
  }

  if (contentType.includes("application/json")) {
    const jsonBody = await request.json().catch(() => null);
    if (!jsonBody || typeof jsonBody !== "object") {
      return {
        ok: false,
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Payload JSON tidak valid.",
      };
    }
    return {
      ok: true,
      rawPayload: jsonBody as Record<string, unknown>,
      docBytes: null,
    };
  }

  return {
    ok: false,
    status: 415,
    code: "UNSUPPORTED_MEDIA_TYPE",
    message: "Gunakan JSON atau multipart/form-data.",
  };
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

  const inputRes = await parsePartnerApplicationInput(request);
  if (!inputRes.ok) {
    return NextResponse.json(
      {
        success: false,
        error: { code: inputRes.code, message: inputRes.message },
        request_id: requestId,
      },
      { status: inputRes.status, headers },
    );
  }
  const { rawPayload, docBytes } = inputRes;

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
