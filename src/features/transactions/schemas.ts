import { z } from "zod";

export const TRANSACTION_STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Pembayaran",
  paid: "Pembayaran Berhasil",
  failed: "Pembayaran Gagal",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  refunded: "Dana Dikembalikan",
  free_confirmed: "Gratis Terkonfirmasi",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  midtrans_snap: "Midtrans Snap Sandbox",
  bank_transfer: "Transfer Bank (Sandbox)",
  qris: "QRIS (Sandbox)",
  gopay: "GoPay (Sandbox)",
  credit_card: "Kartu (Sandbox)",
  free: "Gratis (Tanpa Pembayaran)",
};

export const transactionListQuerySchema = z.object({
  status: z
    .enum([
      "all",
      "pending",
      "paid",
      "failed",
      "expired",
      "cancelled",
      "refunded",
      "free_confirmed",
    ])
    .default("all"),
  type: z.enum(["all", "free", "paid"]).default("all"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  page_size: z.coerce.number().int().min(1).max(30).default(15),
});

export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>;

export interface UserTransactionItem {
  readonly id: string;
  readonly record_kind: "transaction" | "free_booking";
  readonly booking_id: string;
  readonly workshop_id: string;
  readonly workshop_slug: string;
  readonly workshop_title: string;
  readonly workshop_region: string;
  readonly session_starts_at: string;
  readonly session_ends_at: string | null;
  readonly amount: number;
  readonly is_free: boolean;
  readonly payment_status: string;
  readonly payment_status_label: string;
  readonly booking_status: string;
  readonly payment_method: string;
  readonly payment_method_label: string;
  readonly paid_at: string | null;
  readonly expires_at: string | null;
  readonly created_at: string;
  readonly ticket: {
    readonly id: string;
    readonly ticket_code: string;
    readonly status: string;
  } | null;
}

export function formatSafePaymentMethod(method: string): string {
  const key = method.toLowerCase().trim();
  return PAYMENT_METHOD_LABELS[key] ?? method;
}
