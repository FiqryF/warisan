import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { computeMidtransWebhookSignature } from "@/features/experiences/server/midtrans";

const mockRequireAccount = vi.fn();
const mockCreateBooking = vi.fn();
const mockHandleWebhook = vi.fn();
const mockCheckinTicket = vi.fn();

vi.mock("@/features/experiences/server/api", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/experiences/server/api")
  >("@/features/experiences/server/api");
  return {
    ...actual,
    requireWorkshopAccount: (...args: unknown[]) => mockRequireAccount(...args),
    enforceWorkshopMutationOrigin: () => null,
  };
});

vi.mock("@/features/experiences/server/catalogue", () => ({
  listPublishedWorkshops: vi.fn().mockResolvedValue({
    items: [],
    pagination: { page: 1, page_size: 12, total: 0, total_pages: 1 },
    facets: { categories: [], regions: [], total_free: 0, total_paid: 0 },
  }),
  readPublishedWorkshopByIdOrSlug: vi.fn().mockResolvedValue(null),
  listUserWorkshopBookings: vi.fn().mockResolvedValue([]),
  createWorkshopBookingForUser: (...args: unknown[]) =>
    mockCreateBooking(...args),
  handleMidtransWebhookNotification: (...args: unknown[]) =>
    mockHandleWebhook(...args),
  checkinPartnerWorkshopTicket: (...args: unknown[]) =>
    mockCheckinTicket(...args),
}));

import { GET as listWorkshopsRoute } from "@/app/api/v1/workshops/route";
import { POST as createBookingRoute } from "@/app/api/v1/bookings/route";
import { POST as midtransWebhookRoute } from "@/app/api/v1/payments/midtrans/webhook/route";
import { POST as partnerCheckinRoute } from "@/app/api/v1/partner/workshops/checkin/route";

describe("Workshop & Midtrans REST API contracts (Phase 7.9)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid workshop catalog filter query with 400", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/workshops?price_type=invalid",
    );
    const res = await listWorkshopsRoute(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      success: boolean;
      error: { code: string };
    };
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects spoofed price or status fields on POST /api/v1/bookings", async () => {
    mockRequireAccount.mockResolvedValue({
      client: {},
      account: {
        state: "allowed",
        email: "user@example.com",
        profile: {
          id: "00000000-0000-4000-8000-000000000010",
          role: "user",
          full_name: "Peserta Demo",
        },
      },
    });

    const req = new Request("http://localhost:3000/api/v1/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: "00000000-0000-4000-8000-000000000020",
        quantity: 1,
        unit_price: 0,
        status: "confirmed",
      }),
    });

    const res = await createBookingRoute(req);
    expect(res.status).toBe(400);
    expect(mockCreateBooking).not.toHaveBeenCalled();
  });

  it("returns 201 when valid booking payload is accepted", async () => {
    mockRequireAccount.mockResolvedValue({
      client: {},
      account: {
        state: "allowed",
        email: "user@example.com",
        profile: {
          id: "00000000-0000-4000-8000-000000000010",
          role: "user",
          full_name: "Peserta Demo",
        },
      },
    });
    mockCreateBooking.mockResolvedValue({
      ok: true,
      data: {
        id: "00000000-0000-4000-8000-000000000030",
        status: "confirmed",
        total_price: 0,
      },
    });

    const req = new Request("http://localhost:3000/api/v1/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: "00000000-0000-4000-8000-000000000020",
        quantity: 1,
        idempotency_key: "ui-test-key-0001",
      }),
    });

    const res = await createBookingRoute(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      success: boolean;
      data: { booking: { id: string } };
    };
    expect(body.success).toBe(true);
    expect(body.data.booking.id).toBe("00000000-0000-4000-8000-000000000030");
  });

  it("rejects malformed Midtrans webhook payload with 400 and invalid signature with 401", async () => {
    const badReq = new Request(
      "http://localhost:3000/api/v1/payments/midtrans/webhook",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: "WARISAN-123" }),
      },
    );
    const badRes = await midtransWebhookRoute(badReq);
    expect(badRes.status).toBe(400);

    mockHandleWebhook.mockResolvedValue({
      ok: false,
      code: "INVALID_SIGNATURE",
      message: "Signature tidak valid.",
      status: 401,
    });

    const sig = computeMidtransWebhookSignature(
      {
        order_id: "WARISAN-abc123456-01",
        status_code: "200",
        gross_amount: "50000.00",
      },
      "wrong-secret",
    );
    const unauthReq = new Request(
      "http://localhost:3000/api/v1/payments/midtrans/webhook",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: "WARISAN-abc123456-01",
          status_code: "200",
          gross_amount: "50000.00",
          signature_key: sig,
        }),
      },
    );
    const unauthRes = await midtransWebhookRoute(unauthReq);
    expect(unauthRes.status).toBe(401);
  });

  it("safely ignores unknown/non-WARISAN merchant orders with 200", async () => {
    mockHandleWebhook.mockResolvedValue({
      ok: true,
      data: {
        handled: false,
        ignored: true,
        reason: "order_namespace_mismatch",
        order_id: "OTHERAPP-001",
      },
    });

    const sig = computeMidtransWebhookSignature(
      {
        order_id: "OTHERAPP-001",
        status_code: "200",
        gross_amount: "75000.00",
      },
      "any-secret",
    );
    const req = new Request(
      "http://localhost:3000/api/v1/payments/midtrans/webhook",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: "OTHERAPP-001",
          status_code: "200",
          gross_amount: "75000.00",
          signature_key: sig,
        }),
      },
    );
    const res = await midtransWebhookRoute(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: { ignored: boolean } };
    expect(body.data.ignored).toBe(true);
  });

  it("enforces partner check-in validation and duplicate ticket rejection", async () => {
    mockRequireAccount.mockResolvedValue({
      client: {},
      account: {
        state: "allowed",
        email: "partner@example.com",
        profile: {
          id: "00000000-0000-4000-8000-000000000099",
          role: "partner",
          partner_verified: true,
          full_name: "Mitra Demo",
        },
      },
    });
    mockCheckinTicket.mockResolvedValueOnce({
      ok: true,
      data: {
        ticket_id: "00000000-0000-4000-8000-000000000055",
        booking_id: "00000000-0000-4000-8000-000000000054",
        ticket_code: "WRS-AB12-CD34",
        participant_name: "Peserta Demo",
        checked_in_at: "2027-02-06T02:00:00Z",
        status: "used",
      },
    });
    mockCheckinTicket.mockResolvedValueOnce({
      ok: false,
      code: "TICKET_ALREADY_USED",
      message: "Tiket sudah pernah digunakan.",
      status: 409,
    });

    const payload = JSON.stringify({
      session_id: "00000000-0000-4000-8000-000000000020",
      ticket_code: "WRS-AB12-CD34",
    });

    const first = await partnerCheckinRoute(
      new Request("http://localhost:3000/api/v1/partner/workshops/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
    );
    expect(first.status).toBe(200);

    const duplicate = await partnerCheckinRoute(
      new Request("http://localhost:3000/api/v1/partner/workshops/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
    );
    expect(duplicate.status).toBe(409);
  });
});
