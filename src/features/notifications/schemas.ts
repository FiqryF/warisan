import { z } from "zod";

export const NOTIFICATION_TYPES = [
  "regeneration_applied",
  "regeneration_decision",
  "regeneration_evaluated",
  "regeneration_completed",
  "booking_created",
  "payment_pending",
  "payment_paid",
  "payment_failed",
  "payment_expired",
  "ticket_issued",
  "booking_cancelled",
  "partner_applied",
  "partner_status",
  "review_submitted",
  "system_info",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationItem {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly message: string;
  readonly href: string | null;
  readonly read_at: string | null;
  readonly created_at: string;
}

export const notificationListQuerySchema = z.object({
  filter: z.enum(["all", "unread"]).default("all"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  page_size: z.coerce.number().int().min(1).max(50).default(20),
});

export const notificationIdSchema = z.uuid();

const LINK_MARKER_RE = /\n<!--\s*link:(\/[a-zA-Z0-9/_#?=&-]+)\s*-->$/;

export function embedNotificationLink(
  message: string,
  href?: string | null,
): string {
  const cleanMsg = message.trim();
  if (!href || !href.startsWith("/") || href.startsWith("//")) {
    return cleanMsg;
  }
  return `${cleanMsg}\n<!-- link:${href} -->`;
}

export function extractNotificationLink(rawMessage: string): {
  message: string;
  href: string | null;
} {
  const match = LINK_MARKER_RE.exec(rawMessage);
  if (!match) {
    return { message: rawMessage.trim(), href: null };
  }
  const href = match[1];
  const safeHref = href.startsWith("/") && !href.startsWith("//") ? href : null;
  return {
    message: rawMessage.slice(0, match.index).trim(),
    href: safeHref,
  };
}

export function defaultHrefForNotificationType(type: string): string {
  if (type.startsWith("regeneration_")) return "/aktivitas";
  if (type.startsWith("booking_") || type.startsWith("ticket_"))
    return "/aktivitas";
  if (type.startsWith("payment_")) return "/transaksi";
  if (type.startsWith("partner_")) return "/profil#pengajuan-mitra";
  if (type.startsWith("review_")) return "/aktivitas";
  return "/notifikasi";
}
