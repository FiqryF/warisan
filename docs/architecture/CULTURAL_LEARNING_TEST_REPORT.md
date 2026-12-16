# Laporan Pengujian & Verifikasi Pembelajaran Bahasa Daerah (Phase 7.7)

Tanggal verifikasi: **16 Desember 2026 WIB**
Lingkungan target: **Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`) & Lokal Windows (`Next.js 16.5.1`)**
Status Quality Gate Development: **PASS**

## 1. Ringkasan Hasil Pengujian

| Jenis Pemeriksaan                                                          | Cakupan                                                                                                                                                                                                                                                                                | Hasil Aktual          | Lingkungan                                           |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ---------------------------------------------------- |
| Validasi dataset (`node scripts/seed-learning-preview.mjs --validate`)     | 4 bahasa, 12 unit, 36 pelajaran, 36 kuis, 198 kosakata, 180 soal (5 tipe × 36), 6 sumber HTTPS, `audio_available: false`                                                                                                                                                               | **PASS**              | Lokal                                                |
| Preflight seed (`--preflight`, ROLLBACK)                                   | 76 baris calon seed tanpa mutasi permanen; 20 budaya utuh                                                                                                                                                                                                                              | **PASS**              | Hosted Supabase Development                          |
| Seed Development & uji idempotensi (`--apply-development` ×2)              | Eksekusi 1: `inserted_rows: 76` · Eksekusi 2: `inserted_rows: 0`, `unchanged: 76`                                                                                                                                                                                                      | **PASS**              | Hosted Supabase Development                          |
| Verifikasi SQL rollback (`supabase/tests/verify-learning-development.sql`) | RLS `anon`/`authenticated`, blokir kolom `quizzes.questions`, blokir `INSERT quiz_attempts`, `CHECK learning_progress`, trigger `quiz_snapshot`, isolasi lintas pengguna                                                                                                               | **PASS** (`ROLLBACK`) | Hosted Supabase PostgreSQL 17.12                     |
| Verifikasi live PostgREST & Auth (`node scripts/verify-learning-live.mjs`) | 2 pengguna sintetis sementara (User A & B), blokir `quizzes.questions` & `quiz_attempts`, persistensi progres/attempt, isolasi User B = 0 baris, pembersihan 100% (`remaining_synthetic_users: 0`), 35 tabel / 67 RLS / 12 bucket / 4 kursus / 36 pelajaran / 36 kuis / 20 budaya utuh | **PASS**              | Hosted Supabase Development                          |
| OpenAPI 3.1 (`npm run auth:openapi`)                                       | 7 Auth/Profil + 4 Arsip Budaya/GIS + 8 Pembelajaran Bahasa = **19 operasi tervalidasi**                                                                                                                                                                                                | **PASS**              | Lokal                                                |
| ESLint (`npm run lint`)                                                    | `--max-warnings=0`                                                                                                                                                                                                                                                                     | **PASS**              | Lokal                                                |
| Prettier (`npm run format:check`)                                          | Konsistensi format seluruh repositori                                                                                                                                                                                                                                                  | **PASS**              | Lokal                                                |
| TypeScript (`npm run typecheck`)                                           | `next typegen && tsc --noEmit`                                                                                                                                                                                                                                                         | **PASS**              | Lokal                                                |
| Vitest (`npm run test`)                                                    | 10 berkas uji, **55 tes** (35 regresi + 13 unit mesin belajar + 7 integrasi API belajar)                                                                                                                                                                                               | **PASS (55/55)**      | Lokal (unit & mock integrasi)                        |
| Build produksi (`npm run build`)                                           | Next.js 16.5.1 Turbopack termasuk 8 route API belajar & 3 rute `/belajar-bahasa`                                                                                                                                                                                                       | **PASS**              | Lokal                                                |
| Playwright Chromium E2E (`npm run test:e2e`)                               | **48 tes** (47 regresi + 1 alur lengkap Phase 7.7: 5 tipe latihan, penguncian, XP/streak, Beranda, isolasi lintas pengguna, responsif 320–1440 px, Axe WCAG 2.2 AA, 14 tangkapan layar)                                                                                                | **PASS (48/48)**      | Lokal (fixture transport `oauthfixture.supabase.co`) |
| Kebersihan Git (`git diff --check`)                                        | Tidak ada konflik whitespace/patch; tidak ada stage/commit/push                                                                                                                                                                                                                        | **PASS**              | Lokal                                                |

## 2. Bukti Visual Fungsional (14 Tangkapan Layar)

Seluruh tangkapan layar disimpan di direktori Git-ignored `test-results/phase-7-7-learning/`:

1. `01-catalog-desktop.png` — Katalog bahasa daerah desktop (1440 px), kartu 4 bahasa dari database, XP/Streak, pencapaian, dan riwayat kosong.
2. `02-catalog-mobile.png` — Katalog bahasa daerah mobile (390 px) tanpa overflow horizontal.
3. `03-learning-path.png` — Jalur belajar Bahasa Sunda (3 unit, 9 pelajaran, Pelajaran 1 Tersedia, Pelajaran 2–9 Terkunci).
4. `04-learning-content.png` — Konten Pelajaran 1 (tujuan, catatan budaya, catatan audio transparan, kosakata & ragam tutur, dialog, rujukan).
5. `05-exercise-mcq.png` — Soal Pilihan Ganda (`multiple_choice`).
6. `06-exercise-matching.png` — Soal Cocokkan Pasangan (`matching`) ramah keyboard tanpa drag-and-drop.
7. `07-exercise-sentence-arrangement.png` — Soal Susun Kalimat (`sentence_arrangement`).
8. `08-correct-feedback.png` — Umpan balik jawaban tepat + penjelasan dari server.
9. `09-incorrect-feedback.png` — Umpan balik jawaban belum tepat + jawaban yang diterima + penjelasan.
10. `10-lesson-completion.png` — Layar hasil sesi selesai (`Skor 80%`, `+20 XP`, `Streak 1 hari`, Pelajaran 2 terbuka, ulasan 1 jawaban perlu diperbaiki).
11. `11-learning-progress.png` — Jalur belajar pasca penyelesaian (`1 dari 9 pelajaran selesai`, `11%`, bertahan setelah muat ulang).
12. `12-learning-history.png` — Katalog dengan `20 XP`, `1 hari`, pencapaian `Langkah Pertama` Tercapai, dan riwayat latihan tercatat.
13. `13-beranda-learning-progress.png` — Integrasi `/beranda` menampilkan `Bahasa Sunda · Jawa Barat & Banten`, `11% selesai`, `1 dari 9 pelajaran selesai · 20 XP · 1 hari beruntun`, serta tombol `Lanjutkan Belajar`.
14. `14-mobile-learning.png` — Antarmuka latihan mobile (390 px) dengan tombol sentuh memadai dan navigasi bawah tetap berfungsi.

## 3. Evaluasi Kriteria Penerimaan (`CL-01` – `CL-90`)

### Persyaratan & Arsitektur

| ID    | Kriteria                                           | Status | Bukti                                                                                                                                                          |
| ----- | -------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CL-01 | Dokumentasi proyek relevan ditinjau                | PASS   | `AGENTS.md`, `README.md`, `PRD.md`, `BMC.md`, `SDD.md`, `database.dbml`, `DESIGN_DECISIONS.md`, laporan Phase 7.2–7.6 dibaca sebelum implementasi              |
| CL-02 | Persyaratan pembelajaran dipetakan ke implementasi | PASS   | Matriks keterlacakan pada [CULTURAL_LEARNING_IMPLEMENTATION.md](CULTURAL_LEARNING_IMPLEMENTATION.md#1-matriks-keterlacakan-persyaratan-prd--sdd--implementasi) |
| CL-03 | Model database yang ada dipakai ulang              | PASS   | 5 tabel Group 03 (`courses`, `lessons`, `quizzes`, `quiz_attempts`, `learning_progress`) digunakan tanpa tabel/migrasi baru                                    |
| CL-04 | Arsitektur Modular Monolith dipertahankan          | PASS   | Modul berada di `src/features/learning/` dan `src/app/api/v1/` dalam satu aplikasi Next.js                                                                     |
| CL-05 | Persyaratan otorisasi dipertahankan                | PASS   | Peran `User`, `Partner`, `Admin`, `Guest` dan kebijakan proteksi rute tidak berubah; lulus regresi `auth.spec.ts` & `discovery.spec.ts`                        |

### Dataset Pembelajaran

| ID    | Kriteria                                                    | Status | Bukti                                                                                                                           |
| ----- | ----------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| CL-06 | Empat bahasa awal disiapkan sesuai sumber tervalidasi       | PASS   | Sunda, Jawa, Minang, Bali di `supabase/seed/learning-preview.mjs`                                                               |
| CL-07 | Unit pembelajaran tersimpan di database                     | PASS   | 12 unit (3 per bahasa) tersimpan terstruktur di `lessons.content.unit` pada Supabase Development                                |
| CL-08 | Pelajaran tersimpan di database                             | PASS   | 36 baris `public.lessons` (`status = 'published'`) terverifikasi di Supabase Development                                        |
| CL-09 | Soal latihan tersimpan di database                          | PASS   | 36 baris `public.quizzes` memuat 180 soal di Supabase Development                                                               |
| CL-10 | Konten pembelajaran memiliki sumber terdokumentasi          | PASS   | 6 URL HTTPS terverifikasi di [LANGUAGE_LEARNING_SOURCES.md](../data/LANGUAGE_LEARNING_SOURCES.md) dan `lessons.content.sources` |
| CL-11 | Varian bahasa dan tingkat tutur ditangani jelas             | PASS   | Metadata `variant` dan `register` eksplisit per bahasa dan per kosakata (Lemes/Loma, Krama/Ngoko, Kato Nan Ampek, Sor Singgih)  |
| CL-12 | Jawaban latihan valid secara linguistik berdasarkan rujukan | PASS   | Tervalidasi `validate-learning-preview.mjs` dan `learning-engine.test.ts` (keterbatasan review penutur asli dicatat jujur)      |
| CL-13 | Data seed lulus validasi relasi                             | PASS   | Seluruh FK `courses.culture_id` → 4 budaya terbit, `lessons.course_id`, `quizzes.lesson_id` terverifikasi                       |
| CL-14 | Eksekusi seed idempoten                                     | PASS   | Eksekusi ulang `--apply-development` menghasilkan `inserted_rows: 0`, `unchanged: 76`                                           |
| CL-15 | Data pratinjau tetap tersedia setelah pengujian             | PASS   | Verifikasi akhir `verify-learning-live.mjs`: `intact_courses: 4`, `intact_lessons: 36`, `intact_quizzes: 36`                    |

### Learning REST API

| ID    | Kriteria                                    | Status | Bukti                                                                                                             |
| ----- | ------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| CL-16 | Bahasa terbit dapat diambil                 | PASS   | `GET /api/v1/courses` (4 kursus terbit) teruji Vitest & Playwright                                                |
| CL-17 | Unit pembelajaran dapat diambil             | PASS   | `GET /api/v1/courses/{id}` mengembalikan 3 unit berurutan                                                         |
| CL-18 | Pelajaran dapat diambil                     | PASS   | `GET /api/v1/lessons/{id}` mengembalikan konten materi tanpa kunci kuis                                           |
| CL-19 | Pendaftaran/aktivasi bahasa bekerja         | PASS   | `PATCH /api/v1/lessons/{id}/progress` menandai `in_progress` dan mengaktifkan kursus di `learning_progress`       |
| CL-20 | Pembuatan/pemulaian sesi belajar bekerja    | PASS   | `PATCH /api/v1/lessons/{id}/progress` + `GET /api/v1/quizzes/{id}` + `idempotency_key` sesi                       |
| CL-21 | Pengambilan soal latihan bekerja            | PASS   | `GET /api/v1/quizzes/{id}` mengembalikan 5 soal tersanitasi                                                       |
| CL-22 | Pengiriman jawaban bekerja                  | PASS   | `POST /api/v1/quizzes/{id}/check` dan `POST /api/v1/quizzes/{id}/attempts`                                        |
| CL-23 | Validasi jawaban di server bekerja          | PASS   | Penilaian penuh di `gradeExercise()` / `gradeQuizSubmission()` pada server                                        |
| CL-24 | Penyelesaian sesi bekerja                   | PASS   | `POST /api/v1/quizzes/{id}/attempts` mencatat `quiz_attempts` & menandai `learning_progress.status = 'completed'` |
| CL-25 | Pengambilan progres belajar bekerja         | PASS   | `GET /api/v1/learning/progress` mengembalikan progres per bahasa, XP, streak, dan pencapaian                      |
| CL-26 | Pengambilan riwayat belajar bekerja         | PASS   | `GET /api/v1/learning/progress` mengembalikan `history` dari `quiz_attempts` terbaru                              |
| CL-27 | Permintaan tidak valid ditolak dengan tepat | PASS   | Teruji `400`/`401`/`403`/`404`/`409`/`415`/`422` pada `learning-api.test.ts` & `learning.spec.ts`                 |
| CL-28 | Kontrak API terdokumentasi & tervalidasi    | PASS   | `docs/api/learning.openapi.yaml` (8 operasi) lulus `npm run auth:openapi` (total 19 operasi)                      |

### Mesin Latihan

| ID    | Kriteria                               | Status | Bukti                                                                                                 |
| ----- | -------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| CL-29 | Pilihan ganda bekerja                  | PASS   | 36 soal, teruji unit (`learning-engine.test.ts`) & E2E (`learning.spec.ts`)                           |
| CL-30 | Cocokkan pasangan bekerja              | PASS   | 36 soal, kontrol klik/keyboard tanpa drag-and-drop, teruji unit & E2E                                 |
| CL-31 | Susun kalimat bekerja                  | PASS   | 36 soal, acak token deterministik, teruji unit & E2E                                                  |
| CL-32 | Lengkapi kalimat bekerja               | PASS   | 36 soal, normalisasi teks & varian diterima, teruji unit & E2E                                        |
| CL-33 | Terjemahan bekerja                     | PASS   | 36 soal, pencocokan eksplisit tanpa AI, teruji unit & E2E                                             |
| CL-34 | Varian jawaban yang diterima ditangani | PASS   | `normalizeAnswerText` + `accepted_answers` diuji pada `"ENJING!"` dan variasi tanda baca/kapitalisasi |
| CL-35 | Umpan balik jawaban benar bekerja      | PASS   | Teruji E2E (`08-correct-feedback.png`)                                                                |
| CL-36 | Umpan balik jawaban salah bekerja      | PASS   | Teruji E2E (`09-incorrect-feedback.png`)                                                              |
| CL-37 | Penjelasan belajar ditampilkan         | PASS   | Penjelasan ditampilkan saat periksa soal dan pada ulasan akhir (`10-lesson-completion.png`)           |
| CL-38 | Urutan sesi soal bekerja               | PASS   | Navigasi Soal 1–5 berurutan dengan tombol sebelumnya/berikutnya                                       |
| CL-39 | Sesi terputus ditangani dengan tepat   | PASS   | Reload di tengah Soal 3 memulihkan draf sesi di `learning.spec.ts`                                    |
| CL-40 | Pengiriman jawaban tidak valid ditolak | PASS   | Skema `.strict()` menolak field tidak sah (`422`), kunci idempotensi konflik ditolak (`409`)          |

### Progres Belajar

| ID    | Kriteria                                 | Status | Bukti                                                                                      |
| ----- | ---------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| CL-41 | Ketersediaan pelajaran awal benar        | PASS   | Pelajaran 1 `available`, Pelajaran 2–9 `locked` (unit & E2E)                               |
| CL-42 | Aturan pelajaran terkunci ditegakkan     | PASS   | URL langsung menampilkan `Pelajaran Masih Terkunci`; API mengembalikan `403 LESSON_LOCKED` |
| CL-43 | Penyelesaian pelajaran dicatat           | PASS   | `learning_progress` berstatus `completed` dengan `completed_at` non-null                   |
| CL-44 | Pembukaan pelajaran berikutnya bekerja   | PASS   | Pelajaran 2 terbuka otomatis setelah Pelajaran 1 lulus (`≥60%`)                            |
| CL-45 | Pengulangan pelajaran mengikuti aturan   | PASS   | Pelajaran tuntas dapat diulang tanpa memberi XP duplikat (`xp_awarded: 0`)                 |
| CL-46 | Perhitungan progres benar                | PASS   | `1/9 = 11%`, penjagaan pembagian nol saat kosong teruji di unit & E2E                      |
| CL-47 | Progres bertahan setelah muat ulang      | PASS   | `page.reload()` di `/belajar-bahasa/sunda` mempertahankan `1 dari 9 pelajaran selesai`     |
| CL-48 | Progres bertahan lintas sesi autentikasi | PASS   | Logout lalu login kembali di `learning.spec.ts` tetap menampilkan `11% selesai`            |

### Gamifikasi

| ID    | Kriteria                                        | Status | Bukti                                                                                                      |
| ----- | ----------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| CL-49 | Aturan XP disetujui/terdokumentasi bekerja      | PASS   | DD-015 (+20 pelajaran, +30 unit, +10 sempurna 1×) teruji unit & E2E                                        |
| CL-50 | Nilai XP dari klien ditolak                     | PASS   | Payload `{ xp: 9999 }` ditolak `422 VALIDATION_ERROR` (unit & E2E)                                         |
| CL-51 | Hadiah ganda dicegah                            | PASS   | Ulang pelajaran tuntas menghasilkan `xp_awarded: 0`, `total_xp` tetap `20`                                 |
| CL-52 | Permintaan konkuren/berulang menjaga integritas | PASS   | XP diturunkan deterministik dari baris unik + idempotensi kunci (`200` replay, `409` conflict)             |
| CL-53 | Aturan streak bekerja                           | PASS   | `computeStreak()` + tampilan `1 hari` pada hasil & katalog                                                 |
| CL-54 | Aktivitas hari yang sama ditangani benar        | PASS   | Beberapa penyelesaian di hari WIB yang sama dihitung 1 hari (`learning-engine.test.ts`)                    |
| CL-55 | Batas zona waktu ditangani benar                | PASS   | Batas tengah malam `Asia/Jakarta` (`16:59:59Z` vs `17:00:01Z`) teruji di `learning-engine.test.ts`         |
| CL-56 | Konsistensi penyelesaian dan hadiah terjaga     | PASS   | `learning_progress` & `quiz_attempts` diperbarui konsisten; `CHECK` DB menolak status tanpa `completed_at` |

### Frontend

| ID    | Kriteria                                 | Status | Bukti                                                                                                       |
| ----- | ---------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| CL-57 | Katalog bahasa bekerja                   | PASS   | `/belajar-bahasa` (`01-catalog-desktop.png`, `02-catalog-mobile.png`)                                       |
| CL-58 | Pemilihan bahasa bekerja                 | PASS   | Navigasi katalog ke `/belajar-bahasa/[slug]` untuk 4 bahasa                                                 |
| CL-59 | Jalur belajar menampilkan progres aktual | PASS   | `/belajar-bahasa/sunda` (`03-learning-path.png`, `11-learning-progress.png`)                                |
| CL-60 | Antarmuka pelajaran bekerja              | PASS   | `LessonWorkspace` (`04-learning-content.png`)                                                               |
| CL-61 | Antarmuka latihan interaktif bekerja     | PASS   | `ExerciseSession` 5 tipe (`05`–`09`, `14`)                                                                  |
| CL-62 | Antarmuka hasil belajar bekerja          | PASS   | Ringkasan skor, XP, streak, ulasan salah (`10-lesson-completion.png`)                                       |
| CL-63 | Keadaan memuat bekerja                   | PASS   | `loading.tsx` skeleton & spinner sesi latihan                                                               |
| CL-64 | Keadaan kosong bekerja                   | PASS   | `EmptyState` riwayat latihan kosong (`01-catalog-desktop.png`) & katalog kosong                             |
| CL-65 | Keadaan galat dan coba lagi bekerja      | PASS   | `ErrorState` katalog + tombol `Coba lagi` saat gagal memuat kuis                                            |
| CL-66 | Navigasi desktop tetap berfungsi         | PASS   | Sidebar desktop + penanda aktif terverifikasi di `discovery.spec.ts` & `learning.spec.ts`                   |
| CL-67 | Navigasi bawah mobile tetap berfungsi    | PASS   | Sheet `Belajar` → `Pembelajaran Bahasa Daerah` terverifikasi di `discovery.spec.ts`                         |
| CL-68 | Pratinjau Beranda memakai data aktual    | PASS   | `/beranda` menampilkan bahasa tersedia / bahasa aktif & progres DB (`13-beranda-learning-progress.png`)     |
| CL-69 | Baseline visual landing publik terjaga   | PASS   | Pratinjau `/` memakai data DB publik (`readPublicLandingLanguages`) & seluruh tes `discovery.spec.ts` lulus |

### Keamanan

| ID    | Kriteria                                            | Status | Bukti                                                                                                                             |
| ----- | --------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| CL-70 | Kepemilikan progres pengguna ditegakkan             | PASS   | Identitas diambil dari sesi server (`requireLearningAccount`) + RLS `user_id = auth.uid()`                                        |
| CL-71 | Catatan belajar lintas pengguna tidak dapat diakses | PASS   | Teruji di Playwright (`learner2` = 0 XP/terkunci) DAN live Supabase Development (`User B` = 0 baris)                              |
| CL-72 | Kunci jawaban tidak bocor sebelum pengiriman        | PASS   | Teruji di unit (`sanitizeExerciseForClient`), Playwright (`GET /quizzes/{id}`), dan live PostgreSQL (`quizzes.questions` blocked) |
| CL-73 | Konten belum terbit tetap terlindungi               | PASS   | Query filter `status = 'published'` + RLS `guard_publication`                                                                     |
| CL-74 | Pembaruan hadiah tidak sah dicegah                  | PASS   | Client `completed` ditolak (`403 QUIZ_REQUIRED`), `xp` ditolak (`422`), `INSERT quiz_attempts` ditolak DB (`42501`)               |
| CL-75 | Autentikasi yang ada tetap utuh                     | PASS   | Seluruh tes `auth.spec.ts`, `auth-ui.spec.ts`, `google-auth.spec.ts` lulus                                                        |
| CL-76 | Batas RLS yang ada tetap utuh                       | PASS   | 67 kebijakan RLS terverifikasi utuh di live Supabase Development tanpa modifikasi                                                 |
| CL-77 | Tidak ada perubahan infrastruktur tanpa izin        | PASS   | 0 migrasi baru, 0 perubahan OAuth/SMTP/Admin/Storage                                                                              |

### Verifikasi & Penyelesaian

| ID    | Kriteria                                                    | Status | Bukti                                                                                                                             |
| ----- | ----------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| CL-78 | Integrasi Supabase Development aktual diverifikasi          | PASS   | `node scripts/verify-learning-live.mjs` (SQL ROLLBACK + PostgREST + Auth + cleanup) **PASS**                                      |
| CL-79 | Perilaku responsif bekerja                                  | PASS   | Terverifikasi 0 overflow horizontal di `320`, `390`, `768`, `1024`, `1440` px                                                     |
| CL-80 | Pemeriksaan aksesibilitas fungsional lulus                  | PASS   | Axe WCAG 2.2 AA = 0 pelanggaran pada seluruh halaman belajar & Beranda (audit screen-reader manual tetap dijadwalkan fase lanjut) |
| CL-81 | Pengujian otomatis baru lulus                               | PASS   | 20 tes Vitest baru + 1 alur E2E komprehensif baru + SQL & live verification lulus                                                 |
| CL-82 | Pengujian regresi yang ada lulus                            | PASS   | 35 tes Vitest lama + 47 tes Playwright lama lulus                                                                                 |
| CL-83 | Build, lint, format, dan typecheck lulus                    | PASS   | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run build` **PASS**                                             |
| CL-84 | Dataset dan sumber terdokumentasi                           | PASS   | `LANGUAGE_LEARNING_DATASET.md` & `LANGUAGE_LEARNING_SOURCES.md`                                                                   |
| CL-85 | Dokumentasi implementasi lengkap                            | PASS   | `CULTURAL_LEARNING_IMPLEMENTATION.md`, `learning.openapi.yaml`, `DD-015`                                                          |
| CL-86 | Fixture uji sementara dibersihkan aman                      | PASS   | `remaining_synthetic_users: 0`, `remaining_progress: 0`, `remaining_attempts: 0`                                                  |
| CL-87 | Dataset budaya yang ada tetap utuh                          | PASS   | `intact_cultures: 20` terverifikasi di Supabase Development                                                                       |
| CL-88 | Kebersihan repositori terverifikasi                         | PASS   | `git diff --check` lulus; tangkapan layar di direktori Git-ignored                                                                |
| CL-89 | Tidak ada fitur fase mendatang di luar lingkup              | PASS   | Tidak ada implementasi Phase 7.8–7.16 (Regenerasi, Midtrans, AI, Partner/Admin)                                                   |
| CL-90 | Tidak ada stage, commit, push, branch tambahan, atau deploy | PASS   | Tetap di branch `main` tanpa `git add`/`commit`/`push`/deploy                                                                     |

## 4. Keterbatasan & Verifikasi yang Ditunda

1. **Verifikasi penutur asli tersertifikasi**: Materi bahasa daerah disusun dari 6 sumber rujukan resmi/akademik (`editorial_reference_based`) dan belum ditinjau langsung oleh penutur asli tersertifikasi dari tiap daerah.
2. **Audio pelafalan (`audio_available: false`)**: Tidak ada audio yang direkayasa atau dibuat dengan TTS generik; latihan menyimak (_listening_) sengaja ditiadakan sampai rekaman berlisensi tersedia.
3. **Verifikasi non-lokal / produksi**: Pengukuran performa produksi, CI remote GitHub Actions, pengujian manual pembaca layar (_screen reader_), serta polesan visual akhir tetap dijadwalkan pada Phase 7.15–7.16 dan Phase 08.
4. **Supabase CLI login token**: `npm run db:verify` memerlukan token login CLI lokal (`SUPABASE_ACCESS_TOKEN`); sebagai gantinya, inventaris langsung Supabase Development (35 tabel, 67 RLS, 12 bucket, 4 kursus, 36 pelajaran, 36 kuis, 20 budaya) telah diverifikasi langsung melalui koneksi TLS PostgreSQL terpin CA di `scripts/verify-learning-live.mjs`.
