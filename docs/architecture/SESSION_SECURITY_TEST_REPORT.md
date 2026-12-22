# Laporan implementasi WARISAN — Phase 7.14.1

## A. Ringkasan eksekutif

Akses privat berakhir setelah 120 menit idle. Migrasi Development diterapkan 22 Desember 2026 setelah persetujuan pemilik. Tidak ada deployment aplikasi.

## B. Audit autentikasi

Audit mencakup password, Google PKCE, OTP terisolasi, recovery, proxy, Server Actions, akun SSR, halaman privat, REST, akses istimewa, RLS, Storage dan webhook. Callback dan verifikasi email tetap terpisah dari sesi utama. Registrasi Google yang memerlukan persetujuan tetap diperiksa oleh server.

## C. Penyebab

Cookie persisten dan refresh dapat mempertahankan sesi Auth setelah browser ditutup. Guard lama memeriksa identitas dan status tanpa aktivitas terakhir.

## D. Kebijakan

DD-022 menetapkan peringatan 115 menit, akhir akses 120 menit dan login ulang untuk sesi lama. Tidak ada perubahan kebijakan password, OAuth maupun MFA.

## E. Arsitektur

[Diagram dan mekanisme sesi](SESSION_MANAGEMENT.md). PostgreSQL 17.12 memegang waktu tepercaya. Next.js 16.5.1 memakai @supabase/ssr 0.12.7 dan supabase-js 2.120.0.

## F. Server

Trigger INSERT pada auth.sessions memulai pengukuran. Sesi tidak dikenal tidak mendapat baris baru melalui RPC. Lock per sesi dan pemeriksaan ulang setelah lock melindungi pembaruan. Scope lokal dipakai untuk logout biasa dan penutupan sesi sementara reautentikasi.

## G. Aktivitas

Event tepercaya yang terlihat digabung dalam jendela 10 detik. Tulis database dibatasi satu kali per detik. Polling, refresh otomatis, prefetch, perubahan visibilitas dan animasi tidak mencatat aktivitas.

## H. Logout otomatis

Status kedaluwarsa memblokir akses meski tidak ada tab terbuka. Saat terdeteksi, aplikasi mencoba sign-out lokal, menghapus cookie terkait dan mengganti halaman. Gangguan jaringan memicu verifikasi ulang.

## I. Peringatan

Dialog native memakai hitung mundur dan dua tindakan eksplisit. Bukti Chromium ada di test-results/playwright pada direktori session-* untuk lebar 320, 390, 768, 1024 dan 1440 px.

## J. Tab dan perangkat

Storage event atau BroadcastChannel meminta pembacaan ulang. Penanda acak tidak membawa kredensial. Dua sesi live milik akun sama mempertahankan waktu terpisah.

## K. Database dan RLS

Dry-run hanya berisi 20261222010100_session_idle.sql. Uji rollback mengonfirmasi target 35 tabel public dan storage.objects. CLI menandai lingkungan unverified. Referensi proyek, histori dan inventaris cocok dengan target Development. Perintah penerapan memakai --yes setelah persetujuan eksplisit dan validasi ulang daftar migrasi. Ini menyimpang dari instruksi manual yang melarang flag tersebut. Tidak ada seed atau perubahan role. Pemeriksaan TLS dengan search_path pg_catalog,public memvalidasi 357 kolom dan 59 FK internal terhadap DBML.

## L. API

GET dan POST /api/v1/auth/session terdokumentasi di authentication.openapi.yaml. GET membaca sisa waktu. POST memeriksa Origin. Kontrak sesi mendokumentasikan 401, 403 dan 503.

## M. Berkas

- `README.md`
- `docs/DEVELOPMENT_STATUS.md`
- `docs/api/authentication.openapi.yaml`
- `docs/architecture/AUTHENTICATION_IMPLEMENTATION.md`
- `docs/architecture/AUTHENTICATION_TEST_REPORT.md`
- `docs/architecture/AUTHORIZATION_MATRIX.md`
- `docs/architecture/DATABASE_IMPLEMENTATION.md`
- `docs/architecture/DESIGN_DECISIONS.md`
- `docs/architecture/RLS_POLICY_MATRIX.md`
- `docs/architecture/SESSION_MANAGEMENT.md`
- `docs/architecture/SESSION_SECURITY_TEST_REPORT.md`
- `docs/architecture/database.dbml`
- `playwright.config.ts`
- `scripts/database.mjs`
- `scripts/validate-auth-openapi.mjs`
- `scripts/verify-portfolio-live.mjs`
- `scripts/verify-session-security-live.mjs`
- `scripts/verify-workshop-live.mjs`
- `src/app/(auth)/masuk/page.tsx`
- `src/app/api/v1/auth/session/route.ts`
- `src/app/layout.tsx`
- `src/features/admin-dashboard/server/guard.ts`
- `src/features/admin-dashboard/server/users-partners.ts`
- `src/features/auth/components/form.tsx`
- `src/features/auth/components/session-monitor.tsx`
- `src/features/auth/server/account.ts`
- `src/features/auth/server/api.ts`
- `src/features/auth/server/session.ts`
- `src/features/portfolio/server/catalogue.ts`
- `src/features/regeneration/server/catalogue.ts`
- `src/proxy.ts`
- `src/types/database.generated.ts`
- `supabase/migrations/20261222010100_session_idle.sql`
- `tests/e2e/auth-transport.mjs`
- `tests/e2e/regeneration.spec.ts`
- `tests/e2e/session.spec.ts`
- `tests/integration/auth/live-development.mjs`
- `tests/integration/session-postgres.sql`
- `tests/unit/session.test.ts`

## N. Unit

Vitest 4.1.12 menjalankan 163 tes dalam 25 berkas termasuk jam palsu untuk countdown.

## O. Integrasi

PostgreSQL lokal melalui PGlite menjalankan tests/integration/session-postgres.sql dengan SQL migrasi pada penanda MIGRATION. Pengujian mencakup sesi lama, izin tabel, isolasi, expiry, revoke dan cleanup. Gunakan database kosong terisolasi saja.

## P. E2E

Lima skenario sesi Chromium lulus. Pengujian meliputi pemeriksaan Axe pada dialog, navigasi kembali, login ulang, hitung mundur, dua tab, pemulihan cookie, Server Action tanpa JavaScript, manipulasi storage, touch dan keyboard. Pengujian perangkat dan jeda waktu memakai simulasi. Google diuji memakai transport sintetis, tanpa akun Google pemilik. Regresi penuh memakai dua worker agar pembelajaran dapat selesai tanpa mengubah batas waktu.

## Q. Supabase Development

node scripts/verify-session-security-live.mjs --approved-development-fixtures menguji dua sesi akun sintetis. Menit 30, 114, 115 dan 119 masih valid. Refresh tidak menambah sisa waktu. Menit 120, 121 dan 4320 menolak touch, profil, konteks akun dan download staging. Refresh bersamaan tidak mengaktifkan kembali akses. Refresh lama setelah sign-out lokal ditolak dan sesi kedua tetap aktif.

## R. Keamanan dan regresi

`npm run auth:test:live -- --approved-temporary-development-fixtures` lulus. Login tiga peran, pembatasan lintas peran, perubahan status akun, email, pemulihan, logout serta rate limit terverifikasi. Tautan Auth dibuat di Development tanpa pengiriman email. Tes terdahulu memakai menu tertutup dan label role lama. Tes sekarang memeriksa judul dasbor, membuka menu dan memastikan HTTP 204. Guard membedakan akun ditangguhkan (403) dari sesi kedaluwarsa (401). Tinjauan pola kredensial pada perubahan tidak menemukan kecocokan.

## S. Acceptance criteria

| ID    | Kriteria                                                           | Status | Bukti dan batas uji                                                                       |
| ----- | ------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------- |
| AC-01 | Login User email/password berhasil.                                | PASS   | Auth Development dan Chromium                                                             |
| AC-02 | Login User Google OAuth berhasil.                                  | PASS   | OAuth sintetis Chromium                                                                   |
| AC-03 | Login Partner berhasil.                                            | PASS   | Dasbor Mitra Chromium                                                                     |
| AC-04 | Login Admin password berhasil.                                     | PASS   | Dasbor Admin Chromium                                                                     |
| AC-05 | Seluruh role memiliki idle timeout 120 menit.                      | PASS   | SQL tanpa cabang role dan batas live                                                      |
| AC-06 | Pengguna aktif selama lebih dari 2 jam tetap login.                | PASS   | Empat siklus aktivitas live dengan jeda simulasi total 378 menit                          |
| AC-07 | Idle 114 menit belum menampilkan peringatan.                       | PASS   | Jam Chromium dan PostgreSQL                                                               |
| AC-08 | Idle 115 menit menampilkan peringatan.                             | PASS   | Dialog dan PostgreSQL                                                                     |
| AC-09 | Countdown menampilkan waktu tersisa yang benar.                    | PASS   | Vitest jam palsu dan timer Chromium                                                       |
| AC-10 | Lanjutkan Sesi memperpanjang sesi yang masih valid.                | PASS   | Dialog dan RPC touch live                                                                 |
| AC-11 | Keluar Sekarang melakukan logout.                                  | PASS   | Dialog Chromium                                                                           |
| AC-12 | Idle 119 menit masih memiliki sesi valid.                          | PASS   | RPC menit 119                                                                             |
| AC-13 | Idle tepat 120 menit menyebabkan sesi kedaluwarsa.                 | PASS   | RPC menit 120                                                                             |
| AC-14 | Idle lebih dari 120 menit wajib login ulang.                       | PASS   | RPC menit 121 dan 4320                                                                    |
| AC-15 | Browser ditutup 30 menit tetap dapat melanjutkan sesi valid.       | PASS   | Sisa waktu menit 30 live dan pemulihan cookie                                             |
| AC-16 | Browser ditutup lebih dari 2 jam wajib login ulang.                | PASS   | Cookie dipulihkan dan RPC menit 121                                                       |
| AC-17 | Browser ditutup selama beberapa hari wajib login ulang.            | PASS   | RPC 4320 menit dan cookie kedaluwarsa                                                     |
| AC-18 | Refresh halaman tidak menghidupkan sesi kedaluwarsa.               | PASS   | Reload setelah redirect                                                                   |
| AC-19 | Automatic token refresh tidak memperpanjang idle timeout.          | PASS   | Refresh JWT live tanpa perubahan idle                                                     |
| AC-20 | Background polling tidak memperpanjang idle timeout.               | PASS   | GET tanpa touch dan pemeriksaan status berulang                                           |
| AC-21 | Tab pasif tidak dianggap sebagai aktivitas.                        | PASS   | Chromium pasif, hitungan POST nol                                                         |
| AC-22 | Navigasi pengguna yang sah memperbarui aktivitas.                  | PASS   | Handler pointer dan keyboard saat klik serta navigasi Chromium                            |
| AC-23 | Aktivitas keyboard dan touch terdeteksi.                           | PASS   | Keyboard dan emulasi touch Chromium                                                       |
| AC-24 | Logout tersinkronisasi antar-tab.                                  | PASS   | Dua tab Chromium                                                                          |
| AC-25 | Aktivitas tersinkronisasi antar-tab pada sesi yang sama.           | PASS   | Tab kedua memicu validasi ulang                                                           |
| AC-26 | Sesi perangkat berbeda tetap independen.                           | PASS   | Dua login live dengan session_id berbeda                                                  |
| AC-27 | Waktu perangkat tidak menentukan validitas sesi.                   | PASS   | Waktu PostgreSQL dan jam simulasi Chromium                                                |
| AC-28 | Manipulasi localStorage tidak mengubah validitas sesi.             | PASS   | Storage hanya memicu GET, tanpa timestamp                                                 |
| AC-29 | Protected API menolak sesi kedaluwarsa dengan HTTP 401.            | PASS   | GET profil dengan JWT sintetis kedaluwarsa                                                |
| AC-30 | Protected pages mengarahkan ke /masuk.                             | PASS   | Pemulihan cookie ke beranda                                                               |
| AC-31 | Server Actions menolak sesi kedaluwarsa.                           | PASS   | Form persetujuan Google dengan JavaScript dimatikan dan cookie kedaluwarsa ditolak        |
| AC-32 | Akses privat database tetap terlindungi oleh RLS.                  | PASS   | Profil live tidak terbaca setelah batas                                                   |
| AC-33 | Akses Storage privat tetap terlindungi.                            | PASS   | Download staging live ditolak. Batas URL unggah disetujui pemilik, lihat W.               |
| AC-34 | Sesi revoked tidak dapat diaktifkan kembali.                       | PASS   | Logout RPC lalu touch ditolak                                                             |
| AC-35 | Refresh bersamaan dengan expiry tidak menghidupkan sesi.           | PASS   | Refresh dan touch bersamaan setelah batas                                                 |
| AC-36 | Browser back tidak menampilkan kembali data privat setelah logout. | PASS   | Navigasi kembali Chromium                                                                 |
| AC-37 | Sleep dan resume perangkat memicu validasi ulang yang benar.       | PASS   | Simulasi jam maju, reconnect, fokus, dan validasi ulang Chromium. Sleep fisik belum diuji |
| AC-38 | Tidak ada kebocoran token atau secret.                             | PASS   | Tinjauan diff, sinyal tanpa token dan cookie HttpOnly                                     |
| AC-39 | Password recovery tetap berfungsi.                                 | PASS   | Auth Development, recovery tanpa SMTP                                                     |
| AC-40 | Email verification tetap berfungsi.                                | PASS   | Auth Development, link konfirmasi                                                         |
| AC-41 | Google OAuth callback tetap berfungsi.                             | PASS   | PKCE dan callback sintetis                                                                |
| AC-42 | Perutean role tetap berfungsi.                                     | PASS   | Rute dan penolakan peran Chromium                                                         |
| AC-43 | Reautentikasi tindakan sensitif Admin tetap berfungsi.             | PASS   | Skema dan integrasi Admin                                                                 |
| AC-44 | Webhook Midtrans tidak terganggu.                                  | PASS   | Regresi workshop dan Midtrans                                                             |
| AC-45 | Pengguna publik tetap dapat mengakses halaman publik.              | PASS   | Landing dan katalog publik                                                                |
| AC-46 | Tidak ada perubahan data bisnis akibat session timeout.            | PASS   | Migrasi dan cleanup hanya menyentuh metadata sesi                                         |
| AC-47 | Warning dialog responsif pada desktop dan mobile.                  | PASS   | Lima viewport Chromium                                                                    |
| AC-48 | Warning dialog memenuhi persyaratan aksesibilitas.                 | PASS   | Dialog native dan Axe                                                                     |
| AC-49 | Sesi existing sebelum implementasi ditangani dengan aman.          | PASS   | PostgreSQL tanpa backfill                                                                 |
| AC-50 | Seluruh regression test existing tetap lulus.                      | PASS   | npm run check, 163 Vitest dan 60 Playwright                                               |

## T. Baseline

| Metrik                 | Sebelum | Sesudah |
| ---------------------- | ------: | ------: |
| Tabel public           |      37 |      37 |
| Tabel aktivitas privat |       0 |       1 |
| FK internal public     |      59 |      59 |
| RLS public             |      69 |     104 |
| RLS Storage            |       8 |       9 |
| Bucket                 |      12 |      12 |
| Migrasi                |      14 |      15 |
| Operasi OpenAPI        |     113 |     115 |
| Vitest                 |     162 |     163 |
| Playwright             |      55 |      60 |

## U. Pembersihan

Setiap percobaan Auth memverifikasi pembersihan delapan akun sementara berdasarkan ID dan email. Uji sesi tersendiri memeriksa nol akun, profil, sesi dan objek tersisa berdasarkan ID dan jalur. Catatan keamanan pseudonim dipertahankan.

## V. Dokumentasi

README, status pengembangan, DD-022, DBML, matriks otorisasi, RLS, implementasi database dan autentikasi, kontrat OpenAPI dan laporan ini.

## W. Kendala

CLI db:inspect, db:verify dan db:types tidak mendapat access token akun. Inspeksi dan verifikasi memakai PostgreSQL TLS dengan sertifikat terverifikasi. Tipe RPC ditambahkan manual berdasarkan katalog action text default check dan hasil jsonb. Tidak ada regenerasi otomatis. Node lokal 26.14.0 dan npm 11.21.3 menghasilkan peringatan engine karena proyek meminta Node 24.17.x kompatibel. npm ci berhasil setelah folder biner SWC terkunci dipindahkan ke TEMP. PGlite juga dipasang di TEMP, tanpa perubahan package-lock.

URL bertanda tangan yang telah terbit tidak dapat ditarik kembali oleh guard. Batas waktu baca aplikasi dikurangi sesuai idle. Pemilik menyetujui mempertahankan unggah langsung. SDK createSignedUploadUrl mengizinkan penggunaan URL untuk jalur objek yang ditentukan hingga dua jam setelah penerbitan, termasuk setelah logout atau batas idle. AC-33 mencakup akses JWT/RLS. Pengujian tidak mengklaim pencabutan URL bertanda tangan saat logout. Sinyal interaksi tidak dapat membuktikan kehadiran manusia. Aktivitas yang tertunda dapat hilang saat tab ditutup.

## X. Git

main, perubahan lokal tanpa staging, commit, push atau deployment. CI remote tidak dijalankan.

## Y. Quality gate

`npm ci`, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build`, `npm run auth:openapi` dan `git diff --check` lulus. Pemanggilan eksplisit npx playwright test --reporter=list menghasilkan 59 lulus dan satu kegagalan selector. Setelah selector diperbaiki tanpa menghapus tes, npm run check lulus penuh termasuk 60 dari 60 tes Playwright Chromium (2,2 menit) dan ESLint tanpa peringatan.

## Z. Kesiapan

Phase 7.14.1 COMPLETED — PASS untuk cakupan Development yang disetujui. Seluruh 50 AC memiliki bukti sesuai batas simulasi dan pengecualian unggah langsung. Phase 7.15 siap ditinjau. Phase 7.15 dan 7.16 belum dimulai.
