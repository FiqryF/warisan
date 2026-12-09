# Verifikasi autentikasi Phase 7.3

Pengujian 9 Desember 2026 memakai Node.js 24.17.0, Next.js 16.5.1, Supabase SSR 0.12.7, Supabase JS 2.120.0, CLI 3.5.0, Chromium, serta PostgreSQL 17.12 pada Supabase Cloud Development `dodcgsuvunvkeihxmtmi`.

## Hasil menurut lingkungan

| Pemeriksaan                                                           | Hasil                                                                                                                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalasi reproduktif `npm ci`                                        | Lulus pada direktori sementara dengan manifest dan lockfile repo.                                                                                                               |
| `npm run check`                                                       | Lint, format, typecheck, 25 tes Vitest, build produksi Turbopack, dan 7 tes Chromium.                                                                                           |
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

Administrator resmi `warisanusantaralch@gmail.com` juga masuk melalui `/masuk` setelah promosi dan diarahkan ke `/admin`. Pemilik mengonfirmasi informasi identitas dan status, serta akses ulang yang ditolak setelah logout. Login setelah promosi tercatat dan pemeriksaan akhir menemukan nol sesi Admin tersisa. Permintaan tamu ke `/admin` mendapat HTTP 307 ke `/masuk`.

## Kriteria penerimaan

| ID    | Status | Bukti                                                                                                                                           |
| ----- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | PASS   | AGENTS.md, README, PRD, SDD, BMC, DBML, dan dokumentasi Phase 7.2 ditinjau.                                                                     |
| AC-02 | PASS   | Migrasi lama utuh; katalog dan SQL regresi lulus.                                                                                               |
| AC-03 | PASS   | Referensi proyek development dipatok dan diverifikasi.                                                                                          |
| AC-04 | PASS   | 34 tabel, 51 relasi internal, 66 kebijakan RLS, dan 12 bucket.                                                                                  |
| AC-05 | PASS   | Pendaftaran publik membuat identitas, profil User aktif, dan dua persetujuan. Pemilik menerima email, mengonfirmasi akun, dan masuk ke /profil. |
| AC-06 | PASS   | Vitest dan E2E menolak input/payload tidak sah.                                                                                                 |
| AC-07 | PASS   | Tes batas 5 dan 6 karakter serta batas byte lulus. Minimum hosted 6 sesuai DD-007 terverifikasi.                                                |
| AC-08 | PASS   | Vitest menolak konfirmasi yang berbeda.                                                                                                         |
| AC-09 | PASS   | Payload role ditolak; profil sintetis tetap User dan pengubahan metadata tidak memberi hak Admin.                                               |
| AC-10 | PASS   | Auth hosted otomatis membuat profil User fixture.                                                                                               |
| AC-11 | PASS   | Dua jenis persetujuan versi development-v1 diperiksa di database live.                                                                          |
| AC-12 | PASS   | Akun tanpa konfirmasi mendapat 401.                                                                                                             |
| AC-13 | PASS   | Callback konfirmasi hosted berhasil melalui tautan nyata yang diterima pemilik.                                                                 |
| AC-14 | PASS   | Tautan salah, kedaluwarsa, dan terpakai ditolak.                                                                                                |
| AC-15 | PASS   | Ketiga peran memakai formulir masuk yang sama.                                                                                                  |
| AC-16 | PASS   | Chromium User → /profil.                                                                                                                        |
| AC-17 | PASS   | Chromium Partner terverifikasi → /mitra.                                                                                                        |
| AC-18 | PASS   | Admin sintetis dan Administrator resmi diarahkan ke /admin. Login akun resmi setelah promosi tercatat di Auth.                                  |
| AC-19 | PASS   | Kata sandi salah mendapat 401; pesan generik.                                                                                                   |
| AC-20 | PASS   | Ketiga akun sintetis dan Admin resmi berhasil logout. Akses Admin setelah logout kembali meminta login dan nol sesi Admin resmi tersisa.        |
| AC-21 | PASS   | Pemilik meminta pemulihan dari /lupa-password dan menerima email dari Supabase. Respons generik juga diuji dengan provider tiruan.              |
| AC-22 | PASS   | Tautan pemulihan dari email membawa pemilik ke /reset-password. Uji callback hosted memverifikasi sesi terisolasi.                              |
| AC-23 | PASS   | Pemilik mengonfirmasi kata sandi lama ditolak, kata sandi baru berhasil login, dan aplikasi membuka /profil.                                    |
| AC-24 | PASS   | Reset tanpa konteks, serta tautan salah, kedaluwarsa, dan terpakai ditolak.                                                                     |
| AC-25 | PASS   | Cookie sesi HttpOnly/SameSite dan reload halaman diuji.                                                                                         |
| AC-26 | PASS   | Refresh live setelah expiry metadata disimulasikan menghasilkan cookie baru.                                                                    |
| AC-27 | PASS   | Server memverifikasi identitas Supabase; tamu tidak memperoleh profil.                                                                          |
| AC-28 | PASS   | Role database menentukan tujuan; role metadata yang diedit tidak membuka akses.                                                                 |
| AC-29 | PASS   | Suspended dan deactivated ditolak; perubahan status saat login aktif langsung berlaku.                                                          |
| AC-30 | PASS   | Ketiga rute terlindungi mengalihkan tamu ke /masuk.                                                                                             |
| AC-31 | PASS   | User ditolak dari /mitra.                                                                                                                       |
| AC-32 | PASS   | User ditolak dari /admin.                                                                                                                       |
| AC-33 | PASS   | Partner ditolak dari /admin.                                                                                                                    |
| AC-34 | PASS   | Partner tanpa verifikasi ditolak.                                                                                                               |
| AC-35 | PASS   | Halaman User menampilkan identitas dan peran fixture.                                                                                           |
| AC-36 | PASS   | Halaman Partner menampilkan peran fixture terverifikasi.                                                                                        |
| AC-37 | PASS   | Pemilik memverifikasi nama Administrator WARISAN, email resmi, role admin, dan status active di halaman terlindungi.                            |
| AC-38 | PASS   | PATCH profil boleh mengubah bio sendiri dan menolak role.                                                                                       |
| AC-39 | PASS   | Lima operasi Auth dan dua operasi profil tersedia.                                                                                              |
| AC-40 | PASS   | Swagger Parser memvalidasi tujuh operasi OpenAPI 3.1.                                                                                           |
| AC-41 | PASS   | Callback menolak tujuan eksternal; daftar tujuan login tetap.                                                                                   |
| AC-42 | PASS   | Origin asing dan tanpa origin ditolak; reset memerlukan konteks pemulihan.                                                                      |
| AC-43 | PASS   | Lima login salah memperoleh 401, percobaan keenam 429 dan Retry-After 60 detik.                                                                 |
| AC-44 | PASS   | Respons login dan pemulihan generik; pembeda akun diketahui/tidak diuji pada batas provider.                                                    |
| AC-45 | PASS   | Import server-only dan hasil pindai bundle browser tanpa kredensial server terkonfigurasi.                                                      |
| AC-46 | PASS   | Chromium menguji 320, 390, 768, 1440 px, label, fokus keyboard, overflow, dan error runtime.                                                    |
| AC-47 | PASS   | Regresi SQL, uji protokol, RLS lintas User/Partner, dan uji keamanan lulus.                                                                     |
| AC-48 | PASS   | Akun sintetis serta profil, sesi, consent, dan mitra tersisa 0 berdasarkan identifier run.                                                      |
| AC-49 | PASS   | Prosedur yang disetujui dipakai untuk undangan nyata, konfirmasi inbox, kata sandi privat, dan promosi terpisah dengan audit.                   |
| AC-50 | PASS   | Instalasi bersih dan quality gate lokal lulus.                                                                                                  |
| AC-51 | PASS   | Arsitektur, matriks, provider, provisioning, pengujian, dan OpenAPI didokumentasikan.                                                           |
| AC-52 | PASS   | Perubahan hosted dan fixture pada Phase 7.3 dibatasi oleh persetujuan pemilik. Undangan dan promosi resmi memiliki persetujuan terpisah.        |
| AC-53 | PASS   | Branch main; tanpa staging, commit, push, branch baru, atau deploy.                                                                             |

## Kesiapan operasional

### Pemeriksaan akun Gmail pengirim baru

Pada 9 Desember 2026, Dashboard menunjukkan `warisanusantaralch@gmail.com` sebagai alamat pengirim dan username SMTP, `smtp.gmail.com:465`, serta nama pengirim `WARISAN`. Tiga templat bahasa Indonesia dan callback localhost masih tersedia. Pemilik mencoba pendaftaran melalui `/daftar` dan menerima pesan “Layanan autentikasi sementara tidak tersedia”. Log Auth pada 11.19 WIB mencatat HTTP 500 dengan kode SMTP 535. Tidak ditemukan identitas akun uji publik atau administrator resmi setelah percobaan. Pengiriman dan provisioning tidak diulang dengan kredensial yang ditolak.

Quality gate lokal diulang dan lulus (24 Vitest dan 7 Chromium), bersama validasi OpenAPI, verifikasi katalog serta dry-run migrasi, regresi SQL rollback, dan uji live dengan delapan akun sintetis yang seluruhnya dibersihkan. Pemindaian 12 aset JavaScript browser tidak menemukan nilai rahasia server yang dikonfigurasi.

### Riwayat pemeriksaan pengirim sebelumnya

Pemeriksaan finalisasi mengulang `npm run check` (24 Vitest dan 7 Chromium), regresi SQL rollback, validasi OpenAPI, dan pengujian live dengan delapan fixture sintetis. Semuanya lulus. Dashboard mengonfirmasi tiga templat tersimpan dan SMTP kustom aktif. Pemilik melaporkan error pada uji pendaftaran publik. Undangan resmi mendapat HTTP 500, dan setelah pemilik mengganti App Password secara privat, percobaan ulang juga mendapat HTTP 500. Log Auth menunjukkan penolakan autentikasi SMTP 535. Pemeriksaan baca-saja menemukan nol akun resmi dan nol akun uji publik setelah percobaan.

### Status terkini

Minimum kata sandi telah diselaraskan ke 6 karakter di aplikasi dan Supabase development sesuai [DD-007](DESIGN_DECISIONS.md#dd-007). Verifikasi hosted juga memastikan konfirmasi email aktif. Uji unit mencakup penolakan 5 karakter dan penerimaan 6 karakter untuk pendaftaran dan reset. Pada uji ulang pendaftaran, log Auth pukul 19.08 WIB menunjukkan HTTP 500 dengan kegagalan SMTP 535. Pemeriksaan database menemukan belum ada akun uji.

Uji SMTP langsung dengan App Password yang diperbarui berhasil mendapat kode `235` dari Gmail pada port 465. Setelah pemilik menyimpan App Password baru di Supabase, pendaftaran melalui aplikasi menghasilkan identitas dan profil User. Pemilik mengonfirmasi email masuk ke inbox, membuka tautan, dan berhasil login ke `/profil`. Pemeriksaan baca-saja mengonfirmasi satu identitas terverifikasi, satu login, satu profil User aktif, dan dua persetujuan.

Pada penutupan Phase 7.3, pemilik menerima email pemulihan nyata untuk akun User yang sama, membuka /reset-password melalui tautan, mengganti kata sandi secara privat, dan masuk ke /profil dengan kata sandi baru. Pemilik memverifikasi penolakan kata sandi lama dan tautan yang sudah digunakan. Uji live sintetis terpisah memverifikasi penolakan tautan kedaluwarsa. Regresi penutupan lulus untuk 25 tes Vitest, 7 tes Chromium, build produksi, validasi OpenAPI, SQL rollback, dan delapan fixture Auth yang dibersihkan.

| ID    | Status  | Bukti atau ketergantungan                                                                                                                 |
| ----- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| OP-01 | PASS    | Pemilik mengonfirmasi email verifikasi pendaftaran masuk ke inbox.                                                                        |
| OP-02 | PASS    | Email pemulihan masuk. Reset, login kata sandi baru, dan penolakan kata sandi serta tautan lama terverifikasi.                            |
| OP-03 | PASS    | Gmail menerima autentikasi dan email pendaftaran yang dikirim melalui Supabase sampai ke inbox.                                           |
| OP-04 | PASS    | Undangan nyata diterima. Profil terverifikasi dipromosikan dengan persetujuan, status aktif, dan audit atomik.                            |
| OP-05 | PASS    | Pemilik membuka email undangan nyata. Database mengonfirmasi waktu verifikasi email akun resmi.                                           |
| OP-06 | PASS    | Pemilik menetapkan kata sandi secara privat dan login baru menuju /admin setelah promosi tercatat di Auth.                                |
| OP-07 | NOT RUN | Pemilik menunda konfigurasi dan verifikasi CAPTCHA ke Phase 7.15 sebagai syarat rilis publik sesuai [DD-008](DESIGN_DECISIONS.md#dd-008). |

Skrip live menghapus delapan identitas sintetis berdasarkan ID dan email persis, bersama profil, sesi, persetujuan, dan catatan mitra terkait. Verifikasi menemukan nol baris fixture tersisa. Audit pembatasan berbasis HMAC dipertahankan sesuai persetujuan. Administrator resmi di luar cakupan pembersihan fixture. Rincian undangan, verifikasi, dan promosi ada pada [provisioning administrator](ADMIN_PROVISIONING.md).

**Quality gate Phase 7.3: PASS.** AC-01–AC-53 lulus. Pengiriman email konfirmasi, pemulihan, dan undangan Admin resmi serta login setelah promosi terverifikasi. OP-07 tetap NOT RUN sesuai penundaan yang disetujui untuk Phase 7.15 sebelum rilis publik. Phase 7.4 tetap NOT STARTED.
