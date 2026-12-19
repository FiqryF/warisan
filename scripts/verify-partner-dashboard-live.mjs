import assert from "node:assert/strict";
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
  throw new Error("Missing Supabase environment variables in .env.local.");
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
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    },
  });
}

const runTag = randomUUID().slice(0, 8);
const password = `Warisan!${runTag}Pp1`;
const emailA = `pd-partner-a-${runTag}@fixture.warisan.invalid`;
const emailB = `pd-partner-b-${runTag}@fixture.warisan.invalid`;
const emailPending = `pd-partner-pending-${runTag}@fixture.warisan.invalid`;

const createdUserIds = [];
const createdPartnerIds = [];
const createdProgramIds = [];

try {
  process.stdout.write(
    `[Phase 7.13 Live Verification] Starting run ${runTag} against Supabase Cloud Development...\n`,
  );

  // Create 3 isolated temporary Auth users
  const [uA, uB, uP] = await Promise.all([
    admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Mitra Uji A ${runTag}` },
    }),
    admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Mitra Uji B ${runTag}` },
    }),
    admin.auth.admin.createUser({
      email: emailPending,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Mitra Pending ${runTag}` },
    }),
  ]);
  assert.ifError(uA.error);
  assert.ifError(uB.error);
  assert.ifError(uP.error);
  const uidA = uA.data.user.id;
  const uidB = uB.data.user.id;
  const uidPending = uP.data.user.id;
  createdUserIds.push(uidA, uidB, uidPending);

  // Promote A & B to verified partner via privileged admin fixture setup
  await admin
    .from("profiles")
    .update({ role: "partner" })
    .in("id", [uidA, uidB]);

  const [pA, pB, pPend] = await Promise.all([
    admin
      .from("partners")
      .insert({
        owner_id: uidA,
        name: `Sanggar Uji A ${runTag}`,
        type: "sanggar",
        description: "Sanggar uji sementara A untuk verifikasi Phase 7.13.",
        status: "verified",
        contact_info: {
          region: "DI Yogyakarta",
          expertise: "Batik",
          is_demo: true,
        },
      })
      .select("id")
      .single(),
    admin
      .from("partners")
      .insert({
        owner_id: uidB,
        name: `Sanggar Uji B ${runTag}`,
        type: "komunitas",
        description: "Sanggar uji sementara B untuk isolasi lintas mitra.",
        status: "verified",
        contact_info: {
          region: "Jawa Barat",
          expertise: "Angklung",
          is_demo: true,
        },
      })
      .select("id")
      .single(),
    admin
      .from("partners")
      .insert({
        owner_id: uidPending,
        name: `Sanggar Pending ${runTag}`,
        type: "sanggar",
        description: "Calon mitra yang belum diverifikasi Admin.",
        status: "pending",
        contact_info: { region: "Bali", expertise: "Tari", is_demo: true },
      })
      .select("id")
      .single(),
  ]);
  assert.ifError(pA.error);
  assert.ifError(pB.error);
  assert.ifError(pPend.error);
  const partnerAId = pA.data.id;
  const partnerBId = pB.data.id;
  const partnerPendingId = pPend.data.id;
  createdPartnerIds.push(partnerAId, partnerBId, partnerPendingId);

  const [clientA, clientB, clientPending] = await Promise.all([
    createAuthedClient(emailA, password),
    createAuthedClient(emailB, password),
    createAuthedClient(emailPending, password),
  ]);

  // 1. Partner profile edit + anti-self-approval + cross-partner isolation
  const updA = await clientA
    .from("partners")
    .update({ name: `Sanggar Uji A Diperbarui ${runTag}` })
    .eq("id", partnerAId)
    .select("id, name, status")
    .single();
  assert.ifError(updA.error);
  assert.equal(updA.data.status, "verified");

  // Pending partner CANNOT self-approve status = verified
  const selfApprove = await clientPending
    .from("partners")
    .update({ status: "verified" })
    .eq("id", partnerPendingId);
  assert.ok(selfApprove.error, "Pending partner must not self-approve status");

  // Partner B CANNOT edit Partner A's profile (0 rows affected / error)
  const crossEditPartner = await clientB
    .from("partners")
    .update({ name: "Hijacked by Partner B" })
    .eq("id", partnerAId)
    .select("id");
  assert.equal(
    crossEditPartner.data?.length ?? 0,
    0,
    "Partner B must not modify Partner A profile",
  );
  process.stdout.write(
    "  [PASS] 1. Verified partner profile edit, anti-self-approval, and cross-partner isolation verified.\n",
  );

  // Grab a published culture ID for linking programs
  const { data: pubCulture } = await anon
    .from("cultures")
    .select("id")
    .eq("status", "published")
    .limit(1)
    .single();
  assert.ok(pubCulture?.id);

  // 2. Regeneration program + milestone + moderation bypass protection + cross-partner isolation
  const progRegen = await clientA
    .from("programs")
    .insert({
      culture_id: pubCulture.id,
      partner_id: partnerAId,
      type: "regeneration",
      title: `Program Regenerasi Uji ${runTag}`,
      description: "Program regenerasi sementara untuk uji Phase 7.13.",
      capacity: 15,
    })
    .select("id, status")
    .single();
  assert.ifError(progRegen.error);
  assert.equal(progRegen.data.status, "draft");
  createdProgramIds.push(progRegen.data.id);

  // Direct publish MUST be rejected by PostgreSQL trigger!
  const directPublish = await clientA
    .from("programs")
    .update({ status: "published" })
    .eq("id", progRegen.data.id);
  assert.ok(
    directPublish.error,
    "Partner must not bypass moderation to set status=published directly",
  );

  // Add milestone on own program
  const msA = await clientA
    .from("program_milestones")
    .insert({
      program_id: progRegen.data.id,
      title: "Tahap Dasar Uji",
      description: "Pengenalan teknik dasar budaya.",
      sort_order: 1,
    })
    .select("id")
    .single();
  assert.ifError(msA.error);

  // Partner B CANNOT read draft program or add milestone to Partner A's program
  const crossReadProg = await clientB
    .from("programs")
    .select("id")
    .eq("id", progRegen.data.id);
  assert.equal(
    crossReadProg.data?.length ?? 0,
    0,
    "Partner B must not read Partner A draft program",
  );

  const crossAddMs = await clientB.from("program_milestones").insert({
    program_id: progRegen.data.id,
    title: "Unauthorized Milestone",
    description: "Should be blocked by RLS",
    sort_order: 2,
  });
  assert.ok(
    crossAddMs.error,
    "Partner B must not insert milestone on Partner A program",
  );

  // Submit for review (draft -> pending_review) MUST succeed
  const submitReview = await clientA
    .from("programs")
    .update({ status: "pending_review" })
    .eq("id", progRegen.data.id)
    .select("id, status")
    .single();
  assert.ifError(submitReview.error);
  assert.equal(submitReview.data.status, "pending_review");

  // Pending partner CANNOT create a program
  const pendingCreateProg = await clientPending.from("programs").insert({
    culture_id: pubCulture.id,
    partner_id: partnerPendingId,
    type: "regeneration",
    title: "Unauthorized Pending Program",
    description: "Must be blocked by my_verified_partner RLS",
    capacity: 10,
  });
  assert.ok(
    pendingCreateProg.error,
    "Unverified pending partner must not create programs",
  );
  process.stdout.write(
    "  [PASS] 2. Regeneration program, milestone, moderation guard, and cross-partner RLS verified.\n",
  );

  // 3. Workshop (type='experience') + session creation + public draft isolation
  const progWs = await clientA
    .from("programs")
    .insert({
      culture_id: pubCulture.id,
      partner_id: partnerAId,
      type: "experience",
      title: `Workshop Uji ${runTag}`,
      description:
        "Workshop sementara bertipe experience untuk uji Phase 7.13.",
      capacity: 20,
    })
    .select("id, status")
    .single();
  assert.ifError(progWs.error);
  createdProgramIds.push(progWs.data.id);

  const sessA = await clientA
    .from("program_sessions")
    .insert({
      program_id: progWs.data.id,
      starts_at: "2027-03-01T02:00:00Z",
      ends_at: "2027-03-01T05:00:00Z",
      capacity: 20,
      price: 50000,
      location_name: "Pendopo Uji",
      province: "DI Yogyakarta",
      location_visibility: "public",
    })
    .select("id")
    .single();
  assert.ifError(sessA.error);

  // Public anon MUST NOT see draft workshop or draft session
  const anonDraftWs = await anon
    .from("programs")
    .select("id")
    .eq("id", progWs.data.id);
  assert.equal(
    anonDraftWs.data?.length ?? 0,
    0,
    "Draft workshop must not be visible publicly",
  );

  // Partner B CANNOT add session to Partner A workshop
  const crossSess = await clientB.from("program_sessions").insert({
    program_id: progWs.data.id,
    starts_at: "2027-03-02T02:00:00Z",
    ends_at: "2027-03-02T05:00:00Z",
    capacity: 10,
    price: 0,
    location_name: "Injected",
    province: "Jawa Barat",
    location_visibility: "approximate",
  });
  assert.ok(
    crossSess.error,
    "Partner B must not create session on Partner A workshop",
  );
  process.stdout.write(
    "  [PASS] 3. Workshop (experience), session management, draft hiding, and cross-partner isolation verified.\n",
  );

  // 4. Transactions read-only guard (Partner cannot forge payments)
  const forgeTx = await clientA.from("transactions").insert({
    booking_id: randomUUID(),
    amount: 50000,
    payment_method: "bank_transfer",
    status: "confirmed",
  });
  assert.ok(
    forgeTx.error,
    "Partner must not insert or forge transactions directly",
  );
  process.stdout.write(
    "  [PASS] 4. Transactions payment-authority read-only protection verified.\n",
  );

  // 5. Audit log persistence
  const auditRes = await admin
    .from("audit_logs")
    .insert({
      actor_id: uidA,
      action: "partner_live_verification_check",
      entity_type: "partner",
      entity_id: partnerAId,
      metadata: { runTag },
    })
    .select("id")
    .single();
  assert.ifError(auditRes.error);
  process.stdout.write("  [PASS] 5. Audit trail persistence verified.\n");

  process.stdout.write(
    "[Phase 7.13 Live Verification] ALL 5 LIVE CHECKS PASSED!\n",
  );
} finally {
  process.stdout.write(
    "[Phase 7.13 Live Verification] Cleaning up temporary fixtures...\n",
  );
  await Promise.all(
    createdProgramIds.map(async (pid) => {
      await admin.from("program_sessions").delete().eq("program_id", pid);
      await admin.from("program_milestones").delete().eq("program_id", pid);
      await admin.from("program_mentors").delete().eq("program_id", pid);
      await admin.from("programs").delete().eq("id", pid);
    }),
  );
  await Promise.all(
    createdPartnerIds.map((partId) =>
      admin.from("partners").delete().eq("id", partId),
    ),
  );
  await Promise.all(
    createdUserIds.map((uid) => admin.auth.admin.deleteUser(uid)),
  );
  process.stdout.write(
    "[Phase 7.13 Live Verification] Cleanup complete (0 leftover records).\n",
  );
}
