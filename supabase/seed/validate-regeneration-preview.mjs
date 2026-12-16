import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export function regenerationId(kind, key) {
  const bytes = createHash("sha256")
    .update(`warisan:phase78:${kind}:${key}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

export function encodeStructuredDescription(summary, meta) {
  return `${summary.trim()}\n\n<!-- warisan-regeneration-meta:${JSON.stringify(meta)} -->`;
}

export function validateRegenerationPreview(programs, validCultureIds = null) {
  assert.ok(Array.isArray(programs), "Programs must be an array");
  assert.equal(programs.length, 8, "Expected exactly 8 demonstration programs");

  const seenProgramIds = new Set();
  const seenSlugs = new Set();
  const seenCultureIds = new Set();
  const seenPartnerIds = new Set();
  const seenMentorUserIds = new Set();
  const seenEmails = new Set();
  const seenMilestoneIds = new Set();
  const seenSkillIds = new Set();
  const regions = new Set();
  const categories = new Set();
  const sources = new Set();

  let totalMilestones = 0;

  for (const program of programs) {
    assert.match(program.id, UUID_RE, `Invalid program id: ${program.slug}`);
    assert.ok(
      !seenProgramIds.has(program.id),
      `Duplicate program id: ${program.id}`,
    );
    seenProgramIds.add(program.id);

    assert.ok(
      program.slug && !seenSlugs.has(program.slug),
      `Duplicate slug: ${program.slug}`,
    );
    seenSlugs.add(program.slug);

    assert.match(
      program.culture_id,
      UUID_RE,
      `Invalid culture_id: ${program.slug}`,
    );
    assert.ok(
      !seenCultureIds.has(program.culture_id),
      `Duplicate culture_id: ${program.culture_id}`,
    );
    if (validCultureIds) {
      assert.ok(
        validCultureIds.has(program.culture_id),
        `Unknown culture_id ${program.culture_id} for ${program.slug}`,
      );
    }
    seenCultureIds.add(program.culture_id);

    assert.ok(program.title.trim().length > 0 && program.title.length <= 255);
    assert.ok(program.summary.trim().length >= 30);
    assert.equal(program.demo_label, "Program Demonstrasi");
    assert.ok(
      Number.isInteger(program.capacity) &&
        program.capacity >= 4 &&
        program.capacity <= 30,
    );
    assert.ok(
      Number.isInteger(program.duration_weeks) &&
        program.duration_weeks >= 4 &&
        program.duration_weeks <= 16,
    );
    assert.ok(["hybrid", "in_person", "online"].includes(program.format));
    assert.ok(program.region.trim().length > 0);
    assert.ok(program.category.trim().length > 0);
    regions.add(program.region);
    categories.add(program.category);

    // Mentor demonstration integrity
    const { mentor } = program;
    assert.match(mentor.user_id, UUID_RE);
    assert.match(mentor.partner_id, UUID_RE);
    assert.ok(
      !seenMentorUserIds.has(mentor.user_id),
      `Duplicate mentor user_id: ${mentor.user_id}`,
    );
    assert.ok(
      !seenPartnerIds.has(mentor.partner_id),
      `Duplicate partner_id: ${mentor.partner_id}`,
    );
    assert.ok(
      !seenEmails.has(mentor.email),
      `Duplicate mentor email: ${mentor.email}`,
    );
    assert.ok(
      mentor.email.endsWith("@demo.warisan.invalid"),
      `Demo mentor email must use @demo.warisan.invalid: ${mentor.email}`,
    );
    assert.ok(
      mentor.display_name.includes("Demo"),
      `Demo mentor display_name must clearly include Demo: ${mentor.display_name}`,
    );
    assert.ok(mentor.partner_name.includes("Demo"));
    assert.ok(mentor.bio.trim().length >= 20);
    assert.ok(mentor.expertise.trim().length >= 5);
    seenMentorUserIds.add(mentor.user_id);
    seenPartnerIds.add(mentor.partner_id);
    seenEmails.add(mentor.email);

    // Schedule dates
    const { schedule } = program;
    assert.match(schedule.session_id, UUID_RE);
    const openAt = Date.parse(schedule.enrollment_opens_at);
    const closeAt = Date.parse(schedule.enrollment_closes_at);
    const startAt = Date.parse(schedule.starts_at);
    const endAt = Date.parse(schedule.ends_at);
    assert.ok(
      Number.isFinite(openAt) && Number.isFinite(closeAt) && closeAt > openAt,
    );
    assert.ok(
      Number.isFinite(startAt) && Number.isFinite(endAt) && endAt > startAt,
    );
    assert.equal(
      schedule.price,
      0,
      "Phase 7.8 demonstration programs must have price 0",
    );

    // Learning metadata & sources
    assert.ok(
      Array.isArray(program.objectives) && program.objectives.length >= 2,
    );
    assert.ok(
      Array.isArray(program.requirements) && program.requirements.length >= 2,
    );
    assert.ok(program.expected_outcome.trim().length >= 20);
    assert.ok(Array.isArray(program.sources) && program.sources.length >= 1);
    for (const source of program.sources) {
      assert.ok(source.title.trim() && source.publisher.trim());
      assert.ok(
        source.url.startsWith("https://"),
        `Source URL must be HTTPS: ${source.url}`,
      );
      sources.add(source.url);
    }

    // Skill metadata for Phase 7.10 portfolio readiness
    assert.match(program.skill.id, UUID_RE);
    assert.ok(!seenSkillIds.has(program.skill.id));
    assert.ok(
      program.skill.name.trim().length > 0 &&
        program.skill.description.trim().length > 0,
    );
    seenSkillIds.add(program.skill.id);

    // Milestones
    assert.ok(
      Array.isArray(program.milestones) && program.milestones.length >= 6,
    );
    const seenOrders = new Set();
    for (const milestone of program.milestones) {
      assert.match(milestone.id, UUID_RE);
      assert.ok(!seenMilestoneIds.has(milestone.id));
      seenMilestoneIds.add(milestone.id);
      assert.ok(
        Number.isInteger(milestone.sort_order) && milestone.sort_order >= 1,
      );
      assert.ok(!seenOrders.has(milestone.sort_order));
      seenOrders.add(milestone.sort_order);
      assert.ok(
        milestone.title.trim().length > 0 && milestone.title.length <= 255,
      );
      assert.ok(milestone.objective.trim().length > 0);
      assert.ok(milestone.required_activity.trim().length > 0);
      assert.ok(milestone.expected_outcome.trim().length > 0);
      assert.ok(milestone.required_submission.trim().length > 0);
      totalMilestones += 1;
    }
  }

  assert.equal(
    totalMilestones,
    56,
    `Expected 56 total milestones, got ${totalMilestones}`,
  );

  return {
    programs: programs.length,
    mentors: seenPartnerIds.size,
    milestones: totalMilestones,
    skills: seenSkillIds.size,
    cultures_linked: seenCultureIds.size,
    regions: regions.size,
    categories: categories.size,
    unique_sources: sources.size,
  };
}
