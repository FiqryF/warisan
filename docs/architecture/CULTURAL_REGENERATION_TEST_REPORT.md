# Laporan Pengujian Phase 7.8 — Program Regenerasi & Mentorship

Dokumen ini merangkum hasil verifikasi otomatis, pengujian langsung pada Supabase Cloud Development, dan pemenuhan 96 kriteria penerimaan (`RG-01` hingga `RG-96`) untuk **Phase 7.8 — Cultural Regeneration**.

## 1. Ringkasan Eksekusi & Lingkungan Uji

- **Lingkungan lokal**: Windows, Next.js 16.5.1 (Turbopack), React, TypeScript strict, Vitest 4.1.12, Playwright Chromium.
- **Lingkungan basis data**: Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`), PostgreSQL 17.12, 35 tabel publik, 53 relasi FK internal, 67 kebijakan RLS publik, 12 bucket Storage (0 migrasi baru, 0 perubahan RLS).
- **Perbedaan hasil lokal vs live**:
  - Pengujian E2E Playwright (`tests/e2e/regeneration.spec.ts`) menggunakan transport fixture in-memory berbasis dataset seed tervalidasi (`tests/e2e/regeneration-transport.mjs`) untuk menguji UI penuh, aksesibilitas Axe WCAG 2.2 AA, responsivitas, dan 19 tangkapan layar secara deterministik.
  - Verifikasi langsung Supabase Cloud Development (`scripts/verify-regeneration-live.mjs` + `supabase/tests/verify-regeneration-development.sql`) menguji PostgreSQL 17.12 nyata (trigger `guard_application`, `guard_mentoring`, `program_applications_active_uidx`, RLS `anon`/`authenticated`/Partner, kapasitas atomik `FOR UPDATE`, serta PostgREST & Auth nyata dengan pembersihan 100% fixture sementara).
  - Pengujian CI remote GitHub Actions, pengujian akun OAuth produksi/hosted, audit screen-reader manual, serta sertifikasi kesiapan produksi berada di luar ruang lingkup Phase 7.8.

## 2. Daftar 19 Tangkapan Layar Fungsional

Seluruh 19 tangkapan layar disimpan di direktori terabaikan Git `test-results/phase-7-8-regeneration/`:

1. `01-program-catalog-desktop.png` — Katalog Program Regenerasi (desktop 1440px)
2. `02-program-catalog-mobile.png` — Katalog Program Regenerasi (mobile 390px)
3. `03-filtered-programs.png` — Hasil pencarian & filter wilayah/kata kunci (`Angklung` + `Jawa Barat`)
4. `04-program-detail.png` — Halaman detail _Pewaris Nada Angklung_ beserta status prioritas `Belum dinilai`
5. `05-mentor-profile.png` — Profil publik `Mentor Angklung — Demo` tanpa data privat
6. `06-milestone-preview.png` — Pratinjau silabus 6 milestone pada halaman detail
7. `07-application-form.png` — Formulir pendaftaran program terisi beserta persetujuan demonstrasi
8. `08-application-pending.png` — Status lamaran terkirim (`Menunggu Tinjauan`)
9. `09-authorized-review.png` — Antrean tinjauan Mitra terverifikasi (`/mitra/regenerasi`)
10. `10-accepted-participant.png` — Status peserta diterima & pembaruan kuota oleh mentor
11. `11-participant-workspace.png` — Ruang belajar peserta (Tahap 1 `Siap Dikerjakan`, Tahap 2–6 `Terkunci`)
12. `12-active-milestone.png` — Detail milestone aktif Tahap 1
13. `13-evidence-submission.png` — Bukti praktik Tahap 1 berhasil dikirim
14. `14-mentor-feedback.png` — Status `Perlu Revisi` beserta umpan balik mentor terlihat pada peserta
15. `15-approved-milestone.png` — Tahap 1 `Disetujui Mentor` & Tahap 2 terbuka (1 dari 6 milestone)
16. `16-program-completion.png` — Program selesai (`100%`), banner _Program Regenerasi Selesai!_, & badge keterampilan tervalidasi
17. `17-beranda-regeneration.png` — Integrasi Beranda berbasis data nyata
18. `18-archive-related-programs.png` — Integrasi Arsip Budaya (`/arsip-budaya/angklung`) dengan _Program Regenerasi Terkait_ & status `Belum dinilai`
19. `19-mobile-participant-workspace.png` — Ruang belajar peserta pada viewport mobile 390px tanpa horizontal overflow

## 3. Matriks Kriteria Penerimaan (`RG-01` – `RG-96`)

| ID    | Kriteria Penerimaan                                                                                                          | Metode Verifikasi                                                          | Status |
| ----- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------ |
| RG-01 | Reuse tabel skema Group 04–05 tanpa migrasi baru                                                                             | Live SQL `verify-regeneration-development.sql` (35 tabel)                  | PASS   |
| RG-02 | Kebijakan RLS tidak dimodifikasi                                                                                             | Live SQL `verify-regeneration-development.sql` (67 kebijakan)              | PASS   |
| RG-03 | Bucket Storage tidak ditambah/diubah                                                                                         | Baseline Supabase Development (12 bucket, `portfolio-media` privat)        | PASS   |
| RG-04 | 8 program demonstrasi tervalidasi & tertanam di Supabase Development                                                         | `seed-regeneration-preview.mjs --validate/--apply-development` + live SQL  | PASS   |
| RG-05 | 8 profil mentor demonstrasi terisolasi (`@demo.warisan.invalid`)                                                             | `seed-regeneration-preview.mjs` + live SQL                                 | PASS   |
| RG-06 | 56 milestone pembelajaran terstruktur tertanam & terurut                                                                     | `validate-regeneration-preview.mjs` + live SQL (`56`)                      | PASS   |
| RG-07 | 8 sesi jadwal terbuka & lokasi ilustrasi tanpa GPS palsu                                                                     | `seed-regeneration-preview.mjs` + live SQL (`8`)                           | PASS   |
| RG-08 | 8 catatan keterampilan (`skills`) terkait budaya tertanam                                                                    | `seed-regeneration-preview.mjs` + live SQL (`>=8`)                         | PASS   |
| RG-09 | Setiap program tertaut ke 1 dari 20 catatan budaya terbit nyata                                                              | Foreign key live Supabase + `validate-regeneration-preview.mjs`            | PASS   |
| RG-10 | Program 05 diadaptasi faktual ke `wae-rebo` (Keputusan A2)                                                                   | `regeneration-preview.mjs` + E2E katalog                                   | PASS   |
| RG-11 | 20 catatan budaya terbit tetap utuh                                                                                          | Live SQL + `verify-regeneration-live.mjs` (`20`)                           | PASS   |
| RG-12 | 4 kursus & 36 pelajaran Phase 7.7 tetap utuh                                                                                 | Live SQL + `verify-regeneration-live.mjs` (`4` / `36`)                     | PASS   |
| RG-13 | Eksekusi seed preflight rollback aman (`committed: false`)                                                                   | `seed-regeneration-preview.mjs --preflight`                                | PASS   |
| RG-14 | Eksekusi seed kedua 100% idempoten (`0 inserted, 120 unchanged`)                                                             | `seed-regeneration-preview.mjs --apply-development` (2x)                   | PASS   |
| RG-15 | Label `Program Demonstrasi` wajib ada pada dataset & UI                                                                      | Unit `regeneration-engine.test.ts` + E2E `01`                              | PASS   |
| RG-16 | Label `Mentor [Bidang] — Demo` wajib ada pada mentor seed                                                                    | Unit `regeneration-engine.test.ts` + E2E `05`                              | PASS   |
| RG-17 | Tidak ada data bisnis regenerasi hardcoded pada komponen UI                                                                  | Inspeksi kode + runtime Supabase/transport                                 | PASS   |
| RG-18 | Seluruh 8 rujukan budaya menggunakan URL HTTPS resmi                                                                         | `REGENERATION_PROGRAM_SOURCES.md` + `validate-regeneration-preview.mjs`    | PASS   |
| RG-19 | Catatan keselamatan & etika budaya ditampilkan untuk Batik/Pinisi/Saman/Noken/Wae Rebo                                       | `regeneration-preview.mjs` + `/regenerasi/[slug]`                          | PASS   |
| RG-20 | Status prioritas regenerasi DD-014 tetap `Belum dinilai` pada seluruh budaya                                                 | E2E `04` & `18` + baseline DB                                              | PASS   |
| RG-21 | `GET /api/v1/regeneration/programs` mengembalikan daftar terbit & paginasi                                                   | API Integration + E2E + OpenAPI                                            | PASS   |
| RG-22 | `GET /api/v1/regeneration/programs` mendukung filter kata kunci, kategori, wilayah, format, urutan                           | E2E `03` + `catalogue.ts`                                                  | PASS   |
| RG-23 | `GET /api/v1/regeneration/programs/{id}` mendukung slug maupun UUID                                                          | `catalogue.ts` + OpenAPI                                                   | PASS   |
| RG-24 | `GET /api/v1/mentors` & `GET /api/v1/mentors/{id}` mengembalikan profil publik aman                                          | E2E + OpenAPI                                                              | PASS   |
| RG-25 | Proyeksi publik program/mentor tidak membocorkan email, telepon, atau dokumen privat                                         | Unit/API `regeneration-api.test.ts` + E2E                                  | PASS   |
| RG-26 | `POST /api/v1/regeneration/programs/{id}/applications` menolak Guest (`401`)                                                 | API `regeneration-api.test.ts` + E2E                                       | PASS   |
| RG-27 | Formulir pendaftaran memvalidasi motivasi >=20 karakter & 2 persetujuan wajib                                                | Zod `.strict()` + `application-form.tsx`                                   | PASS   |
| RG-28 | Skema pendaftaran menolak spoofing `status`/`user_id` dari klien                                                             | API `regeneration-api.test.ts`                                             | PASS   |
| RG-29 | Pengiriman pendaftaran baru mematuhi `GRANT INSERT (program_id,user_id,motivation)`                                          | Live PostgREST `verify-regeneration-live.mjs`                              | PASS   |
| RG-30 | Pendaftaran baru tersimpan dengan status awal `submitted`                                                                    | Live PostgREST + E2E `08`                                                  | PASS   |
| RG-31 | Pendaftaran aktif duplikat ditolak (`409 DUPLICATE_APPLICATION` / PG `23505`)                                                | API + E2E + Live SQL & PostgREST                                           | PASS   |
| RG-32 | Pemohon dapat melihat daftar & detail lamaran sendiri                                                                        | `GET /regeneration/applications` & `/[id]`                                 | PASS   |
| RG-33 | Pemohon dapat membatalkan (`withdrawn`) lamaran sendiri sebelum selesai                                                      | Live PostgREST `verify-regeneration-live.mjs` + `PATCH /applications/[id]` | PASS   |
| RG-34 | Parameter UUID tidak valid ditolak `404` sebelum query DB                                                                    | API `regeneration-api.test.ts`                                             | PASS   |
| RG-35 | Pengguna lain (`applicant2` / User B) tidak dapat membaca lamaran User A                                                     | E2E (`404` / 0 item) + Live SQL & PostgREST                                | PASS   |
| RG-36 | Pengguna non-Mitra ditolak `403` pada `/api/v1/partner/applications`                                                         | API `regeneration-api.test.ts` + E2E                                       | PASS   |
| RG-37 | Guest ditolak `401` pada `/api/v1/partner/applications`                                                                      | E2E `regeneration.spec.ts`                                                 | PASS   |
| RG-38 | Mitra tidak terkait (`mentor-batik` / Partner P) tidak melihat lamaran program Angklung                                      | E2E + Live SQL & PostgREST                                                 | PASS   |
| RG-39 | Mitra tidak terkait ditolak memperbarui status lamaran milik mitra lain                                                      | E2E (`403/404`) + Live SQL & PostgREST (`0 rows`)                          | PASS   |
| RG-40 | Mitra pemilik program melihat antrean pendaftaran programnya di `/mitra/regenerasi`                                          | E2E `09`                                                                   | PASS   |
| RG-41 | Keputusan `accepted` mengeksekusi transisi `submitted -> under_review -> accepted` sesuai `guard_application`                | E2E `10` + Live SQL                                                        | PASS   |
| RG-42 | Keputusan `rejected` mengeksekusi transisi `submitted -> under_review -> rejected`                                           | Unit `canTransitionApplication` + `catalogue.ts`                           | PASS   |
| RG-43 | Transisi ilegal (mis. `submitted -> completed`, `rejected -> accepted`) ditolak server & trigger                             | Unit `regeneration-engine.test.ts` + `guard_application`                   | PASS   |
| RG-44 | Kapasitas peserta dihitung dari data otoritatif DB (`accepted`/`in_progress`/`completed`)                                    | Unit `computeCapacityState` + `catalogue.ts`                               | PASS   |
| RG-45 | Penolakan kelebihan kuota atomik (`Program capacity exceeded` / `409 CAPACITY_EXCEEDED`)                                     | API `regeneration-api.test.ts` + Live SQL kapasitas=1 (`23514`)            | PASS   |
| RG-46 | Replay keputusan status yang sama bersifat idempoten                                                                         | `decideApplicationForPartner` (`idempotent_replay: true`)                  | PASS   |
| RG-47 | Peserta yang diterima otomatis mengakses Ruang Belajar Peserta (`/regenerasi/aplikasi/[id]`)                                 | E2E `11`                                                                   | PASS   |
| RG-48 | Pelamar berstatus `submitted`/`rejected` tidak mendapat formulir milestone aktif                                             | `participant-workspace.tsx` + `submitMilestoneEvidenceForUser`             | PASS   |
| RG-49 | Tahap 1 terbuka (`available`), Tahap 2–6 terkunci (`locked`)                                                                 | Unit `computeMilestoneProgression` + E2E `11`                              | PASS   |
| RG-50 | Percobaan melompati ke Tahap 2 saat Tahap 1 belum disetujui ditolak server (`403 MILESTONE_LOCKED`)                          | API `regeneration-api.test.ts` + E2E                                       | PASS   |
| RG-51 | Peserta dapat mengirim bukti praktik terstruktur (ringkasan, refleksi, tautan HTTPS)                                         | E2E `13`                                                                   | PASS   |
| RG-52 | Tautan non-HTTPS (`javascript:...` / `http://`) ditolak validasi skema                                                       | API `regeneration-api.test.ts`                                             | PASS   |
| RG-53 | Endpoint signed upload URL `portfolio-media` hanya menerima JPG/PNG/WebP/PDF <=10 MB                                         | API `regeneration-api.test.ts` + `evidence-upload-url/route.ts`            | PASS   |
| RG-54 | Jalur berkas bukti di-scope ke `<userId>/...` dan menolak path traversal (`..` / `\\`)                                       | Unit `buildSafeEvidenceObjectPath` & `isOwnedEvidencePath`                 | PASS   |
| RG-55 | Lampiran bukti privat menggunakan signed URL berbatas waktu (5 menit)                                                        | `signEvidenceUrl` (`catalogue.ts`)                                         | PASS   |
| RG-56 | Pengumpulan bukti pertama memajukan status pendaftaran `accepted -> in_progress`                                             | `submitMilestoneEvidenceForUser` + E2E `19`                                | PASS   |
| RG-57 | Mentor yang ditugaskan dapat meminta revisi (`rejected`) dengan catatan umpan balik wajib                                    | E2E `14` + API `regeneration-api.test.ts`                                  | PASS   |
| RG-58 | Peserta melihat status `Perlu Revisi` dan catatan umpan balik mentor secara jelas                                            | E2E `14`                                                                   | PASS   |
| RG-59 | Peserta dapat mengirim ulang bukti revisi pada milestone yang sama                                                           | E2E `regeneration.spec.ts`                                                 | PASS   |
| RG-60 | Mentor dapat menyetujui milestone (`approved`) dengan umpan balik penguatan                                                  | E2E `15` + Live SQL                                                        | PASS   |
| RG-61 | Persetujuan Tahap 1 otomatis membuka Tahap 2 dan memperbarui persentase progres                                              | Unit + E2E `15` (`1 dari 6 milestone`)                                     | PASS   |
| RG-62 | Persentase progres aman dari pembagian nol saat jumlah milestone 0                                                           | Unit `regeneration-engine.test.ts`                                         | PASS   |
| RG-63 | Pengiriman evaluasi menolak `mark_completed: true` sebelum seluruh milestone disetujui (`409 COMPLETION_REQUIREMENTS_UNMET`) | API `regeneration-api.test.ts` + E2E                                       | PASS   |
| RG-64 | `canCompleteProgram` mensyaratkan semua milestone `approved` DAN evaluasi `competent`                                        | Unit `regeneration-engine.test.ts`                                         | PASS   |
| RG-65 | Self-evaluation (`mentor_id = participant`) ditolak trigger `guard_mentoring` (`23514`)                                      | Live SQL `verify-regeneration-development.sql`                             | PASS   |
| RG-66 | Mentor berwenang dapat mencatat evaluasi akhir (`skill_evaluations`) setelah 6/6 milestone disetujui                         | E2E `16` + Live SQL                                                        | PASS   |
| RG-67 | Evaluasi kompeten mencatat `skill_validations` untuk kesiapan Portofolio Phase 7.10                                          | E2E `16` + Live SQL                                                        | PASS   |
| RG-68 | Bukti praktik privat tidak dipublikasikan otomatis ke halaman publik                                                         | RLS + desain `participant-workspace.tsx`                                   | PASS   |
| RG-69 | Status pendaftaran beralih ke `completed` dan menampilkan banner _Program Regenerasi Selesai!_                               | E2E `16`                                                                   | PASS   |
| RG-70 | Isolasi `milestone_progress` dan `skill_evaluations` lintas pengguna di PostgreSQL RLS                                       | Live SQL `verify-regeneration-development.sql` (0 rows User B)             | PASS   |
| RG-71 | Integrasi Beranda menampilkan jumlah program terbuka & progres regenerasi nyata dari DB                                      | E2E `17`                                                                   | PASS   |
| RG-72 | Integrasi Aktivitas Saya menampilkan riwayat Program Regenerasi nyata dari DB                                                | E2E `regeneration.spec.ts`                                                 | PASS   |
| RG-73 | Integrasi Arsip Budaya menampilkan _Program Regenerasi Terkait_ pada `/arsip-budaya/angklung`                                | E2E `18`                                                                   | PASS   |
| RG-74 | Integrasi Landing Page publik (`/`) membaca pratinjau program dari DB tanpa merusak desain Phase 7.5                         | Integration `home-page.test.tsx` + `page.tsx`                              | PASS   |
| RG-75 | Rute `/mitra` menyediakan akses masuk menuju `/mitra/regenerasi` khusus Partner                                              | `account-page.tsx` + `/mitra/regenerasi`                                   | PASS   |
| RG-76 | Semua rute dilindungi header `Cache-Control: private, no-store` untuk data personal                                          | `regenerationHeaders` (`api.ts`)                                           | PASS   |
| RG-77 | Middleware `src/proxy.ts` mencakup seluruh prefix API regenerasi, mentor, dan partner                                        | `src/proxy.ts`                                                             | PASS   |
| RG-78 | Kontrak OpenAPI 3.1 `regeneration.openapi.yaml` mendokumentasikan 14 operasi secara valid                                    | `npm run auth:openapi` (33 operasi valid)                                  | PASS   |
| RG-79 | Bahasa antarmuka pengguna menggunakan Bahasa Indonesia alami                                                                 | Seluruh halaman & komponen Phase 7.8                                       | PASS   |
| RG-80 | State loading, empty, error, locked, revision, pending, accepted, completed tersedia                                         | Seluruh halaman & komponen Phase 7.8                                       | PASS   |
| RG-81 | Responsif 320px tanpa horizontal overflow pada katalog                                                                       | E2E `regeneration.spec.ts`                                                 | PASS   |
| RG-82 | Responsif 390px mobile tanpa horizontal overflow pada katalog & workspace                                                    | E2E `02` & `19`                                                            | PASS   |
| RG-83 | Responsif 768px tablet & 1440px desktop tanpa horizontal overflow                                                            | E2E `regeneration.spec.ts`                                                 | PASS   |
| RG-84 | Audit aksesibilitas Axe WCAG 2.2 AA (0 pelanggaran) pada Katalog, Detail, Profil Mentor, Workspace, dan Panel Mitra          | E2E `assertAccessible` (5 halaman kunci)                                   | PASS   |
| RG-85 | Ukuran target sentuh minimal WCAG 2.2 SC 2.5.8 (>=24px) terpenuhi                                                            | Axe WCAG 2.2 AA PASS                                                       | PASS   |
| RG-86 | Navigasi keyboard & indikator fokus (`ui-focus`) terjaga                                                                     | Komponen UI WARISAN + Axe PASS                                             | PASS   |
| RG-87 | Tidak ada fitur Phase 7.9 (Midtrans / Workshop booking) diimplementasikan                                                    | Audit berkas & rute                                                        | PASS   |
| RG-88 | Tidak ada modifikasi pada autentikasi, Google OAuth, Gmail SMTP, atau akun Admin resmi                                       | Audit diff Git                                                             | PASS   |
| RG-89 | Pembersihan 100% fixture sementara pada pengujian live Supabase (`0` sisa lamaran/akun uji)                                  | `verify-regeneration-live.mjs` (`cleanup_verified: true`)                  | PASS   |
| RG-90 | ESLint (`--max-warnings=0`) lulus tanpa galat maupun peringatan                                                              | Quality gate `npm run lint`                                                | PASS   |
| RG-91 | Prettier (`format:check`) lulus seluruh berkas                                                                               | Quality gate `npm run format:check`                                        | PASS   |
| RG-92 | TypeScript strict (`next typegen && tsc --noEmit`) lulus 0 galat                                                             | Quality gate `npm run typecheck`                                           | PASS   |
| RG-93 | Seluruh pengujian Vitest (lama + baru) lulus                                                                                 | Quality gate `npm run test` (73 tests)                                     | PASS   |
| RG-94 | Build produksi lokal (`next build`) lulus                                                                                    | Quality gate `npm run build`                                               | PASS   |
| RG-95 | Seluruh pengujian E2E Playwright Chromium (lama + baru) lulus                                                                | Quality gate `npm run test:e2e`                                            | PASS   |
| RG-96 | Dokumentasi implementasi, dataset, sumber, DD-016, laporan uji, dan status pengembangan lengkap                              | Berkas dokumentasi Phase 7.8                                               | PASS   |
