import { z } from "zod";

export const PARTNER_DOC_BUCKET = "partner-documents";
export const PARTNER_DOC_MAX_BYTES = 5_000_000; // 5 MB per STORAGE_POLICY_MATRIX

export const PARTNER_TYPES = [
  "sanggar",
  "komunitas",
  "mentor",
  "lembaga",
  "pengrajin",
] as const;

export type PartnerType = (typeof PARTNER_TYPES)[number];

export const PARTNER_TYPE_LABELS: Record<string, string> = {
  sanggar: "Sanggar Budaya",
  komunitas: "Komunitas Budaya",
  mentor: "Mentor / Praktisi Budaya",
  lembaga: "Lembaga / Museum",
  pengrajin: "Perajin Tradisional",
  studio: "Sanggar / Lokakarya",
  community: "Komunitas Budaya",
  practitioner: "Praktisi Budaya",
};

export const PARTNER_STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Verifikasi Admin",
  verified: "Terverifikasi",
  rejected: "Ditolak",
  suspended: "Ditangguhkan",
};

export const partnerApplicationSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(3, "Nama pelaku budaya atau organisasi minimal 3 karakter.")
    .max(150, "Nama maksimal 150 karakter."),
  type: z.enum(PARTNER_TYPES),
  region: z
    .string()
    .trim()
    .min(2, "Wilayah minimal 2 karakter.")
    .max(100, "Wilayah maksimal 100 karakter."),
  expertise: z
    .string()
    .trim()
    .min(3, "Bidang keahlian minimal 3 karakter.")
    .max(150, "Bidang keahlian maksimal 150 karakter."),
  description: z
    .string()
    .trim()
    .min(20, "Deskripsi singkat minimal 20 karakter.")
    .max(1500, "Deskripsi maksimal 1.500 karakter."),
  community_name: z.string().trim().max(150).optional(),
  experience_summary: z.string().trim().max(400).optional(),
});

export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>;

export const partnerListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  region: z.string().trim().max(100).optional(),
  expertise: z.string().trim().max(100).optional(),
  type: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
  page_size: z.coerce.number().int().min(1).max(30).default(12),
});

export type PartnerListQuery = z.infer<typeof partnerListQuerySchema>;

export function validatePartnerDocumentMagicBytes(bytes: Uint8Array):
  | {
      ok: true;
      ext: "pdf" | "jpg" | "png";
      mime: "application/pdf" | "image/jpeg" | "image/png";
    }
  | { ok: false; message: string } {
  if (bytes.byteLength === 0) {
    return { ok: false, message: "Dokumen verifikasi kosong." };
  }
  if (bytes.byteLength > PARTNER_DOC_MAX_BYTES) {
    return { ok: false, message: "Ukuran dokumen verifikasi maksimal 5 MB." };
  }
  // PDF: %PDF-
  if (
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { ok: true, ext: "pdf", mime: "application/pdf" };
  }
  // JPEG
  if (
    bytes.byteLength >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { ok: true, ext: "jpg", mime: "image/jpeg" };
  }
  // PNG
  if (
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { ok: true, ext: "png", mime: "image/png" };
  }
  return {
    ok: false,
    message: "Dokumen verifikasi harus berupa berkas PDF, JPEG, atau PNG asli.",
  };
}

export interface PublicPractitionerSummary {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly type_label: string;
  readonly description: string;
  readonly region: string;
  readonly expertise: string;
  readonly community_name: string | null;
  readonly experience_summary: string | null;
  readonly verified: boolean;
  readonly is_demo: boolean;
  readonly avatar_url: string | null;
  readonly regeneration_count: number;
  readonly workshop_count: number;
  readonly average_rating: number | null;
  readonly review_count: number;
}

export interface PublicPractitionerDetail extends PublicPractitionerSummary {
  readonly cultures: Array<{
    readonly id: string;
    readonly slug: string;
    readonly name: string;
  }>;
  readonly regeneration_programs: Array<{
    readonly id: string;
    readonly slug: string;
    readonly title: string;
    readonly summary: string;
    readonly duration_weeks: number;
    readonly region: string;
    readonly is_demo: boolean;
  }>;
  readonly workshops: Array<{
    readonly id: string;
    readonly slug: string;
    readonly title: string;
    readonly summary: string;
    readonly price: number;
    readonly region: string;
    readonly is_demo: boolean;
  }>;
  readonly reviews: Array<{
    readonly id: string;
    readonly rating: number;
    readonly comment: string | null;
    readonly created_at: string;
    readonly reviewer_name: string;
    readonly program_title: string;
  }>;
}

export interface OwnPartnerApplicationStatus {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly type_label: string;
  readonly description: string | null;
  readonly region: string;
  readonly expertise: string;
  readonly status: string;
  readonly status_label: string;
  readonly has_verification_document: boolean;
  readonly verification_status: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}
