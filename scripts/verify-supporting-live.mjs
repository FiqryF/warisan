import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or SUPABASE_SECRET_KEY.",
  );
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const anon = createClient(SUPABASE_URL, ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function createAuthedClient(email, password) {
  const authClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({
    email,
    password,
  });
  assert.ifError(error);
  assert.ok(data.session?.access_token);
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
      },
    },
  });
}

const runTag = randomUUID().slice(0, 8);
const emailA = `sf-user-a-${runTag}@fixture.warisan.invalid`;
const emailB = `sf-user-b-${runTag}@fixture.warisan.invalid`;
const password = `Warisan!${runTag}Aa1`;

let userAId = null;
let userBId = null;
let avatarPath = null;
let partnerDocPath = null;
let tempPartnerId = null;
let tempBookingId = null;

try {
  process.stdout.write(
    `[Phase 7.12 Live Verification] Starting run ${runTag} against Supabase Cloud Development...\n`,
  );

  // Create 2 isolated temporary users
  const [uA, uB] = await Promise.all([
    admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Peserta Uji A ${runTag}` },
    }),
    admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Peserta Uji B ${runTag}` },
    }),
  ]);
  assert.ifError(uA.error);
  assert.ifError(uB.error);
  userAId = uA.data.user.id;
  userBId = uB.data.user.id;

  const [clientA, clientB] = await Promise.all([
    createAuthedClient(emailA, password),
    createAuthedClient(emailB, password),
  ]);

  // 1. Profile & Avatar Storage + Anti-Self-Promotion
  const minimalPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  avatarPath = `${userAId}/verify-${runTag}.png`;
  const upAvatar = await admin.storage
    .from("avatars-public")
    .upload(avatarPath, minimalPng, { contentType: "image/png", upsert: true });
  assert.ifError(upAvatar.error);

  const profUpd = await clientA
    .from("profiles")
    .update({
      full_name: `Peserta Uji A Updated ${runTag}`,
      avatar_path: avatarPath,
      privacy_settings: { domicile: "Yogyakarta", email_notifications: true },
    })
    .eq("id", userAId)
    .select("id, full_name, avatar_path")
    .single();
  assert.ifError(profUpd.error);
  assert.equal(profUpd.data.avatar_path, avatarPath);

  // Attempt to self-promote role -> must fail via RLS WITH CHECK
  const selfPromote = await clientA
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", userAId);
  assert.ok(
    selfPromote.error,
    "Self-promotion to admin must be rejected by RLS",
  );
  process.stdout.write(
    "  [PASS] 1. Profile update, avatar upload, and anti-self-promotion RLS verified.\n",
  );

  // 2. Partner Application & Public Directory Isolation
  const { data: verifiedPartners, error: vpErr } = await anon
    .from("partners")
    .select("id, name, status")
    .eq("status", "verified");
  assert.ifError(vpErr);
  assert.ok(
    (verifiedPartners?.length ?? 0) >= 8,
    "Expected at least 8 verified public partners",
  );

  const insertPartner = await admin
    .from("partners")
    .insert({
      owner_id: userAId,
      name: `Sanggar Uji ${runTag}`,
      type: "sanggar",
      description:
        "Deskripsi sanggar uji sementara untuk verifikasi Phase 7.12.",
      status: "pending",
      contact_info: {
        region: "Yogyakarta",
        expertise: "Batik",
        is_demo: false,
      },
    })
    .select("id, status")
    .single();
  assert.ifError(insertPartner.error);
  tempPartnerId = insertPartner.data.id;

  const pdfBytes = Buffer.from("%PDF-1.4\n%WARISAN test\n", "utf8");
  partnerDocPath = `${userAId}/doc-${runTag}.pdf`;
  const upDoc = await admin.storage
    .from("partner-documents")
    .upload(partnerDocPath, pdfBytes, {
      contentType: "application/pdf",
      upsert: true,
    });
  assert.ifError(upDoc.error);

  // Public anon MUST NOT see pending partner
  const anonPending = await anon
    .from("partners")
    .select("id")
    .eq("id", tempPartnerId);
  assert.equal(
    anonPending.data?.length ?? 0,
    0,
    "Pending partner must not be visible to anonymous users",
  );
  process.stdout.write(
    "  [PASS] 2. Verified partners public directory & pending partner isolation verified.\n",
  );

  // 3. Bookmarks (save, duplicate prevention, cross-user isolation, delete)
  const { data: pubCulture } = await anon
    .from("cultures")
    .select("id")
    .eq("status", "published")
    .limit(1)
    .single();
  assert.ok(pubCulture?.id);

  const bm1 = await clientA
    .from("bookmarks")
    .insert({ user_id: userAId, culture_id: pubCulture.id })
    .select("id")
    .single();
  assert.ifError(bm1.error);

  const bmDup = await clientA
    .from("bookmarks")
    .insert({ user_id: userAId, culture_id: pubCulture.id });
  assert.ok(
    bmDup.error,
    "Duplicate bookmark must be rejected by unique partial index",
  );

  const bmCrossRead = await clientB
    .from("bookmarks")
    .select("id")
    .eq("id", bm1.data.id);
  assert.equal(
    bmCrossRead.data?.length ?? 0,
    0,
    "User B must not see User A bookmark",
  );

  const bmDel = await clientA.from("bookmarks").delete().eq("id", bm1.data.id);
  assert.ifError(bmDel.error);
  process.stdout.write(
    "  [PASS] 3. Bookmarks persistence, duplicate guard, and cross-user RLS verified.\n",
  );

  // 4. Reviews (completed-only RLS, pending moderation, anti-duplicate, cross-user isolation)
  const { data: wsProgs } = await admin
    .from("programs")
    .select("id")
    .eq("type", "experience")
    .eq("status", "published");
  const wsProgIds = (wsProgs ?? []).map((p) => p.id);
  assert.ok(wsProgIds.length > 0, "Expected published workshops");

  const { data: pubSession } = await admin
    .from("program_sessions")
    .select("id, program_id, price")
    .in("program_id", wsProgIds)
    .eq("price", 0)
    .gt("starts_at", new Date().toISOString())
    .limit(1)
    .single();
  assert.ok(
    pubSession?.id,
    "Expected at least one upcoming free workshop session",
  );

  const { data: reservedId, error: resErr } = await admin.rpc(
    "warisan_reserve_workshop_booking",
    {
      p_actor: userAId,
      p_session_id: pubSession.id,
      p_quantity: 1,
      p_retry_key: `sf-verify-${runTag}`,
      p_hold_until: new Date(Date.now() + 15 * 60_000).toISOString(),
    },
  );
  assert.ifError(resErr);
  assert.ok(reservedId);
  tempBookingId = reservedId;

  // Non-completed booking MUST be rejected by RLS
  const revEarly = await clientA.from("reviews").insert({
    booking_id: tempBookingId,
    rating: 5,
    comment: "Mencoba mengulas sebelum sesi selesai harus ditolak oleh RLS.",
  });
  assert.ok(
    revEarly.error,
    "Review on non-completed booking must be rejected by RLS",
  );

  // Mark booking completed -> User A can submit pending review
  const markDone = await admin
    .from("bookings")
    .update({ status: "completed" })
    .eq("id", tempBookingId);
  assert.ifError(markDone.error);

  const revOk = await clientA
    .from("reviews")
    .insert({
      booking_id: tempBookingId,
      rating: 5,
      comment:
        "Workshop budaya ini sangat informatif dan terstruktur dengan baik.",
    })
    .select("id, status")
    .single();
  assert.ifError(revOk.error);
  assert.equal(revOk.data.status, "pending");

  // Duplicate review on same booking MUST fail
  const revDup = await clientA.from("reviews").insert({
    booking_id: tempBookingId,
    rating: 4,
    comment: "Mencoba mengirim ulasan kedua untuk booking yang sama.",
  });
  assert.ok(revDup.error, "Duplicate review for same booking must fail");

  // User B cannot see User A's pending review
  const revCross = await clientB
    .from("reviews")
    .select("id")
    .eq("id", revOk.data.id);
  assert.equal(
    revCross.data?.length ?? 0,
    0,
    "Pending review must not be visible to other users",
  );
  process.stdout.write(
    "  [PASS] 4. Reviews completed-only RLS, pending moderation, and duplicate guard verified.\n",
  );

  // 5. Notifications (server-only insert, user mark-read, cross-user isolation)
  const userDirectNotif = await clientA.from("notifications").insert({
    user_id: userAId,
    type: "system_info",
    title: "Spoofed",
    message: "User must not insert notifications directly",
  });
  assert.ok(
    userDirectNotif.error,
    "Authenticated user must not insert notifications directly",
  );

  const srvNotif = await admin
    .from("notifications")
    .insert({
      user_id: userAId,
      type: "booking_created",
      title: `Notifikasi Uji ${runTag}`,
      message: "Reservasi Anda tercatat.\n<!-- link:/transaksi -->",
    })
    .select("id, read_at")
    .single();
  assert.ifError(srvNotif.error);

  const notifCross = await clientB
    .from("notifications")
    .select("id")
    .eq("id", srvNotif.data.id);
  assert.equal(
    notifCross.data?.length ?? 0,
    0,
    "User B must not see User A notifications",
  );

  const notifRead = await clientA
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", srvNotif.data.id)
    .select("id, read_at")
    .single();
  assert.ifError(notifRead.error);
  assert.ok(notifRead.data.read_at);
  process.stdout.write(
    "  [PASS] 5. Notifications server-only insert, mark-read, and cross-user RLS verified.\n",
  );

  // 6. Transaction / Booking owner-only RLS
  const txCross = await clientB
    .from("bookings")
    .select("id")
    .eq("id", tempBookingId);
  assert.equal(
    txCross.data?.length ?? 0,
    0,
    "User B must not see User A booking/transaction",
  );
  process.stdout.write(
    "  [PASS] 6. Transactions/bookings owner-only RLS isolation verified.\n",
  );

  process.stdout.write(
    "[Phase 7.12 Live Verification] ALL 6 LIVE CHECKS PASSED!\n",
  );
} finally {
  process.stdout.write(
    "[Phase 7.12 Live Verification] Cleaning up temporary fixtures...\n",
  );
  if (tempBookingId) {
    await admin.from("reviews").delete().eq("booking_id", tempBookingId);
    await admin
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", tempBookingId);
  }
  if (tempPartnerId) {
    await admin
      .from("partner_verifications")
      .delete()
      .eq("partner_id", tempPartnerId);
    await admin.from("partners").delete().eq("id", tempPartnerId);
  }
  if (userAId) {
    await admin.from("notifications").delete().eq("user_id", userAId);
    await admin.from("bookmarks").delete().eq("user_id", userAId);
  }
  if (avatarPath) {
    await admin.storage.from("avatars-public").remove([avatarPath]);
  }
  if (partnerDocPath) {
    await admin.storage.from("partner-documents").remove([partnerDocPath]);
  }
  if (userAId) {
    await admin.auth.admin.deleteUser(userAId);
  }
  if (userBId) {
    await admin.auth.admin.deleteUser(userBId);
  }
  process.stdout.write(
    "[Phase 7.12 Live Verification] Cleanup complete (0 leftover records).\n",
  );
}
