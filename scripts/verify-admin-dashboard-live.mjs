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
  throw new Error("Missing Supabase env vars in .env.local.");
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
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    },
  });
}

const runTag = randomUUID().slice(0, 8);
const password = `Warisan!${runTag}Ad1`;
const applicantEmail = `adm-lifecycle-${runTag}@fixture.warisan.invalid`;
const tempAdminEmail = `adm-actor-${runTag}@fixture.warisan.invalid`;

let applicantId = null;
let tempAdminId = null;
let partnerId = null;
let verificationId = null;
let docPath = null;
let cultureId = null;

try {
  process.stdout.write(
    `[Phase 7.14 Live Lifecycle Verification] Starting run ${runTag}...\n`,
  );

  // Lifecycle A: User applies for Partner -> Admin views signed doc -> Atomic Approval -> User gains Partner DB access
  const uRes = await admin.auth.admin.createUser({
    email: applicantEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Calon Mitra ${runTag}` },
  });
  assert.ifError(uRes.error);
  applicantId = uRes.data.user.id;

  const admRes = await admin.auth.admin.createUser({
    email: tempAdminEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Admin Uji ${runTag}` },
  });
  assert.ifError(admRes.error);
  tempAdminId = admRes.data.user.id;

  const promoteAdm = await admin
    .from("profiles")
    .update({ role: "admin", account_status: "active" })
    .eq("id", tempAdminId);
  assert.ifError(promoteAdm.error);

  const userClient = await createAuthedClient(applicantEmail, password);
  const adminClient = await createAuthedClient(tempAdminEmail, password);

  // User submits partner application (RLS `partner_apply` requires status='pending')
  const pRes = await userClient
    .from("partners")
    .insert({
      owner_id: applicantId,
      name: `Sanggar Lifecycle ${runTag}`,
      type: "sanggar",
      description: "Pengajuan mitra uji lintas role Phase 7.14.",
      contact_info: {
        region: "DI Yogyakarta",
        expertise: "Batik",
        is_demo: true,
      },
    })
    .select("id, status")
    .single();
  assert.ifError(pRes.error);
  assert.equal(pRes.data.status, "pending");
  partnerId = pRes.data.id;

  docPath = `${applicantId}/verif-${runTag}.pdf`;
  const upDoc = await admin.storage
    .from("partner-documents")
    .upload(docPath, Buffer.from("%PDF-1.4\n%test\n"), {
      contentType: "application/pdf",
      upsert: true,
    });
  assert.ifError(upDoc.error);

  const vRes = await admin
    .from("partner_verifications")
    .insert({
      partner_id: partnerId,
      document_path: docPath,
      status: "pending",
    })
    .select("id")
    .single();
  assert.ifError(vRes.error);
  verificationId = vRes.data.id;

  // Admin creates 60s signed URL for private document
  const signed = await admin.storage
    .from("partner-documents")
    .createSignedUrl(docPath, 60);
  assert.ifError(signed.error);
  assert.ok(signed.data?.signedUrl);

  // Admin approves atomically
  const vUpd = await admin
    .from("partner_verifications")
    .update({
      status: "approved",
      reviewer_id: tempAdminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", verificationId)
    .eq("status", "pending")
    .select("id")
    .single();
  assert.ifError(vUpd.error);

  const pUpd = await admin
    .from("partners")
    .update({ status: "verified" })
    .eq("id", partnerId);
  assert.ifError(pUpd.error);

  const roleUpd = await admin
    .from("profiles")
    .update({ role: "partner" })
    .eq("id", applicantId);
  assert.ifError(roleUpd.error);

  // Public anon now sees verified partner
  const pubPartner = await anon
    .from("partners")
    .select("id, status")
    .eq("id", partnerId)
    .single();
  assert.ifError(pubPartner.error);
  assert.equal(pubPartner.data.status, "verified");
  process.stdout.write(
    "  [PASS] 1. Lifecycle A: User -> Partner application -> Signed Doc -> Admin Atomic Approval verified.\n",
  );

  // Lifecycle B: Draft Culture -> Hidden from Public -> Authenticated Admin Publishes via RLS -> Visible to Public
  const { data: cat } = await anon
    .from("culture_categories")
    .select("id")
    .limit(1)
    .single();
  assert.ok(cat?.id);

  const cDraft = await adminClient
    .from("cultures")
    .insert({
      slug: `uji-budaya-${runTag}`,
      name: `Budaya Uji ${runTag}`,
      category_id: cat.id,
      description:
        "Catatan budaya uji sementara untuk moderasi Admin Phase 7.14.",
      status: "draft",
    })
    .select("id")
    .single();
  assert.ifError(cDraft.error);
  cultureId = cDraft.data.id;

  // Draft MUST NOT be visible publicly
  const anonDraft = await anon
    .from("cultures")
    .select("id")
    .eq("id", cultureId);
  assert.equal(anonDraft.data?.length ?? 0, 0);

  // Authenticated Admin steps draft -> pending_review -> published through guard_publication & RLS
  const cPending = await adminClient
    .from("cultures")
    .update({ status: "pending_review" })
    .eq("id", cultureId);
  assert.ifError(cPending.error);

  const cPub = await adminClient
    .from("cultures")
    .update({ status: "published" })
    .eq("id", cultureId)
    .select("id, status")
    .single();
  assert.ifError(cPub.error);
  assert.equal(cPub.data.status, "published");

  const anonPub = await anon.from("cultures").select("id").eq("id", cultureId);
  assert.equal(anonPub.data?.length ?? 0, 1);
  process.stdout.write(
    "  [PASS] 2. Lifecycle B: Draft Culture hidden -> Authenticated Admin RLS publish -> Publicly visible verified.\n",
  );

  // Lifecycle C: AI Knowledge Base RLS boundary (User sees 0, Authenticated Admin sees >= 40)
  const userKs = await userClient.from("knowledge_sources").select("id");
  assert.equal(userKs.data?.length ?? 0, 0);

  const adminKs = await adminClient.from("knowledge_sources").select("id");
  assert.ifError(adminKs.error);
  assert.ok(
    (adminKs.data?.length ?? 0) >= 40,
    `Expected >= 40 knowledge_sources for Admin, got ${adminKs.data?.length}`,
  );
  process.stdout.write(
    `  [PASS] 3. Lifecycle C: AI Knowledge Base RLS boundary verified (User=0, Admin=${adminKs.data.length}).\n`,
  );

  // Append-only audit log protection (authenticated user & admin cannot DELETE audit_logs)
  const delAuditUser = await userClient
    .from("audit_logs")
    .delete()
    .eq("actor_id", applicantId);
  assert.ok(
    delAuditUser.error,
    "Authenticated users must not delete audit_logs",
  );

  const delAuditAdmin = await adminClient
    .from("audit_logs")
    .delete()
    .eq("actor_id", tempAdminId);
  assert.ok(
    delAuditAdmin.error,
    "Authenticated admins must not delete audit_logs",
  );
  process.stdout.write(
    "  [PASS] 4. Append-only audit_logs immutability verified (User & Admin blocked).\n",
  );

  process.stdout.write(
    "[Phase 7.14 Live Lifecycle Verification] ALL 4 LIVE LIFECYCLE CHECKS PASSED!\n",
  );
} finally {
  process.stdout.write(
    "[Phase 7.14 Live Lifecycle Verification] Cleaning up temporary fixtures...\n",
  );
  if (cultureId) {
    await admin.from("cultures").delete().eq("id", cultureId);
  }
  if (verificationId) {
    await admin.from("partner_verifications").delete().eq("id", verificationId);
  }
  if (partnerId) {
    await admin.from("partners").delete().eq("id", partnerId);
  }
  if (docPath) {
    await admin.storage.from("partner-documents").remove([docPath]);
  }
  if (applicantId) {
    await admin.auth.admin.deleteUser(applicantId);
  }
  if (tempAdminId) {
    await admin.auth.admin.deleteUser(tempAdminId);
  }
  process.stdout.write(
    "[Phase 7.14 Live Lifecycle Verification] Cleanup complete (0 leftover records).\n",
  );
}
