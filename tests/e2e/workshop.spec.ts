import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { workshopPreviewsSeed } from "../../supabase/seed/workshop-preview.mjs";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-9-workshop",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const FIXTURE_SIGNATURE_SECRET = "playwright-signature-secret-fixture-key-01";
const angklungWorkshop = workshopPreviewsSeed[0];
const samanWorkshop = workshopPreviewsSeed[3];

type LoginVariant =
  "applicant" | "applicant2" | "mentor-angklung" | "mentor-batik" | "admin";

async function loginAs(page: Page, variant: LoginVariant) {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill(`fixture-${variant}@example.invalid`);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  if (variant === "admin") {
    await expect(page).toHaveURL(/\/admin$/);
  } else if (variant.startsWith("mentor-")) {
    await expect(page).toHaveURL(/\/mitra$/);
  } else {
    await expect(page).toHaveURL(/\/beranda$/);
  }
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function assertAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

function signWebhook(orderId: string, statusCode: string, grossAmount: string) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${FIXTURE_SIGNATURE_SECRET}`)
    .digest("hex");
}

test.describe
  .serial("Phase 7.9 — Katalog Workshop, Midtrans Sandbox & QR Check-in E2E", () => {
  test("full workshop catalog, free & paid bookings, Midtrans webhook, e-ticket QR, partner check-in, security, accessibility, and screenshots", async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(180_000);
    const origin = baseURL!;

    // 0. Public API & Auth boundary checks
    const guestBookings = await page.request.get("/api/v1/bookings");
    expect(guestBookings.status()).toBe(401);

    const guestPartner = await page.request.get("/api/v1/partner/workshops");
    expect(guestPartner.status()).toBe(401);

    const publicCatalog = await page.request.get("/api/v1/workshops");
    expect(publicCatalog.status()).toBe(200);
    const catalogJson = await publicCatalog.json();
    expect(catalogJson.data.pagination.total).toBe(8);
    expect(catalogJson.data.facets.total_paid).toBe(6);
    expect(catalogJson.data.facets.total_free).toBe(2);

    // 1. Desktop (1440px) login as User & inspect Beranda + Katalog Workshop
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, "applicant");
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-beranda-workshop-preview.png"),
      fullPage: true,
    });

    // Non-partner MUST receive 403 on partner check-in
    const userPartnerCheck = await page.request.get(
      "/api/v1/partner/workshops",
    );
    expect(userPartnerCheck.status()).toBe(403);

    await page.goto("/workshop");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Katalog Workshop Nusantara",
      }),
    ).toBeVisible();
    await expect(page.getByText("Menampilkan 8 dari 8 workshop")).toBeVisible();
    await expect(page.getByText("Bermain Angklung Bersama")).toBeVisible();
    await expect(page.getByText("Pengenalan Tari Saman")).toBeVisible();
    await expect(
      page.getByText("Workshop Demonstrasi", { exact: true }),
    ).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-workshop-catalog-desktop.png"),
      fullPage: true,
    });

    // 2. Search & Filter (free workshops only)
    await page.goto("/workshop?price_type=free");
    await expect(page.getByText("Menampilkan 2 dari 2 workshop")).toBeVisible();
    await expect(page.getByText("Pengenalan Tari Saman")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-workshop-filter-free.png"),
      fullPage: true,
    });

    // 3. Free workshop detail → instant confirmation → e-ticket QR without Midtrans
    await page.goto(`/workshop/${samanWorkshop.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: samanWorkshop.title }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-workshop-detail-free.png"),
      fullPage: true,
    });

    await page
      .getByRole("button", { name: "Konfirmasi Reservasi Gratis" })
      .click();
    await expect(page).toHaveURL(/\/workshop\/reservasi\/[0-9a-f-]+$/);
    await expect(page.getByText("Terkonfirmasi").first()).toBeVisible();
    await expect(
      page.getByText("Gratis", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText(/Mode pengujian/)).toHaveCount(0);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-booking-free-confirmed.png"),
      fullPage: true,
    });

    // Open free e-ticket & verify QR SVG + manual code
    const freeTicketLink = page.getByRole("link", {
      name: /Buka E-Tiket & QR Code/,
    });
    await freeTicketLink.click();
    await expect(page).toHaveURL(/\/workshop\/tiket\/[0-9a-f-]+$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "E-Tiket Workshop Budaya" }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: /^QR Code e-tiket / }),
    ).toBeVisible();
    const printableTicket = page.getByRole("article", {
      name: "E-Tiket Workshop Budaya",
    });
    await expect(
      printableTicket.getByRole("img", { name: "WARISAN" }),
    ).toBeVisible();
    await page.evaluate(() => {
      window.print = () => {
        document.body.dataset.ticketPrintRequested = "true";
      };
    });
    const printButton = page.getByRole("button", { name: "Cetak tiket" });
    await printButton.click();
    await expect(page.locator("body")).toHaveAttribute(
      "data-ticket-print-requested",
      "true",
    );
    await page.emulateMedia({ media: "print" });
    await expect(printButton).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Navigasi e-tiket" }),
    ).toBeHidden();
    await expect(
      printableTicket.getByRole("img", { name: /^QR Code e-tiket / }),
    ).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-eticket-free-qr-desktop.png"),
      fullPage: true,
    });

    // 4. Paid workshop detail → booking (15-min hold) → Midtrans Snap init → webhook → ticket
    await page.goto(`/workshop/${angklungWorkshop.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: angklungWorkshop.title }),
    ).toBeVisible();
    await expect(
      page.getByText("Pembayaran Simulasi", { exact: false }),
    ).toHaveCount(0);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-workshop-detail-paid.png"),
      fullPage: true,
    });

    await page.getByRole("button", { name: "Lanjut ke Checkout" }).click();
    await expect(page).toHaveURL(/\/workshop\/reservasi\/([0-9a-f-]+)$/);
    const paidBookingId = page.url().split("/").at(-1)!;
    await expect(
      page.getByText("Mode pengujian. Pembayaran ini tidak memindahkan uang."),
    ).toBeVisible();
    await expect(page.getByText("Menunggu Pembayaran").first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-checkout-awaiting-payment.png"),
      fullPage: true,
    });

    // Trigger Snap initialization via API (and verify idempotent reuse!)
    const initRes1 = await page.request.post(
      `/api/v1/bookings/${paidBookingId}/payment`,
      { headers: { origin } },
    );
    expect(initRes1.status()).toBe(200);
    const initBody1 = await initRes1.json();
    const orderId: string = initBody1.data.provider_order_id;
    expect(orderId.startsWith("WARISAN-")).toBe(true);
    expect(initBody1.data.reused).toBe(false);

    const initRes2 = await page.request.post(
      `/api/v1/bookings/${paidBookingId}/payment`,
      { headers: { origin } },
    );
    expect(initRes2.status()).toBe(200);
    const initBody2 = await initRes2.json();
    expect(initBody2.data.reused).toBe(true);
    expect(initBody2.data.provider_order_id).toBe(orderId);

    // Invalid webhook signature MUST be rejected with 401
    const badWebhook = await page.request.post(
      "/api/v1/payments/midtrans/webhook",
      {
        headers: { "Content-Type": "application/json" },
        data: {
          order_id: orderId,
          status_code: "200",
          gross_amount: "50000.00",
          signature_key: "0".repeat(128),
        },
      },
    );
    expect(badWebhook.status()).toBe(401);

    // Unknown non-WARISAN order with valid signature MUST be safely ignored (200)
    const otherSig = signWebhook("OTHERAPP-999", "200", "50000.00");
    const otherWebhook = await page.request.post(
      "/api/v1/payments/midtrans/webhook",
      {
        headers: { "Content-Type": "application/json" },
        data: {
          order_id: "OTHERAPP-999",
          status_code: "200",
          gross_amount: "50000.00",
          signature_key: otherSig,
        },
      },
    );
    expect(otherWebhook.status()).toBe(200);
    expect((await otherWebhook.json()).data.ignored).toBe(true);

    // Reload checkout page so Order ID & Periksa Status button are visible
    await page.reload();
    await expect(page.getByText(orderId)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Simulator QRIS Midtrans/ }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-checkout-midtrans-initialized.png"),
      fullPage: true,
    });

    // 5. Cross-user isolation: User 2 MUST NOT access User 1's booking
    const ctx2 = await browser.newContext({
      baseURL: origin,
      viewport: { width: 1440, height: 900 },
    });
    const page2 = await ctx2.newPage();
    await loginAs(page2, "applicant2");
    const crossRead = await page2.request.get(
      `/api/v1/bookings/${paidBookingId}`,
    );
    expect(crossRead.status()).toBe(404);
    await ctx2.close();

    // The fixture Status API advances pending → paid → paid → partial refund.
    const reconcile = async (expectedStatus: string) => {
      const outcome = await page.request.post(
        "/api/v1/payments/midtrans/webhook",
        {
          data: {
            order_id: orderId,
            status_code: "200",
            gross_amount: "50000.00",
            signature_key: signWebhook(orderId, "200", "50000.00"),
          },
        },
      );
      expect(outcome.status()).toBe(200);
      expect((await outcome.json()).data.reconciled_status).toBe(
        expectedStatus,
      );
    };

    await reconcile("pending");
    await page
      .getByRole("button", { name: "Periksa Status Pembayaran" })
      .click();
    await expect(
      page.getByRole("link", { name: /Buka E-Tiket & QR Code/ }),
    ).toBeVisible();
    await reconcile("confirmed");
    const notificationResponse = await page.request.get(
      "/api/v1/notifications",
    );
    expect(notificationResponse.status()).toBe(200);
    const { data: paymentNotifications } = await notificationResponse.json();
    expect(
      paymentNotifications.items.filter(
        (item: { type: string; href: string }) =>
          item.type === "payment_paid" &&
          item.href === `/workshop/reservasi/${paidBookingId}`,
      ),
    ).toHaveLength(1);
    const paidBooking = await page.request.get(
      `/api/v1/bookings/${paidBookingId}`,
    );
    expect(paidBooking.status()).toBe(200);
    const paid = (await paidBooking.json()).data.booking;
    expect(paid.transaction.payment_type).toBe("qris");
    expect(paid.ticket.ticket_code).toMatch(/^WRS-/);
    const paidTicket = await page.request.get(
      `/api/v1/tickets/${paid.ticket.id}`,
    );
    expect(paidTicket.status()).toBe(200);
    expect((await paidTicket.json()).data.ticket.ticket_code).toBe(
      paid.ticket.ticket_code,
    );
    await page.goto(`/workshop/tiket/${paid.ticket.id}`);
    await expect(
      page.getByRole("img", {
        name: `QR Code e-tiket ${paid.ticket.ticket_code}`,
      }),
    ).toBeVisible();

    // 6. Aktivitas Saya & Cultural Archive integration checks
    await page.goto("/aktivitas");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /Reservasi & E-Tiket Workshop/,
      }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "10-aktivitas-workshop-history.png"),
      fullPage: true,
    });

    await page.goto("/arsip-budaya/angklung");
    await expect(
      page.getByRole("heading", { level: 2, name: "Workshop Budaya Terkait" }),
    ).toBeVisible();
    await expect(page.getByText("Belum dinilai").first()).toBeVisible();
    await page.screenshot({
      path: path.join(
        SCREENSHOT_DIR,
        "11-culture-archive-related-workshop.png",
      ),
      fullPage: true,
    });

    // 7. Partner Check-in UI (/mitra/workshop) + wrong-partner 403 + valid & duplicate check-in
    // Grab the free ticket code from User 1's bookings
    const myBookingsJson = await (
      await page.request.get("/api/v1/bookings")
    ).json();
    const freeBooking = myBookingsJson.data.items.find(
      (b: { is_free: boolean }) => b.is_free,
    );
    const freeTicketCode: string = freeBooking.ticket.ticket_code;
    const freeSessionId: string = freeBooking.session_id;

    // Login as Partner Angklung (wrong partner for Tari Saman!) → MUST get 403
    const partnerCtx = await browser.newContext({
      baseURL: origin,
      viewport: { width: 1440, height: 900 },
    });
    const partnerPage = await partnerCtx.newPage();
    await loginAs(partnerPage, "mentor-angklung");

    await partnerPage.goto("/mitra/transaksi");
    const partnerBalance = partnerPage
      .getByRole("definition")
      .filter({ hasText: /^Rp45\.000$/ });
    await expect(partnerBalance.first()).toBeVisible();
    await expect(
      partnerPage.getByRole("row", { name: /Bermain Angklung Bersama/ }),
    ).toContainText("Rp5.000");
    await expect(
      partnerPage.getByRole("heading", { name: /Grafik pendapatan/ }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(partnerPage);
    await assertAccessible(partnerPage);

    await partnerPage.goto("/mitra/workshop");
    const otherSession = angklungWorkshop.sessions.find(
      (session: { id: string }) => session.id !== paid.session_id,
    )!;
    const calendar = partnerPage.getByRole("region", {
      name: "Kalender sesi workshop",
    });
    await calendar.getByRole("button", { name: "Bulan berikutnya" }).click();
    await expect(calendar.getByText("Maret 2027")).toBeVisible();
    await calendar.getByRole("button", { name: "Bulan sebelumnya" }).click();
    const dateLabel = new Intl.DateTimeFormat("id-ID", {
      dateStyle: "full",
      timeZone: "Asia/Jakarta",
    });
    const otherDay = calendar.getByRole("button", {
      name: new RegExp(dateLabel.format(new Date(otherSession.starts_at))),
    });
    await otherDay.click();
    await expect(
      partnerPage.getByRole("button", { name: "Peserta bertiket (0)" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      partnerPage.getByText("Kedaluwarsa", { exact: true }),
    ).toHaveCount(0);
    await partnerPage
      .getByRole("button", { name: "Reservasi lain (1)" })
      .click();
    await expect(
      partnerPage.getByRole("row", { name: /Kedaluwarsa/ }),
    ).toBeVisible();
    const foreignTicket = await partnerPage.request.post(
      "/api/v1/partner/workshops/checkin",
      {
        headers: { "Content-Type": "application/json", origin },
        data: { session_id: otherSession.id, ticket_code: freeTicketCode },
      },
    );
    expect(foreignTicket.status()).toBe(404);
    expect((await foreignTicket.json()).error).not.toHaveProperty(
      "suggested_session_id",
    );

    await partnerPage
      .getByLabel("Kode tiket atau hasil pindai QR")
      .fill(paid.ticket.ticket_code);
    await partnerPage
      .getByRole("button", { name: "Validasi & Catat Check-in" })
      .click();
    await expect(
      partnerPage
        .getByRole("status")
        .filter({ hasText: /Tiket ini berlaku untuk/ }),
    ).toContainText(angklungWorkshop.title);
    await expect(otherDay).toHaveAttribute("aria-pressed", "true");
    await partnerPage
      .getByRole("button", { name: "Pindah ke sesi tiket" })
      .click();
    await expect(
      calendar.getByRole("button", {
        name: new RegExp(
          dateLabel.format(new Date(angklungWorkshop.sessions[0].starts_at)),
        ),
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      partnerPage.getByRole("button", { name: "Peserta bertiket (1)" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      partnerPage.getByRole("row", {
        name: new RegExp(paid.ticket.ticket_code),
      }),
    ).toContainText("Terkonfirmasi");

    await partnerPage.goto("/mitra/transaksi");
    await reconcile("refunded");
    await reconcile("refunded");
    await partnerPage.reload();
    await expect(
      partnerPage
        .getByRole("definition")
        .filter({ hasText: /^Rp36\.000$/ })
        .first(),
    ).toBeVisible();
    await expect(
      partnerPage.getByRole("row", { name: /Bermain Angklung Bersama/ }),
    ).toContainText("Rp10.000");

    await partnerPage.getByLabel("Status pembayaran").selectOption("pending");
    await partnerPage.getByRole("button", { name: "Terapkan filter" }).click();
    await expect(
      partnerPage.getByText("Tidak ada pembayaran workshop untuk filter ini."),
    ).toBeVisible();
    await expect(
      partnerPage.getByRole("definition").filter({ hasText: /^Rp36\.000$/ }),
    ).toBeVisible();

    const adminCtx = await browser.newContext({ baseURL: origin });
    const adminPage = await adminCtx.newPage();
    await loginAs(adminPage, "admin");
    await adminPage.goto("/admin/transaksi");
    await expect(
      adminPage
        .getByRole("definition")
        .filter({ hasText: /^Rp4\.000$/ })
        .first(),
    ).toBeVisible();
    await expect(
      adminPage.getByRole("row", { name: /Bermain Angklung Bersama/ }),
    ).toContainText("Rp10.000");
    await adminCtx.close();

    await partnerPage.goto("/mitra/workshop");
    await expect(
      partnerPage.getByRole("heading", {
        level: 1,
        name: "Workshop & Check-in Kehadiran",
      }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(partnerPage);
    await assertAccessible(partnerPage);
    await partnerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, "12-partner-checkin-desktop.png"),
      fullPage: true,
    });

    const wrongPartnerCheckin = await partnerPage.request.post(
      "/api/v1/partner/workshops/checkin",
      {
        headers: { "Content-Type": "application/json", origin },
        data: { session_id: freeSessionId, ticket_code: freeTicketCode },
      },
    );
    expect(wrongPartnerCheckin.status()).toBe(403);

    await partnerCtx.close();

    // 8. Responsive mobile checks (390px & 320px)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/workshop");
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "13-workshop-catalog-mobile-390.png"),
      fullPage: true,
    });

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`/workshop/tiket/${freeBooking.ticket.id}`);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "14-eticket-mobile-320.png"),
      fullPage: true,
    });
  });
});
