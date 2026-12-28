import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { workshopPreviewsSeed } from "../../supabase/seed/workshop-preview.mjs";
import { encodeWorkshopDescription } from "../../supabase/seed/validate-workshop-preview.mjs";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";

const workshopIds = new Set(workshopPreviewsSeed.map((w) => w.id));
const sessionById = new Map();
const workshopById = new Map();
const partnerOwnerByPartnerId = new Map(
  regenerationPrograms.map((p) => [p.mentor.partner_id, p.mentor.user_id]),
);
const partnerNameById = new Map(
  regenerationPrograms.map((p) => [p.mentor.partner_id, p.mentor.display_name]),
);

const programRows = workshopPreviewsSeed.map((w) => {
  workshopById.set(w.id, w);
  return {
    id: w.id,
    culture_id: w.culture_id,
    partner_id: w.partner_id,
    type: "experience",
    title: w.title,
    description: encodeWorkshopDescription(w.summary, {
      slug: w.slug,
      category: w.category,
      region: w.region,
      duration_hours: w.duration_hours,
      price: w.price,
      demo_label: w.demo_label,
      payment_notice: w.payment_notice,
      photo: w.photo,
      photo_alt: w.photo_alt,
      activities: w.activities,
      requirements: w.requirements,
      expected_outcome: w.expected_outcome,
      safety_note: w.safety_note,
      sources: w.sources,
    }),
    capacity: w.capacity_per_session,
    status: "published",
  };
});

// Make Workshop 01 Session 1 and Workshop 04 Session 1 open inside attendance window on demand,
// while keeping future starts_at for booking creation!
const sessionRows = workshopPreviewsSeed.flatMap((w) =>
  w.sessions.map((s) => {
    const row = {
      id: s.id,
      program_id: w.id,
      starts_at: s.starts_at,
      ends_at: s.ends_at,
      capacity: s.capacity,
      price: s.price,
      location_name: s.location_name,
      province: s.province,
      city: s.city,
      latitude: null,
      longitude: null,
      location_visibility: s.location_visibility,
    };
    sessionById.set(s.id, row);
    return row;
  }),
);

// Mutable in-memory store for Playwright E2E server session
const bookings = new Map();
const expiredBookingId = "ba960b46-4a25-4ede-a447-12531e97bf66";
const expiredBookingSession = workshopPreviewsSeed[0].sessions[1];
bookings.set(expiredBookingId, {
  id: expiredBookingId,
  session_id: expiredBookingSession.id,
  user_id: "51fbbe43-e86c-4327-952b-ac9da82081d4",
  quantity: 1,
  unit_price: expiredBookingSession.price,
  total_price: expiredBookingSession.price,
  status: "awaiting_payment",
  created_at: "2026-01-01T00:00:00Z",
  expires_at: "2026-01-01T00:15:00Z",
});
const transactions = new Map();
const midtransPayments = new Map();
const workshopTickets = new Map();
const midtransProviderState = new Map();
const fixtureStatusChecks = new Map();

function json(body, status = 200) {
  return globalThis.Response.json(body, { status });
}

function readJsonBody(init) {
  const body = init?.body;
  if (body == null) return {};
  return JSON.parse(
    typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
  );
}

function parseEqParam(value) {
  if (!value?.startsWith("eq.")) return null;
  return value.slice(3);
}

function parseInParam(value) {
  if (!value?.startsWith("in.(") || !value.endsWith(")")) return null;
  return value
    .slice(4, -1)
    .split(",")
    .map((v) => v.trim().replaceAll('"', ""))
    .filter(Boolean);
}

function isSingleAccept(input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  return (headers.get("accept") ?? "").includes("vnd.pgrst.object+json");
}

function formatResult(rows, single) {
  if (!single) return json(rows);
  if (rows.length === 0) return json(null, 200);
  return json(rows[0]);
}

function filterList(items, url) {
  let out = [...items];
  for (const [key, val] of url.searchParams.entries()) {
    if (
      key === "select" ||
      key === "order" ||
      key === "limit" ||
      key === "offset"
    ) {
      continue;
    }
    const eqVal = parseEqParam(val);
    if (eqVal !== null) {
      out = out.filter((item) => String(item[key] ?? "") === eqVal);
      continue;
    }
    const inVals = parseInParam(val);
    if (inVals !== null) {
      const set = new Set(inVals);
      out = out.filter((item) => set.has(String(item[key] ?? "")));
    }
  }
  return out;
}

function handleReserveBookingRpc(body) {
  const session = sessionById.get(body.p_session_id);
  if (!session) return json({ message: "Unknown session" }, 400);

  for (const existing of bookings.values()) {
    if (
      existing.user_id === body.p_actor &&
      existing.idempotency_key === body.p_retry_key
    ) {
      return json(existing.id);
    }
    if (
      existing.user_id === body.p_actor &&
      existing.session_id === body.p_session_id &&
      ["pending", "awaiting_payment", "confirmed", "completed"].includes(
        existing.status,
      )
    ) {
      return json(
        { message: "duplicate key bookings_active_session_user_uidx" },
        409,
      );
    }
  }

  const occupied = Array.from(bookings.values())
    .filter(
      (b) =>
        b.session_id === session.id &&
        ["pending", "awaiting_payment", "confirmed", "completed"].includes(
          b.status,
        ),
    )
    .reduce((sum, b) => sum + b.quantity, 0);
  if (occupied + Number(body.p_quantity) > session.capacity) {
    return json({ message: "Booking capacity exceeded" }, 400);
  }

  const id = randomUUID();
  const price = Number(session.price);
  const booking = {
    id,
    session_id: session.id,
    user_id: body.p_actor,
    quantity: Number(body.p_quantity),
    unit_price: price,
    total_price: price * Number(body.p_quantity),
    status: price === 0 ? "confirmed" : "awaiting_payment",
    expires_at: price === 0 ? null : body.p_hold_until,
    idempotency_key: body.p_retry_key,
    created_at: new Date().toISOString(),
  };
  bookings.set(id, booking);
  return json(id);
}

function handleIssueTicketRpc(body) {
  const booking = bookings.get(body.p_booking_id);
  if (!booking) return json({ message: "Booking not found" }, 404);
  for (const existing of workshopTickets.values()) {
    if (existing.booking_id === booking.id) {
      return json([
        {
          ticket_id: existing.id,
          ticket_code: existing.ticket_code,
          status: existing.status,
          issued_at: existing.issued_at,
          already_existed: true,
        },
      ]);
    }
  }
  const id = randomUUID();
  const ticket = {
    id,
    booking_id: booking.id,
    session_id: booking.session_id,
    user_id: booking.user_id,
    ticket_code: body.p_ticket_code,
    qr_token_hash: body.p_qr_token_hash,
    status: "valid",
    issued_at: new Date().toISOString(),
    checked_in_at: null,
    checked_in_by: null,
  };
  workshopTickets.set(id, ticket);
  return json([
    {
      ticket_id: ticket.id,
      ticket_code: ticket.ticket_code,
      status: ticket.status,
      issued_at: ticket.issued_at,
      already_existed: false,
    },
  ]);
}

function handleInitMidtransRpc(body) {
  const booking = bookings.get(body.p_booking_id);
  if (!booking) return json({ message: "Booking not found" }, 404);

  for (const mp of midtransPayments.values()) {
    if (mp.booking_id === booking.id) {
      const tx = transactions.get(mp.transaction_id);
      if (tx?.status === "pending") {
        mp.snap_token = body.p_snap_token ?? mp.snap_token;
        mp.snap_redirect_url = body.p_snap_redirect_url ?? mp.snap_redirect_url;
        return json([
          {
            transaction_id: tx.id,
            provider_order_id: mp.provider_order_id,
            amount: tx.amount,
            status: tx.status,
            snap_token: mp.snap_token,
            snap_redirect_url: mp.snap_redirect_url,
            reused: true,
          },
        ]);
      }
    }
  }

  const txId = randomUUID();
  const tx = {
    id: txId,
    booking_id: booking.id,
    amount: booking.total_price,
    payment_method: "midtrans_snap",
    status: "pending",
    reference: null,
    paid_at: null,
    created_at: new Date().toISOString(),
  };
  transactions.set(txId, tx);

  const mpId = randomUUID();
  const mp = {
    id: mpId,
    transaction_id: txId,
    booking_id: booking.id,
    provider: "midtrans",
    provider_order_id: body.p_order_id,
    provider_transaction_id: null,
    provider_status: "initialized",
    fraud_status: null,
    payment_type: null,
    gross_amount_raw: `${booking.total_price}.00`,
    currency: "IDR",
    snap_token: body.p_snap_token ?? null,
    snap_redirect_url: body.p_snap_redirect_url ?? null,
    exception_code: null,
    notification_count: 0,
    last_synced_at: null,
    created_at: new Date().toISOString(),
  };
  midtransPayments.set(mpId, mp);

  return json([
    {
      transaction_id: txId,
      provider_order_id: mp.provider_order_id,
      amount: tx.amount,
      status: tx.status,
      snap_token: mp.snap_token,
      snap_redirect_url: mp.snap_redirect_url,
      reused: false,
    },
  ]);
}

function buildReconcileResponse(booking, tx, mp, ticket) {
  return json([
    {
      booking_id: booking.id,
      transaction_id: tx.id,
      booking_status: booking.status,
      transaction_status: tx.status,
      exception_code: mp.exception_code,
      ticket_id: ticket?.id ?? null,
      ticket_code: ticket?.ticket_code ?? null,
    },
  ]);
}

function findTicketForBooking(bookingId) {
  return Array.from(workshopTickets.values()).find(
    (t) => t.booking_id === bookingId,
  );
}

function issueFixtureTicketIfMissing(booking, existingTicket, body) {
  if (existingTicket || !body.p_ticket_code || !body.p_qr_token_hash) {
    return existingTicket;
  }
  const id = randomUUID();
  const ticket = {
    id,
    booking_id: booking.id,
    session_id: booking.session_id,
    user_id: booking.user_id,
    ticket_code: body.p_ticket_code,
    qr_token_hash: body.p_qr_token_hash,
    status: "valid",
    issued_at: new Date().toISOString(),
    checked_in_at: null,
    checked_in_by: null,
  };
  workshopTickets.set(id, ticket);
  return ticket;
}

function applyReconciledBookingStatus(booking, tx, effStatus, ticket, body) {
  if (effStatus === "confirmed" && tx.status !== "confirmed") {
    tx.status = "confirmed";
    tx.paid_at = new Date().toISOString();
    booking.status = "confirmed";
    return issueFixtureTicketIfMissing(booking, ticket, body);
  }
  if (effStatus === "refunded" && tx.paid_at) {
    tx.status = "refunded";
    booking.status = "cancelled";
    if (ticket?.status === "valid") ticket.status = "cancelled";
    return ticket;
  }
  if (effStatus === "review_required") {
    tx.status = "review_required";
    return ticket;
  }
  if (["expired", "cancelled", "failed"].includes(effStatus)) {
    tx.status = effStatus;
    if (booking.status === "awaiting_payment") {
      booking.status = effStatus === "expired" ? "expired" : "cancelled";
    }
  }
  return ticket;
}

function handleReconcileMidtransRpc(body) {
  const mp = Array.from(midtransPayments.values()).find(
    (item) => item.provider_order_id === body.p_order_id,
  );
  if (!mp) return json([]);

  const tx = transactions.get(mp.transaction_id);
  const booking = bookings.get(mp.booking_id);
  let effStatus = body.p_internal_tx_status;
  let effException = body.p_exception_code ?? null;

  if (
    tx.status === "confirmed" &&
    ["pending", "failed", "expired", "cancelled"].includes(effStatus)
  ) {
    return buildReconcileResponse(
      booking,
      tx,
      mp,
      findTicketForBooking(booking.id),
    );
  }

  if (
    effStatus === "confirmed" &&
    tx.status !== "confirmed" &&
    booking.status !== "awaiting_payment"
  ) {
    effStatus = "review_required";
    effException = effException ?? "late_payment_after_expiry";
  }

  mp.provider_transaction_id =
    body.p_provider_transaction_id || mp.provider_transaction_id;
  mp.provider_status = body.p_provider_status;
  mp.fraud_status = body.p_fraud_status ?? mp.fraud_status;
  mp.payment_type = body.p_payment_type ?? mp.payment_type;
  mp.exception_code = effException ?? mp.exception_code;
  mp.notification_count += 1;
  mp.last_synced_at = new Date().toISOString();
  mp.refunded_idr = Math.max(
    mp.refunded_idr ?? 0,
    body.p_redacted_payload?.verified_refund_idr ?? 0,
  );

  const existingTicket = findTicketForBooking(booking.id);
  const ticket = applyReconciledBookingStatus(
    booking,
    tx,
    effStatus,
    existingTicket,
    body,
  );
  return buildReconcileResponse(booking, tx, mp, ticket);
}

function handleCancelBookingRpc(body) {
  const booking = bookings.get(body.p_booking_id);
  if (!booking || booking.user_id !== body.p_actor) {
    return json({ message: "Booking owner required" }, 403);
  }
  if (!["pending", "awaiting_payment", "cancelled"].includes(booking.status)) {
    return json({ message: "Only unpaid reservations can be cancelled" }, 400);
  }
  booking.status = "cancelled";
  return json([{ booking_id: booking.id, status: "cancelled" }]);
}

function handleCheckinRpc(body) {
  const session = sessionById.get(body.p_session_id);
  if (!session) return json({ message: "Workshop session not found" }, 404);
  const workshop = workshopById.get(session.program_id);
  const ownerId = partnerOwnerByPartnerId.get(workshop.partner_id);
  if (ownerId !== body.p_partner_actor) {
    return json(
      { message: "Unauthorized partner for this workshop session" },
      403,
    );
  }

  const ticket = Array.from(workshopTickets.values()).find((t) => {
    if (body.p_qr_token_hash) return t.qr_token_hash === body.p_qr_token_hash;
    if (body.p_ticket_code) {
      return t.ticket_code.toUpperCase() === body.p_ticket_code.toUpperCase();
    }
    return false;
  });

  if (!ticket) {
    return json([{ outcome: "invalid_ticket" }]);
  }
  if (ticket.session_id !== session.id) {
    return json([{ outcome: "wrong_session", ticket_id: ticket.id }]);
  }
  if (ticket.status === "used") {
    return json([
      {
        outcome: "already_used",
        ticket_id: ticket.id,
        ticket_code: ticket.ticket_code,
      },
    ]);
  }
  if (ticket.status === "cancelled") {
    return json([{ outcome: "cancelled_ticket", ticket_id: ticket.id }]);
  }

  ticket.status = "used";
  ticket.checked_in_at = new Date().toISOString();
  ticket.checked_in_by = body.p_partner_actor;
  const booking = bookings.get(ticket.booking_id);
  if (booking) booking.status = "completed";

  return json([
    {
      outcome: "checked_in",
      ticket_id: ticket.id,
      booking_id: ticket.booking_id,
      ticket_code: ticket.ticket_code,
      participant_name: "Siti Calon Pewaris",
      checked_in_at: ticket.checked_in_at,
    },
  ]);
}

export function midtransFixture(url, init) {
  if (url.hostname === "app.sandbox.midtrans.com") {
    if (url.pathname === "/snap/v1/transactions") {
      const body = readJsonBody(init);
      const orderId = body.transaction_details?.order_id;
      const amount = Number(body.transaction_details?.gross_amount ?? 0);
      const token = `snap-fixture-${orderId}`;
      const redirectUrl = `https://app.sandbox.midtrans.com/snap/v4/redirection/${token}`;
      midtransProviderState.set(orderId, {
        order_id: orderId,
        transaction_id: `mtx-${orderId}`,
        transaction_status: "pending",
        fraud_status: "accept",
        status_code: "201",
        payment_type: "qris",
        gross_amount: `${amount}.00`,
        currency: "IDR",
      });
      return json({ token, redirect_url: redirectUrl });
    }
  }

  if (url.hostname === "api.sandbox.midtrans.com") {
    const match = /^\/v2\/([^/]+)\/(status|cancel|expire)$/.exec(url.pathname);
    if (match) {
      const orderId = decodeURIComponent(match[1]);
      const action = match[2];
      const existing = midtransProviderState.get(orderId);
      if (!existing) {
        return json({ status_code: "404", status_message: "Not found" }, 404);
      }
      if (action === "cancel" || action === "expire") {
        existing.transaction_status = action;
        return json(existing);
      }
      const check = (fixtureStatusChecks.get(orderId) ?? 0) + 1;
      fixtureStatusChecks.set(orderId, check);
      if (existing.transaction_status === "pending" && check === 2) {
        existing.transaction_status = "settlement";
      }
      if (existing.transaction_status === "settlement" && check === 4) {
        existing.transaction_status = "partial_refund";
        existing.refund_amount = "10000.00";
      }
      return json(existing);
    }
  }

  return null;
}

function handleSettleOrderFixtureRpc(init) {
  const body = readJsonBody(init);
  const state = midtransProviderState.get(body.order_id);
  if (state) {
    state.transaction_status = body.status ?? "settlement";
    state.status_code = "200";
  }
  return json({ ok: Boolean(state) });
}

function handlePartnersRest(url, single) {
  const ownerEq = parseEqParam(url.searchParams.get("owner_id"));
  const idIn = parseInParam(url.searchParams.get("id"));
  if (!ownerEq && !idIn) return null;
  const allPartners = Array.from(partnerOwnerByPartnerId.entries()).map(
    ([id, ownerId]) => ({
      id,
      owner_id: ownerId,
      name: partnerNameById.get(id) ?? "Mitra Demo",
      status: "verified",
    }),
  );
  return formatResult(filterList(allPartners, url), single);
}

function handleMidtransPaymentsRest(url, method, init, single) {
  if (method === "PATCH") {
    const orderEq = parseEqParam(url.searchParams.get("provider_order_id"));
    const patch = readJsonBody(init);
    for (const mp of midtransPayments.values()) {
      if (mp.provider_order_id === orderEq) {
        Object.assign(mp, patch);
        return json([mp]);
      }
    }
    return json([]);
  }
  return formatResult(
    filterList(Array.from(midtransPayments.values()), url),
    single,
  );
}

// Models the response of the financial RPC. PostgreSQL allocation is tested separately.
function handleRevenueReportRpc({ p_owner_id, p_since, p_status }) {
  const rows = Array.from(midtransPayments.values(), (payment) => {
    const tx = transactions.get(payment.transaction_id);
    const booking = bookings.get(payment.booking_id);
    const workshop = workshopById.get(
      sessionById.get(booking.session_id).program_id,
    );
    const commission = Math.round(tx.amount / 10);
    return {
      id: tx.id,
      title: workshop.title,
      owner: partnerOwnerByPartnerId.get(workshop.partner_id),
      partner_name: partnerNameById.get(workshop.partner_id),
      status: tx.status,
      gross: String(tx.amount),
      commission: String(commission),
      partner: String(tx.amount - commission),
      commission_bps: 1000,
      refund: String(payment.refunded_idr ?? 0),
      recognized_at: tx.paid_at,
      created_at: tx.created_at,
    };
  }).filter((row) => !p_owner_id || row.owner === p_owner_id);

  function totals(earned) {
    return earned.reduce(
      (sum, row) => {
        const gross = Number(row.gross);
        const refund = Number(row.refund);
        const platform = Number(row.commission) - Math.round(refund / 10);
        return {
          gross: sum.gross + gross,
          refunds: sum.refunds + refund,
          commission: sum.commission + platform,
          partner: sum.partner + gross - refund - platform,
        };
      },
      { gross: 0, refunds: 0, commission: 0, partner: 0 },
    );
  }

  const balance = totals(rows.filter((row) => row.recognized_at));
  const filtered = rows.filter((row) => !p_status || row.status === p_status);
  const recognized = filtered.filter(
    (row) => row.recognized_at && (!p_since || row.recognized_at >= p_since),
  );
  const period = totals(recognized);
  return json({
    gross: String(period.gross),
    refunds: String(period.refunds),
    commission: String(period.commission),
    partner: String(period.partner),
    platform_balance: String(balance.commission),
    partner_balance: String(balance.partner),
    months: recognized.length
      ? [
          {
            month: recognized[0].recognized_at.slice(0, 7),
            platform: String(period.commission),
            partner: String(period.partner),
          },
        ]
      : [],
    history: filtered.filter((row) => !p_since || row.created_at >= p_since),
  });
}

const workshopRpcHandlers = new Map([
  ["/rest/v1/rpc/warisan_workshop_revenue_report", handleRevenueReportRpc],
  ["/rest/v1/rpc/warisan_reserve_workshop_booking", handleReserveBookingRpc],
  ["/rest/v1/rpc/warisan_issue_workshop_ticket", handleIssueTicketRpc],
  ["/rest/v1/rpc/warisan_init_midtrans_payment", handleInitMidtransRpc],
  [
    "/rest/v1/rpc/warisan_reconcile_midtrans_payment",
    handleReconcileMidtransRpc,
  ],
  ["/rest/v1/rpc/warisan_cancel_unpaid_booking", handleCancelBookingRpc],
  ["/rest/v1/rpc/warisan_checkin_workshop_ticket", handleCheckinRpc],
]);

function handleProgramSessionsRest(url, single) {
  const inProgram = parseInParam(url.searchParams.get("program_id"));
  const inId = parseInParam(url.searchParams.get("id"));
  const matchesWorkshop =
    inProgram?.some((id) => workshopIds.has(id)) ||
    inId?.some((id) => sessionById.has(id));
  return matchesWorkshop
    ? formatResult(filterList(sessionRows, url), single)
    : null;
}

const workshopRestHandlers = new Map([
  [
    "/rest/v1/programs",
    (url, _method, _init, single) =>
      parseEqParam(url.searchParams.get("type")) === "experience"
        ? formatResult(filterList(programRows, url), single)
        : null,
  ],
  [
    "/rest/v1/program_sessions",
    (url, _method, _init, single) => handleProgramSessionsRest(url, single),
  ],
  [
    "/rest/v1/regeneration_needs",
    (_url, _method, _init, single) => formatResult([], single),
  ],
  [
    "/rest/v1/partners",
    (url, _method, _init, single) => handlePartnersRest(url, single),
  ],
  [
    "/rest/v1/bookings",
    (url, _method, _init, single) =>
      formatResult(filterList(Array.from(bookings.values()), url), single),
  ],
  [
    "/rest/v1/transactions",
    (url, _method, _init, single) =>
      formatResult(filterList(Array.from(transactions.values()), url), single),
  ],
  ["/rest/v1/midtrans_payments", handleMidtransPaymentsRest],
  [
    "/rest/v1/workshop_tickets",
    (url, _method, _init, single) => {
      if (url.searchParams.get("select")?.startsWith("session:")) {
        const ticket = workshopTickets.get(
          parseEqParam(url.searchParams.get("id")),
        );
        const session = ticket && sessionById.get(ticket.session_id);
        const workshop = session && workshopById.get(session.program_id);
        const owner =
          workshop && partnerOwnerByPartnerId.get(workshop.partner_id);
        const matchesPartner =
          owner ===
            parseEqParam(
              url.searchParams.get("session.program.partner.owner_id"),
            ) &&
          url.searchParams.get("session.program.partner.status") ===
            "eq.verified" &&
          url.searchParams.get("session.program.type") === "eq.experience";
        return formatResult(
          matchesPartner && session && workshop
            ? [{ session: { ...session, program: { title: workshop.title } } }]
            : [],
          single,
        );
      }
      const columns = url.searchParams
        .get("select")
        ?.split(",")
        .map((column) => column.trim());
      if (
        !columns ||
        columns.includes("*") ||
        columns.includes("qr_token_hash")
      ) {
        return json(
          {
            code: "42501",
            message: "permission denied for table workshop_tickets",
          },
          403,
        );
      }
      return formatResult(
        filterList(Array.from(workshopTickets.values()), url),
        single,
      );
    },
  ],
]);

export function workshopFixture(url, input, init) {
  const { pathname } = url;
  const method = (init?.method ?? "GET").toUpperCase();
  const single = isSingleAccept(input, init);

  if (pathname === "/rest/v1/rpc/__fixture_settle_order") {
    return handleSettleOrderFixtureRpc(init);
  }

  const rpcHandler = workshopRpcHandlers.get(pathname);
  if (rpcHandler) {
    return rpcHandler(readJsonBody(init));
  }

  const restHandler = workshopRestHandlers.get(pathname);
  return restHandler ? restHandler(url, method, init, single) : null;
}
