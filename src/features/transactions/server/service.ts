import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { extractWorkshopMeta } from "@/features/experiences/engine";
import {
  TRANSACTION_STATUS_LABELS,
  formatSafePaymentMethod,
  type TransactionListQuery,
  type UserTransactionItem,
} from "../schemas";

export async function listUserTransactions(
  client: SupabaseClient<Database>,
  userId: string,
  query: TransactionListQuery,
): Promise<{
  items: UserTransactionItem[];
  total: number;
  page: number;
  page_size: number;
}> {
  // User-scoped client guarantees RLS isolation: only own bookings & own transactions are returned
  const [bookingsRes, txRes, ticketsRes] = await Promise.all([
    client
      .from("bookings")
      .select(
        "id, session_id, total_price, status, expires_at, created_at, user_id",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("transactions")
      .select(
        "id, booking_id, amount, payment_method, status, paid_at, created_at",
      )
      .order("created_at", { ascending: false }),
    client
      .from("workshop_tickets")
      .select("id, booking_id, ticket_code, status")
      .eq("user_id", userId),
  ]);

  const bookings = bookingsRes.data ?? [];
  if (bookings.length === 0) {
    return {
      items: [],
      total: 0,
      page: query.page,
      page_size: query.page_size,
    };
  }

  const bookingById = new Map(bookings.map((b) => [b.id, b]));
  const ticketByBooking = new Map(
    (ticketsRes.data ?? []).map((t) => [t.booking_id, t]),
  );

  const sessionIds = Array.from(new Set(bookings.map((b) => b.session_id)));
  const admin = createPrivilegedSupabaseClient();
  const { data: sessions } = await admin
    .from("program_sessions")
    .select("id, program_id, starts_at, ends_at")
    .in("id", sessionIds);

  const sessionById = new Map((sessions ?? []).map((s) => [s.id, s]));
  const programIds = Array.from(
    new Set((sessions ?? []).map((s) => s.program_id)),
  );
  const { data: programs } =
    programIds.length > 0
      ? await admin
          .from("programs")
          .select("id, title, description")
          .in("id", programIds)
      : { data: [] };
  const programById = new Map((programs ?? []).map((p) => [p.id, p]));

  const txByBooking = new Map<
    string,
    (typeof txRes.data extends Array<infer T> | null ? T : never)[]
  >();
  for (const tx of txRes.data ?? []) {
    if (!bookingById.has(tx.booking_id)) continue;
    const arr = txByBooking.get(tx.booking_id) ?? [];
    arr.push(tx);
    txByBooking.set(tx.booking_id, arr);
  }

  const allItems: UserTransactionItem[] = [];

  for (const booking of bookings) {
    const sess = sessionById.get(booking.session_id);
    const prog = sess ? programById.get(sess.program_id) : undefined;
    const parsedMeta = prog
      ? extractWorkshopMeta(prog.description, prog.id)
      : { meta: { slug: "", region: "Indonesia" } };
    const ticketRow = ticketByBooking.get(booking.id);
    const ticket = ticketRow
      ? {
          id: ticketRow.id,
          ticket_code: ticketRow.ticket_code,
          status: ticketRow.status,
        }
      : null;

    const txList = txByBooking.get(booking.id) ?? [];
    if (txList.length > 0) {
      for (const tx of txList) {
        allItems.push({
          id: tx.id,
          record_kind: "transaction",
          booking_id: booking.id,
          workshop_id: prog?.id ?? "",
          workshop_slug: parsedMeta.meta.slug,
          workshop_title: prog?.title ?? "Workshop Budaya",
          workshop_region: parsedMeta.meta.region ?? "Indonesia",
          session_starts_at: sess?.starts_at ?? booking.created_at,
          session_ends_at: sess?.ends_at ?? null,
          amount: Number(tx.amount),
          is_free: Number(tx.amount) === 0,
          payment_status: tx.status,
          payment_status_label:
            TRANSACTION_STATUS_LABELS[tx.status] ?? tx.status,
          booking_status: booking.status,
          payment_method: tx.payment_method,
          payment_method_label: formatSafePaymentMethod(tx.payment_method),
          paid_at: tx.paid_at,
          expires_at: booking.expires_at,
          created_at: tx.created_at,
          ticket,
        });
      }
    } else if (Number(booking.total_price) === 0) {
      const status =
        booking.status === "cancelled" ? "cancelled" : "free_confirmed";
      allItems.push({
        id: booking.id,
        record_kind: "free_booking",
        booking_id: booking.id,
        workshop_id: prog?.id ?? "",
        workshop_slug: parsedMeta.meta.slug,
        workshop_title: prog?.title ?? "Workshop Budaya",
        workshop_region: parsedMeta.meta.region ?? "Indonesia",
        session_starts_at: sess?.starts_at ?? booking.created_at,
        session_ends_at: sess?.ends_at ?? null,
        amount: 0,
        is_free: true,
        payment_status: status,
        payment_status_label: TRANSACTION_STATUS_LABELS[status] ?? status,
        booking_status: booking.status,
        payment_method: "free",
        payment_method_label: formatSafePaymentMethod("free"),
        paid_at: booking.created_at,
        expires_at: booking.expires_at,
        created_at: booking.created_at,
        ticket,
      });
    }
  }

  allItems.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const filtered = allItems.filter((item) => {
    if (query.status !== "all" && item.payment_status !== query.status) {
      return false;
    }
    if (query.type === "free" && !item.is_free) return false;
    if (query.type === "paid" && item.is_free) return false;
    return true;
  });

  const start = (query.page - 1) * query.page_size;
  return {
    items: filtered.slice(start, start + query.page_size),
    total: filtered.length,
    page: query.page,
    page_size: query.page_size,
  };
}

export async function readUserTransactionDetail(
  client: SupabaseClient<Database>,
  userId: string,
  id: string,
): Promise<UserTransactionItem | null> {
  const res = await listUserTransactions(client, userId, {
    status: "all",
    type: "all",
    page: 1,
    page_size: 100,
  });
  return (
    res.items.find((item) => item.id === id || item.booking_id === id) ?? null
  );
}
