import { describe, expect, it } from "vitest";
import {
  buildSafeEvidenceObjectPath,
  canCompleteProgram,
  canTransitionApplication,
  computeCapacityState,
  computeMilestoneProgression,
  extractMentorMeta,
  extractMilestoneMeta,
  extractProgramMeta,
  formatApplicationMotivation,
  isOwnedEvidencePath,
  parseEvidencePayload,
  serializeEvidencePayload,
} from "@/features/regeneration/engine";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";
import { validateRegenerationPreview } from "../../supabase/seed/validate-regeneration-preview.mjs";

const USER_ID = "2bd7b990-89d3-42db-8aad-fe2a3b8129c1";
const OTHER_USER_ID = "3ce8ca01-9ae4-43ec-9bbe-0f3b4c9230d2";
const APP_ID = "aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa";

describe("curated regeneration preview dataset validation", () => {
  it("validates 8 programs, 8 demo mentors, 56 milestones, and 8 skills", () => {
    const manifest = validateRegenerationPreview(regenerationPrograms);
    expect(manifest.programs).toBe(8);
    expect(manifest.mentors).toBe(8);
    expect(manifest.milestones).toBe(56);
    expect(manifest.skills).toBe(8);
    expect(manifest.cultures_linked).toBe(8);
    expect(manifest.regions).toBeGreaterThanOrEqual(7);
    expect(manifest.unique_sources).toBeGreaterThanOrEqual(8);
  });

  it("rejects programs without explicit Demo mentor and Program Demonstrasi labeling", () => {
    const broken = structuredClone(regenerationPrograms);
    broken[0].demo_label = "";
    expect(() => validateRegenerationPreview(broken)).toThrow(
      /Program Demonstrasi/u,
    );

    const brokenMentor = structuredClone(regenerationPrograms);
    brokenMentor[0].mentor.display_name = "Pak Budi Asli";
    expect(() => validateRegenerationPreview(brokenMentor)).toThrow(/Demo/u);
  });
});

describe("structured metadata parsing and motivation formatting", () => {
  it("extracts program, milestone, and mentor structured metadata cleanly", () => {
    const prog = extractProgramMeta(
      APP_ID,
      "Pewaris Nada Angklung",
      'Ringkasan program angklung.\n\n<!-- warisan-regeneration-meta:{"slug":"pewaris-nada-angklung","category":"Musik Tradisional","region":"Jawa Barat","format":"hybrid","duration_weeks":6,"demo_label":"Program Demonstrasi","objectives":["Memahami sejarah angklung"],"requirements":["Komitmen hadir"]} -->',
    );
    expect(prog.summary).toBe("Ringkasan program angklung.");
    expect(prog.meta.slug).toBe("pewaris-nada-angklung");
    expect(prog.meta.duration_weeks).toBe(6);
    expect(prog.meta.demo_label).toBe("Program Demonstrasi");
    expect(prog.meta.objectives).toEqual(["Memahami sejarah angklung"]);

    const ms = extractMilestoneMeta(
      'Pengenalan instrumen.\n\n<!-- warisan-regeneration-meta:{"week_label":"Minggu 1","objective":"Mengenal laras","required_submission":"Catatan ringkas"} -->',
    );
    expect(ms.summary).toBe("Pengenalan instrumen.");
    expect(ms.meta.week_label).toBe("Minggu 1");
    expect(ms.meta.required_submission).toBe("Catatan ringkas");

    const mentor = extractMentorMeta(
      "Mentor Angklung — Demo",
      'Profil mentor demo.\n\n<!-- warisan-regeneration-meta:{"is_demo":true,"expertise":"Musik Tradisional Sunda","region":"Jawa Barat"} -->',
    );
    expect(mentor.bio).toBe("Profil mentor demo.");
    expect(mentor.meta.is_demo).toBe(true);
    expect(mentor.meta.expertise).toBe("Musik Tradisional Sunda");
  });

  it("formats application motivation and round-trips evidence payloads", () => {
    const formatted = formatApplicationMotivation({
      motivation: "Ingin melestarikan angklung bersama komunitas.",
      experience: "Pernah mengikuti ekstrakurikuler musik daerah.",
      learning_goal: "Mampu memainkan pola dasar dengan benar.",
    });
    expect(formatted).toContain("Motivasi:");
    expect(formatted).toContain("Pengalaman Relevan:");
    expect(formatted).toContain("Target Pembelajaran:");

    const serialized = serializeEvidencePayload({
      schema_version: 1,
      summary: "Catatan latihan pola ritme dasar.",
      reflection:
        "Latihan koordinasi memerlukan tempo stabil dan mendengar rekan.",
      reference_url: "https://example.org/angklung-notes",
      storage_path: `${USER_ID}/regeneration-${APP_ID}-sample.pdf`,
      file_name: "catatan-latihan.pdf",
      submitted_at: "2026-12-16T08:00:00.000Z",
      mentor_feedback: "Bagus, pertahankan konsistensi tempo.",
      reviewed_by_name: "Mentor Angklung — Demo",
    });
    const parsed = parseEvidencePayload(serialized);
    expect(parsed?.summary).toBe("Catatan latihan pola ritme dasar.");
    expect(parsed?.mentor_feedback).toBe(
      "Bagus, pertahankan konsistensi tempo.",
    );
    expect(parsed?.storage_path).toContain(USER_ID);
  });
});

describe("application lifecycle transitions aligned with guard_application", () => {
  it("allows only authorized forward and withdrawal transitions", () => {
    expect(canTransitionApplication("submitted", "under_review")).toBe(true);
    expect(canTransitionApplication("submitted", "withdrawn")).toBe(true);
    expect(canTransitionApplication("under_review", "accepted")).toBe(true);
    expect(canTransitionApplication("under_review", "rejected")).toBe(true);
    expect(canTransitionApplication("accepted", "in_progress")).toBe(true);
    expect(canTransitionApplication("in_progress", "completed")).toBe(true);
    expect(canTransitionApplication("in_progress", "withdrawn")).toBe(true);
  });

  it("blocks invalid shortcuts and terminal state reversals", () => {
    expect(canTransitionApplication("submitted", "accepted")).toBe(false);
    expect(canTransitionApplication("submitted", "completed")).toBe(false);
    expect(canTransitionApplication("accepted", "completed")).toBe(false);
    expect(canTransitionApplication("rejected", "accepted")).toBe(false);
    expect(canTransitionApplication("withdrawn", "submitted")).toBe(false);
    expect(canTransitionApplication("completed", "in_progress")).toBe(false);
    expect(canTransitionApplication("submitted", "submitted")).toBe(false);
  });
});

describe("capacity and enrollment window calculations", () => {
  it("computes open, full, upcoming, and closed enrollment states accurately", () => {
    const now = new Date("2026-12-20T00:00:00Z");

    const open = computeCapacityState({
      capacity: 12,
      occupiedSeats: 4,
      enrollmentOpensAt: "2026-12-01T00:00:00Z",
      enrollmentClosesAt: "2027-01-31T00:00:00Z",
      now,
    });
    expect(open).toEqual({
      occupied_seats: 4,
      remaining_seats: 8,
      is_full: false,
      enrollment_state: "open",
    });

    const full = computeCapacityState({
      capacity: 6,
      occupiedSeats: 6,
      enrollmentOpensAt: "2026-12-01T00:00:00Z",
      enrollmentClosesAt: "2027-01-31T00:00:00Z",
      now,
    });
    expect(full.is_full).toBe(true);
    expect(full.remaining_seats).toBe(0);
    expect(full.enrollment_state).toBe("full");

    const upcoming = computeCapacityState({
      capacity: 10,
      occupiedSeats: 0,
      enrollmentOpensAt: "2027-01-01T00:00:00Z",
      enrollmentClosesAt: "2027-02-01T00:00:00Z",
      now,
    });
    expect(upcoming.enrollment_state).toBe("upcoming");

    const closed = computeCapacityState({
      capacity: 10,
      occupiedSeats: 2,
      enrollmentOpensAt: "2026-10-01T00:00:00Z",
      enrollmentClosesAt: "2026-12-10T00:00:00Z",
      now,
    });
    expect(closed.enrollment_state).toBe("closed");
  });
});

describe("sequential milestone progression and completion eligibility", () => {
  const milestones = [
    { id: "m1", sort_order: 1 },
    { id: "m2", sort_order: 2 },
    { id: "m3", sort_order: 3 },
  ];

  it("unlocks only Stage 1 initially and locks subsequent stages", () => {
    const prog = computeMilestoneProgression(milestones, new Map());
    expect(prog.states.get("m1")).toBe("available");
    expect(prog.states.get("m2")).toBe("locked");
    expect(prog.states.get("m3")).toBe("locked");
    expect(prog.progress_percent).toBe(0);
    expect(prog.all_approved).toBe(false);
    expect(prog.next_milestone_id).toBe("m1");
  });

  it("handles submitted, revision_required, and approved unlocks sequentially", () => {
    const submitted = computeMilestoneProgression(
      milestones,
      new Map([["m1", { status: "submitted", reviewed_at: null }]]),
    );
    expect(submitted.states.get("m1")).toBe("submitted");
    expect(submitted.states.get("m2")).toBe("locked");
    expect(submitted.submitted_count).toBe(1);

    const revision = computeMilestoneProgression(
      milestones,
      new Map([
        ["m1", { status: "rejected", reviewed_at: "2026-12-16T09:00:00Z" }],
      ]),
    );
    expect(revision.states.get("m1")).toBe("revision_required");
    expect(revision.states.get("m2")).toBe("locked");

    const stage2Unlocked = computeMilestoneProgression(
      milestones,
      new Map([
        ["m1", { status: "approved", reviewed_at: "2026-12-16T10:00:00Z" }],
      ]),
    );
    expect(stage2Unlocked.states.get("m1")).toBe("approved");
    expect(stage2Unlocked.states.get("m2")).toBe("available");
    expect(stage2Unlocked.states.get("m3")).toBe("locked");
    expect(stage2Unlocked.progress_percent).toBe(33);
    expect(stage2Unlocked.next_milestone_id).toBe("m2");
  });

  it("requires both all milestones approved AND competent evaluation to complete program", () => {
    const emptyProg = computeMilestoneProgression([], new Map());
    expect(emptyProg.progress_percent).toBe(0);
    expect(emptyProg.all_approved).toBe(false);

    expect(canCompleteProgram(false, true)).toBe(false);
    expect(canCompleteProgram(true, false)).toBe(false);
    expect(canCompleteProgram(true, true)).toBe(true);
  });
});

describe("evidence storage path safety and ownership checks", () => {
  it("generates user-scoped paths and rejects traversal or foreign owners", () => {
    const generated = buildSafeEvidenceObjectPath(
      USER_ID,
      APP_ID,
      "application/pdf",
    );
    expect(generated.startsWith(`${USER_ID}/regeneration-${APP_ID}-`)).toBe(
      true,
    );
    expect(generated.endsWith(".pdf")).toBe(true);
    expect(isOwnedEvidencePath(USER_ID, generated)).toBe(true);
    expect(isOwnedEvidencePath(OTHER_USER_ID, generated)).toBe(false);
    expect(
      isOwnedEvidencePath(USER_ID, `${USER_ID}/../${OTHER_USER_ID}/evil.pdf`),
    ).toBe(false);
    expect(isOwnedEvidencePath(USER_ID, `${USER_ID}\\evil.pdf`)).toBe(false);
  });
});
