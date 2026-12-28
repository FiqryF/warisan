import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { workshopPreviewsSeed } from "../../supabase/seed/workshop-preview.mjs";
import { validateWorkshopPreview } from "../../supabase/seed/validate-workshop-preview.mjs";
import {
  buildMidtransOrderId,
  computeSessionAvailability,
  extractWorkshopMeta,
  formatRupiah,
  hasExpiredWorkshopHold,
  isWarisanOrderId,
  isWithinAttendanceWindow,
  mapMidtransProviderStatus,
  verifyGrossAmountMatches,
} from "@/features/experiences/engine";
import {
  createBookingInputSchema,
  partnerCheckinInputSchema,
} from "@/features/experiences/schemas";
import {
  computeMidtransWebhookSignature,
  deriveOpaqueQrToken,
  generateTicketCode,
  getPublicMidtransClientConfig,
  hashOpaqueQrToken,
  parseMidtransServerConfig,
  redactMidtransPayload,
  verifyMidtransWebhookSignature,
} from "@/features/experiences/server/midtrans";

describe("Workshop payment hold", () => {
  it("expires unpaid holds at their deadline and preserves confirmed reservations", () => {
    const deadline = "2026-12-28T11:50:00Z";
    const now = Date.parse(deadline);
    const pending = { status: "awaiting_payment", expires_at: deadline };

    expect(hasExpiredWorkshopHold(pending, now - 1)).toBe(false);
    expect(hasExpiredWorkshopHold(pending, now)).toBe(true);
    expect(hasExpiredWorkshopHold({ ...pending, expires_at: null }, now)).toBe(
      false,
    );
    expect(
      hasExpiredWorkshopHold({ ...pending, status: "confirmed" }, now),
    ).toBe(false);
  });
});

describe("Workshop preview dataset integrity (Phase 7.9)", () => {
  it("validates 8 workshops (6 paid, 2 free), 16 sessions, and 125/250 capacities", () => {
    const summary = validateWorkshopPreview(workshopPreviewsSeed);
    expect(summary.workshops).toBe(8);
    expect(summary.paid_workshops).toBe(6);
    expect(summary.free_workshops).toBe(2);
    expect(summary.sessions).toBe(16);
    expect(summary.single_session_capacity).toBe(125);
    expect(summary.total_capacity).toBe(250);
    expect(summary.organizers_reused).toBe(8);
    expect(summary.cultures_linked).toBe(8);
  });

  it("extracts metadata and formats Rupiah accurately", () => {
    expect(formatRupiah(0)).toBe("Gratis");
    expect(formatRupiah(50000)).toBe("Rp50.000");
    expect(formatRupiah(125000)).toBe("Rp125.000");

    const { summary, meta } = extractWorkshopMeta(
      'Ringkasan demo.\n\n<!-- warisan-workshop-meta\n{"slug":"demo-test","category":"Seni Musik","region":"Bali","duration_hours":2,"price":85000,"demo_label":"Workshop Demonstrasi","payment_notice":"Pembayaran Simulasi — Midtrans Sandbox"}\n-->',
      "fallback-id",
    );
    expect(summary).toBe("Ringkasan demo.");
    expect(meta.slug).toBe("demo-test");
    expect(meta.price).toBe(85000);
    expect(meta.demo_label).toBe("Workshop Demonstrasi");
  });
});

describe("Midtrans Sandbox config, signature, and status mapping", () => {
  it("blocks production mode strictly in Development", () => {
    const res = parseMidtransServerConfig({
      MIDTRANS_IS_PRODUCTION: "true",
      MIDTRANS_SERVER_KEY: "SB-Mid-server-example",
      MIDTRANS_SIGNATURE_SECRET_KEY: "sig-secret-example",
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "SB-Mid-client-example",
    });
    expect(res.ready).toBe(false);
    if (!res.ready) {
      expect(res.reason).toBe("PRODUCTION_BLOCKED");
    }
  });

  it("keeps payment controls unavailable in Production or without a valid Sandbox setup", () => {
    const settings = {
      MIDTRANS_SERVER_KEY: "test-server-key",
      MIDTRANS_SIGNATURE_SECRET_KEY: "test-signature-key",
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "test-client-key",
      MIDTRANS_NOTIFICATION_URL:
        "https://example.invalid/api/v1/payments/midtrans/webhook",
    };
    expect(getPublicMidtransClientConfig(settings)).toMatchObject({
      sandbox_only: true,
      can_start_payment: true,
    });
    expect(
      getPublicMidtransClientConfig({
        ...settings,
        MIDTRANS_NOTIFICATION_URL: undefined,
      }),
    ).toMatchObject({ can_start_payment: false });
    expect(
      getPublicMidtransClientConfig({
        ...settings,
        MIDTRANS_IS_PRODUCTION: "true",
      }),
    ).toMatchObject({
      sandbox_only: false,
      can_start_payment: false,
      client_key: null,
    });
  });

  it("validates HTTPS notification URL and rejects localhost/http", () => {
    const invalidRes = parseMidtransServerConfig({
      MIDTRANS_IS_PRODUCTION: "false",
      MIDTRANS_SERVER_KEY: "SB-Mid-server-example",
      MIDTRANS_SIGNATURE_SECRET_KEY: "sig-secret-example",
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "SB-Mid-client-example",
      MIDTRANS_NOTIFICATION_URL:
        "http://localhost:3000/api/v1/payments/midtrans/webhook",
    });
    expect(invalidRes.ready).toBe(false);
    if (!invalidRes.ready) {
      expect(invalidRes.reason).toBe("INVALID_NOTIFICATION_URL");
    }

    const validRes = parseMidtransServerConfig({
      MIDTRANS_IS_PRODUCTION: "false",
      MIDTRANS_SERVER_KEY: "SB-Mid-server-example",
      MIDTRANS_SIGNATURE_SECRET_KEY: "sig-secret-example",
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "SB-Mid-client-example",
      MIDTRANS_NOTIFICATION_URL:
        "https://demo-tunnel.trycloudflare.com/api/v1/payments/midtrans/webhook",
    });
    expect(validRes.ready).toBe(true);
    if (validRes.ready) {
      expect(validRes.webhookOverrideConfigured).toBe(true);
    }
  });

  it("verifies SHA-512 webhook signature with Signature Secret Key (not Server Key) and exact gross_amount", () => {
    const signatureSecret = "warisan-test-signature-secret-key-01";
    const serverKey = "SB-Mid-server-different-key-99";
    const orderId = "WARISAN-1234567890ab-abcdef01";

    const validSig = computeMidtransWebhookSignature(
      { order_id: orderId, status_code: "200", gross_amount: "50000.00" },
      signatureSecret,
    );

    expect(
      verifyMidtransWebhookSignature(
        {
          order_id: orderId,
          status_code: "200",
          gross_amount: "50000.00",
          signature_key: validSig,
        },
        signatureSecret,
      ),
    ).toBe(true);

    // Rejects when verified with wrong key (Server Key instead of Signature Secret Key)
    expect(
      verifyMidtransWebhookSignature(
        {
          order_id: orderId,
          status_code: "200",
          gross_amount: "50000.00",
          signature_key: validSig,
        },
        serverKey,
      ),
    ).toBe(false);

    // Rejects modified gross_amount string formatting ("50000" != "50000.00")
    expect(
      verifyMidtransWebhookSignature(
        {
          order_id: orderId,
          status_code: "200",
          gross_amount: "50000",
          signature_key: validSig,
        },
        signatureSecret,
      ),
    ).toBe(false);
  });

  it("maps all Midtrans transaction and fraud statuses safely", () => {
    expect(mapMidtransProviderStatus("settlement").internalTxStatus).toBe(
      "confirmed",
    );
    expect(
      mapMidtransProviderStatus("capture", "accept").internalTxStatus,
    ).toBe("confirmed");
    expect(mapMidtransProviderStatus("capture", "challenge")).toEqual({
      internalTxStatus: "review_required",
      outcome: "review_required",
      exceptionCode: "fraud_challenge",
    });
    expect(mapMidtransProviderStatus("capture", "deny").internalTxStatus).toBe(
      "failed",
    );
    expect(mapMidtransProviderStatus("pending").internalTxStatus).toBe(
      "pending",
    );
    expect(mapMidtransProviderStatus("deny").internalTxStatus).toBe("failed");
    expect(mapMidtransProviderStatus("cancel").internalTxStatus).toBe(
      "cancelled",
    );
    expect(mapMidtransProviderStatus("expire").internalTxStatus).toBe(
      "expired",
    );
    expect(mapMidtransProviderStatus("refund").internalTxStatus).toBe(
      "refunded",
    );
    expect(mapMidtransProviderStatus("partial_refund").exceptionCode).toBe(
      "partial_refund",
    );
  });

  it("verifies exact IDR gross amount strings without floating drift", () => {
    expect(verifyGrossAmountMatches(50000, "50000.00")).toBe(true);
    expect(verifyGrossAmountMatches(50000, "50000")).toBe(true);
    expect(verifyGrossAmountMatches(50000, "50000.50")).toBe(false);
    expect(verifyGrossAmountMatches(50000, "49999.00")).toBe(false);
    expect(verifyGrossAmountMatches(50000, "-50000.00")).toBe(false);
  });

  it("enforces WARISAN- order namespace <= 50 chars and redacts secrets from payloads", () => {
    const orderId = buildMidtransOrderId(
      "00000000-0000-4000-8000-000000009999",
      "a1b2c3d4",
    );
    expect(orderId.startsWith("WARISAN-")).toBe(true);
    expect(orderId.length).toBeLessThanOrEqual(50);
    expect(isWarisanOrderId(orderId)).toBe(true);
    expect(isWarisanOrderId("OTHERAPP-12345")).toBe(false);

    const redacted = redactMidtransPayload({
      order_id: orderId,
      transaction_status: "settlement",
      signature_key: "secret-should-be-stripped",
      saved_token_id: "card-token-should-be-stripped",
    });
    expect(redacted.order_id).toBe(orderId);
    expect("signature_key" in redacted).toBe(false);
    expect("saved_token_id" in redacted).toBe(false);
  });
});

describe("QR tokens, attendance window, availability, and anti-spoofing schemas", () => {
  it("generates opaque QR tokens with zero PII and matching SHA-256 hash", () => {
    const bookingId = "00000000-0000-4000-8000-000000001234";
    const ticketCode = generateTicketCode();
    expect(ticketCode).toMatch(/^WRS-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const token = deriveOpaqueQrToken(
      bookingId,
      ticketCode,
      "test-ticket-hmac-secret-value-123",
    );
    expect(token).toMatch(/^WRSQR1\.[A-Za-z0-9_-]{32,86}$/);
    expect(token.includes(bookingId)).toBe(false);
    expect(token.includes(ticketCode)).toBe(false);
    expect(hashOpaqueQrToken(token)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("enforces DD-017 attendance window (2h before start to 1h after end)", () => {
    const startsAt = "2027-02-06T02:00:00Z";
    const endsAt = "2027-02-06T04:00:00Z";

    expect(
      isWithinAttendanceWindow(
        startsAt,
        endsAt,
        new Date("2027-02-05T23:59:00Z"),
      ).reason,
    ).toBe("too_early");
    expect(
      isWithinAttendanceWindow(
        startsAt,
        endsAt,
        new Date("2027-02-06T00:00:00Z"),
      ).allowed,
    ).toBe(true);
    expect(
      isWithinAttendanceWindow(
        startsAt,
        endsAt,
        new Date("2027-02-06T05:00:00Z"),
      ).allowed,
    ).toBe(true);
    expect(
      isWithinAttendanceWindow(
        startsAt,
        endsAt,
        new Date("2027-02-06T05:01:00Z"),
      ).reason,
    ).toBe("too_late");
  });

  it("computes session availability and rejects spoofed client fields in booking schema", () => {
    const avail = computeSessionAvailability(
      10,
      10,
      "2027-02-06T02:00:00Z",
      new Date("2027-01-01T00:00:00Z"),
    );
    expect(avail.is_full).toBe(true);
    expect(avail.can_reserve).toBe(false);

    const spoofed = createBookingInputSchema.safeParse({
      session_id: "00000000-0000-4000-8000-000000001234",
      quantity: 1,
      total_price: 0,
    });
    expect(spoofed.success).toBe(false);

    const multiSeat = createBookingInputSchema.safeParse({
      session_id: "00000000-0000-4000-8000-000000001234",
      quantity: 2,
    });
    expect(multiSeat.success).toBe(false);

    const emptyCheckin = partnerCheckinInputSchema.safeParse({
      session_id: "00000000-0000-4000-8000-000000001234",
    });
    expect(emptyCheckin.success).toBe(false);
  });
});
