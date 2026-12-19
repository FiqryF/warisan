import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { allowedOrigin } from "@/features/auth/policy";
import { appOrigin } from "@/features/auth/server/origin";
import { AVATAR_MAX_BYTES } from "@/features/profile/schemas";
import {
  deleteUserAvatar,
  uploadUserAvatar,
} from "@/features/profile/server/service";

function jsonResp(body: unknown, status: number, requestId: string) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Request-ID": requestId,
    },
  });
}

function resolveAccountErrorStatus(state: string): number {
  if (state === "guest") return 401;
  if (state === "unavailable") return 503;
  return 403;
}

async function extractAvatarFile(
  request: Request,
): Promise<
  | { ok: true; file: File }
  | { ok: false; status: number; code: string; message: string }
> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return {
      ok: false,
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Unggahan foto profil harus menggunakan multipart/form-data.",
    };
  }
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Berkas unggahan tidak dapat dibaca.",
    };
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message: "Pilih berkas gambar pada kolom file.",
    };
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return {
      ok: false,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Ukuran foto profil maksimal 2 MB.",
    };
  }
  return { ok: true, file };
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return jsonResp(
      {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Asal permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      403,
      requestId,
    );
  }

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    const status = resolveAccountErrorStatus(account.state);
    return jsonResp(
      {
        success: false,
        error: {
          code: status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
          message:
            status === 401
              ? "Silakan masuk untuk mengelola foto profil."
              : "Akses tidak diizinkan.",
        },
        request_id: requestId,
      },
      status,
      requestId,
    );
  }

  const extracted = await extractAvatarFile(request);
  if (!extracted.ok) {
    return jsonResp(
      {
        success: false,
        error: { code: extracted.code, message: extracted.message },
        request_id: requestId,
      },
      extracted.status,
      requestId,
    );
  }

  const bytes = new Uint8Array(await extracted.file.arrayBuffer());
  const result = await uploadUserAvatar({
    client,
    userId: account.profile.id,
    previousAvatarPath: account.profile.avatar_path,
    bytes,
    declaredMime: extracted.file.type,
  });

  if (!result.ok) {
    return jsonResp(
      {
        success: false,
        error: { code: result.code, message: result.message },
        request_id: requestId,
      },
      result.status,
      requestId,
    );
  }

  return jsonResp(
    {
      success: true,
      data: {
        avatar_path: result.avatar_path,
        avatar_url: result.avatar_url,
      },
      request_id: requestId,
    },
    200,
    requestId,
  );
}

export async function DELETE(request: Request) {
  const requestId = randomUUID();
  if (!allowedOrigin(request.headers.get("origin"), appOrigin())) {
    return jsonResp(
      {
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Asal permintaan tidak diizinkan.",
        },
        request_id: requestId,
      },
      403,
      requestId,
    );
  }

  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);
  if (account.state !== "allowed") {
    const status = resolveAccountErrorStatus(account.state);
    return jsonResp(
      {
        success: false,
        error: {
          code: status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
          message: "Akses tidak diizinkan.",
        },
        request_id: requestId,
      },
      status,
      requestId,
    );
  }

  const result = await deleteUserAvatar({
    client,
    userId: account.profile.id,
    currentAvatarPath: account.profile.avatar_path,
  });

  if (!result.ok) {
    return jsonResp(
      {
        success: false,
        error: { code: result.code, message: result.message },
        request_id: requestId,
      },
      result.status,
      requestId,
    );
  }

  return jsonResp(
    {
      success: true,
      data: { avatar_path: null, avatar_url: null },
      request_id: requestId,
    },
    200,
    requestId,
  );
}
