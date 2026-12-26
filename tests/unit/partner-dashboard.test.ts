import { describe, expect, it } from "vitest";
import {
  canPartnerTransitionStatus,
  computePartnerFinancialSummary,
  partnerCultureCreateSchema,
  partnerLearningCreateSchema,
  partnerProfileUpdateSchema,
  partnerSessionCreateSchema,
  slugifyTitle,
  validateSessionCapacityUpdate,
} from "@/features/partner-dashboard/schemas";
import { buildPartnerActivityTrend } from "@/features/partner-dashboard/statistics-trend";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Phase 7.13 — Partner Dashboard unit tests", () => {
  describe("Publication state machine (moderation bypass protection)", () => {
    it("allows valid partner transitions and strictly blocks direct publication or rejection", () => {
      expect(canPartnerTransitionStatus("draft", "pending_review")).toBe(true);
      expect(canPartnerTransitionStatus("draft", "archived")).toBe(true);
      expect(canPartnerTransitionStatus("rejected", "draft")).toBe(true);
      expect(canPartnerTransitionStatus("rejected", "pending_review")).toBe(
        true,
      );
      expect(canPartnerTransitionStatus("published", "archived")).toBe(true);

      // Partners MUST NEVER bypass Admin moderation
      expect(canPartnerTransitionStatus("draft", "published")).toBe(false);
      expect(canPartnerTransitionStatus("pending_review", "published")).toBe(
        false,
      );
      expect(canPartnerTransitionStatus("draft", "rejected")).toBe(false);
    });
  });

  describe("Workshop session capacity & schedule validation", () => {
    it("prevents reducing capacity below occupied seats (anti-overselling)", () => {
      expect(validateSessionCapacityUpdate(15, 10)).toEqual({ ok: true });
      expect(validateSessionCapacityUpdate(10, 10)).toEqual({ ok: true });
      const bad = validateSessionCapacityUpdate(8, 10);
      expect(bad.ok).toBe(false);
    });

    it("enforces starts_at < ends_at and non-negative price", () => {
      expect(
        partnerSessionCreateSchema.safeParse({
          starts_at: "2027-01-10T02:00:00Z",
          ends_at: "2027-01-10T05:00:00Z",
          capacity: 20,
          price: 50000,
          location_name: "Pendopo Budaya",
          province: "DI Yogyakarta",
        }).success,
      ).toBe(true);

      expect(
        partnerSessionCreateSchema.safeParse({
          starts_at: "2027-01-10T06:00:00Z",
          ends_at: "2027-01-10T05:00:00Z",
          capacity: 20,
          price: 50000,
          location_name: "Pendopo Budaya",
          province: "DI Yogyakarta",
        }).success,
      ).toBe(false);
    });
  });

  describe("Cultural content & Learning quiz validation", () => {
    it("validates Indonesia coordinate bounds and safe source URL", () => {
      expect(
        partnerCultureCreateSchema.safeParse({
          name: "Tari Saman Gayo",
          category_id: VALID_UUID,
          description:
            "Tarian tradisional masyarakat Gayo Aceh yang menampilkan kekompakan gerak dan syair.",
          location_name: "Kabupaten Gayo Lues",
          province: "Aceh",
          latitude: 3.98,
          longitude: 97.35,
          source_title: "Warisan Budaya Takbenda Kemdikbud",
          source_publisher: "Kemendikbudristek",
          source_url: "https://warisanbudaya.kemdikbud.go.id",
        }).success,
      ).toBe(true);

      // Out-of-bounds latitude (North Pole)
      expect(
        partnerCultureCreateSchema.safeParse({
          name: "Invalid Coord",
          category_id: VALID_UUID,
          description:
            "Deskripsi budaya dengan koordinat di luar batas wilayah Indonesia.",
          location_name: "Kutub",
          province: "Luar",
          latitude: 85,
          longitude: 110,
          source_title: "Sumber",
          source_publisher: "Penerbit",
          source_url: "https://example.org",
        }).success,
      ).toBe(false);
    });

    it("rejects quiz questions whose correct_index is out of bounds", () => {
      expect(
        partnerLearningCreateSchema.safeParse({
          culture_id: VALID_UUID,
          title: "Bahasa Jawa Dasar",
          description:
            "Modul pengenalan sapaan dan ungkapan sopan dalam Bahasa Jawa sehari-hari.",
          difficulty: "beginner",
          lesson_title: "Sapaan Pagi dan Siang",
          lesson_content:
            "Sugeng enjang berarti selamat pagi, sedangkan sugeng siang berarti selamat siang.",
          passing_score: 70,
          questions: [
            {
              prompt: "Apa arti Sugeng Enjang?",
              options: ["Selamat pagi", "Selamat malam"],
              correct_index: 0,
              explanation:
                "Sugeng enjang digunakan untuk menyapa pada pagi hari.",
            },
          ],
        }).success,
      ).toBe(true);

      expect(
        partnerLearningCreateSchema.safeParse({
          culture_id: VALID_UUID,
          title: "Bahasa Jawa Dasar",
          description:
            "Modul pengenalan sapaan dan ungkapan sopan dalam Bahasa Jawa sehari-hari.",
          difficulty: "beginner",
          lesson_title: "Sapaan Pagi",
          lesson_content:
            "Sugeng enjang berarti selamat pagi, sedangkan sugeng siang berarti selamat siang.",
          passing_score: 70,
          questions: [
            {
              prompt: "Apa arti Sugeng Enjang?",
              options: ["Selamat pagi", "Selamat malam"],
              correct_index: 3,
              explanation: "Indeks jawaban di luar pilihan harus ditolak.",
            },
          ],
        }).success,
      ).toBe(false);
    });
  });

  describe("Financial aggregation, profile schema, and slugify", () => {
    it("computes accurate Sandbox financial summary without fake commission", () => {
      const summary = computePartnerFinancialSummary([
        { status: "confirmed", amount: 50000, is_free: false },
        { status: "paid", amount: 75000, is_free: false },
        { status: "pending", amount: 50000, is_free: false },
        { status: "cancelled", amount: 50000, is_free: false },
        { status: "free_confirmed", amount: 0, is_free: true },
      ]);
      expect(summary).toEqual({
        confirmed_count: 2,
        pending_count: 1,
        failed_or_cancelled_count: 1,
        free_confirmed_count: 1,
        gross_recorded_idr: 125000,
        platform_fee_idr: 0,
        net_recorded_idr: 125000,
        is_sandbox: true,
      });
    });

    it("validates partner profile update and generates safe slugs", () => {
      expect(
        partnerProfileUpdateSchema.safeParse({
          name: "Sanggar Angklung Nusantara",
          type: "sanggar",
          description:
            "Sanggar pelestarian musik bambu tradisional Jawa Barat bagi generasi muda.",
          region: "Jawa Barat",
          expertise: "Musik Bambu",
        }).success,
      ).toBe(true);

      expect(slugifyTitle("Batik Tulis & Pewarna Alam!", "abcdef1234")).toBe(
        "batik-tulis-pewarna-alam-abcdef",
      );
    });
  });

  describe("Activity trend aggregation (WIB buckets)", () => {
    it("produces 6 monthly WIB buckets for period=all and skips invalid dates", () => {
      const nowMs = Date.parse("2026-12-26T10:00:00.000Z");
      const trend = buildPartnerActivityTrend({
        period: "all",
        nowMs,
        applicationDates: [
          "2026-12-05T03:00:00.000Z",
          "2026-11-30T18:00:00.000Z", // 1 Des 2026 01:00 WIB -> bucket Des 26
          "invalid-date",
          null,
        ],
        bookingDates: ["2026-10-12T04:00:00.000Z"],
        milestoneDates: ["2026-12-10T04:00:00.000Z"],
        validationDates: ["2026-12-20T04:00:00.000Z"],
      });

      expect(trend).toHaveLength(6);
      expect(trend[5]?.label).toMatch(/Des 26/i);
      expect(trend[5]).toMatchObject({
        applications: 2,
        bookings: 0,
        milestones: 1,
        validations: 1,
        total: 4,
      });
      expect(trend[3]?.bookings).toBe(1);
      expect(trend[3]?.total).toBe(1);
    });

    it("produces 6 rolling span buckets for 30d and 90d periods", () => {
      const nowMs = Date.parse("2026-12-26T10:00:00.000Z");
      const trend30 = buildPartnerActivityTrend({
        period: "30d",
        nowMs,
        applicationDates: ["2026-12-25T10:00:00.000Z"],
        bookingDates: ["2026-12-20T10:00:00.000Z"],
        milestoneDates: [],
        validationDates: ["2026-01-01T00:00:00.000Z"], // outside 30d window
      });
      expect(trend30).toHaveLength(6);
      expect(trend30.reduce((sum, pt) => sum + pt.total, 0)).toBe(2);

      const trend90 = buildPartnerActivityTrend({
        period: "90d",
        nowMs,
        applicationDates: ["2026-10-10T10:00:00.000Z"],
        bookingDates: [],
        milestoneDates: [],
        validationDates: [],
      });
      expect(trend90).toHaveLength(6);
      expect(trend90.reduce((sum, pt) => sum + pt.total, 0)).toBe(1);
    });
  });
});
