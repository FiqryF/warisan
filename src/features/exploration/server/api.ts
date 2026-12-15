import "server-only";
import { randomUUID } from "node:crypto";

const errors = {
  VALIDATION_ERROR: [400, "Parameter pencarian tidak valid."],
  NOT_FOUND: [404, "Catatan budaya tidak ditemukan."],
  SERVICE_UNAVAILABLE: [503, "Arsip budaya sementara tidak tersedia."],
} as const;

export async function publicCultureResponse(
  load: () => unknown | Promise<unknown>,
  valid = true,
  geoJson = false,
) {
  const requestId = randomUUID();
  const headers = { "Cache-Control": "no-store", "X-Request-Id": requestId };
  function fail(code: keyof typeof errors) {
    const [status, message] = errors[code];
    return Response.json(
      { success: false, error: { code, message }, request_id: requestId },
      { headers, status },
    );
  }
  if (!valid) return fail("VALIDATION_ERROR");
  try {
    const data = await load();
    if (data === null) return fail("NOT_FOUND");
    if (geoJson)
      return Response.json(data, {
        headers: { ...headers, "Content-Type": "application/geo+json" },
      });
    return Response.json(
      { success: true, data, request_id: requestId },
      { headers },
    );
  } catch {
    return fail("SERVICE_UNAVAILABLE");
  }
}
