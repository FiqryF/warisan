import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export function workshopId(kind, key) {
  const bytes = createHash("sha256")
    .update(`warisan:phase79:${kind}:${key}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

export function encodeWorkshopDescription(summary, meta) {
  return `${summary.trim()}\n\n<!-- warisan-workshop-meta:${JSON.stringify(meta)} -->`;
}

function assertUnique(set, value, message) {
  assert.ok(!set.has(value), message);
  set.add(value);
}

function validateSessions(workshop, seenSessionIds) {
  assert.ok(
    Array.isArray(workshop.sessions) && workshop.sessions.length >= 2,
    `Expected at least 2 sessions for ${workshop.slug}`,
  );
  let capacitySum = 0;
  for (const session of workshop.sessions) {
    assert.match(
      session.id,
      UUID_RE,
      `Invalid session id for ${workshop.slug}`,
    );
    assertUnique(
      seenSessionIds,
      session.id,
      `Duplicate session id: ${session.id}`,
    );
    const startMs = Date.parse(session.starts_at);
    const endMs = Date.parse(session.ends_at);
    assert.ok(
      Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs,
      `Invalid session dates for ${workshop.slug}`,
    );
    assert.equal(
      session.capacity,
      workshop.capacity_per_session,
      `Session capacity mismatch for ${workshop.slug}`,
    );
    assert.equal(
      session.price,
      workshop.price,
      `Session price mismatch for ${workshop.slug}`,
    );
    assert.ok(session.location_name.trim().length > 0);
    assert.ok(session.province.trim().length > 0);
    assert.ok(session.city.trim().length > 0);
    assert.equal(session.location_visibility, "public");
    capacitySum += session.capacity;
  }
  return { count: workshop.sessions.length, capacitySum };
}

function validateWorkshop(workshop, seen, validCultureIds) {
  assert.match(workshop.id, UUID_RE, `Invalid workshop id: ${workshop.slug}`);
  assertUnique(seen.programIds, workshop.id, `Duplicate id: ${workshop.id}`);
  assert.ok(workshop.slug.trim().length > 0);
  assertUnique(seen.slugs, workshop.slug, `Duplicate slug: ${workshop.slug}`);

  assert.match(workshop.culture_id, UUID_RE);
  assertUnique(
    seen.cultureIds,
    workshop.culture_id,
    `Duplicate culture_id: ${workshop.culture_id}`,
  );
  if (validCultureIds) {
    assert.ok(
      validCultureIds.has(workshop.culture_id),
      `Unknown culture_id: ${workshop.culture_id}`,
    );
  }
  assert.match(workshop.partner_id, UUID_RE);
  assertUnique(
    seen.partnerIds,
    workshop.partner_id,
    `Duplicate partner_id: ${workshop.partner_id}`,
  );

  assert.ok(workshop.title.trim().length > 0 && workshop.title.length <= 255);
  assert.ok(workshop.summary.trim().length >= 30);
  assert.equal(workshop.demo_label, "Workshop Demonstrasi");
  assert.ok(Number.isInteger(workshop.price) && workshop.price >= 0);
  if (workshop.price > 0) {
    assert.equal(
      workshop.payment_notice,
      "Pembayaran Simulasi — Midtrans Sandbox",
    );
  } else {
    assert.equal(workshop.payment_notice, null);
  }
  assert.ok(
    Number.isInteger(workshop.duration_hours) &&
      workshop.duration_hours >= 1 &&
      workshop.duration_hours <= 8,
  );
  assert.ok(
    Number.isInteger(workshop.capacity_per_session) &&
      workshop.capacity_per_session >= 5 &&
      workshop.capacity_per_session <= 50,
  );
  assert.ok(
    Array.isArray(workshop.activities) && workshop.activities.length >= 3,
  );
  assert.ok(
    Array.isArray(workshop.requirements) && workshop.requirements.length >= 2,
  );
  assert.ok(workshop.expected_outcome.trim().length >= 20);
  assert.ok(Array.isArray(workshop.sources) && workshop.sources.length >= 1);
  for (const src of workshop.sources) {
    assert.ok(src.title.trim() && src.publisher.trim());
    assert.ok(
      src.url.startsWith("https://"),
      `Source must be HTTPS: ${src.url}`,
    );
    seen.sources.add(src.url);
  }

  seen.regions.add(workshop.region);
  seen.categories.add(workshop.category);
  return validateSessions(workshop, seen.sessionIds);
}

export function validateWorkshopPreview(workshops, validCultureIds = null) {
  assert.ok(Array.isArray(workshops), "Workshops must be an array");
  assert.equal(
    workshops.length,
    8,
    "Expected exactly 8 demonstration workshops",
  );

  const seen = {
    programIds: new Set(),
    slugs: new Set(),
    cultureIds: new Set(),
    partnerIds: new Set(),
    sessionIds: new Set(),
    regions: new Set(),
    categories: new Set(),
    sources: new Set(),
  };

  let paidCount = 0;
  let freeCount = 0;
  let totalSessions = 0;
  let totalSessionCapacity = 0;
  let singleSessionCapacity = 0;

  for (const workshop of workshops) {
    if (workshop.price > 0) {
      paidCount += 1;
    } else {
      freeCount += 1;
    }
    singleSessionCapacity += workshop.capacity_per_session;
    const { count, capacitySum } = validateWorkshop(
      workshop,
      seen,
      validCultureIds,
    );
    totalSessions += count;
    totalSessionCapacity += capacitySum;
  }

  assert.equal(paidCount, 6, `Expected 6 paid workshops, got ${paidCount}`);
  assert.equal(freeCount, 2, `Expected 2 free workshops, got ${freeCount}`);
  assert.equal(totalSessions, 16, `Expected 16 sessions, got ${totalSessions}`);
  assert.equal(
    singleSessionCapacity,
    125,
    `Expected 125 single-session capacity, got ${singleSessionCapacity}`,
  );
  assert.equal(
    totalSessionCapacity,
    250,
    `Expected 250 total capacity across 16 sessions, got ${totalSessionCapacity}`,
  );

  return {
    workshops: workshops.length,
    paid_workshops: paidCount,
    free_workshops: freeCount,
    sessions: totalSessions,
    single_session_capacity: singleSessionCapacity,
    total_capacity: totalSessionCapacity,
    organizers_reused: seen.partnerIds.size,
    cultures_linked: seen.cultureIds.size,
    regions: seen.regions.size,
    categories: seen.categories.size,
    unique_sources: seen.sources.size,
  };
}
