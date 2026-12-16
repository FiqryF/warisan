import type {
  BookingStatus,
  TicketStatus,
  TransactionStatus,
  WorkshopMeta,
  WorkshopSourceRef,
} from "./schemas";

const WORKSHOP_META_PREFIX = "<!-- warisan-workshop-meta";
const WORKSHOP_META_END = "-->";

export const WORKSHOP_HOLD_MINUTES = 15;
export const ATTENDANCE_EARLY_HOURS = 2;
export const ATTENDANCE_LATE_HOURS = 1;
export const WARISAN_ORDER_PREFIX = "WARISAN-";

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );
}

function normalizeSources(value: unknown): WorkshopSourceRef[] {
  if (!Array.isArray(value)) return [];
  const results: WorkshopSourceRef[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    if (
      typeof record.title === "string" &&
      typeof record.publisher === "string" &&
      typeof record.url === "string"
    ) {
      results.push({
        title: record.title,
        publisher: record.publisher,
        url: record.url,
        accessed_at:
          typeof record.accessed_at === "string"
            ? record.accessed_at
            : undefined,
      });
    }
  }
  return results;
}

export function extractWorkshopMeta(
  rawDescription: string | null | undefined,
  fallbackId: string,
  fallbackPrice = 0,
): { summary: string; meta: WorkshopMeta } {
  const source = rawDescription ?? "";
  const startIdx = source.indexOf(WORKSHOP_META_PREFIX);
  const endIdx =
    startIdx >= 0
      ? source.indexOf(
          WORKSHOP_META_END,
          startIdx + WORKSHOP_META_PREFIX.length,
        )
      : -1;

  const fallbackMeta: WorkshopMeta = {
    slug: fallbackId,
    category: "Pengalaman Budaya",
    region: "Indonesia",
    duration_hours: 2,
    price: fallbackPrice,
    demo_label: "Workshop Demonstrasi",
    payment_notice:
      fallbackPrice > 0 ? "Pembayaran Simulasi — Midtrans Sandbox" : null,
    photo: null,
    photo_alt: null,
    activities: [],
    requirements: [],
    expected_outcome: null,
    safety_note: null,
    sources: [],
  };

  if (startIdx < 0 || endIdx < 0) {
    return { summary: source.trim(), meta: fallbackMeta };
  }

  const summary = source.slice(0, startIdx).trim();
  const rawPayload = source
    .slice(startIdx + WORKSHOP_META_PREFIX.length, endIdx)
    .trim();
  const jsonSlice = rawPayload.startsWith(":")
    ? rawPayload.slice(1).trim()
    : rawPayload;

  try {
    const parsed: unknown = JSON.parse(jsonSlice);
    if (typeof parsed !== "object" || parsed === null) {
      return { summary, meta: fallbackMeta };
    }
    const rec = parsed as Record<string, unknown>;
    const price =
      typeof rec.price === "number" && Number.isFinite(rec.price)
        ? Math.max(0, Math.trunc(rec.price))
        : fallbackPrice;
    return {
      summary,
      meta: {
        slug:
          typeof rec.slug === "string" && rec.slug.trim().length > 0
            ? rec.slug.trim()
            : fallbackId,
        category:
          typeof rec.category === "string" && rec.category.trim().length > 0
            ? rec.category.trim()
            : fallbackMeta.category,
        region:
          typeof rec.region === "string" && rec.region.trim().length > 0
            ? rec.region.trim()
            : fallbackMeta.region,
        duration_hours:
          typeof rec.duration_hours === "number" && rec.duration_hours > 0
            ? rec.duration_hours
            : 2,
        price,
        demo_label:
          typeof rec.demo_label === "string" && rec.demo_label.trim().length > 0
            ? rec.demo_label.trim()
            : "Workshop Demonstrasi",
        payment_notice:
          typeof rec.payment_notice === "string" &&
          rec.payment_notice.trim().length > 0
            ? rec.payment_notice.trim()
            : null,
        photo:
          typeof rec.photo === "string" && rec.photo.trim().length > 0
            ? rec.photo.trim()
            : null,
        photo_alt:
          typeof rec.photo_alt === "string" && rec.photo_alt.trim().length > 0
            ? rec.photo_alt.trim()
            : null,
        activities: normalizeStringArray(rec.activities),
        requirements: normalizeStringArray(rec.requirements),
        expected_outcome:
          typeof rec.expected_outcome === "string" &&
          rec.expected_outcome.trim().length > 0
            ? rec.expected_outcome.trim()
            : null,
        safety_note:
          typeof rec.safety_note === "string" &&
          rec.safety_note.trim().length > 0
            ? rec.safety_note.trim()
            : null,
        sources: normalizeSources(rec.sources),
      },
    };
  } catch {
    return { summary, meta: fallbackMeta };
  }
}

export function formatRupiah(amount: number): string {
  const safeAmount = Math.max(0, Math.trunc(amount));
  if (safeAmount === 0) return "Gratis";
  return `Rp${new Intl.NumberFormat("id-ID").format(safeAmount)}`;
}

export function computeSessionAvailability(
  capacity: number,
  occupiedSeats: number,
  startsAtIso: string,
  now: Date = new Date(),
) {
  const safeCapacity = Math.max(0, Math.trunc(capacity));
  const safeOccupied = Math.max(0, Math.trunc(occupiedSeats));
  const remaining = Math.max(0, safeCapacity - safeOccupied);
  const startsAtMs = Date.parse(startsAtIso);
  const isExpired = Number.isNaN(startsAtMs) || startsAtMs <= now.getTime();
  const isFull = remaining <= 0;
  return {
    remaining,
    is_full: isFull,
    is_expired: isExpired,
    can_reserve: !isExpired && !isFull,
  };
}

export function buildMidtransOrderId(
  bookingId: string,
  attemptToken: string,
): string {
  const compactBooking = bookingId.replaceAll("-", "").slice(0, 12);
  const compactAttempt = attemptToken
    .replaceAll(/[^A-Za-z0-9]/g, "")
    .slice(0, 10);
  const orderId = `${WARISAN_ORDER_PREFIX}${compactBooking}-${compactAttempt}`;
  if (orderId.length > 50 || !/^WARISAN-[A-Za-z0-9._~-]{6,42}$/.test(orderId)) {
    throw new Error("Generated Midtrans order ID does not satisfy contract.");
  }
  return orderId;
}

export function isWarisanOrderId(orderId: string): boolean {
  return /^WARISAN-[A-Za-z0-9._~-]{6,42}$/.test(orderId);
}

export interface MidtransStatusMapping {
  internalTxStatus: TransactionStatus;
  outcome:
    | "paid"
    | "pending"
    | "failed"
    | "cancelled"
    | "expired"
    | "refunded"
    | "review_required";
  exceptionCode: string | null;
}

export function mapMidtransProviderStatus(
  providerStatus: string | null | undefined,
  fraudStatus?: string | null,
): MidtransStatusMapping {
  const normalizedStatus = (providerStatus ?? "").trim().toLowerCase();
  const normalizedFraud = (fraudStatus ?? "").trim().toLowerCase();

  if (normalizedStatus === "settlement") {
    return {
      internalTxStatus: "confirmed",
      outcome: "paid",
      exceptionCode: null,
    };
  }

  if (normalizedStatus === "capture") {
    if (normalizedFraud === "challenge") {
      return {
        internalTxStatus: "review_required",
        outcome: "review_required",
        exceptionCode: "fraud_challenge",
      };
    }
    if (normalizedFraud === "deny") {
      return {
        internalTxStatus: "failed",
        outcome: "failed",
        exceptionCode: "fraud_deny",
      };
    }
    return {
      internalTxStatus: "confirmed",
      outcome: "paid",
      exceptionCode: null,
    };
  }

  if (normalizedStatus === "pending") {
    return {
      internalTxStatus: "pending",
      outcome: "pending",
      exceptionCode: null,
    };
  }

  if (normalizedStatus === "deny" || normalizedStatus === "failure") {
    return {
      internalTxStatus: "failed",
      outcome: "failed",
      exceptionCode: null,
    };
  }

  if (normalizedStatus === "cancel") {
    return {
      internalTxStatus: "cancelled",
      outcome: "cancelled",
      exceptionCode: null,
    };
  }

  if (normalizedStatus === "expire") {
    return {
      internalTxStatus: "expired",
      outcome: "expired",
      exceptionCode: null,
    };
  }

  if (
    normalizedStatus === "refund" ||
    normalizedStatus === "partial_refund" ||
    normalizedStatus === "chargeback"
  ) {
    return {
      internalTxStatus: "refunded",
      outcome: "refunded",
      exceptionCode: normalizedStatus === "refund" ? null : normalizedStatus,
    };
  }

  return {
    internalTxStatus: "review_required",
    outcome: "review_required",
    exceptionCode: "unknown_provider_status",
  };
}

export function verifyGrossAmountMatches(
  expectedRupiah: number,
  grossAmountRaw: string | null | undefined,
): boolean {
  if (!Number.isInteger(expectedRupiah) || expectedRupiah < 0) return false;
  const trimmed = (grossAmountRaw ?? "").trim();
  if (!/^\d+(?:\.0{1,2})?$/.test(trimmed)) return false;
  const integerPart = trimmed.split(".")[0];
  const parsed = Number.parseInt(integerPart, 10);
  return Number.isSafeInteger(parsed) && parsed === expectedRupiah;
}

export function isWithinAttendanceWindow(
  startsAtIso: string,
  endsAtIso: string,
  now: Date = new Date(),
): {
  allowed: boolean;
  reason: "ok" | "too_early" | "too_late" | "invalid_schedule";
  windowOpensAt: string | null;
  windowClosesAt: string | null;
} {
  const startMs = Date.parse(startsAtIso);
  const endMs = Date.parse(endsAtIso);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return {
      allowed: false,
      reason: "invalid_schedule",
      windowOpensAt: null,
      windowClosesAt: null,
    };
  }
  const openMs = startMs - ATTENDANCE_EARLY_HOURS * 60 * 60 * 1000;
  const closeMs = endMs + ATTENDANCE_LATE_HOURS * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const windowOpensAt = new Date(openMs).toISOString();
  const windowClosesAt = new Date(closeMs).toISOString();

  if (nowMs < openMs) {
    return {
      allowed: false,
      reason: "too_early",
      windowOpensAt,
      windowClosesAt,
    };
  }
  if (nowMs > closeMs) {
    return {
      allowed: false,
      reason: "too_late",
      windowOpensAt,
      windowClosesAt,
    };
  }
  return {
    allowed: true,
    reason: "ok",
    windowOpensAt,
    windowClosesAt,
  };
}

export function formatBookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case "pending":
      return "Menunggu Konfirmasi";
    case "awaiting_payment":
      return "Menunggu Pembayaran";
    case "confirmed":
      return "Terkonfirmasi";
    case "expired":
      return "Kedaluwarsa";
    case "cancelled":
      return "Dibatalkan";
    case "completed":
      return "Hadir / Selesai";
    case "no_show":
      return "Tidak Hadir";
  }
}

export function formatTransactionStatusLabel(
  status: TransactionStatus,
): string {
  switch (status) {
    case "pending":
      return "Menunggu Pembayaran";
    case "under_review":
      return "Dalam Peninjauan";
    case "confirmed":
      return "Lunas Terverifikasi";
    case "rejected":
      return "Ditolak";
    case "failed":
      return "Gagal";
    case "expired":
      return "Kedaluwarsa";
    case "cancelled":
      return "Dibatalkan";
    case "review_required":
      return "Perlu Rekonsiliasi";
    case "refund_pending":
      return "Pengembalian Diproses";
    case "refunded":
      return "Dikembalikan (Provider)";
  }
}

export function formatTicketStatusLabel(status: TicketStatus): string {
  switch (status) {
    case "valid":
      return "Berlaku";
    case "used":
      return "Sudah Check-in";
    case "cancelled":
      return "Dibatalkan";
  }
}

export function formatWorkshopDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

export function formatShortWorkshopDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}
