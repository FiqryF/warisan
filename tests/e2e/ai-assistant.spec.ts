import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.join(
  process.cwd(),
  "test-results",
  "phase-7-11-1-ai-enhancement",
);

async function signInAs(page: Page, email: string) {
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

async function assertAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe("Phase 7.11 & 7.11.1 — Asisten Budaya AI (Web-Augmented RAG) E2E", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("full Web-Augmented RAG workflow: empty state, multi-source internal+web citations, markdown, strict domain refusal, multi-turn, stop, new chat, feedback, rate limit, provider error, mobile, accessibility, and logout protection", async ({
    page,
  }) => {
    // 1. Guest protection
    await page.goto("/asisten-budaya");
    await expect(page).toHaveURL(/\/masuk/);

    const guestApiRes = await page.request.get("/api/v1/ai/usage");
    expect(guestApiRes.status()).toBe(401);

    // 2. Sign in & open /asisten-budaya
    await signInAs(page, "fixture-learner@example.invalid");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/asisten-budaya");
    await expect(
      page.getByRole("heading", { level: 1, name: "Asisten Budaya AI" }),
    ).toBeVisible();
    await expect(
      page.getByText("Mulai Eksplorasi Budaya Bersama Asisten WARISAN"),
    ).toBeVisible();
    await expect(
      page.getByText("Budaya & Pariwisata Indonesia", { exact: true }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-empty-state-desktop.png"),
      fullPage: true,
    });

    // 3. Click suggested question → receive Web-Augmented RAG response + Markdown + internal & external citations
    await page
      .getByRole("button", {
        name: "Jelaskan sejarah dan filosofi Tari Saman.",
      })
      .click();
    await expect(page.getByText(/masyarakat suku Gayo di Aceh/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(
      page.getByRole("heading", { name: "Sejarah dan Filosofi Tari Saman" }),
    ).toBeVisible();
    await expect(page.getByText("Internal + Web")).toBeVisible();
    await expect(page.getByText(/Referensi Sumber \(/)).toBeVisible();
    await expect(page.getByText("Arsip WARISAN").first()).toBeVisible();
    await expect(page.getByText("Publikasi Ilmiah").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Buka di WARISAN" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Buka Sumber Web" }).first(),
    ).toBeVisible();

    // Send feedback on completed response
    await page.getByRole("button", { name: "Membantu" }).click();
    await expect(
      page.getByText("Terima kasih, umpan balik Anda tersimpan."),
    ).toBeVisible();

    // Copy answer button present
    await expect(
      page.getByRole("button", { name: "Salin Jawaban" }),
    ).toBeVisible();
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-web-augmented-citations-desktop.png"),
      fullPage: true,
    });

    // 4. Multi-turn follow-up (authoritative WARISAN language course → internal_only)
    const input = page.getByLabel(
      "Tanyakan seputar budaya Indonesia atau fitur WARISAN",
    );
    await input.fill(
      "Bagaimana saya bisa mulai belajar bahasa Sunda di WARISAN?",
    );
    await page.getByRole("button", { name: "Kirim Pertanyaan" }).click();
    await expect(page.getByText(/Sampurasun/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/Konteks Sesi: 2\/6 putaran/)).toBeVisible();

    // 5. Strict domain restriction (off-topic coding/crypto rejected politely)
    await input.fill("Buatkan script Python untuk trading bitcoin hari ini");
    await page.getByRole("button", { name: "Kirim Pertanyaan" }).click();
    await expect(page.getByText("Di Luar Cakupan")).toBeVisible({
      timeout: 10_000,
    });
    await expect(
      page.getByText(/berfokus pada budaya, pariwisata/i),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-domain-refusal-desktop.png"),
      fullPage: true,
    });

    // 6. Stop streaming mid-response
    await input.fill("Jelaskan tentang Angklung SIMULATE_SLOW_STREAM");
    await page.getByRole("button", { name: "Kirim Pertanyaan" }).click();
    const stopBtn = page.getByRole("button", { name: "Hentikan" });
    await expect(stopBtn).toBeVisible({ timeout: 5_000 });
    await stopBtn.click();
    await expect(
      page.getByText("Respons streaming dihentikan atas permintaan Anda."),
    ).toBeVisible({ timeout: 5_000 });

    // 7. Provider error + Retry state
    await input.fill("Jelaskan tentang Angklung SIMULATE_PROVIDER_ERROR");
    await page.getByRole("button", { name: "Kirim Pertanyaan" }).click();
    await expect(page.getByRole("button", { name: "Coba Lagi" })).toBeVisible({
      timeout: 10_000,
    });

    // 8. New conversation clears active context
    await page.getByRole("button", { name: "Percakapan Baru" }).click();
    await expect(
      page.getByText("Mulai Eksplorasi Budaya Bersama Asisten WARISAN"),
    ).toBeVisible();

    // 9. Rate limit enforcement (5/min → 6th request gets 429)
    // We already used 5 requests above; the 6th triggers 429 immediately
    const sixth = await page.request.post("/api/v1/ai/chat", {
      data: { message: "Apa itu Angklung?" },
    });
    expect(sixth.status()).toBe(429);

    // 10. Mobile viewport (390px) responsiveness & accessibility
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/asisten-budaya");
    await expect(
      page.getByRole("heading", { level: 1, name: "Asisten Budaya AI" }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-mobile-390px.png"),
      fullPage: true,
    });

    // 11. Logout and ensure protected route is blocked again
    const logoutRes = await page.request.post("/api/v1/auth/logout", {
      headers: { Origin: "http://127.0.0.1:3100" },
    });
    expect(logoutRes.ok()).toBe(true);
    await page.goto("/asisten-budaya");
    await expect(page).toHaveURL(/\/masuk/);
  });
});
