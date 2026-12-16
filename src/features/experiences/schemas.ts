import { z } from "zod";

export const uuidSchema = z.uuid();

export const BOOKING_STATUSES = [
  "pending",
  "awaiting_payment",
  "confirmed",
  "expired",
  "cancelled",
  "completed",
  "no_show",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const TRANSACTION_STATUSES = [
  "pending",
  "under_review",
  "confirmed",
  "rejected",
  "failed",
  "expired",
  "cancelled",
  "review_required",
  "refund_pending",
  "refunded",
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const TICKET_STATUSES = ["valid", "used", "cancelled"] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const workshopListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  culture: z.string().trim().max(120).optional(),
  price_type: z.enum(["all", "free", "paid"]).default("all"),
  availability: z.enum(["all", "available"]).default("all"),
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  sort: z
    .enum(["nearest", "price_asc", "price_desc", "title_asc"])
    .default("nearest"),
  page: z.coerce.number().int().min(1).max(50).default(1),
  page_size: z.coerce.number().int().min(1).max(24).default(12),
});

export type WorkshopListQuery = z.infer<typeof workshopListQuerySchema>;

export const createBookingInputSchema = z.strictObject({
  session_id: uuidSchema,
  quantity: z.literal(1).default(1),
  idempotency_key: z
    .string()
    .trim()
    .min(8)
    .max(80)
    .regex(/^[A-Za-z0-9._:-]+$/)
    .optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export const cancelBookingInputSchema = z.strictObject({
  action: z.literal("cancel"),
  reason: z.string().trim().max(240).optional(),
});

export type CancelBookingInput = z.infer<typeof cancelBookingInputSchema>;

export const midtransWebhookPayloadSchema = z
  .object({
    order_id: z.string().trim().min(1).max(80),
    status_code: z.string().trim().min(1).max(16),
    gross_amount: z.string().trim().min(1).max(32),
    signature_key: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{128}$/),
    transaction_id: z.string().trim().min(1).max(120).optional(),
    transaction_status: z.string().trim().min(1).max(40).optional(),
    fraud_status: z.string().trim().max(40).nullable().optional(),
    payment_type: z.string().trim().max(60).nullable().optional(),
    currency: z.string().trim().max(12).optional(),
  })
  .passthrough();

export type MidtransWebhookPayload = z.infer<
  typeof midtransWebhookPayloadSchema
>;

export const partnerCheckinInputSchema = z
  .strictObject({
    session_id: uuidSchema,
    qr_token: z
      .string()
      .trim()
      .min(16)
      .max(120)
      .regex(/^WRSQR1\.[A-Za-z0-9_-]{32,86}$/)
      .optional(),
    ticket_code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^WRS-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
      .optional(),
  })
  .refine((value) => Boolean(value.qr_token || value.ticket_code), {
    message: "Berikan hasil pindai QR atau kode tiket manual.",
  });

export type PartnerCheckinInput = z.infer<typeof partnerCheckinInputSchema>;

export interface WorkshopSourceRef {
  title: string;
  publisher: string;
  url: string;
  accessed_at?: string;
}

export interface WorkshopMeta {
  slug: string;
  category: string;
  region: string;
  duration_hours: number;
  price: number;
  demo_label: string;
  payment_notice: string | null;
  photo: string | null;
  photo_alt: string | null;
  activities: string[];
  requirements: string[];
  expected_outcome: string | null;
  safety_note: string | null;
  sources: WorkshopSourceRef[];
}

export interface WorkshopSessionSummary {
  id: string;
  program_id: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  occupied_seats: number;
  remaining_seats: number;
  is_full: boolean;
  is_expired: boolean;
  can_reserve: boolean;
  price: number;
  location_name: string | null;
  province: string | null;
  city: string | null;
  location_visibility: "exact" | "approximate" | "region_only";
}

export interface PublicWorkshopSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  region: string;
  duration_hours: number;
  price: number;
  is_free: boolean;
  demo_label: string;
  payment_notice: string | null;
  photo: string | null;
  photo_alt: string | null;
  culture: {
    id: string;
    slug: string;
    name: string;
    province: string | null;
    regeneration_status: "belum_dinilai" | "rendah" | "sedang" | "tinggi";
  };
  organizer: {
    id: string;
    organization_name: string;
    verification_status: string;
    is_demo_partner: boolean;
  };
  next_session: WorkshopSessionSummary | null;
  total_sessions: number;
  available_sessions: number;
  total_remaining_seats: number;
}
