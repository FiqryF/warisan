import assert from "node:assert/strict";
import { createHash, randomUUID, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import pg from "pg";
import { workshopPreviewsSeed } from "../supabase/seed/workshop-preview.mjs";

const project = "dodcgsuvunvkeihxmtmi";
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project);
assert.ok(env.SUPABASE_DB_PASSWORD);

const caRes = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(caRes.ok);
const ca = await caRes.text();
const anchor = new X509Certificate(ca);
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const client = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${project}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 25000,
});

await client.connect();

try {
  // 1. Live inventory & dataset integrity check (outside rollback)
  const inv = await client.query(`
    SELECT
      (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
      (SELECT count(*)::int FROM pg_policies WHERE schemaname = 'public') AS rls_policies,
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS published_cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS published_courses,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.programs WHERE type = 'experience' AND status = 'published') AS workshops,
      (SELECT count(*)::int FROM public.program_sessions ps JOIN public.programs p ON p.id = ps.program_id WHERE p.type = 'experience' AND p.status = 'published') AS workshop_sessions,
      (SELECT count(*)::int FROM public.regeneration_needs WHERE status = 'published') AS published_assessments
  `);

  assert.equal(inv.rows[0].public_tables, 37);
  assert.equal(inv.rows[0].rls_policies, 104);
  assert.equal(inv.rows[0].published_cultures, 20);
  assert.equal(inv.rows[0].published_courses, 4);
  assert.equal(inv.rows[0].regeneration_programs, 8);
  assert.equal(inv.rows[0].workshops, 8);
  assert.equal(inv.rows[0].workshop_sessions, 16);
  assert.equal(inv.rows[0].published_assessments, 0);

  // 2. Transactional live PostgreSQL verification (100% ROLLED BACK after assertions!)
  await client.query("BEGIN");

  const userA = randomUUID();
  const userB = randomUUID();
  await client.query(
    `INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
     VALUES
       ($1, 'authenticated', 'authenticated', 'p79-user-a@test.invalid', '$2a$10$abcdefghijklmnopqrstuv', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Peserta Uji A"}', now(), now()),
       ($2, 'authenticated', 'authenticated', 'p79-user-b@test.invalid', '$2a$10$abcdefghijklmnopqrstuv', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Peserta Uji B"}', now(), now())`,
    [userA, userB],
  );
  await client.query(
    `INSERT INTO public.profiles (id, full_name, role, account_status)
     VALUES ($1, 'Peserta Uji A', 'user', 'active'), ($2, 'Peserta Uji B', 'user', 'active')
     ON CONFLICT (id) DO UPDATE SET account_status = 'active', role = 'user'`,
    [userA, userB],
  );

  // Free workshop (Tari Saman, price = 0)
  const freeWorkshop = workshopPreviewsSeed.find((w) => w.price === 0);
  const paidWorkshop = workshopPreviewsSeed.find((w) => w.price > 0);
  const otherWorkshop = workshopPreviewsSeed.find(
    (w) => w.price > 0 && w.id !== paidWorkshop.id,
  );
  assert.ok(freeWorkshop && paidWorkshop && otherWorkshop);

  const freeSession = freeWorkshop.sessions[0];
  const paidSession = paidWorkshop.sessions[0];
  const holdUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  // 2a. Free booking → confirmed + ticket issued without Midtrans
  const freeBookingRes = await client.query(
    "SELECT public.warisan_reserve_workshop_booking($1, $2, 1, $3, $4) AS id",
    [userA, freeSession.id, `live-free-${randomUUID()}`, holdUntil],
  );
  const freeBookingId = freeBookingRes.rows[0].id;
  const freeBookingRow = await client.query(
    "SELECT status, total_price FROM public.bookings WHERE id = $1",
    [freeBookingId],
  );
  assert.equal(freeBookingRow.rows[0].status, "confirmed");
  assert.equal(Number(freeBookingRow.rows[0].total_price), 0);

  const freeTicketHash = createHash("sha256")
    .update(`live-qr-free-${freeBookingId}`)
    .digest("hex");
  const freeTicket = await client.query(
    "SELECT * FROM public.warisan_issue_workshop_ticket($1, 'WRS-FREE-0001', $2)",
    [freeBookingId, freeTicketHash],
  );
  assert.equal(freeTicket.rows[0].status, "valid");

  // 2b. Duplicate active booking by same user for same session is rejected
  await client.query("SAVEPOINT sp_dup");
  await assert.rejects(
    () =>
      client.query(
        "SELECT public.warisan_reserve_workshop_booking($1, $2, 1, $3, $4)",
        [userA, freeSession.id, `live-dup-${randomUUID()}`, holdUntil],
      ),
    /bookings_active_session_user_uidx|duplicate key/i,
  );
  await client.query("ROLLBACK TO SAVEPOINT sp_dup");

  // 2c. Paid booking → awaiting_payment → Midtrans init (reused on retry) → reconcile settlement → ticket issued
  const paidBookingRes = await client.query(
    "SELECT public.warisan_reserve_workshop_booking($1, $2, 1, $3, $4) AS id",
    [userA, paidSession.id, `live-paid-${randomUUID()}`, holdUntil],
  );
  const paidBookingId = paidBookingRes.rows[0].id;
  const orderId = `WARISAN-${paidBookingId.replaceAll("-", "").slice(0, 12)}-live01`;

  const init1 = await client.query(
    "SELECT * FROM public.warisan_init_midtrans_payment($1, $2, $3, $4, 'snap-tok-1', 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-1')",
    [userA, paidBookingId, orderId, `snap:${paidBookingId}`],
  );
  assert.equal(init1.rows[0].reused, false);
  const init2 = await client.query(
    "SELECT * FROM public.warisan_init_midtrans_payment($1, $2, $3, $4, 'snap-tok-2', 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-2')",
    [userA, paidBookingId, `${orderId}b`, `snap:${paidBookingId}`],
  );
  assert.equal(init2.rows[0].reused, true);
  assert.equal(init2.rows[0].provider_order_id, orderId);

  const paidTicketHash = createHash("sha256")
    .update(`live-qr-paid-${paidBookingId}`)
    .digest("hex");
  const reconciled = await client.query(
    `SELECT * FROM public.warisan_reconcile_midtrans_payment(
      $1, 'midtrans-tx-live-001', 'settlement', 'accept', 'qris',
      $2, 'confirmed', NULL, '{"order_id":"test"}'::jsonb, 'WRS-PAID-0001', $3
    )`,
    [orderId, `${paidSession.price}.00`, paidTicketHash],
  );
  assert.equal(reconciled.rows[0].booking_status, "confirmed");
  assert.equal(reconciled.rows[0].transaction_status, "confirmed");
  assert.equal(reconciled.rows[0].ticket_code, "WRS-PAID-0001");

  // 2d. Stale out-of-order pending/expire notification must NOT regress confirmed payment
  const stale = await client.query(
    `SELECT * FROM public.warisan_reconcile_midtrans_payment(
      $1, 'midtrans-tx-live-001', 'expire', NULL, 'qris',
      $2, 'expired', NULL, '{}'::jsonb, NULL, NULL
    )`,
    [orderId, `${paidSession.price}.00`],
  );
  assert.equal(stale.rows[0].transaction_status, "confirmed");
  assert.equal(stale.rows[0].booking_status, "confirmed");

  // 2e. Check-in authorization, attendance window, single-use, and duplicate rejection
  const ownerRes = await client.query(
    "SELECT owner_id FROM public.partners WHERE id = $1",
    [paidWorkshop.partner_id],
  );
  const wrongOwnerRes = await client.query(
    "SELECT owner_id FROM public.partners WHERE id = $1",
    [otherWorkshop.partner_id],
  );
  const partnerOwnerId = ownerRes.rows[0].owner_id;
  const wrongPartnerOwnerId = wrongOwnerRes.rows[0].owner_id;

  // Wrong partner blocked
  await client.query("SAVEPOINT sp_partner");
  await assert.rejects(
    () =>
      client.query(
        "SELECT * FROM public.warisan_checkin_workshop_ticket($1, $2, 'WRS-PAID-0001', NULL, $3)",
        [wrongPartnerOwnerId, paidSession.id, paidSession.starts_at],
      ),
    /Unauthorized partner/i,
  );
  await client.query("ROLLBACK TO SAVEPOINT sp_partner");

  // Too early outside attendance window rejected
  const tooEarly = new Date(
    Date.parse(paidSession.starts_at) - 4 * 60 * 60 * 1000,
  ).toISOString();
  const earlyCheck = await client.query(
    "SELECT * FROM public.warisan_checkin_workshop_ticket($1, $2, NULL, $3, $4)",
    [partnerOwnerId, paidSession.id, paidTicketHash, tooEarly],
  );
  assert.equal(earlyCheck.rows[0].outcome, "outside_attendance_window");

  // Valid check-in inside window succeeds atomically
  const validCheck = await client.query(
    "SELECT * FROM public.warisan_checkin_workshop_ticket($1, $2, NULL, $3, $4)",
    [partnerOwnerId, paidSession.id, paidTicketHash, paidSession.starts_at],
  );
  assert.equal(validCheck.rows[0].outcome, "checked_in");

  // Duplicate check-in rejected
  const dupCheck = await client.query(
    "SELECT * FROM public.warisan_checkin_workshop_ticket($1, $2, 'WRS-PAID-0001', NULL, $3)",
    [partnerOwnerId, paidSession.id, paidSession.starts_at],
  );
  assert.equal(dupCheck.rows[0].outcome, "already_used");

  // 2f. Late payment after expiry preserves payment as review_required without issuing over-capacity ticket
  const lateBookingRes = await client.query(
    "SELECT public.warisan_reserve_workshop_booking($1, $2, 1, $3, $4) AS id",
    [userB, paidSession.id, `live-late-${randomUUID()}`, holdUntil],
  );
  const lateBookingId = lateBookingRes.rows[0].id;
  const lateOrderId = `WARISAN-${lateBookingId.replaceAll("-", "").slice(0, 12)}-late01`;
  await client.query(
    "SELECT * FROM public.warisan_init_midtrans_payment($1, $2, $3, $4, 'snap-late', 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-late')",
    [userB, lateBookingId, lateOrderId, `snap:${lateBookingId}`],
  );
  // Cancel unpaid booking first (simulating released seat), then late settlement arrives
  await client.query(
    "SELECT * FROM public.warisan_cancel_unpaid_booking($1, $2)",
    [userB, lateBookingId],
  );
  const lateReconcile = await client.query(
    `SELECT * FROM public.warisan_reconcile_midtrans_payment(
      $1, 'midtrans-tx-late-001', 'settlement', 'accept', 'bank_transfer',
      $2, 'confirmed', NULL, '{}'::jsonb, 'WRS-LATE-0001', $3
    )`,
    [
      lateOrderId,
      `${paidSession.price}.00`,
      createHash("sha256").update("late-qr").digest("hex"),
    ],
  );
  assert.equal(lateReconcile.rows[0].transaction_status, "review_required");
  assert.equal(
    lateReconcile.rows[0].exception_code,
    "late_payment_after_expiry",
  );
  assert.equal(lateReconcile.rows[0].ticket_id, null);

  // 2g. RLS isolation check as authenticated User B (must NOT read User A's ticket or payment)
  await client.query("SET LOCAL ROLE authenticated");
  await client.query("SELECT set_config('request.jwt.claims', $1, true)", [
    JSON.stringify({ sub: userB, role: "authenticated" }),
  ]);
  const leakedTickets = await client.query(
    "SELECT id FROM public.workshop_tickets WHERE booking_id = $1",
    [paidBookingId],
  );
  const leakedPayments = await client.query(
    "SELECT id FROM public.midtrans_payments WHERE booking_id = $1",
    [paidBookingId],
  );
  assert.equal(leakedTickets.rowCount, 0);
  assert.equal(leakedPayments.rowCount, 0);

  await client.query("ROLLBACK");

  process.stdout.write(
    JSON.stringify(
      {
        status: "PASS",
        project,
        inventory: inv.rows[0],
        verified_workflows: [
          "free_booking_instant_confirm_and_ticket",
          "duplicate_active_booking_blocked",
          "paid_booking_midtrans_init_reuse_and_settlement_reconciliation",
          "stale_out_of_order_webhook_regression_blocked",
          "partner_ownership_checkin_authorization",
          "dd017_attendance_window_enforced",
          "atomic_single_use_qr_checkin_and_duplicate_blocked",
          "late_payment_after_expiry_flagged_review_required_without_ticket",
          "rls_cross_user_isolation_tickets_and_midtrans_payments",
        ],
        cleanup: "100% rolled back; 0 temporary rows persisted",
      },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
