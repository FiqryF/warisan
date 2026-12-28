import { mkdirSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { StoredExercise } from "@/features/learning/schemas";
import { learningCourses } from "../../supabase/seed/learning-preview.mjs";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "test-results/phase-7-7-learning",
);
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const sundaCourse = learningCourses[0];
const sundaLesson1 = sundaCourse.units[0].lessons[0];
const sundaLesson2 = sundaCourse.units[0].lessons[1];

async function loginAs(page: Page, variant: "learner" | "learner2") {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill(`fixture-${variant}@example.invalid`);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("LocalFixturePassword!");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

async function logout(page: Page, origin: string) {
  // Unmount the session monitor before the API clears this context's cookies.
  // Otherwise its redirect can interrupt the next learner's navigation.
  await page.goto("about:blank");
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

test.describe.serial("Phase 7.7 — Pembelajaran Bahasa Daerah E2E", () => {
  test("complete learning journey, 5 exercise types, locking, XP/streak, Beranda, isolation, and 14 screenshots", async ({
    page,
    baseURL,
  }) => {
    const origin = baseURL!;
    // 0. Security check: unauthenticated access to learning progress API is rejected (401)
    const guestProgress = await page.request.get("/api/v1/learning/progress");
    expect(guestProgress.status()).toBe(401);

    // Public courses API works and does NOT expose answer keys
    const publicCourses = await page.request.get("/api/v1/courses");
    expect(publicCourses.status()).toBe(200);
    const publicCoursesBody = await publicCourses.json();
    expect(publicCoursesBody.data.items).toHaveLength(4);
    expect(JSON.stringify(publicCoursesBody)).not.toContain("correct_index");
    expect(JSON.stringify(publicCoursesBody)).not.toContain("accepted_answers");

    // 1. Login as learner 1 on desktop (1440px)
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, "learner");

    // Beranda initially shows available languages & catalog link
    await expect(
      page.getByRole("heading", { name: "Bahasa Daerah", exact: true }),
    ).toBeVisible();
    await expect(
      page
        .locator(".user-learning-preview")
        .getByText("Total: 0 / 48 pelajaran selesai"),
    ).toBeVisible();
    await page
      .locator(".user-learning-preview")
      .getByRole("link", { name: "Lihat Pilihan Bahasa" })
      .click();
    await expect(page).toHaveURL(/\/belajar-bahasa$/);

    // 2. Language Catalog (Desktop) + Axe + Screenshot 1
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Pembelajaran Bahasa Daerah",
      }),
    ).toBeVisible();
    await expect(page.getByText("Bahasa Sunda Dasar")).toBeVisible();
    await expect(page.getByText("Bahasa Jawa Dasar")).toBeVisible();
    await expect(page.getByText("Bahasa Minang Dasar")).toBeVisible();
    await expect(page.getByText("Bahasa Bali Dasar")).toBeVisible();
    await expect(page.getByText("Belum ada riwayat latihan")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-catalog-desktop.png"),
      fullPage: true,
    });

    // 3. Language Catalog (Mobile 390px) + Screenshot 2
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-catalog-mobile.png"),
      fullPage: true,
    });

    // Back to desktop 1440px and open Bahasa Sunda learning path
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator("a[href='/belajar-bahasa/sunda']").first().click();
    await expect(page).toHaveURL(/\/belajar-bahasa\/sunda$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Bahasa Sunda Dasar" }),
    ).toBeVisible();
    await expect(page.getByText("Unit 1")).toBeVisible();
    await expect(page.getByText("Unit 2")).toBeVisible();
    await expect(page.getByText("Unit 3")).toBeVisible();
    await expect(page.getByText("Terkunci").first()).toBeVisible();
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-learning-path.png"),
      fullPage: true,
    });

    // 4. Direct URL access to locked Lesson 2 MUST be blocked server-side
    await page.goto(`/belajar-bahasa/sunda/pelajaran/${sundaLesson2.id}`);
    await expect(
      page.getByRole("heading", { name: "Pelajaran Masih Terkunci" }),
    ).toBeVisible();

    // API security checks while logged in
    const lockedQuizRes = await page.request.get(
      `/api/v1/quizzes/${sundaLesson2.quiz_id}`,
    );
    expect(lockedQuizRes.status()).toBe(403);

    const directCompleteRes = await page.request.patch(
      `/api/v1/lessons/${sundaLesson1.id}/progress`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: { status: "completed" },
      },
    );
    expect(directCompleteRes.status()).toBe(403);
    const directCompleteBody = await directCompleteRes.json();
    expect(directCompleteBody.error.code).toBe("QUIZ_REQUIRED");

    const spoofedXpRes = await page.request.post(
      `/api/v1/quizzes/${sundaLesson1.quiz_id}/attempts`,
      {
        headers: { "Content-Type": "application/json", origin },
        data: {
          quiz_version: 1,
          idempotency_key: "spoof-xp-test-key",
          xp: 9999,
          answers: [],
        },
      },
    );
    expect(spoofedXpRes.status()).toBe(422);

    // GET quiz payload for Lesson 1 MUST NOT leak answer keys
    const quiz1Res = await page.request.get(
      `/api/v1/quizzes/${sundaLesson1.quiz_id}`,
    );
    expect(quiz1Res.status()).toBe(200);
    const quiz1Text = await quiz1Res.text();
    expect(quiz1Text).not.toContain("correct_index");
    expect(quiz1Text).not.toContain("accepted_answers");
    expect(quiz1Text).not.toContain("accepted_sentences");

    // 5. Open Lesson 1 content + Screenshot 4
    await page.goto(`/belajar-bahasa/sunda/pelajaran/${sundaLesson1.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: sundaLesson1.title }),
    ).toBeVisible();
    await expect(page.getByText("Hatur nuhun").first()).toBeVisible();
    await expect(
      page.getByText(/Audio pelafalan penutur asli belum tersedia/),
    ).toBeVisible();
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-learning-content.png"),
      fullPage: true,
    });

    // Start interactive exercise session
    await page
      .getByRole("button", { name: /Mulai Latihan/ })
      .first()
      .click();
    await expect(page.getByText("Soal 1 dari 5")).toBeVisible();

    // Exercise 1: Multiple Choice + Screenshot 5
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-exercise-mcq.png"),
      fullPage: true,
    });

    // Intentionally select WRONG option to verify Incorrect Feedback + Screenshot 9
    await page.getByRole("button", { name: /Selamat pagi/ }).click();
    await page.getByRole("button", { name: "Periksa Jawaban" }).click();
    await expect(
      page.getByText("Belum tepat — tinjau jawaban berikut"),
    ).toBeVisible();
    await expect(page.getByText(/Jawaban yang diterima:/)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-incorrect-feedback.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Soal berikutnya" }).click();

    // Exercise 2: Matching (keyboard/button-based, no drag-and-drop) + Screenshot 6 & 8
    await expect(page.getByText("Soal 2 dari 5")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-exercise-matching.png"),
      fullPage: true,
    });
    const leftGroup = page.getByRole("group", { name: "Ungkapan daerah" });
    const rightGroup = page.getByRole("group", {
      name: "Arti Bahasa Indonesia",
    });
    const pairs: Array<[string, string]> = [
      ["Punten", "Permisi"],
      ["Wilujeng enjing", "Selamat pagi"],
      ["Wilujeng siang", "Selamat siang"],
      ["Wilujeng wengi", "Selamat malam"],
    ];
    for (const [leftText, rightText] of pairs) {
      await leftGroup.getByRole("button", { name: leftText }).click();
      await rightGroup.getByRole("button", { name: rightText }).click();
    }
    await page.getByRole("button", { name: "Periksa Jawaban" }).click();
    await expect(page.getByText("Jawaban tepat!")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-correct-feedback.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Soal berikutnya" }).click();

    // Exercise 3: Sentence Arrangement + Screenshot 7 + reload draft resume check!
    await expect(page.getByText("Soal 3 dari 5")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-exercise-sentence-arrangement.png"),
      fullPage: true,
    });

    // Reload browser mid-session and verify session resumes at Soal 3
    await page.reload();
    await page
      .getByRole("button", { name: /Mulai Latihan/ })
      .first()
      .click();
    await expect(page.getByText("Soal 3 dari 5")).toBeVisible();

    const wordPool = page.getByRole("group", { name: "Pilihan kata" });
    await wordPool.getByRole("button", { name: "Hatur", exact: true }).click();
    await wordPool.getByRole("button", { name: "nuhun,", exact: true }).click();
    await wordPool.getByRole("button", { name: "Bu.", exact: true }).click();
    await page.getByRole("button", { name: "Periksa Jawaban" }).click();
    await expect(page.getByText("Jawaban tepat!")).toBeVisible();
    await page.getByRole("button", { name: "Soal berikutnya" }).click();

    // Exercise 4: Fill in the blank (also capture Mobile Learning Interface Screenshot 14!)
    await expect(page.getByText("Soal 4 dari 5")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "14-mobile-learning.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });

    await page
      .getByLabel("Ketik kata yang tepat untuk melengkapi kalimat")
      .fill("ENJING!");
    await page.getByRole("button", { name: "Periksa Jawaban" }).click();
    await expect(page.getByText("Jawaban tepat!")).toBeVisible();
    await page.getByRole("button", { name: "Soal berikutnya" }).click();

    // Exercise 5: Translation
    await expect(page.getByText("Soal 5 dari 5")).toBeVisible();
    await page.getByLabel("Jawaban terjemahan").fill("punten");
    await page.getByRole("button", { name: "Periksa Jawaban" }).click();
    await expect(page.getByText("Jawaban tepat!")).toBeVisible();

    // Submit final session -> Lesson Completion Result (80% = 4/5, +20 XP, 1 day streak, Lesson 2 unlocked)
    await page
      .getByRole("button", { name: "Selesaikan & Simpan Hasil" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Selamat! Pelajaran selesai." }),
    ).toBeVisible();
    await expect(page.getByText("Skor 80%")).toBeVisible();
    await expect(page.getByText("+20 XP", { exact: true })).toBeVisible();
    await expect(page.getByText("1 hari").first()).toBeVisible();
    await expect(
      page.getByText(/Ulasan Jawaban \(1 perlu diperbaiki\)/),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Lanjut ke Pelajaran Berikutnya" }),
    ).toBeVisible();
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "10-lesson-completion.png"),
      fullPage: true,
    });

    // 6. Verify Learning Path reflects real progress & Lesson 2 unlocked + Screenshot 11
    await page.getByRole("link", { name: "Kembali ke Jalur Belajar" }).click();
    await expect(page).toHaveURL(/\/belajar-bahasa\/sunda$/);
    await expect(page.getByText(/1 dari 12 pelajaran selesai/)).toBeVisible();
    await expect(page.getByText("8%").first()).toBeVisible();
    await page.reload();
    await expect(page.getByText(/1 dari 12 pelajaran selesai/)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "11-learning-progress.png"),
      fullPage: true,
    });

    // Lesson 2 is now actually accessible!
    await page.goto(`/belajar-bahasa/sunda/pelajaran/${sundaLesson2.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: sundaLesson2.title }),
    ).toBeVisible();

    // 7. Verify Duplicate / Repeat Completion grants ZERO extra lesson XP
    const lesson1Exercises = sundaLesson1.quiz.exercises as StoredExercise[];
    const repeatAnswers = lesson1Exercises.map((ex) => {
      if (ex.type === "multiple_choice") {
        // Same 80% pass (wrong MCQ) -> must award +0 XP
        return {
          exercise_id: ex.id,
          answer: { type: "multiple_choice", selected_index: 0 },
        };
      }
      if (ex.type === "matching") {
        return {
          exercise_id: ex.id,
          answer: {
            type: "matching",
            pairs: ex.pairs.map((p) => ({
              left_id: p.left_id,
              right_id: p.right_id,
            })),
          },
        };
      }
      if (ex.type === "sentence_arrangement") {
        return {
          exercise_id: ex.id,
          answer: {
            type: "sentence_arrangement",
            tokens: ex.accepted_sentences[0],
          },
        };
      }
      if (ex.type === "fill_blank") {
        return {
          exercise_id: ex.id,
          answer: { type: "fill_blank", text: ex.accepted_answers[0] },
        };
      }
      return {
        exercise_id: ex.id,
        answer: { type: "translation", text: ex.accepted_answers[0] },
      };
    });
    const repeatRes = await page.request.post(
      `/api/v1/quizzes/${sundaLesson1.quiz_id}/attempts`,
      {
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "repeat-lesson-1-no-dup-xp",
          origin,
        },
        data: {
          quiz_version: 1,
          idempotency_key: "repeat-lesson-1-no-dup-xp",
          answers: repeatAnswers,
        },
      },
    );
    expect(repeatRes.status()).toBe(201);
    const repeatBody = await repeatRes.json();
    expect(repeatBody.data.xp_awarded).toBe(0);
    expect(repeatBody.data.total_xp).toBe(20);

    // Exact same idempotency_key replay returns 200 without duplicate attempt
    const replayRes = await page.request.post(
      `/api/v1/quizzes/${sundaLesson1.quiz_id}/attempts`,
      {
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "repeat-lesson-1-no-dup-xp",
          origin,
        },
        data: {
          quiz_version: 1,
          idempotency_key: "repeat-lesson-1-no-dup-xp",
          answers: repeatAnswers,
        },
      },
    );
    expect(replayRes.status()).toBe(200);

    // 8. Verify Catalog shows 20 XP, 1 hari streak, unlocked achievement, and Learning History + Screenshot 12
    await page.goto("/belajar-bahasa");
    await expect(page.getByText("20 XP").first()).toBeVisible();
    await expect(page.getByText("1 hari").first()).toBeVisible();
    await expect(page.getByText("1 / 48")).toBeVisible();
    await expect(page.getByText("Tercapai").first()).toBeVisible();
    await expect(page.getByText(sundaLesson1.title).first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "12-learning-history.png"),
      fullPage: true,
    });

    // 9. Verify Beranda reflects actual DB progress + Belajar CTA + Screenshot 13
    await page.goto("/beranda");
    const learningCard = page.locator(".user-learning-preview");
    await expect(
      learningCard.getByText("Total: 1 / 48 pelajaran selesai"),
    ).toBeVisible();
    await expect(learningCard.getByText("1 dari 12 pelajaran")).toBeVisible();
    await expect(learningCard.getByText("Sedang dipelajari")).toBeVisible();
    await expect(
      learningCard.getByRole("progressbar", {
        name: "Progres Bahasa Sunda",
        exact: true,
      }),
    ).toHaveJSProperty("value", 8);
    await expect(
      learningCard.getByRole("link", { name: "Lihat Pilihan Bahasa" }),
    ).toHaveAttribute("href", "/belajar-bahasa");
    await expect(
      learningCard.getByRole("link", { name: /Bahasa Sunda/ }),
    ).toHaveAttribute(
      "href",
      new RegExp(`/belajar-bahasa/sunda/pelajaran/${sundaLesson2.id}$`),
    );
    await assertAccessible(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "13-beranda-learning-progress.png"),
      fullPage: true,
    });

    // 10. Progress survives logout and subsequent login
    await logout(page, origin);
    await loginAs(page, "learner");
    await expect(
      page
        .locator(".user-learning-preview")
        .getByText("Total: 1 / 48 pelajaran selesai"),
    ).toBeVisible();

    // 11. Cross-user isolation: learner2 has 0 XP, empty history, and Lesson 2 still locked!
    await logout(page, origin);
    await loginAs(page, "learner2");
    await expect(
      page
        .locator(".user-learning-preview")
        .getByText("Total: 0 / 48 pelajaran selesai"),
    ).toBeVisible();
    await page.goto("/belajar-bahasa");
    await expect(page.getByText("0 XP").first()).toBeVisible();
    await expect(page.getByText("Belum ada riwayat latihan")).toBeVisible();
    await page.goto(`/belajar-bahasa/sunda/pelajaran/${sundaLesson2.id}`);
    await expect(
      page.getByRole("heading", { name: "Pelajaran Masih Terkunci" }),
    ).toBeVisible();

    // 12. Responsive matrix check across 320px, 768px, 1024px (no horizontal overflow)
    for (const width of [320, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/belajar-bahasa");
      await assertNoHorizontalOverflow(page);
      await page.goto("/belajar-bahasa/sunda");
      await assertNoHorizontalOverflow(page);
    }
  });
});
