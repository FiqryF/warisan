import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  parseProfilePreferences,
  validateAvatarMagicBytes,
} from "@/features/profile/schemas";
import {
  PARTNER_DOC_MAX_BYTES,
  partnerApplicationSchema,
  validatePartnerDocumentMagicBytes,
} from "@/features/partners/schemas";
import {
  globalSearchQuerySchema,
  normalizeSearchQuery,
} from "@/features/search/schemas";
import { bookmarkCreateSchema } from "@/features/bookmarks/schemas";
import {
  computePublishedRatingAggregate,
  reviewCreateSchema,
} from "@/features/reviews/schemas";
import {
  defaultHrefForNotificationType,
  embedNotificationLink,
  extractNotificationLink,
} from "@/features/notifications/schemas";
import {
  formatSafePaymentMethod,
  transactionListQuerySchema,
} from "@/features/transactions/schemas";

describe("Phase 7.12 — Supporting Features unit tests", () => {
  describe("Profile avatar magic-byte validation & preferences", () => {
    it("accepts valid JPEG, PNG, and WebP buffers within 2 MB", () => {
      const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
      const png = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
      const webp = new Uint8Array([
        0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
      ]);

      expect(validateAvatarMagicBytes(jpeg).ok).toBe(true);
      expect(validateAvatarMagicBytes(png).ok).toBe(true);
      expect(validateAvatarMagicBytes(webp).ok).toBe(true);
    });

    it("rejects spoofed MIME types, empty buffers, and files over 2 MB", () => {
      const fakePng = new TextEncoder().encode("<svg>alert(1)</svg>");
      expect(validateAvatarMagicBytes(fakePng).ok).toBe(false);
      expect(validateAvatarMagicBytes(new Uint8Array(0)).ok).toBe(false);
      const oversized = new Uint8Array(AVATAR_MAX_BYTES + 1);
      oversized.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(validateAvatarMagicBytes(oversized).ok).toBe(false);
    });

    it("safely parses profile preferences with defaults", () => {
      expect(parseProfilePreferences(null)).toEqual({});
      expect(
        parseProfilePreferences({
          domicile: "Yogyakarta",
          cultural_interests: ["Batik", "Wayang"],
          email_notifications: false,
        }),
      ).toMatchObject({
        domicile: "Yogyakarta",
        cultural_interests: ["Batik", "Wayang"],
        email_notifications: false,
      });
    });
  });

  describe("Partner document validation & application schema", () => {
    it("accepts valid PDF/PNG/JPEG documents within 5 MB and rejects spoofed files", () => {
      const pdf = new TextEncoder().encode("%PDF-1.4\n%test");
      expect(validatePartnerDocumentMagicBytes(pdf).ok).toBe(true);
      const spoofedPdf = new TextEncoder().encode("not a pdf at all");
      expect(validatePartnerDocumentMagicBytes(spoofedPdf).ok).toBe(false);
      const huge = new Uint8Array(PARTNER_DOC_MAX_BYTES + 1);
      huge.set(pdf);
      expect(validatePartnerDocumentMagicBytes(huge).ok).toBe(false);
    });

    it("validates partner application payload and rejects too-short descriptions", () => {
      expect(
        partnerApplicationSchema.safeParse({
          name: "Sanggar Tari Nusantara",
          type: "sanggar",
          region: "DI Yogyakarta",
          expertise: "Seni Tari",
          description:
            "Komunitas pelestarian tari klasik Yogyakarta yang aktif membina generasi muda.",
        }).success,
      ).toBe(true);

      expect(
        partnerApplicationSchema.safeParse({
          name: "AB",
          type: "sanggar",
          region: "Y",
          expertise: "Tari",
          description: "Terlalu singkat",
        }).success,
      ).toBe(false);
    });
  });

  describe("Global Search query normalization & schema", () => {
    it("normalizes whitespace and parses valid search params", () => {
      expect(normalizeSearchQuery("   batik   solo   ")).toBe("batik solo");
      const parsed = globalSearchQuerySchema.parse({
        q: "wayang",
        category: "workshop",
        price_type: "free",
        sort: "newest",
        page: "2",
        page_size: "6",
      });
      expect(parsed.category).toBe("workshop");
      expect(parsed.price_type).toBe("free");
      expect(parsed.sort).toBe("newest");
      expect(parsed.page).toBe(2);
      expect(parsed.page_size).toBe(6);
    });
  });

  describe("Bookmarks & Reviews business rules", () => {
    it("validates bookmark creation payload strictly", () => {
      expect(
        bookmarkCreateSchema.safeParse({
          target_type: "culture",
          target_id: "11111111-1111-4111-8111-111111111111",
        }).success,
      ).toBe(true);
      expect(
        bookmarkCreateSchema.safeParse({
          target_type: "invalid",
          target_id: "not-a-uuid",
        }).success,
      ).toBe(false);
    });

    it("aggregates ONLY published reviews and ignores pending/rejected/archived", () => {
      const agg = computePublishedRatingAggregate([
        { rating: 5, status: "published" },
        { rating: 4, status: "published" },
        { rating: 1, status: "pending" },
        { rating: 1, status: "rejected" },
        { rating: 2, status: "archived" },
      ]);
      expect(agg).toEqual({ average_rating: 4.5, review_count: 2 });

      expect(
        computePublishedRatingAggregate([{ rating: 5, status: "pending" }]),
      ).toEqual({ average_rating: null, review_count: 0 });
    });

    it("enforces rating 1..5 and comment length bounds", () => {
      expect(
        reviewCreateSchema.safeParse({
          booking_id: "11111111-1111-4111-8111-111111111111",
          rating: 5,
          comment:
            "Workshop sangat terstruktur dan mentornya sabar membimbing.",
        }).success,
      ).toBe(true);
      expect(
        reviewCreateSchema.safeParse({
          booking_id: "11111111-1111-4111-8111-111111111111",
          rating: 6,
          comment: "Rating tidak valid melebihi lima bintang.",
        }).success,
      ).toBe(false);
    });
  });

  describe("Notifications link embedding & Transactions formatting", () => {
    it("embeds safe internal relative paths and rejects external/protocol-relative URLs", () => {
      const embedded = embedNotificationLink(
        "Pembayaran berhasil.",
        "/transaksi/abc-123",
      );
      expect(extractNotificationLink(embedded)).toEqual({
        message: "Pembayaran berhasil.",
        href: "/transaksi/abc-123",
      });

      const unsafe = embedNotificationLink(
        "Pesan aman.",
        "https://evil.example/phish",
      );
      expect(extractNotificationLink(unsafe)).toEqual({
        message: "Pesan aman.",
        href: null,
      });

      const protoRel = embedNotificationLink("Pesan aman.", "//evil.example");
      expect(extractNotificationLink(protoRel)).toEqual({
        message: "Pesan aman.",
        href: null,
      });

      expect(defaultHrefForNotificationType("payment_paid")).toBe("/transaksi");
      expect(defaultHrefForNotificationType("regeneration_applied")).toBe(
        "/aktivitas",
      );
    });

    it("formats payment methods safely without exposing raw tokens", () => {
      expect(formatSafePaymentMethod("bank_transfer")).toBe(
        "Transfer Bank (Sandbox)",
      );
      expect(formatSafePaymentMethod("qris")).toBe("QRIS (Sandbox)");
      expect(formatSafePaymentMethod("free")).toBe("Gratis (Tanpa Pembayaran)");
      expect(
        transactionListQuerySchema.parse({ status: "paid", type: "paid" }),
      ).toMatchObject({ status: "paid", type: "paid", page: 1 });
    });
  });
});
