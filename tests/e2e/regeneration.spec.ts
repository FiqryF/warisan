import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-8-regeneration",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const angklungProgram = regenerationPrograms[0];
const angklungMilestones = angklungProgram.milestones;

type LoginVariant =
  "applicant" | "applicant2" | "mentor-angklung" | "mentor-batik";

async function loginAs(page: Page, variant: LoginVariant) {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill(`fixture-${variant}@example.invalid`);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  if (variant.startsWith("mentor-")) {
    await expect(page).toHaveURL(/\/mitra$/);
  } else {
    await expect(page).toHaveURL(/\/beranda$/);
  }
}

async function logout(page: Page, origin: string) {
  const res = await page.request.post("/api/v1/auth/logout", {
    headers: { "Content-Type": "application/json", origin },
    data: {},
  });
  expect(res.ok()).toBe(true);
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

test.describe.serial("Phase 7.8 — Program Regenerasi & Mentorship E2E", () => {
  test("full mentorship lifecycle, security isolation, accessibility, responsive layout, and 19 screenshots", async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(180_000);
    const origin = baseURL!;

    // Helper to open an isolated browser context logged in as a specific role
    async function openSessionAs(variant: LoginVariant) {
      const ctx = await browser.newContext({
        baseURL: origin,
        viewport: { width: 1440, height: 900 },
      });
      const p = await ctx.newPage();
      await loginAs(p, variant);
      return { ctx, page: p };
    }

    // 0. Public REST API checks & unauthenticated rejection
    const guestApps = await page.request.get(
      "/api/v1/regeneration/applications",
    );
    expect(guestApps.status()).toBe(401);

    const guestPartner = await page.request.get("/api/v1/partner/applications");
    expect(guestPartner.status()).toBe(401);

    const publicProgramsRes = await page.request.get(
      "/api/v1/regeneration/programs",
    );
    expect(publicProgramsRes.status()).toBe(200);
    const publicProgramsBody = await publicProgramsRes.json();
    expect(publicProgramsBody.data.total).toBe(8);
    expect(JSON.stringify(publicProgramsBody)).not.toContain("@demo.warisan");

    const publicMentorsRes = await page.request.get("/api/v1/mentors");
    expect(publicMentorsRes.status()).toBe(200);
    const publicMentorsBody = await publicMentorsRes.json();
    expect(publicMentorsBody.data.items).toHaveLength(8);

    // 1. Login as applicant on Desktop (1440px) & inspect Beranda + Catalog
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, "applicant");

    // Non-partner MUST receive 403 on partner endpoint
    const userPartnerCheck = await page.request.get(
      "/api/v1/partner/applications",
    );
    expect(userPartnerCheck.status()).toBe(403);

    await page.goto("/regenerasi");
    await expect(
      page.getByRole("heading", { level: 1, name: "Program Regenerasi" }),
    ).toBeVisible();
    await expect(page.getByText("Menampilkan 6 dari 8 program")).toBeVisible();
    await expect(page.getByText("Generasi Dalang Muda")).toBeVisible();
    await expect(page.getByText("Jejak Canting Nusantara")).toBeVisible();
    await expect(
      page.getByText("Program Demonstrasi", { exact: true }),
    ).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    // Screenshot 01 — Desktop Catalog
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-program-catalog-desktop.png"),
      fullPage: true,
    });

    // Screenshot 02 — Mobile Catalog (390px) + 320px overflow check
    await page.setViewportSize({ width: 320, height: 700 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-program-catalog-mobile.png"),
      fullPage: true,
    });

    // Restore desktop & filter catalog
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/regenerasi?search=Angklung&region=Jawa+Barat");
    await expect(page.getByText("Pewaris Nada Angklung")).toBeVisible();
    await expect(page.getByText("Jejak Canting Nusantara")).toHaveCount(0);
    // Screenshot 03 — Filtered Programs
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-filtered-programs.png"),
      fullPage: true,
    });

    // 2. Open Program Detail (Pewaris Nada Angklung)
    await page.goto(`/regenerasi/${angklungProgram.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Pewaris Nada Angklung" }),
    ).toBeVisible();
    await expect(page.getByText("Belum dinilai")).toBeVisible();
    await expect(page.getByText("Mentor Angklung")).toBeVisible();
    await assertAccessible(page);
    // Screenshot 04 — Program Detail
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-program-detail.png"),
      fullPage: true,
    });

    // Screenshot 06 — Milestone Preview section on Detail Page
    const syllabusHeading = page.getByRole("heading", {
      name: /Pratinjau Silabus & Milestone/u,
    });
    await syllabusHeading.scrollIntoViewIfNeeded();
    await expect(page.getByText(angklungMilestones[0].title)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-milestone-preview.png"),
    });

    // 3. Open Mentor Public Profile (Screenshot 05)
    await page
      .getByRole("link", { name: /Lihat Profil Pelaku Budaya/u })
      .click();
    await expect(page).toHaveURL(
      origin + "/pelaku-budaya/" + angklungProgram.mentor.partner_id,
    );
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Sanggar Angklung",
      }),
    ).toBeVisible();
    await page.goto("/regenerasi/mentor/" + angklungProgram.mentor.partner_id);
    await expect(page).toHaveURL(/\/regenerasi\/mentor\//);
    await expect(
      page.getByRole("heading", { level: 1, name: "Mentor Angklung" }),
    ).toBeVisible();
    await expect(
      page.getByText("Mitra Terverifikasi", { exact: true }),
    ).toBeVisible();
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-mentor-profile.png"),
      fullPage: true,
    });

    // 4. Return to Program Detail & fill Application Form (Screenshot 07)
    await page.goto(`/regenerasi/${angklungProgram.slug}`);
    await page
      .getByLabel(/Motivasi mengikuti program/u)
      .fill(
        "Saya ingin mempelajari sejarah, laras nada, dan teknik dasar memainkan angklung secara terstruktur agar dapat ikut melestarikan musik bambu Nusantara.",
      );
    await page
      .getByLabel(/Pengalaman relevan/u)
      .fill("Pemula yang pernah mengikuti pengenalan alat musik tradisional.");
    await page
      .getByLabel(/Target pembelajaran pribadi/u)
      .fill(
        "Mampu memainkan pola ritme dasar angklung dan mendokumentasikannya.",
      );
    await page
      .getByLabel(/Saya bersedia mengikuti rangkaian milestone/u)
      .check();
    await page
      .getByLabel(/Saya memahami bahwa pendaftaran ini untuk simulasi/u)
      .check();
    await page
      .getByRole("heading", { name: "Pendaftaran Program" })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-application-form.png"),
    });

    // Submit Application
    await page
      .getByRole("button", { name: /Kirim Pendaftaran Program/u })
      .click();
    await expect(page.getByText(/Pendaftaran berhasil dikirim/u)).toBeVisible();
    await expect(
      page.getByText("Menunggu Tinjauan", { exact: true }),
    ).toBeVisible();
    // Screenshot 08 — Application Pending
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-application-pending.png"),
      fullPage: true,
    });

    // Verify duplicate active application is rejected with 409
    const dupRes = await page.request.post(
      `/api/v1/regeneration/programs/${angklungProgram.id}/applications`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: {
          motivation:
            "Mencoba mengirim lamaran duplikat untuk memastikan proteksi aktif.",
          availability_confirmed: true,
          demo_acknowledged: true,
        },
      },
    );
    expect(dupRes.status()).toBe(409);

    // Capture applicationId from "Lihat Status Pendaftaran" link
    const appLinkHref = await page
      .getByRole("link", { name: /Lihat Status Pendaftaran/u })
      .getAttribute("href");
    expect(appLinkHref).toMatch(/^\/regenerasi\/aplikasi\/[0-9a-f-]+$/);
    const applicationId = appLinkHref!.split("/").at(-1)!;

    // 5. Cross-Partner Isolation Check: isolated session for mentor-batik (unrelated partner)
    const batikSession = await openSessionAs("mentor-batik");
    await batikSession.page.goto("/mitra/regenerasi");
    await expect(
      batikSession.page
        .getByRole("region", { name: /Ringkasan Program Aktif/ })
        .getByRole("heading", { name: "Jejak Canting Nusantara" }),
    ).toBeVisible();
    await expect(batikSession.page.getByText("Siti Calon Pewaris")).toHaveCount(
      0,
    );
    // Unrelated partner trying to accept Angklung application MUST fail (404/403)
    const crossPartnerDecision = await batikSession.page.request.post(
      `/api/v1/partner/applications/${applicationId}/decision`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: { decision: "accepted" },
      },
    );
    expect([403, 404]).toContain(crossPartnerDecision.status());
    await batikSession.ctx.close();

    const applicant2Session = await openSessionAs("applicant2");
    const secondApplication = await applicant2Session.page.request.post(
      `/api/v1/regeneration/programs/${angklungProgram.id}/applications`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: {
          motivation: "Ingin belajar memainkan angklung bersama komunitas.",
          availability_confirmed: true,
          demo_acknowledged: true,
        },
      },
    );
    expect(secondApplication.status()).toBe(201);

    // 6. Authorized Partner Review: isolated session for mentor-angklung
    const mentorSession = await openSessionAs("mentor-angklung");
    const mentorPage = mentorSession.page;
    await mentorPage.goto("/mitra/regenerasi");
    await expect(
      mentorPage.getByRole("heading", {
        level: 1,
        name: "Program Regenerasi",
      }),
    ).toBeVisible();
    await expect(mentorPage.getByText("Siti Calon Pewaris")).toBeVisible();
    await assertAccessible(mentorPage);
    // Screenshot 09 — Authorized Review Queue
    await mentorPage.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-authorized-review.png"),
      fullPage: true,
    });

    // Select individual applicants or everyone in the current list.
    const firstApplicant = mentorPage.getByRole("checkbox", {
      name: /Pilih Siti Calon Pewaris untuk/u,
    });
    const selectAll = mentorPage.getByRole("checkbox", {
      name: /Pilih semua pendaftar/u,
    });
    await firstApplicant.check();
    await expect(
      mentorPage.getByText("1 dipilih", { exact: true }),
    ).toBeVisible();
    await mentorPage.getByRole("button", { name: "Batal pilih" }).click();
    await expect(firstApplicant).not.toBeChecked();
    await selectAll.check();
    await expect(
      mentorPage.getByText("2 dipilih", { exact: true }),
    ).toBeVisible();
    await mentorPage.getByRole("button", { name: "Tolak pilihan" }).click();
    await mentorPage
      .getByRole("dialog")
      .getByRole("button", { name: "Batal", exact: true })
      .click();
    await expect(
      mentorPage.getByText("2 dipilih", { exact: true }),
    ).toBeVisible();
    await mentorPage.getByRole("button", { name: "Terima pilihan" }).click();
    await expect(
      mentorPage.getByText("2 peserta diterima dan kuota program diperbarui."),
    ).toBeVisible();
    await expect(mentorPage.getByText("Diterima", { exact: true })).toHaveCount(
      2,
    );
    // Screenshot 10 — Accepted Participant (Partner View)
    await mentorPage.screenshot({
      path: path.join(SCREENSHOT_DIR, "10-accepted-participant.png"),
      fullPage: true,
    });

    // 7. Applicant opens Participant Workspace (same applicant session!)
    await page.goto(`/regenerasi/aplikasi/${applicationId}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Pewaris Nada Angklung" }),
    ).toBeVisible();
    await expect(page.getByText("Siap Dikerjakan").first()).toBeVisible();
    await expect(page.getByText("Terkunci").first()).toBeVisible();
    await assertAccessible(page);
    // Screenshot 11 — Participant Workspace
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "11-participant-workspace.png"),
      fullPage: true,
    });

    // Verify Stage 2 is server-enforced LOCKED (403 MILESTONE_LOCKED)
    const lockedAttempt = await page.request.patch(
      `/api/v1/regeneration/applications/${applicationId}/milestones/${angklungMilestones[1].id}`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: {
          summary: "Mencoba melompati tahap pertama langsung ke tahap kedua.",
          reflection:
            "Pengujian keamanan untuk memastikan server menolak lompatan milestone terkunci.",
        },
      },
    );
    expect(lockedAttempt.status()).toBe(403);

    // Screenshot 12 — Active Milestone 1
    await page
      .getByRole("heading", { name: angklungMilestones[0].title })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "12-active-milestone.png"),
    });

    // Submit Evidence for Milestone 1
    await page
      .getByLabel(/Ringkasan hasil praktik/u)
      .fill("Ringkasan kajian sejarah dan nilai kebersamaan angklung Sunda.");
    await page
      .getByLabel(/Laporan & refleksi pembelajaran/u)
      .fill(
        "Saya mempelajari filosofi gotong royong pada ansambel angklung di mana setiap pemain memegang satu nada dan saling melengkapi untuk menciptakan harmoni.",
      );
    await page
      .getByLabel(/Tautan dokumentasi eksternal HTTPS/u)
      .fill("https://ich.unesco.org/en/RL/indonesian-angklung-00393");
    await page.getByRole("button", { name: /Kirim Bukti Praktik/u }).click();
    await expect(
      page.getByText(/Bukti praktik berhasil dikirim/u),
    ).toBeVisible();
    // Screenshot 13 — Evidence Submission
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "13-evidence-submission.png"),
      fullPage: true,
    });

    // 8. Mentor requests revision on Milestone 1 -> Participant sees feedback & resubmits -> Mentor approves!
    await mentorPage.goto("/mitra/regenerasi");
    await expect(
      mentorPage.getByText(
        "Ringkasan kajian sejarah dan nilai kebersamaan angklung Sunda.",
      ),
    ).toBeVisible();
    await mentorPage
      .getByLabel(/Umpan balik mentor untuk tahap ini/u)
      .fill(
        "Refleksi sudah tepat, mohon tambahkan catatan mengenai jenis bambu tradisional pada tahap pengenalan.",
      );
    await mentorPage.getByRole("button", { name: /Minta Revisi/u }).click();
    await expect(
      mentorPage.getByText(/Permintaan revisi dikirim/u),
    ).toBeVisible();

    // Applicant views mentor feedback & Perlu Revisi state (Screenshot 14)
    await page.goto(`/regenerasi/aplikasi/${applicationId}`);
    await expect(page.getByText("Perlu Revisi").first()).toBeVisible();
    await expect(
      page.getByText(/mohon tambahkan catatan mengenai jenis bambu/u),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "14-mentor-feedback.png"),
      fullPage: true,
    });

    // Applicant resubmits revised evidence for Milestone 1
    await page
      .getByLabel(/Laporan & refleksi pembelajaran/u)
      .fill(
        "Revisi: Saya menambahkan catatan mengenai bambu hitam (awi wulung) dan awi temen yang umum digunakan serta filosofi gotong royong ansambel angklung.",
      );
    await page.getByRole("button", { name: /Kirim Revisi ke Mentor/u }).click();
    await expect(
      page.getByText(/Bukti praktik berhasil dikirim/u),
    ).toBeVisible();

    // Mentor approves Milestone 1
    await mentorPage.goto("/mitra/regenerasi");
    await mentorPage
      .getByLabel(/Umpan balik mentor untuk tahap ini/u)
      .fill(
        "Revisi sangat baik dan lengkap. Tahap 1 disetujui, lanjut ke Tahap 2.",
      );
    await mentorPage
      .getByRole("button", { name: /Setujui Milestone/u })
      .click();
    await expect(mentorPage.getByText(/Milestone disetujui/u)).toBeVisible();

    // Verify premature mark_completed fails with 409 COMPLETION_REQUIREMENTS_UNMET
    const prematureComplete = await mentorPage.request.post(
      `/api/v1/partner/applications/${applicationId}/evaluations`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: {
          score: 88,
          feedback: "Mencoba menuntaskan sebelum seluruh milestone disetujui.",
          result: "competent",
          mark_completed: true,
        },
      },
    );
    expect(prematureComplete.status()).toBe(409);

    // Applicant verifies Milestone 1 approved & Milestone 2 unlocked (Screenshot 15 + Mobile Screenshot 19)
    await page.goto(`/regenerasi/aplikasi/${applicationId}`);
    await expect(page.getByText("Disetujui Mentor").first()).toBeVisible();
    await expect(
      page.getByText("1 dari 6 milestone disetujui mentor"),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "15-approved-milestone.png"),
      fullPage: true,
    });

    // Screenshot 19 — Mobile Participant Workspace (390px) + tablet (768px) check
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "19-mobile-participant-workspace.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });

    // 9. Complete remaining milestones 2..6 sequentially using the two simultaneous sessions!
    for (let i = 1; i < angklungMilestones.length; i += 1) {
      const ms = angklungMilestones[i];
      const subRes = await page.request.patch(
        `/api/v1/regeneration/applications/${applicationId}/milestones/${ms.id}`,
        {
          headers: { "Content-Type": "application/json", origin },
          data: {
            summary: `Ringkasan bukti praktik Tahap ${ms.sort_order}: ${ms.title}.`,
            reflection: `Laporan refleksi terstruktur untuk Tahap ${ms.sort_order} yang mendokumentasikan latihan dan pemahaman budaya secara utuh.`,
          },
        },
      );
      expect(subRes.status()).toBe(200);
      const subBody = await subRes.json();
      const progressId = subBody.data.id;
      expect(progressId).toBeTruthy();

      const approveRes = await mentorPage.request.post(
        `/api/v1/partner/milestone-progress/${progressId}/review`,
        {
          headers: { "Content-Type": "application/json", origin },
          data: {
            decision: "approved",
            feedback: `Tahap ${ms.sort_order} memenuhi capaian pembelajaran dasar.`,
          },
        },
      );
      expect(approveRes.status()).toBe(200);
    }

    // 10. Mentor submits Final Competent Evaluation + Skill Validation + Program Completion via UI!
    await mentorPage.goto("/mitra/regenerasi");
    await expect(
      mentorPage.getByText("6 / 6 disetujui (100%)", { exact: true }),
    ).toBeVisible();
    const evaluatedApplicant = mentorPage.getByRole("article").filter({
      has: mentorPage.getByRole("heading", { name: "Siti Calon Pewaris" }),
    });
    await evaluatedApplicant
      .getByLabel(/Umpan balik evaluasi akhir/u)
      .fill(
        "Peserta menuntaskan seluruh 6 tahap pendampingan angklung dengan baik dan kompeten pada teknik dasar ansambel.",
      );
    await evaluatedApplicant.getByLabel(/Tandai program selesai/u).check();
    await evaluatedApplicant
      .getByRole("button", { name: /Simpan Evaluasi Mentor/u })
      .click();
    await expect(
      mentorPage.getByText(
        /Evaluasi kompetensi tersimpan dan program ditandai selesai/u,
      ),
    ).toBeVisible();
    await mentorSession.ctx.close();

    // Applicant views Completed Workspace + Validated Skill (Screenshot 16)
    await page.goto(`/regenerasi/aplikasi/${applicationId}`);
    await expect(page.getByText(/Program Regenerasi Selesai!/u)).toBeVisible();
    await expect(page.getByText(/Keterampilan Tervalidasi:/u)).toBeVisible();
    await expect(page.getByText("100%", { exact: true })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "16-program-completion.png"),
      fullPage: true,
    });

    // 11. Beranda & Aktivitas Integration (Screenshot 17)
    await page.goto("/beranda");
    await expect(page.getByText("Pewaris Nada Angklung").first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "17-beranda-regeneration.png"),
      fullPage: true,
    });

    await page.goto("/aktivitas");
    await expect(
      page.getByRole("main").getByText("Pewaris Nada Angklung").first(),
    ).toBeVisible();

    // 12. Cultural Archive Detail Integration (Screenshot 18)
    await page.goto("/arsip-budaya/angklung");
    await expect(
      page.getByRole("heading", { name: "Program Regenerasi Terkait" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pewaris Nada Angklung", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Belum dinilai").first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "18-archive-related-programs.png"),
      fullPage: true,
    });

    // 13. Cross-User Isolation Check: isolated session for applicant2
    const foreignAppRes = await applicant2Session.page.request.get(
      `/api/v1/regeneration/applications/${applicationId}`,
    );
    expect(foreignAppRes.status()).toBe(404);
    const foreignListRes = await applicant2Session.page.request.get(
      "/api/v1/regeneration/applications",
    );
    expect(foreignListRes.status()).toBe(200);
    const foreignListBody = await foreignListRes.json();
    expect(foreignListBody.data.items).toHaveLength(1);
    expect(foreignListBody.data.items[0].id).not.toBe(applicationId);
    await applicant2Session.ctx.close();
    await logout(page, origin);
  });
});
