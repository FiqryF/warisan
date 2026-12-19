import { z } from "zod";

export const AVATAR_BUCKET = "avatars-public";
export const AVATAR_MAX_BYTES = 2_000_000; // 2 MB decimal per STORAGE_POLICY_MATRIX
export const AVATAR_ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface ValidatedAvatarBinary {
  readonly ext: "jpg" | "png" | "webp";
  readonly mime: "image/jpeg" | "image/png" | "image/webp";
  readonly size: number;
}

/**
 * Validates actual file magic bytes (never trusts client MIME header alone).
 */
export function validateAvatarMagicBytes(
  bytes: Uint8Array,
  declaredMime?: string,
): { ok: true; file: ValidatedAvatarBinary } | { ok: false; message: string } {
  if (bytes.byteLength === 0) {
    return { ok: false, message: "Berkas gambar kosong." };
  }
  if (bytes.byteLength > AVATAR_MAX_BYTES) {
    return {
      ok: false,
      message: "Ukuran foto profil maksimal 2 MB.",
    };
  }

  let detected: ValidatedAvatarBinary | null = null;
  // JPEG: FF D8 FF
  if (
    bytes.byteLength >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    detected = { ext: "jpg", mime: "image/jpeg", size: bytes.byteLength };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    detected = { ext: "png", mime: "image/png", size: bytes.byteLength };
  }
  // WebP: RIFF....WEBP
  else if (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    detected = { ext: "webp", mime: "image/webp", size: bytes.byteLength };
  }

  if (!detected) {
    return {
      ok: false,
      message:
        "Format gambar tidak valid. Unggah berkas JPEG, PNG, atau WebP asli.",
    };
  }

  if (
    declaredMime &&
    declaredMime !== "application/octet-stream" &&
    !AVATAR_ALLOWED_MIME.has(declaredMime.toLowerCase())
  ) {
    return {
      ok: false,
      message: "Tipe berkas tidak didukung. Gunakan JPEG, PNG, atau WebP.",
    };
  }

  return { ok: true, file: detected };
}

export const profilePreferencesSchema = z.object({
  show_portfolio: z.boolean().optional(),
  domicile: z.string().trim().max(120).nullable().optional(),
  cultural_interests: z.array(z.string().trim().max(60)).max(10).optional(),
  email_notifications: z.boolean().optional(),
});

export type ProfilePreferences = z.infer<typeof profilePreferencesSchema>;

export function parseProfilePreferences(raw: unknown): ProfilePreferences {
  const parsed = profilePreferencesSchema.safeParse(raw);
  return parsed.success ? parsed.data : {};
}
