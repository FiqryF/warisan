import "server-only";
import {
  catalogueName,
  catalogueRequirements,
  catalogueSummary,
} from "@/features/discovery/catalogue-copy";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import QRCode from "qrcode";
import { parseSupabasePublicEnv } from "@/config/public-env";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { createSystemNotification } from "@/features/notifications/server/service";
import type { Database, Json } from "@/types/database.generated";
import {
  buildMidtransOrderId,
  computeSessionAvailability,
  extractWorkshopMeta,
  formatWorkshopDateTime,
  hasExpiredWorkshopHold,
  isWarisanOrderId,
  mapMidtransProviderStatus,
  verifyGrossAmountMatches,
  WORKSHOP_HOLD_MINUTES,
} from "../engine";
import {
  uuidSchema,
  type BookingStatus,
  type CreateBookingInput,
  type MidtransWebhookPayload,
  type PartnerCheckinInput,
  type PublicWorkshopSummary,
  type TicketStatus,
  type TransactionStatus,
  type WorkshopListQuery,
  type WorkshopMeta,
  type WorkshopSessionSummary,
} from "../schemas";
import {
  deriveOpaqueQrToken,
  generateOrderAttemptSuffix,
  generateTicketCode,
  getMidtransTransport,
  hashOpaqueQrToken,
  parseMidtransServerConfig,
  redactMidtransPayload,
  verifyMidtransWebhookSignature,
} from "./midtrans";

function publicWorkshopClient() {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type HydratedWorkshop = PublicWorkshopSummary & {
  activities: string[];
  requirements: string[];
  expected_outcome: string | null;
  safety_note: string | null;
  sources: WorkshopMeta["sources"];
  sessions: WorkshopSessionSummary[];
};

export interface UserWorkshopBookingView {
  id: string;
  session_id: string;
  workshop_id: string;
  workshop_slug: string;
  workshop_title: string;
  workshop_region: string;
  workshop_category: string;
  workshop_photo: string | null;
  demo_label: string;
  payment_notice: string | null;
  organizer_name: string;
  starts_at: string;
  ends_at: string;
  location_name: string | null;
  city: string | null;
  province: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  is_free: boolean;
  status: BookingStatus;
  expires_at: string | null;
  created_at: string;
  transaction: {
    id: string;
    status: TransactionStatus;
    payment_method: string;
    amount: number;
    paid_at: string | null;
    provider_order_id: string | null;
    provider_status: string | null;
    fraud_status: string | null;
    payment_type: string | null;
    snap_token: string | null;
    snap_redirect_url: string | null;
    exception_code: string | null;
    last_synced_at: string | null;
  } | null;
  ticket: {
    id: string;
    ticket_code: string;
    status: TicketStatus;
    issued_at: string;
    checked_in_at: string | null;
  } | null;
}

export interface TicketDetailView {
  id: string;
  booking_id: string;
  ticket_code: string;
  status: TicketStatus;
  issued_at: string;
  checked_in_at: string | null;
  qr_svg: string;
  qr_token_preview: string;
  participant_name: string;
  workshop: {
    id: string;
    slug: string;
    title: string;
    region: string;
    demo_label: string;
    organizer_name: string;
    starts_at: string;
    ends_at: string;
    location_name: string | null;
    city: string | null;
    province: string | null;
    total_price: number;
    is_free: boolean;
  };
}

export interface PartnerWorkshopSessionView {
  session_id: string;
  workshop_id: string;
  workshop_slug: string;
  workshop_title: string;
  starts_at: string;
  ends_at: string;
  location_name: string | null;
  city: string | null;
  province: string | null;
  capacity: number;
  price: number;
  confirmed_count: number;
  checked_in_count: number;
  awaiting_payment_count: number;
  participants: Array<{
    booking_id: string;
    participant_name: string;
    booking_status: BookingStatus;
    payment_status: TransactionStatus | null;
    ticket_id: string | null;
    ticket_code: string | null;
    ticket_status: TicketStatus | null;
    checked_in_at: string | null;
  }>;
}

export interface WorkshopServiceError {
  ok: false;
  code:
    | "VALIDATION_ERROR"
    | "NOT_FOUND"
    | "FORBIDDEN"
    | "CONFLICT"
    | "CAPACITY_EXCEEDED"
    | "DUPLICATE_BOOKING"
    | "SESSION_EXPIRED"
    | "BOOKING_EXPIRED"
    | "PAYMENT_NOT_CONFIGURED"
    | "PAYMENT_WEBHOOK_REQUIRED"
    | "PAYMENT_PRODUCTION_BLOCKED"
    | "PAYMENT_PROVIDER_ERROR"
    | "INVALID_SIGNATURE"
    | "CANCELLATION_NOT_ALLOWED"
    | "TICKET_NOT_ELIGIBLE"
    | "TICKET_ALREADY_USED"
    | "TICKET_CANCELLED"
    | "TICKET_WRONG_SESSION"
    | "ATTENDANCE_WINDOW_CLOSED"
    | "SERVICE_UNAVAILABLE";
  message: string;
  status: number;
  suggested_session_id?: string;
}

export type WorkshopServiceResult<T> =
  { ok: true; data: T } | WorkshopServiceError;

type RawProgramRow = {
  id: string;
  culture_id: string;
  partner_id: string;
  title: string;
  description: string | null;
  capacity: number;
  status: string;
};

type RawSessionRow = {
  id: string;
  program_id: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  price: number;
  location_name?: string | null;
  province?: string | null;
  city?: string | null;
  location_visibility?: string | null;
};

async function computeOccupiedSeatsBySession(
  sessionIds: string[],
): Promise<Map<string, number>> {
  const occupied = new Map<string, number>();
  if (sessionIds.length === 0) return occupied;

  const admin = createPrivilegedSupabaseClient();
  const { data } = await admin
    .from("bookings")
    .select("session_id, quantity, status, expires_at")
    .in("session_id", sessionIds)
    .in("status", ["pending", "awaiting_payment", "confirmed", "completed"]);

  const nowMs = Date.now();
  for (const row of data ?? []) {
    if (hasExpiredWorkshopHold(row, nowMs)) continue;
    occupied.set(
      row.session_id,
      (occupied.get(row.session_id) ?? 0) + Math.max(1, Number(row.quantity)),
    );
  }
  return occupied;
}

function hydrateSessionsForProgram(
  programId: string,
  rawSessions: RawSessionRow[],
  occupiedMap: Map<string, number>,
  now: Date,
): WorkshopSessionSummary[] {
  return rawSessions
    .filter((row) => row.program_id === programId)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map((row) => {
      const occupiedSeats = occupiedMap.get(row.id) ?? 0;
      const availability = computeSessionAvailability(
        Number(row.capacity),
        occupiedSeats,
        row.starts_at,
        now,
      );
      const visibility =
        row.location_visibility === "exact" ||
        row.location_visibility === "approximate" ||
        row.location_visibility === "region_only"
          ? row.location_visibility
          : "approximate";
      return {
        id: row.id,
        program_id: row.program_id,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        capacity: Number(row.capacity),
        occupied_seats: occupiedSeats,
        remaining_seats: availability.remaining,
        is_full: availability.is_full,
        is_expired: availability.is_expired,
        can_reserve: availability.can_reserve,
        price: Number(row.price),
        location_name: row.location_name ?? null,
        province: row.province ?? null,
        city: row.city ?? null,
        location_visibility: visibility,
      };
    });
}

function mapRegenerationStatus(
  status: string | null | undefined,
): "belum_dinilai" | "rendah" | "sedang" | "tinggi" {
  if (status === "rendah" || status === "sedang" || status === "tinggi") {
    return status;
  }
  return "belum_dinilai";
}

async function loadPublicSessionLocations(sessionIds: string[]): Promise<
  Map<
    string,
    {
      location_name: string | null;
      province: string | null;
      city: string | null;
      location_visibility: string | null;
    }
  >
> {
  const map = new Map<
    string,
    {
      location_name: string | null;
      province: string | null;
      city: string | null;
      location_visibility: string | null;
    }
  >();
  if (sessionIds.length === 0) return map;

  const admin = createPrivilegedSupabaseClient();
  const { data } = await admin
    .from("program_sessions")
    .select("id, location_name, province, city, location_visibility")
    .in("id", sessionIds)
    .eq("location_visibility", "public");

  for (const row of data ?? []) {
    map.set(row.id, {
      location_name: row.location_name,
      province: row.province,
      city: row.city,
      location_visibility: row.location_visibility,
    });
  }
  return map;
}

const loadAllPublishedWorkshopsUncached = async (
  authenticatedClient?: SupabaseClient<Database>,
): Promise<HydratedWorkshop[]> => {
  const client = authenticatedClient ?? publicWorkshopClient();
  const { data: programs, error } = await client
    .from("programs")
    .select("id, culture_id, partner_id, title, description, capacity, status")
    .eq("type", "experience")
    .eq("status", "published");

  if (error || !programs || programs.length === 0) return [];

  const programIds = programs.map((p) => p.id);
  const cultureIds = Array.from(new Set(programs.map((p) => p.culture_id)));
  const partnerIds = Array.from(new Set(programs.map((p) => p.partner_id)));

  const [sessionsRes, culturesRes, partnersRes, assessmentsRes] =
    await Promise.all([
      client
        .from("program_sessions")
        .select("id, program_id, starts_at, ends_at, capacity, price")
        .in("program_id", programIds),
      client
        .from("cultures")
        .select("id, slug, name")
        .in("id", cultureIds)
        .eq("status", "published"),
      client
        .from("partners")
        .select("id, name, status")
        .in("id", partnerIds)
        .eq("status", "verified"),
      client
        .from("regeneration_needs")
        .select("culture_id, priority_level")
        .in("culture_id", cultureIds)
        .eq("status", "published"),
    ]);

  const baseSessions = (sessionsRes.data ?? []) as RawSessionRow[];
  const sessionIds = baseSessions.map((s) => s.id);
  const [occupiedMap, publicLocations] = await Promise.all([
    computeOccupiedSeatsBySession(sessionIds),
    loadPublicSessionLocations(sessionIds),
  ]);
  const rawSessions: RawSessionRow[] = baseSessions.map((s) => {
    const loc = publicLocations.get(s.id);
    return {
      ...s,
      location_name: loc?.location_name ?? s.location_name ?? null,
      province: loc?.province ?? s.province ?? null,
      city: loc?.city ?? s.city ?? null,
      location_visibility:
        loc?.location_visibility ?? s.location_visibility ?? "approximate",
    };
  });

  const cultureMap = new Map((culturesRes.data ?? []).map((c) => [c.id, c]));
  const partnerMap = new Map((partnersRes.data ?? []).map((p) => [p.id, p]));
  const assessmentMap = new Map(
    (assessmentsRes.data ?? []).map((a) => [a.culture_id, a.priority_level]),
  );

  const now = new Date();
  const hydrated: HydratedWorkshop[] = [];

  for (const prog of programs as RawProgramRow[]) {
    const culture = cultureMap.get(prog.culture_id);
    const partner = partnerMap.get(prog.partner_id);
    if (!culture || !partner) continue;

    const sessions = hydrateSessionsForProgram(
      prog.id,
      rawSessions,
      occupiedMap,
      now,
    );
    const firstSessionPrice = sessions[0]?.price ?? 0;
    const { summary, meta } = extractWorkshopMeta(
      prog.description,
      prog.id,
      firstSessionPrice,
    );
    const authoritativePrice = sessions[0]?.price ?? meta.price;
    const availableSessions = sessions.filter((s) => s.can_reserve);
    const nextSession = availableSessions[0] ?? sessions[0] ?? null;
    const totalRemaining = availableSessions.reduce(
      (sum, item) => sum + item.remaining_seats,
      0,
    );

    hydrated.push({
      id: prog.id,
      slug: meta.slug,
      title: prog.title,
      summary: catalogueSummary(summary),
      category: meta.category,
      region: meta.region,
      duration_hours: meta.duration_hours,
      price: authoritativePrice,
      is_free: authoritativePrice === 0,
      demo_label: meta.demo_label,
      payment_notice:
        authoritativePrice > 0
          ? (meta.payment_notice ?? "Pembayaran Simulasi — Midtrans Sandbox")
          : null,
      photo: meta.photo,
      photo_alt: meta.photo_alt,
      culture: {
        id: culture.id,
        slug: culture.slug,
        name: culture.name,
        province: meta.region,
        regeneration_status: mapRegenerationStatus(
          assessmentMap.get(culture.id),
        ),
      },
      organizer: {
        id: partner.id,
        organization_name: catalogueName(partner.name),
        verification_status: partner.status,
        is_demo_partner: partner.name.toLowerCase().includes("demo"),
      },
      next_session: nextSession,
      total_sessions: sessions.length,
      available_sessions: availableSessions.length,
      total_remaining_seats: totalRemaining,
      activities: meta.activities,
      requirements: catalogueRequirements(meta.requirements),
      expected_outcome: meta.expected_outcome,
      safety_note: meta.safety_note,
      sources: meta.sources,
      sessions,
    });
  }

  return hydrated;
};

export const loadAllPublishedWorkshops = cache(
  loadAllPublishedWorkshopsUncached,
);

function matchesSearchQuery(
  item: HydratedWorkshop,
  queryText: string | undefined,
): boolean {
  if (!queryText) return true;
  const needle = queryText.toLowerCase();
  const haystack = [
    item.title,
    item.summary,
    item.category,
    item.region,
    item.culture.name,
    item.organizer.organization_name,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

function matchesDateRange(
  item: HydratedWorkshop,
  dateFrom: string | undefined,
  dateTo: string | undefined,
): boolean {
  if (!dateFrom && !dateTo) return true;
  const fromMs = dateFrom
    ? Date.parse(`${dateFrom}T00:00:00Z`)
    : Number.NEGATIVE_INFINITY;
  const toMs = dateTo
    ? Date.parse(`${dateTo}T23:59:59Z`)
    : Number.POSITIVE_INFINITY;
  return item.sessions.some((s) => {
    const startMs = Date.parse(s.starts_at);
    return startMs >= fromMs && startMs <= toMs;
  });
}

function matchesPriceType(
  item: HydratedWorkshop,
  priceType: WorkshopListQuery["price_type"],
): boolean {
  if (priceType === "free") return item.is_free;
  if (priceType === "paid") return !item.is_free;
  return true;
}

function matchesWorkshopFilters(
  item: HydratedWorkshop,
  query: WorkshopListQuery,
): boolean {
  if (!matchesSearchQuery(item, query.q)) return false;
  if (
    query.category &&
    item.category.toLowerCase() !== query.category.toLowerCase()
  ) {
    return false;
  }
  if (
    query.region &&
    !item.region.toLowerCase().includes(query.region.toLowerCase())
  ) {
    return false;
  }
  if (query.culture && item.culture.slug !== query.culture) return false;
  if (!matchesPriceType(item, query.price_type)) return false;
  if (query.availability === "available" && item.available_sessions === 0) {
    return false;
  }
  return matchesDateRange(item, query.date_from, query.date_to);
}

function sortWorkshops(
  items: HydratedWorkshop[],
  sort: WorkshopListQuery["sort"],
): HydratedWorkshop[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sort === "price_asc") {
      return a.price - b.price || a.title.localeCompare(b.title, "id");
    }
    if (sort === "price_desc") {
      return b.price - a.price || a.title.localeCompare(b.title, "id");
    }
    if (sort === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    const aTime = a.next_session?.starts_at ?? "9999-12-31T00:00:00Z";
    const bTime = b.next_session?.starts_at ?? "9999-12-31T00:00:00Z";
    return aTime.localeCompare(bTime) || a.title.localeCompare(b.title, "id");
  });
  return copy;
}

export async function listPublishedWorkshops(
  query: WorkshopListQuery,
  authenticatedClient?: SupabaseClient<Database>,
) {
  const all = await loadAllPublishedWorkshopsUncached(authenticatedClient);
  const categories = Array.from(new Set(all.map((w) => w.category))).sort(
    (a, b) => a.localeCompare(b, "id"),
  );
  const regions = Array.from(new Set(all.map((w) => w.region))).sort((a, b) =>
    a.localeCompare(b, "id"),
  );

  const filtered = sortWorkshops(
    all.filter((item) => matchesWorkshopFilters(item, query)),
    query.sort,
  );
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / query.page_size));
  const safePage = Math.min(query.page, totalPages);
  const offset = (safePage - 1) * query.page_size;
  const items = filtered.slice(offset, offset + query.page_size);

  return {
    items,
    pagination: {
      page: safePage,
      page_size: query.page_size,
      total,
      total_pages: totalPages,
    },
    facets: {
      categories,
      regions,
      total_free: all.filter((w) => w.is_free).length,
      total_paid: all.filter((w) => !w.is_free).length,
    },
  };
}

export async function readPublishedWorkshopByIdOrSlug(
  idOrSlug: string,
  authenticatedClient?: SupabaseClient<Database>,
): Promise<HydratedWorkshop | null> {
  const all = await loadAllPublishedWorkshopsUncached(authenticatedClient);
  const isUuid = uuidSchema.safeParse(idOrSlug).success;
  return (
    all.find((item) =>
      isUuid ? item.id === idOrSlug : item.slug === idOrSlug,
    ) ?? null
  );
}

export async function listWorkshopsByCultureId(
  cultureId: string,
): Promise<PublicWorkshopSummary[]> {
  const all = await loadAllPublishedWorkshops();
  return all.filter((item) => item.culture.id === cultureId);
}

export async function readPublicLandingWorkshops(
  limit = 6,
): Promise<PublicWorkshopSummary[]> {
  const all = await loadAllPublishedWorkshops();
  return sortWorkshops(all, "nearest").slice(0, limit);
}

function mapReserveBookingRpcError(message: string): WorkshopServiceError {
  const lower = message.toLowerCase();
  if (
    lower.includes("duplicate") ||
    lower.includes("bookings_active_session_user_uidx") ||
    lower.includes("idempotency payload conflict")
  ) {
    return {
      ok: false,
      code: "DUPLICATE_BOOKING",
      message:
        "Anda sudah memiliki reservasi aktif untuk sesi workshop ini. Periksa halaman reservasi Anda.",
      status: 409,
    };
  }
  if (lower.includes("capacity exceeded")) {
    return {
      ok: false,
      code: "CAPACITY_EXCEEDED",
      message:
        "Kuota peserta untuk sesi workshop ini sudah penuh. Silakan pilih sesi lain yang tersedia.",
      status: 409,
    };
  }
  if (
    lower.includes("session_expired") ||
    lower.includes("invalid booking price, actor, state or hold")
  ) {
    return {
      ok: false,
      code: "SESSION_EXPIRED",
      message:
        "Sesi workshop yang dipilih sudah dimulai, tidak aktif, atau telah berlalu.",
      status: 409,
    };
  }
  if (lower.includes("unknown session") || lower.includes("not_found")) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Sesi workshop tidak ditemukan atau belum dipublikasikan.",
      status: 404,
    };
  }
  return {
    ok: false,
    code: "CONFLICT",
    message: "Reservasi workshop tidak dapat diproses saat ini.",
    status: 409,
  };
}

function buildFirstRowLookup<T, K>(
  rows: readonly T[] | null | undefined,
  getKey: (row: T) => K,
): Map<K, T> {
  const map = new Map<K, T>();
  for (const row of rows ?? []) {
    const key = getKey(row);
    if (!map.has(key)) {
      map.set(key, row);
    }
  }
  return map;
}

function buildSessionLookup(
  allWorkshops: readonly HydratedWorkshop[],
): Map<
  string,
  { workshop: HydratedWorkshop; session: WorkshopSessionSummary }
> {
  const sessionLookup = new Map<
    string,
    { workshop: HydratedWorkshop; session: WorkshopSessionSummary }
  >();
  for (const w of allWorkshops) {
    for (const s of w.sessions) {
      sessionLookup.set(s.id, { workshop: w, session: s });
    }
  }
  return sessionLookup;
}

function buildBookingTransactionView(
  tx: {
    id: string;
    status: string;
    payment_method: string;
    amount: number;
    paid_at: string | null;
  } | null,
  mp: {
    provider_order_id: string;
    provider_status: string;
    fraud_status: string | null;
    payment_type: string | null;
    snap_token: string | null;
    snap_redirect_url: string | null;
    exception_code: string | null;
    last_synced_at: string | null;
  } | null,
): UserWorkshopBookingView["transaction"] {
  if (!tx) return null;
  return {
    id: tx.id,
    status: tx.status as TransactionStatus,
    payment_method: tx.payment_method,
    amount: Number(tx.amount),
    paid_at: tx.paid_at,
    provider_order_id: mp?.provider_order_id ?? null,
    provider_status: mp?.provider_status ?? null,
    fraud_status: mp?.fraud_status ?? null,
    payment_type: mp?.payment_type ?? null,
    snap_token: mp?.snap_token ?? null,
    snap_redirect_url: mp?.snap_redirect_url ?? null,
    exception_code: mp?.exception_code ?? null,
    last_synced_at: mp?.last_synced_at ?? null,
  };
}

function buildBookingTicketView(
  ticket: {
    id: string;
    ticket_code: string;
    status: string;
    issued_at: string;
    checked_in_at: string | null;
  } | null,
): UserWorkshopBookingView["ticket"] {
  if (!ticket) return null;
  return {
    id: ticket.id,
    ticket_code: ticket.ticket_code,
    status: ticket.status as TicketStatus,
    issued_at: ticket.issued_at,
    checked_in_at: ticket.checked_in_at,
  };
}

async function hydrateBookingsFromRows(
  bookingRows: Array<{
    id: string;
    session_id: string;
    user_id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    status: string;
    expires_at: string | null;
    created_at: string;
  }>,
): Promise<UserWorkshopBookingView[]> {
  if (bookingRows.length === 0) return [];

  const admin = createPrivilegedSupabaseClient();
  const bookingIds = bookingRows.map((b) => b.id);
  const allWorkshops = await loadAllPublishedWorkshopsUncached(admin);
  const sessionLookup = buildSessionLookup(allWorkshops);

  const [txRes, mpRes, ticketRes] = await Promise.all([
    admin
      .from("transactions")
      .select(
        "id, booking_id, status, payment_method, amount, paid_at, created_at",
      )
      .in("booking_id", bookingIds)
      .order("created_at", { ascending: false }),
    admin
      .from("midtrans_payments")
      .select(
        "transaction_id, booking_id, provider_order_id, provider_status, fraud_status, payment_type, snap_token, snap_redirect_url, exception_code, last_synced_at, created_at",
      )
      .in("booking_id", bookingIds)
      .order("created_at", { ascending: false }),
    admin
      .from("workshop_tickets")
      .select("id, booking_id, ticket_code, status, issued_at, checked_in_at")
      .in("booking_id", bookingIds),
  ]);

  const txByBooking = buildFirstRowLookup(txRes.data, (tx) => tx.booking_id);
  const mpByTx = buildFirstRowLookup(mpRes.data, (mp) => mp.transaction_id);
  const ticketByBooking = new Map(
    (ticketRes.data ?? []).map((t) => [t.booking_id, t]),
  );

  const views: UserWorkshopBookingView[] = [];
  for (const row of bookingRows) {
    const linked = sessionLookup.get(row.session_id);
    if (!linked) continue;

    const tx = txByBooking.get(row.id) ?? null;
    const mp = tx ? (mpByTx.get(tx.id) ?? null) : null;
    const ticket = ticketByBooking.get(row.id) ?? null;

    views.push({
      id: row.id,
      session_id: row.session_id,
      workshop_id: linked.workshop.id,
      workshop_slug: linked.workshop.slug,
      workshop_title: linked.workshop.title,
      workshop_region: linked.workshop.region,
      workshop_category: linked.workshop.category,
      workshop_photo: linked.workshop.photo,
      demo_label: linked.workshop.demo_label,
      payment_notice: linked.workshop.payment_notice,
      organizer_name: linked.workshop.organizer.organization_name,
      starts_at: linked.session.starts_at,
      ends_at: linked.session.ends_at,
      location_name: linked.session.location_name,
      city: linked.session.city,
      province: linked.session.province,
      quantity: Number(row.quantity),
      unit_price: Number(row.unit_price),
      total_price: Number(row.total_price),
      is_free: Number(row.total_price) === 0,
      status: row.status as BookingStatus,
      expires_at: row.expires_at,
      created_at: row.created_at,
      transaction: buildBookingTransactionView(tx, mp),
      ticket: buildBookingTicketView(ticket),
    });
  }

  return views;
}

export async function listUserWorkshopBookings(
  userClient: SupabaseClient<Database>,
  userId: string,
): Promise<UserWorkshopBookingView[]> {
  const { data, error } = await userClient
    .from("bookings")
    .select(
      "id, session_id, user_id, quantity, unit_price, total_price, status, expires_at, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return hydrateBookingsFromRows(data);
}

export async function readUserWorkshopBookingById(
  userClient: SupabaseClient<Database>,
  userId: string,
  bookingId: string,
): Promise<UserWorkshopBookingView | null> {
  const { data, error } = await userClient
    .from("bookings")
    .select(
      "id, session_id, user_id, quantity, unit_price, total_price, status, expires_at, created_at",
    )
    .eq("id", bookingId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  const hydrated = await hydrateBookingsFromRows([data]);
  return hydrated[0] ?? null;
}

export async function createWorkshopBookingForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  input: CreateBookingInput,
): Promise<WorkshopServiceResult<UserWorkshopBookingView>> {
  const admin = createPrivilegedSupabaseClient();
  const holdUntil = new Date(
    Date.now() + WORKSHOP_HOLD_MINUTES * 60 * 1000,
  ).toISOString();
  const retryKey = input.idempotency_key?.trim() || `bk-${randomUUID()}`;

  const { data: bookingId, error } = await admin.rpc(
    "warisan_reserve_workshop_booking",
    {
      p_actor: userId,
      p_session_id: input.session_id,
      p_quantity: input.quantity,
      p_retry_key: retryKey,
      p_hold_until: holdUntil,
    },
  );

  if (error || !bookingId) {
    return mapReserveBookingRpcError(error?.message ?? "CONFLICT");
  }

  const bookingView = await readUserWorkshopBookingById(
    userClient,
    userId,
    bookingId,
  );
  if (!bookingView) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Reservasi tersimpan namun gagal memuat detailnya.",
      status: 503,
    };
  }

  if (
    bookingView.is_free &&
    bookingView.status === "confirmed" &&
    !bookingView.ticket
  ) {
    const ticketCode = generateTicketCode();
    const qrToken = deriveOpaqueQrToken(bookingId, ticketCode);
    const qrHash = hashOpaqueQrToken(qrToken);
    await admin.rpc("warisan_issue_workshop_ticket", {
      p_booking_id: bookingId,
      p_ticket_code: ticketCode,
      p_qr_token_hash: qrHash,
    });
    const refreshed = await readUserWorkshopBookingById(
      userClient,
      userId,
      bookingId,
    );
    if (refreshed) {
      await createSystemNotification({
        userId,
        type: refreshed.ticket ? "ticket_issued" : "booking_created",
        title: refreshed.ticket
          ? `Reservasi & E-Tiket "${refreshed.workshop_title}" Terbit`
          : `Reservasi "${refreshed.workshop_title}" Terkonfirmasi`,
        message: refreshed.ticket
          ? "Reservasi workshop gratis Anda telah dikonfirmasi dan E-Tiket QR siap digunakan."
          : "Reservasi workshop gratis Anda telah dikonfirmasi. E-Tiket belum tersedia.",
        href: refreshed.ticket
          ? `/workshop/tiket/${refreshed.ticket.id}`
          : `/workshop/reservasi/${refreshed.id}`,
      });
      return { ok: true, data: refreshed };
    }
  }

  await createSystemNotification({
    userId,
    type: bookingView.is_free ? "booking_created" : "payment_pending",
    title: bookingView.is_free
      ? `Reservasi "${bookingView.workshop_title}" Berhasil`
      : `Menunggu Pembayaran "${bookingView.workshop_title}"`,
    message: bookingView.is_free
      ? "Reservasi workshop Anda telah tercatat."
      : "Kursi ditahan sementara. Selesaikan pembayaran melalui Midtrans Sandbox sebelum batas waktu berakhir.",
    href: `/workshop/reservasi/${bookingView.id}`,
  });

  return { ok: true, data: bookingView };
}

function validateBookingPayableState(
  booking: UserWorkshopBookingView,
): WorkshopServiceError | null {
  if (booking.is_free) {
    return {
      ok: false,
      code: "CONFLICT",
      message:
        "Workshop gratis terkonfirmasi otomatis tanpa memerlukan pembayaran Midtrans.",
      status: 409,
    };
  }
  if (booking.status === "confirmed" || booking.status === "completed") {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Reservasi ini sudah terkonfirmasi lunas.",
      status: 409,
    };
  }
  if (booking.status === "expired" || booking.status === "cancelled") {
    return {
      ok: false,
      code: "BOOKING_EXPIRED",
      message:
        "Batas waktu reservasi telah berakhir atau dibatalkan. Buat reservasi baru pada sesi yang tersedia.",
      status: 409,
    };
  }
  if (booking.expires_at && Date.parse(booking.expires_at) <= Date.now()) {
    return {
      ok: false,
      code: "BOOKING_EXPIRED",
      message:
        "Batas waktu penahanan kursi (15 menit) telah berakhir. Periksa status pembayaran atau buat reservasi baru.",
      status: 409,
    };
  }
  return null;
}

function getReusablePendingSnap(booking: UserWorkshopBookingView): {
  snap_token: string;
  snap_redirect_url: string;
  provider_order_id: string;
} | null {
  const tx = booking.transaction;
  if (
    tx?.status !== "pending" ||
    !tx.provider_order_id ||
    !tx.snap_token ||
    !tx.snap_redirect_url
  ) {
    return null;
  }
  return {
    snap_token: tx.snap_token,
    snap_redirect_url: tx.snap_redirect_url,
    provider_order_id: tx.provider_order_id,
  };
}

export async function initializeWorkshopPaymentForUser(params: {
  userClient: SupabaseClient<Database>;
  userId: string;
  userEmail: string;
  userName: string;
  bookingId: string;
  appOrigin: string;
  allowWithoutWebhookOverride?: boolean;
}): Promise<
  WorkshopServiceResult<{
    booking: UserWorkshopBookingView;
    snap_token: string;
    snap_redirect_url: string;
    provider_order_id: string;
    reused: boolean;
  }>
> {
  const booking = await readUserWorkshopBookingById(
    params.userClient,
    params.userId,
    params.bookingId,
  );
  if (!booking) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Reservasi workshop tidak ditemukan.",
      status: 404,
    };
  }

  const invalidState = validateBookingPayableState(booking);
  if (invalidState) return invalidState;

  const configResult = parseMidtransServerConfig();
  if (!configResult.ready) {
    const code =
      configResult.reason === "PRODUCTION_BLOCKED"
        ? "PAYMENT_PRODUCTION_BLOCKED"
        : "PAYMENT_NOT_CONFIGURED";
    return {
      ok: false,
      code,
      message: "Pembayaran sementara tidak tersedia.",
      status: 503,
    };
  }

  if (
    !configResult.webhookOverrideConfigured &&
    !params.allowWithoutWebhookOverride
  ) {
    return {
      ok: false,
      code: "PAYMENT_WEBHOOK_REQUIRED",
      message: "Pembayaran sementara tidak tersedia. Coba lagi nanti.",
      status: 503,
    };
  }

  const reusable = getReusablePendingSnap(booking);
  if (reusable) {
    return {
      ok: true,
      data: {
        booking,
        ...reusable,
        reused: true,
      },
    };
  }

  const admin = createPrivilegedSupabaseClient();
  const existingOrderId = booking.transaction?.provider_order_id ?? null;
  const orderId =
    existingOrderId ??
    buildMidtransOrderId(booking.id, generateOrderAttemptSuffix());

  const { error: initErr } = await admin.rpc("warisan_init_midtrans_payment", {
    p_actor: params.userId,
    p_booking_id: booking.id,
    p_order_id: orderId,
    p_retry_key: `snap:${booking.id}`,
  });

  if (initErr) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Gagal menginisialisasi catatan transaksi Midtrans.",
      status: 409,
    };
  }

  const transport = getMidtransTransport();
  try {
    const snap = await transport.createSnapTransaction(
      {
        orderId,
        grossAmount: booking.total_price,
        sessionId: booking.session_id,
        workshopTitle: booking.workshop_title,
        customerName: params.userName || "Peserta WARISAN",
        customerEmail: params.userEmail,
        finishUrl: `${params.appOrigin}/workshop/reservasi/${booking.id}?midtrans_return=finish`,
      },
      configResult.config,
    );

    await admin.rpc("warisan_init_midtrans_payment", {
      p_actor: params.userId,
      p_booking_id: booking.id,
      p_order_id: orderId,
      p_retry_key: `snap:${booking.id}`,
      p_snap_token: snap.token,
      p_snap_redirect_url: snap.redirect_url,
    });

    const refreshed = await readUserWorkshopBookingById(
      params.userClient,
      params.userId,
      booking.id,
    );

    return {
      ok: true,
      data: {
        booking: refreshed ?? booking,
        snap_token: snap.token,
        snap_redirect_url: snap.redirect_url,
        provider_order_id: orderId,
        reused: false,
      },
    };
  } catch {
    // Timeout / network failure recovery: verify authoritative status before failing
    const recovered = await transport
      .fetchTransactionStatus(orderId, configResult.config)
      .catch(() => null);
    if (recovered) {
      await reconcileOrderWithMidtransStatus(orderId, recovered);
    }
    return {
      ok: false,
      code: "PAYMENT_PROVIDER_ERROR",
      message: "Pembayaran belum dapat dimulai. Coba lagi.",
      status: 502,
    };
  }
}

async function notifyPaymentReconciliation(
  userId: string,
  bookingId: string,
  orderId: string,
  internalTxStatus: string,
) {
  if (internalTxStatus === "confirmed") {
    await createSystemNotification({
      userId,
      type: "payment_paid",
      title: "Pembayaran Workshop Berhasil & E-Tiket Terbit",
      message: `Pembayaran pesanan ${orderId} telah terkonfirmasi. E-Tiket QR Anda siap dibuka di halaman reservasi atau riwayat transaksi.`,
      href: `/workshop/reservasi/${bookingId}`,
    });
    return;
  }
  if (internalTxStatus === "expired") {
    await createSystemNotification({
      userId,
      type: "payment_expired",
      title: "Batas Waktu Pembayaran Workshop Berakhir",
      message: `Pesanan ${orderId} kedaluwarsa sebelum pembayaran selesai. Anda dapat membuat reservasi baru bila kursi masih tersedia.`,
      href: `/workshop/reservasi/${bookingId}`,
    });
    return;
  }
  if (internalTxStatus === "failed" || internalTxStatus === "cancelled") {
    await createSystemNotification({
      userId,
      type: "payment_failed",
      title: "Pembayaran Workshop Tidak Berhasil",
      message: `Status pembayaran pesanan ${orderId} tercatat gagal atau dibatalkan.`,
      href: `/workshop/reservasi/${bookingId}`,
    });
  }
}

async function reconcileOrderWithMidtransStatus(
  orderId: string,
  statusResponse: {
    order_id: string;
    transaction_id: string | null;
    transaction_status: string;
    fraud_status: string | null;
    payment_type: string | null;
    gross_amount: string;
    currency: string;
    raw: Record<string, unknown>;
  },
): Promise<{
  handled: boolean;
  reconciled_status: string | null;
  exception_code: string | null;
} | null> {
  const admin = createPrivilegedSupabaseClient();
  const { data: paymentRow, error: paymentError } = await admin
    .from("midtrans_payments")
    .select("booking_id, transaction_id")
    .eq("provider_order_id", orderId)
    .maybeSingle();

  if (paymentError || statusResponse.order_id !== orderId) return null;
  if (!paymentRow) {
    return { handled: false, reconciled_status: null, exception_code: null };
  }

  const { data: bookingRow, error: bookingError } = await admin
    .from("bookings")
    .select("id, user_id, total_price")
    .eq("id", paymentRow.booking_id)
    .maybeSingle();

  if (bookingError) return null;
  if (!bookingRow) {
    return { handled: false, reconciled_status: null, exception_code: null };
  }

  const expectedAmount = Number(bookingRow.total_price);
  const amountMatches = verifyGrossAmountMatches(
    expectedAmount,
    statusResponse.gross_amount,
  );
  const currencyMatches = statusResponse.currency.toUpperCase() === "IDR";
  const mapped = mapMidtransProviderStatus(
    statusResponse.transaction_status,
    statusResponse.fraud_status,
  );

  let internalTxStatus: TransactionStatus = mapped.internalTxStatus;
  let exceptionCode: string | null = mapped.exceptionCode;

  if (!amountMatches || !currencyMatches) {
    internalTxStatus = "review_required";
    exceptionCode = !amountMatches ? "amount_mismatch" : "currency_mismatch";
  }

  const ticketCode =
    internalTxStatus === "confirmed" ? generateTicketCode() : null;
  const qrTokenHash = ticketCode
    ? hashOpaqueQrToken(deriveOpaqueQrToken(bookingRow.id, ticketCode))
    : null;

  const providerStatus = statusResponse.transaction_status.trim().toLowerCase();
  const payload = redactMidtransPayload(statusResponse.raw);
  if (internalTxStatus === "refunded") {
    const reported = statusResponse.raw.refund_amount;
    // Midtrans Status API reports a cumulative amount for partial refunds.
    const cumulative =
      reported === undefined &&
      (providerStatus === "refund" || providerStatus === "chargeback")
        ? expectedAmount
        : typeof reported === "string" && /^\d+(?:\.0{1,2})?$/.test(reported)
          ? Number(reported)
          : NaN;
    if (
      !Number.isSafeInteger(cumulative) ||
      cumulative <= 0 ||
      cumulative > expectedAmount
    ) {
      return null;
    }
    payload.verified_refund_idr = cumulative;
  }

  const { data: rpcResult, error: rpcError } = await admin.rpc(
    "warisan_reconcile_midtrans_payment",
    {
      p_order_id: orderId,
      p_provider_transaction_id: statusResponse.transaction_id ?? "",
      p_provider_status:
        mapped.exceptionCode === "unknown_provider_status"
          ? "unknown"
          : providerStatus,
      p_fraud_status: (statusResponse.fraud_status ??
        null) as unknown as string,
      p_payment_type: (statusResponse.payment_type ??
        null) as unknown as string,
      p_gross_amount_raw: statusResponse.gross_amount,
      p_internal_tx_status: internalTxStatus,
      p_exception_code: (exceptionCode ?? null) as unknown as string,
      p_redacted_payload: payload as Json,
      ...(ticketCode ? { p_ticket_code: ticketCode } : {}),
      ...(qrTokenHash ? { p_qr_token_hash: qrTokenHash } : {}),
    },
  );

  const result = rpcResult?.[0];
  if (rpcError || !result) return null;

  await notifyPaymentReconciliation(
    bookingRow.user_id,
    bookingRow.id,
    orderId,
    result.transaction_status,
  );

  return {
    handled: true,
    reconciled_status: result.transaction_status,
    exception_code: result.exception_code,
  };
}

function paymentReconciliationUnavailable(): WorkshopServiceError {
  return {
    ok: false,
    code: "SERVICE_UNAVAILABLE",
    message: "Hasil verifikasi pembayaran belum dapat dicatat. Coba lagi.",
    status: 503,
  };
}

export async function handleMidtransWebhookNotification(
  payload: MidtransWebhookPayload,
): Promise<
  WorkshopServiceResult<{
    handled: boolean;
    ignored: boolean;
    reason?: string;
    order_id: string;
    reconciled_status?: string | null;
    exception_code?: string | null;
  }>
> {
  const configResult = parseMidtransServerConfig();
  if (!configResult.ready) {
    return {
      ok: false,
      code:
        configResult.reason === "PRODUCTION_BLOCKED"
          ? "PAYMENT_PRODUCTION_BLOCKED"
          : "PAYMENT_NOT_CONFIGURED",
      message: "Pembayaran sementara tidak tersedia.",
      status: 503,
    };
  }

  const signatureValid = verifyMidtransWebhookSignature(
    {
      order_id: payload.order_id,
      status_code: payload.status_code,
      gross_amount: payload.gross_amount,
      signature_key: payload.signature_key,
    },
    configResult.config.signatureSecretKey,
  );

  if (!signatureValid) {
    return {
      ok: false,
      code: "INVALID_SIGNATURE",
      message: "Signature notifikasi pembayaran tidak valid.",
      status: 401,
    };
  }

  if (!isWarisanOrderId(payload.order_id)) {
    return {
      ok: true,
      data: {
        handled: false,
        ignored: true,
        reason: "order_namespace_mismatch",
        order_id: payload.order_id,
      },
    };
  }

  const admin = createPrivilegedSupabaseClient();
  const { data: existing } = await admin
    .from("midtrans_payments")
    .select("id")
    .eq("provider_order_id", payload.order_id)
    .maybeSingle();

  if (!existing) {
    return {
      ok: true,
      data: {
        handled: false,
        ignored: true,
        reason: "unknown_order_id",
        order_id: payload.order_id,
      },
    };
  }

  const transport = getMidtransTransport();
  let authoritative;
  try {
    authoritative = await transport.fetchTransactionStatus(
      payload.order_id,
      configResult.config,
    );
  } catch {
    return {
      ok: false,
      code: "PAYMENT_PROVIDER_ERROR",
      message: "Gagal memverifikasi status transaksi ke Midtrans Sandbox.",
      status: 502,
    };
  }

  if (authoritative?.order_id !== payload.order_id) {
    return {
      ok: true,
      data: {
        handled: false,
        ignored: true,
        reason: "provider_order_not_found",
        order_id: payload.order_id,
      },
    };
  }

  const outcome = await reconcileOrderWithMidtransStatus(
    payload.order_id,
    authoritative,
  );

  if (!outcome) return paymentReconciliationUnavailable();

  return {
    ok: true,
    data: {
      handled: outcome.handled,
      ignored: !outcome.handled,
      order_id: payload.order_id,
      reconciled_status: outcome.reconciled_status,
      exception_code: outcome.exception_code,
    },
  };
}

export async function syncBookingPaymentStatusForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  bookingId: string,
): Promise<WorkshopServiceResult<UserWorkshopBookingView>> {
  const booking = await readUserWorkshopBookingById(
    userClient,
    userId,
    bookingId,
  );
  if (!booking) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Reservasi workshop tidak ditemukan.",
      status: 404,
    };
  }

  if (booking.is_free || !booking.transaction?.provider_order_id) {
    return { ok: true, data: booking };
  }

  const configResult = parseMidtransServerConfig();
  if (!configResult.ready) {
    return { ok: true, data: booking };
  }

  const transport = getMidtransTransport();
  const statusResponse = await transport
    .fetchTransactionStatus(
      booking.transaction.provider_order_id,
      configResult.config,
    )
    .catch(() => null);

  if (statusResponse) {
    const outcome = await reconcileOrderWithMidtransStatus(
      booking.transaction.provider_order_id,
      statusResponse,
    );
    if (!outcome) return paymentReconciliationUnavailable();
  }

  const refreshed = await readUserWorkshopBookingById(
    userClient,
    userId,
    bookingId,
  );
  return { ok: true, data: refreshed ?? booking };
}

async function cancelOrBlockProviderOrder(
  providerOrderId: string,
): Promise<WorkshopServiceError | null> {
  const configResult = parseMidtransServerConfig();
  if (!configResult.ready) return null;

  const transport = getMidtransTransport();
  const liveStatus = await transport
    .fetchTransactionStatus(providerOrderId, configResult.config)
    .catch(() => null);
  if (!liveStatus) return null;

  const mapped = mapMidtransProviderStatus(
    liveStatus.transaction_status,
    liveStatus.fraud_status,
  );
  if (mapped.outcome === "paid" || mapped.outcome === "review_required") {
    await reconcileOrderWithMidtransStatus(providerOrderId, liveStatus);
    return {
      ok: false,
      code: "CANCELLATION_NOT_ALLOWED",
      message:
        "Pembayaran Anda telah tercatat pada Midtrans Sandbox sehingga reservasi tidak dapat dibatalkan. Memuat status terbaru.",
      status: 409,
    };
  }
  if (mapped.outcome === "pending") {
    await transport
      .cancelOrExpireTransaction(providerOrderId, configResult.config)
      .catch(() => null);
  }
  return null;
}

export async function cancelUnpaidBookingForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  bookingId: string,
): Promise<WorkshopServiceResult<UserWorkshopBookingView>> {
  const booking = await readUserWorkshopBookingById(
    userClient,
    userId,
    bookingId,
  );
  if (!booking) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Reservasi workshop tidak ditemukan.",
      status: 404,
    };
  }

  if (booking.status === "cancelled") {
    return { ok: true, data: booking };
  }

  if (booking.status === "confirmed" || booking.status === "completed") {
    return {
      ok: false,
      code: "CANCELLATION_NOT_ALLOWED",
      message: booking.is_free
        ? "Reservasi workshop gratis yang sudah terkonfirmasi tidak dapat dibatalkan dari halaman ini."
        : "Reservasi berbayar yang sudah lunas tidak memiliki pembatalan/refund otomatis pada tahap pengembangan ini (DD-017).",
      status: 409,
    };
  }

  // Reconcile and cancel/expire any pending Midtrans provider order before releasing seat
  if (booking.transaction?.provider_order_id) {
    const providerBlock = await cancelOrBlockProviderOrder(
      booking.transaction.provider_order_id,
    );
    if (providerBlock) return providerBlock;
  }

  const admin = createPrivilegedSupabaseClient();
  const { error } = await admin.rpc("warisan_cancel_unpaid_booking", {
    p_actor: userId,
    p_booking_id: booking.id,
  });

  if (error) {
    return {
      ok: false,
      code: "CANCELLATION_NOT_ALLOWED",
      message: "Reservasi tidak memenuhi syarat untuk dibatalkan.",
      status: 409,
    };
  }

  const refreshed = await readUserWorkshopBookingById(
    userClient,
    userId,
    booking.id,
  );
  return { ok: true, data: refreshed ?? { ...booking, status: "cancelled" } };
}

export async function readWorkshopTicketForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  participantName: string,
  ticketId: string,
): Promise<WorkshopServiceResult<TicketDetailView>> {
  const { data: ticketRow, error } = await userClient
    .from("workshop_tickets")
    .select("id, booking_id, ticket_code, status, issued_at, checked_in_at")
    .eq("id", ticketId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message:
        "E-tiket belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.",
      status: 503,
    };
  }

  if (!ticketRow) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "E-tiket workshop tidak ditemukan atau bukan milik akun Anda.",
      status: 404,
    };
  }

  const booking = await readUserWorkshopBookingById(
    userClient,
    userId,
    ticketRow.booking_id,
  );
  if (!booking) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Data reservasi untuk tiket ini tidak ditemukan.",
      status: 404,
    };
  }

  const qrToken = deriveOpaqueQrToken(
    ticketRow.booking_id,
    ticketRow.ticket_code,
  );
  const qrSvg = await QRCode.toString(qrToken, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 240,
  });

  return {
    ok: true,
    data: {
      id: ticketRow.id,
      booking_id: ticketRow.booking_id,
      ticket_code: ticketRow.ticket_code,
      status: ticketRow.status as TicketStatus,
      issued_at: ticketRow.issued_at,
      checked_in_at: ticketRow.checked_in_at,
      qr_svg: qrSvg,
      qr_token_preview: qrToken,
      participant_name: participantName,
      workshop: {
        id: booking.workshop_id,
        slug: booking.workshop_slug,
        title: booking.workshop_title,
        region: booking.workshop_region,
        demo_label: booking.demo_label,
        organizer_name: booking.organizer_name,
        starts_at: booking.starts_at,
        ends_at: booking.ends_at,
        location_name: booking.location_name,
        city: booking.city,
        province: booking.province,
        total_price: booking.total_price,
        is_free: booking.is_free,
      },
    },
  };
}

export async function listPartnerWorkshopSessions(
  partnerUserId: string,
): Promise<PartnerWorkshopSessionView[]> {
  const admin = createPrivilegedSupabaseClient();
  const { data: partner } = await admin
    .from("partners")
    .select("id, status")
    .eq("owner_id", partnerUserId)
    .eq("status", "verified")
    .maybeSingle();

  if (!partner) return [];

  const allWorkshops = await loadAllPublishedWorkshopsUncached(admin);
  const owned = allWorkshops.filter((w) => w.organizer.id === partner.id);
  if (owned.length === 0) return [];

  const sessionIds = owned.flatMap((w) => w.sessions.map((s) => s.id));
  if (sessionIds.length === 0) return [];

  const { data: bookings } = await admin
    .from("bookings")
    .select("id, session_id, user_id, status, expires_at")
    .in("session_id", sessionIds)
    .order("created_at", { ascending: false });

  const bookingRows = bookings ?? [];
  const bookingIds = bookingRows.map((b) => b.id);
  const userIds = Array.from(new Set(bookingRows.map((b) => b.user_id)));

  const [profilesRes, txRes, ticketsRes] = await Promise.all([
    userIds.length > 0
      ? admin.from("profiles").select("id, full_name").in("id", userIds)
      : Promise.resolve({ data: [] }),
    bookingIds.length > 0
      ? admin
          .from("transactions")
          .select("booking_id, status, created_at")
          .in("booking_id", bookingIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    bookingIds.length > 0
      ? admin
          .from("workshop_tickets")
          .select("id, booking_id, ticket_code, status, checked_in_at")
          .in("booking_id", bookingIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const profileNames = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      p.full_name || "Peserta WARISAN",
    ]),
  );
  const txStatusMap = new Map<string, TransactionStatus>();
  for (const tx of txRes.data ?? []) {
    if (!txStatusMap.has(tx.booking_id)) {
      txStatusMap.set(tx.booking_id, tx.status as TransactionStatus);
    }
  }
  const ticketMap = new Map(
    (ticketsRes.data ?? []).map((t) => [t.booking_id, t]),
  );

  const nowMs = Date.now();
  const views: PartnerWorkshopSessionView[] = [];
  for (const w of owned) {
    for (const s of w.sessions) {
      const sessionBookings = bookingRows.filter((b) => b.session_id === s.id);
      const participants = sessionBookings.map((b) => {
        const ticket = ticketMap.get(b.id) ?? null;
        const paymentStatus = txStatusMap.get(b.id) ?? null;
        const holdExpired =
          !txRes.error &&
          !ticketsRes.error &&
          !ticket &&
          (paymentStatus === null || paymentStatus === "pending") &&
          hasExpiredWorkshopHold(b, nowMs);
        const bookingStatus: BookingStatus = holdExpired
          ? "expired"
          : (b.status as BookingStatus);
        return {
          booking_id: b.id,
          participant_name: profileNames.get(b.user_id) ?? "Peserta WARISAN",
          booking_status: bookingStatus,
          payment_status: paymentStatus,
          ticket_id: ticket?.id ?? null,
          ticket_code: ticket?.ticket_code ?? null,
          ticket_status: (ticket?.status as TicketStatus | undefined) ?? null,
          checked_in_at: ticket?.checked_in_at ?? null,
        };
      });

      views.push({
        session_id: s.id,
        workshop_id: w.id,
        workshop_slug: w.slug,
        workshop_title: w.title,
        starts_at: s.starts_at,
        ends_at: s.ends_at,
        location_name: s.location_name,
        city: s.city,
        province: s.province,
        capacity: s.capacity,
        price: s.price,
        confirmed_count: participants.filter(
          (p) =>
            p.booking_status === "confirmed" ||
            p.booking_status === "completed",
        ).length,
        checked_in_count: participants.filter(
          (p) => p.ticket_status === "used" || p.booking_status === "completed",
        ).length,
        awaiting_payment_count: participants.filter(
          (p) => p.booking_status === "awaiting_payment",
        ).length,
        participants,
      });
    }
  }

  return views.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

function mapCheckinOutcomeToError(outcome: string): WorkshopServiceError {
  if (outcome === "already_used") {
    return {
      ok: false,
      code: "TICKET_ALREADY_USED",
      message: "Tiket ini sudah pernah digunakan untuk check-in sebelumnya.",
      status: 409,
    };
  }
  if (outcome === "cancelled_ticket") {
    return {
      ok: false,
      code: "TICKET_CANCELLED",
      message: "Tiket ini sudah dibatalkan dan tidak berlaku lagi.",
      status: 409,
    };
  }
  if (outcome === "booking_not_confirmed" || outcome === "payment_unverified") {
    return {
      ok: false,
      code: "TICKET_NOT_ELIGIBLE",
      message:
        "Reservasi belum terkonfirmasi lunas sehingga tiket belum sah untuk check-in.",
      status: 409,
    };
  }
  if (outcome === "outside_attendance_window") {
    return {
      ok: false,
      code: "ATTENDANCE_WINDOW_CLOSED",
      message:
        "Check-in hanya dibuka mulai 2 jam sebelum sesi dimulai hingga 1 jam setelah sesi selesai (DD-017).",
      status: 409,
    };
  }
  return {
    ok: false,
    code: "NOT_FOUND",
    message: "Tiket tidak ditemukan atau kode QR tidak dikenali.",
    status: 404,
  };
}

function mapCheckinRpcError(message: string): WorkshopServiceError {
  const lower = message.toLowerCase();
  if (lower.includes("unauthorized") || lower.includes("verified partner")) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message:
        "Anda tidak memiliki otorisasi Mitra terverifikasi untuk melakukan check-in pada sesi workshop ini.",
      status: 403,
    };
  }
  if (lower.includes("not found")) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Sesi workshop atau tiket tidak ditemukan.",
      status: 404,
    };
  }
  return {
    ok: false,
    code: "CONFLICT",
    message: "Check-in tiket tidak dapat diproses saat ini.",
    status: 409,
  };
}

export async function checkinPartnerWorkshopTicket(
  partnerUserId: string,
  input: PartnerCheckinInput,
  nowOverride?: Date,
): Promise<
  WorkshopServiceResult<{
    ticket_id: string;
    booking_id: string;
    ticket_code: string;
    participant_name: string;
    checked_in_at: string;
    status: "used";
  }>
> {
  const admin = createPrivilegedSupabaseClient();
  const qrHash = input.qr_token ? hashOpaqueQrToken(input.qr_token) : undefined;
  const ticketCode = input.ticket_code
    ? input.ticket_code.toUpperCase()
    : undefined;

  const { data, error } = await admin.rpc("warisan_checkin_workshop_ticket", {
    p_partner_actor: partnerUserId,
    p_session_id: input.session_id,
    ...(ticketCode ? { p_ticket_code: ticketCode } : {}),
    ...(qrHash ? { p_qr_token_hash: qrHash } : {}),
    p_now: (nowOverride ?? new Date()).toISOString(),
  });

  if (error || !data) {
    return mapCheckinRpcError(error?.message ?? "not found");
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row?.outcome === "wrong_session" && row.ticket_id) {
    const { data: ticket } = await admin
      .from("workshop_tickets")
      .select(
        "session:program_sessions!inner(id, starts_at, program:programs!inner(title, type, partner:partners!inner(owner_id, status)))",
      )
      .eq("id", row.ticket_id)
      .eq("session.program.type", "experience")
      .eq("session.program.partner.owner_id", partnerUserId)
      .eq("session.program.partner.status", "verified")
      .maybeSingle();

    if (ticket) {
      return {
        ok: false,
        code: "TICKET_WRONG_SESSION",
        message: `Tiket ini berlaku untuk ${ticket.session.program.title}, ${formatWorkshopDateTime(ticket.session.starts_at)}.`,
        status: 409,
        suggested_session_id: ticket.session.id,
      };
    }
  }
  if (row?.outcome !== "checked_in") {
    return mapCheckinOutcomeToError(row?.outcome ?? "invalid_ticket");
  }

  return {
    ok: true,
    data: {
      ticket_id: String(row.ticket_id ?? ""),
      booking_id: String(row.booking_id ?? ""),
      ticket_code: String(row.ticket_code ?? ticketCode ?? ""),
      participant_name: String(row.participant_name ?? "Peserta WARISAN"),
      checked_in_at: String(row.checked_in_at ?? new Date().toISOString()),
      status: "used",
    },
  };
}

export async function readUserWorkshopSummary(
  userClient: SupabaseClient<Database>,
  userId: string,
) {
  const [bookings, featured] = await Promise.all([
    listUserWorkshopBookings(userClient, userId),
    readPublicLandingWorkshops(),
  ]);

  const activeBookings = bookings.filter(
    (b) =>
      b.status === "awaiting_payment" ||
      b.status === "confirmed" ||
      b.status === "completed",
  );
  const validTickets = bookings.filter((b) => b.ticket?.status === "valid");

  return {
    active_count: activeBookings.length,
    valid_ticket_count: validTickets.length,
    recent_bookings: bookings.slice(0, 3),
    featured_workshops: featured,
  };
}
