# Verifikasi autentikasi Phase 7.3

Pengujian 9 Desember 2026 memakai Node.js 24.17.0, Next.js 16.5.1, Supabase SSR 0.12.7, Supabase JS 2.120.0, CLI 3.5.0, Chromium, serta PostgreSQL 17.12 pada Supabase Cloud Development `dodcgsuvunvkeihxmtmi`.

## Hasil menurut lingkungan

| Pemeriksaan                                                           | Hasil                                                                                                                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalasi reproduktif `npm ci`                                        | Lulus pada direktori sementara dengan manifest dan lockfile repo.                                                                                                               |
| `npm run check`                                                       | Lint, format, typecheck, 24 tes Vitest, build produksi Turbopack, dan 7 tes Chromium.                                                                                           |
| `npm run auth:openapi`                                                | Lulus validasi OpenAPI 3.1 dengan 7 operasi.                                                                                                                                    |
| `npm run db:verify` dan `npm run db:dry-run`                          | 34 tabel, 51 relasi internal, 66 kebijakan RLS, 12 bucket, tidak ada migrasi tersisa.                                                                                           |
| `npm run db:test -- --approved-rollback-tests`                        | Regresi SQL authorization dan integrity lulus dan di-rollback.                                                                                                                  |
| `npm run auth:test:live -- --approved-temporary-development-fixtures` | Identitas, sesi, tiga tujuan login, akses lintas akun/mitra, consent, validasi callback, pemulihan, logout, rate limiting, dan cleanup diuji dengan proyek Supabase sebenarnya. |
| Secret isolation                                                      | Pindai aset JS browser dengan nilai rahasia aktual tanpa mencetak nilainya. `.env.local` diabaikan Git.                                                                         |

Vitest memakai provider tiruan untuk memeriksa inisiasi pendaftaran, duplikasi akun, respons pemulihan generik, dan penolakan sebelum upstream ketika batas tercapai. Pengujian live menghasilkan token konfirmasi dan pemulihan menggunakan Admin API dengan alamat sintetis dan tanpa pengiriman email. Playwright menguji callback dan penggunaan token yang sebenarnya melalui aplikasi. Referensi pengiriman dan pengaturan hosted tersedia pada [konfigurasi penyedia](AUTH_PROVIDER_CONFIGURATION.md).

## Tujuan login live

| Peran                 | Login    | Tujuan yang diamati | Otorisasi                                                                                      |
| --------------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| User                  | HTTP 200 | `/profil`           | Profil sendiri dapat diakses; akses langsung ke /mitra dan /admin dialihkan ke /akses-ditolak. |
| Partner terverifikasi | HTTP 200 | `/mitra`            | Ruang mitra dapat diakses; akses /admin dan update lintas Partner ditolak.                     |
| Admin sintetis        | HTTP 200 | `/admin`            | Ruang admin dapat diakses, termasuk pemeriksaan identitas dan logout.                          |

## Kriteria penerimaan

| ID    | Status  | Bukti                                                                                                                                                                           |
| ----- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | PASS    | AGENTS.md, README, PRD, SDD, BMC, DBML, dan dokumentasi Phase 7.2 ditinjau.                                                                                                     |
| AC-02 | PASS    | Migrasi lama utuh; katalog dan SQL regresi lulus.                                                                                                                               |
| AC-03 | PASS    | Referensi proyek development dipatok dan diverifikasi.                                                                                                                          |
| AC-04 | PASS    | 34 tabel, 51 relasi internal, 66 kebijakan RLS, dan 12 bucket.                                                                                                                  |
| AC-05 | BLOCKED | Inisiasi diuji dengan provider tiruan dan token diuji live. Templat hosted tersimpan, tetapi pendaftaran dari formulir hingga inbox menunggu SMTP yang berhasil mengirim email. |
| AC-06 | PASS    | Vitest dan E2E menolak input/payload tidak sah.                                                                                                                                 |
| AC-07 | PASS    | Tes panjang karakter dan byte lulus; minimum provider 12 terverifikasi.                                                                                                         |
| AC-08 | PASS    | Vitest menolak konfirmasi yang berbeda.                                                                                                                                         |
| AC-09 | PASS    | Payload role ditolak; profil sintetis tetap User dan pengubahan metadata tidak memberi hak Admin.                                                                               |
| AC-10 | PASS    | Auth hosted otomatis membuat profil User fixture.                                                                                                                               |
| AC-11 | PASS    | Dua jenis persetujuan versi development-v1 diperiksa di database live.                                                                                                          |
| AC-12 | PASS    | Akun tanpa konfirmasi mendapat 401.                                                                                                                                             |
| AC-13 | PASS    | Callback berhasil memverifikasi tautan konfirmasi hosted.                                                                                                                       |
| AC-14 | PASS    | Tautan salah, kedaluwarsa, dan terpakai ditolak.                                                                                                                                |
| AC-15 | PASS    | Ketiga peran memakai formulir masuk yang sama.                                                                                                                                  |
| AC-16 | PASS    | Chromium User → /profil.                                                                                                                                                        |
| AC-17 | PASS    | Chromium Partner terverifikasi → /mitra.                                                                                                                                        |
| AC-18 | PASS    | Chromium Admin sintetis → /admin.                                                                                                                                               |
| AC-19 | PASS    | Kata sandi salah mendapat 401; pesan generik.                                                                                                                                   |
| AC-20 | PASS    | Logout nyata ketiga peran, lalu rute terlindungi kembali meminta login.                                                                                                         |
| AC-21 | PASS    | Kontrak forgot password dan respons generik diuji terhadap provider tiruan; SMTP dicatat pada OP-02.                                                                            |
| AC-22 | PASS    | Callback recovery hosted membentuk konteks terisolasi.                                                                                                                          |
| AC-23 | PASS    | Kata sandi lama ditolak dan kata sandi baru dapat dipakai.                                                                                                                      |
| AC-24 | PASS    | Reset tanpa konteks, serta tautan salah, kedaluwarsa, dan terpakai ditolak.                                                                                                     |
| AC-25 | PASS    | Cookie sesi HttpOnly/SameSite dan reload halaman diuji.                                                                                                                         |
| AC-26 | PASS    | Refresh live setelah expiry metadata disimulasikan menghasilkan cookie baru.                                                                                                    |
| AC-27 | PASS    | Server memverifikasi identitas Supabase; tamu tidak memperoleh profil.                                                                                                          |
| AC-28 | PASS    | Role database menentukan tujuan; role metadata yang diedit tidak membuka akses.                                                                                                 |
| AC-29 | PASS    | Suspended dan deactivated ditolak; perubahan status saat login aktif langsung berlaku.                                                                                          |
| AC-30 | PASS    | Ketiga rute terlindungi mengalihkan tamu ke /masuk.                                                                                                                             |
| AC-31 | PASS    | User ditolak dari /mitra.                                                                                                                                                       |
| AC-32 | PASS    | User ditolak dari /admin.                                                                                                                                                       |
| AC-33 | PASS    | Partner ditolak dari /admin.                                                                                                                                                    |
| AC-34 | PASS    | Partner tanpa verifikasi ditolak.                                                                                                                                               |
| AC-35 | PASS    | Halaman User menampilkan identitas dan peran fixture.                                                                                                                           |
| AC-36 | PASS    | Halaman Partner menampilkan peran fixture terverifikasi.                                                                                                                        |
| AC-37 | PASS    | Halaman Admin menampilkan peran fixture.                                                                                                                                        |
| AC-38 | PASS    | PATCH profil boleh mengubah bio sendiri dan menolak role.                                                                                                                       |
| AC-39 | PASS    | Lima operasi Auth dan dua operasi profil tersedia.                                                                                                                              |
| AC-40 | PASS    | Swagger Parser memvalidasi tujuh operasi OpenAPI 3.1.                                                                                                                           |
| AC-41 | PASS    | Callback menolak tujuan eksternal; daftar tujuan login tetap.                                                                                                                   |
| AC-42 | PASS    | Origin asing dan tanpa origin ditolak; reset memerlukan konteks pemulihan.                                                                                                      |
| AC-43 | PASS    | Lima login salah memperoleh 401, percobaan keenam 429 dan Retry-After 60 detik.                                                                                                 |
| AC-44 | PASS    | Respons login dan pemulihan generik; pembeda akun diketahui/tidak diuji pada batas provider.                                                                                    |
| AC-45 | PASS    | Import server-only dan hasil pindai bundle browser tanpa kredensial server terkonfigurasi.                                                                                      |
| AC-46 | PASS    | Chromium menguji 320, 390, 768, 1440 px, label, fokus keyboard, overflow, dan error runtime.                                                                                    |
| AC-47 | PASS    | Regresi SQL, uji protokol, RLS lintas User/Partner, dan uji keamanan lulus.                                                                                                     |
| AC-48 | PASS    | Akun sintetis serta profil, sesi, consent, dan mitra tersisa 0 berdasarkan identifier run.                                                                                      |
| AC-49 | PASS    | Prosedur akun resmi didokumentasikan, termasuk kontrol inbox dan promosi terpisah.                                                                                              |
| AC-50 | PASS    | Instalasi bersih dan quality gate lokal lulus.                                                                                                                                  |
| AC-51 | PASS    | Arsitektur, matriks, provider, provisioning, pengujian, dan OpenAPI didokumentasikan.                                                                                           |
| AC-52 | PASS    | Dua migrasi, dua perubahan Auth dan fixture menggunakan persetujuan khusus.                                                                                                     |
| AC-53 | PASS    | Branch main; tanpa staging, commit, push, branch baru, atau deploy.                                                                                                             |

## Kesiapan operasional

Pemeriksaan finalisasi mengulang `npm run check` (24 Vitest dan 7 Chromium), regresi SQL rollback, validasi OpenAPI, dan pengujian live dengan delapan fixture sintetis. Semuanya lulus. Dashboard mengonfirmasi tiga templat tersimpan dan SMTP kustom aktif. Pemilik melaporkan error pada uji pendaftaran publik. Undangan resmi mendapat HTTP 500, dan setelah pemilik mengganti App Password secara privat, percobaan ulang juga mendapat HTTP 500. Log Auth menunjukkan penolakan autentikasi SMTP 535. Pemeriksaan baca-saja menemukan nol akun resmi dan nol akun uji publik setelah percobaan.

| ID    | Status  | Bukti atau ketergantungan                                                          |
| ----- | ------- | ---------------------------------------------------------------------------------- |
| OP-01 | BLOCKED | Pengujian email konfirmasi publik menunggu SMTP yang berfungsi.                    |
| OP-02 | BLOCKED | Pengujian email pemulihan menunggu SMTP yang berfungsi.                            |
| OP-03 | BLOCKED | SMTP kustom aktif, tetapi Google menolak autentikasi pada pengiriman undangan.     |
| OP-04 | BLOCKED | Pemilik menyetujui undangan. Pengiriman mendapat HTTP 500 dan akun belum tercipta. |
| OP-05 | NOT RUN | Belum ada identitas resmi yang dapat diverifikasi melalui inbox.                   |
| OP-06 | NOT RUN | Pemilik belum menyiapkan kata sandi atau memverifikasi login Admin resmi.          |
| OP-07 | NOT RUN | Kebutuhan CAPTCHA publik belum diputuskan dan widget belum ditambahkan.            |

Skrip live menghapus delapan identitas sintetis berdasarkan ID dan email persis, bersama profil, sesi, persetujuan, dan catatan mitra terkait. Verifikasi menemukan nol baris fixture tersisa. Audit pembatasan berbasis HMAC dipertahankan sesuai persetujuan. Akun Admin resmi belum dibuat; prosedurnya ada pada [provisioning administrator](ADMIN_PROVISIONING.md).

**Quality gate Phase 7.3: BLOCKED.** Aplikasi, perutean peran, protokol email menggunakan token live, dan pemeriksaan lokal terverifikasi. AC-05 masih memerlukan verifikasi pendaftaran publik dari formulir hingga inbox. Phase 7.4 tetap NOT STARTED.
