# Status pengembangan WARISAN

| Subfase | Lingkup                                | Status      |
| ------- | -------------------------------------- | ----------- |
| 7.1     | Project Initialization                 | COMPLETED   |
| 7.2     | Database & Infrastructure              | COMPLETED   |
| 7.3     | Authentication & Authorization         | COMPLETED   |
| 7.3.11  | Google OAuth Integration               | COMPLETED   |
| 7.4     | Frontend Foundation                    | COMPLETED   |
| 7.5     | Landing Page & User Homepage           | COMPLETED   |
| 7.6     | Cultural Exploration & GIS             | COMPLETED   |
| 7.7     | Cultural Learning                      | COMPLETED   |
| 7.8     | Cultural Regeneration                  | COMPLETED   |
| 7.9     | Tourism & Workshop                     | COMPLETED   |
| 7.10    | Skill Portfolio                        | COMPLETED   |
| 7.11    | Cultural AI Assistant                  | NOT STARTED |
| 7.12    | Supporting Features                    | NOT STARTED |
| 7.13    | Partner Dashboard                      | NOT STARTED |
| 7.14    | Admin Dashboard                        | NOT STARTED |
| 7.15    | UI/UX Refinement & Visual Finalization | NOT STARTED |
| 7.16    | System Integration & Finalization      | NOT STARTED |

Status yang digunakan ialah NOT STARTED, IN PROGRESS, COMPLETED, dan BLOCKED. Status COMPLETED diberikan setelah kriteria penerimaan dan quality gate fase lulus.

Mulai Phase 7.6, pemilik menyetujui pengembangan dengan prioritas fungsi, ketepatan data, keamanan, dan pengujian. Implementasi memakai sistem desain WARISAN serta tetap menyediakan keadaan memuat, kosong, gagal, dan berhasil. Sesuai revisi resmi roadmap [DD-019](architecture/DESIGN_DECISIONS.md#dd-019), penyempurnaan UI/UX & finalisasi visual dijadwalkan pada **Phase 7.15**, diikuti integrasi sistem akhir & finalisasi teknis pada **Phase 7.16**.

Phase 7.10 (**Cultural Skill Portfolio & Achievement System — Portofolio Keterampilan Budaya**) ditutup dengan quality gate development **COMPLETED — PASS** pada **16 Desember 2026 WIB**. Fitur memakai ulang tabel Group 01–06 (`profiles`, `portfolio_items`, `skills`, `skill_evaluations`, `skill_validations`, `program_applications`, `learning_progress`, `bookings`, `workshop_tickets`) dan bucket privat `portfolio-media` tanpa migrasi skema tambahan, tanpa perubahan RLS, dan tanpa perubahan kebijakan Storage. Implementasi memisahkan tegas 4 kategori portofolio (**Keterampilan Tervalidasi** mentor Program Regenerasi, **Karya Mandiri** CRUD dengan unggah media aman 10 MB + pelestarian bukti regenerasi, **Pencapaian Pembelajaran** memakai ulang DD-015 tanpa duplikasi XP, dan **Partisipasi Terverifikasi** hanya dari kehadiran check-in nyata Workshop tanpa data pembayaran/QR). Kontrak OpenAPI 3.1 bertambah 8 operasi pada `docs/api/portfolio.openapi.yaml` (total **53 operasi tervalidasi**). Kontrol privasi default `private` dengan publikasi opt-in `/portofolio/[userId]` (`force-dynamic`, `no-store`) dan pencabutan instan terverifikasi. Integrasi lintas fitur aktif pada `/profil/portofolio`, `/portofolio/[userId]`, `/beranda`, `/profil`, `/regenerasi/aplikasi/[applicationId]`, `/belajar-bahasa`, dan `/aktivitas`. Quality gate lokal dan live Supabase Cloud Development + Storage lulus penuh: Prettier, ESLint (`0` peringatan), TypeScript strict, **101/101** Vitest, `next build`, **51/51** Playwright Chromium (termasuk `portfolio.spec.ts` dengan Axe WCAG 2.2 AA `0` pelanggaran, responsif `320px`–`1440px`, dan bukti visual di `test-results/phase-7-10-portfolio/`), serta `scripts/verify-portfolio-live.mjs` (**PASS**, 100% pembersihan akun & berkas uji sementara). Phase 7.11 (**Cultural AI Assistant**) berstatus **READY** dan tetap **NOT STARTED**. [DD-018](architecture/DESIGN_DECISIONS.md#dd-018) · [Implementasi](architecture/SKILL_PORTFOLIO_IMPLEMENTATION.md) · [Laporan pengujian](architecture/SKILL_PORTFOLIO_TEST_REPORT.md) · [Strategi dataset](data/PORTFOLIO_PREVIEW_DATASET.md)

Phase 7.9 (**Tourism & Workshop — Katalog Workshop, Midtrans Snap Sandbox & E-Tiket QR**) ditutup dengan quality gate development **COMPLETED — PASS** pada **16 Desember 2026 WIB**. Migrasi minimal terotorisasi (`20261216020100_workshop_midtrans_ticketing.sql` dan hotfix kualifikasi kolom RPC `20261216020200_fix_midtrans_rpc_column_qualification.sql`) diterapkan di Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`: 37 tabel publik, 69 kebijakan RLS, 12 bucket Storage, 7 RPC `service_role`-only) serta 8 workshop demonstrasi (6 berbayar, 2 gratis) + 16 sesi (kapasitas 125/250) diterapkan idempoten (`24` baris; ulang `0` perubahan) dengan memakai ulang 8 Mitra demonstrasi Phase 7.8 dan 8 budaya terbit tanpa mengubah DD-014 (`Belum dinilai`). Kontrak OpenAPI 3.1 bertambah 12 operasi (`9` Workshop + `3` Payment → **45 operasi tervalidasi**). Verifikasi live hosted **Midtrans Snap Sandbox + Cloudflare Tunnel HTTPS Webhook** (`X-Override-Notification`, order `WARISAN-87ab68193ea2-9ff040b6`, Rp50.000 BCA VA Simulator) lulus penuh: 2 webhook nyata diterima dan diverifikasi SHA-512 (`MIDTRANS_SIGNATURE_SECRET_KEY`), rekonsiliasi Midtrans Status API (`settlement` / `f232e34d-7c53-420e-8dd1-911ea4a93aed`), konfirmasi `bookings`/`transactions`, penerbitan otomatis e-tiket QR tanpa PII (`WRS-VE49-7BRL`), pencegahan duplikasi webhook & tiket (`ticket_count = 1`), check-in atomik Mitra terverifikasi (`checked_in` → `already_used`), serta pembersihan 100% fixture sementara. Quality gate lokal dan live PostgreSQL 17.12 lulus penuh: Prettier, ESLint (`0` peringatan), TypeScript strict, **90/90** Vitest, `next build` (`50/50` rute), **50/50** Playwright Chromium (termasuk Axe WCAG 2.2 AA `0` pelanggaran, responsif `320px`–`1440px`, dan 14 tangkapan layar), serta `scripts/verify-workshop-live.mjs` (**PASS**). Phase 7.10 (**Skill Portfolio**) berstatus **READY** dan tetap **NOT STARTED**. [DD-017](architecture/DESIGN_DECISIONS.md#dd-017) · [Implementasi](architecture/TOURISM_WORKSHOP_IMPLEMENTATION.md) · [Integrasi Midtrans](architecture/MIDTRANS_PAYMENT_INTEGRATION.md) · [Laporan pengujian](architecture/TOURISM_WORKSHOP_TEST_REPORT.md) · [Dataset](data/WORKSHOP_PREVIEW_DATASET.md) · [Sumber](data/WORKSHOP_PREVIEW_SOURCES.md)

Phase 7.8 (**Cultural Regeneration — Program Regenerasi & Mentorship**) ditutup dengan quality gate development **PASS** pada **16 Desember 2026 WIB**. Fitur memakai ulang tabel Group 04–05 dan bucket privat `portfolio-media` tanpa migrasi skema tambahan dan tanpa perubahan RLS. Dataset pratinjau tervalidasi (8 program demonstrasi, 8 profil mentor demonstrasi terisolasi `@demo.warisan.invalid` sesuai persetujuan A1, 8 sesi jadwal terbuka, 56 milestone terstruktur, dan 8 keterampilan dasar terkait 8 budaya terbit termasuk adaptasi faktual Program 05 ke `wae-rebo` sesuai persetujuan A2) diterapkan secara idempoten (120 baris; ulang 0 baris) di Supabase Cloud Development. Seluruh alur pendaftaran, kapasitas atomik (`guard_application`), progresi milestone berurutan, unggah bukti privat ber-signed URL, tinjauan revisi/persetujuan mentor, evaluasi akhir (`guard_mentoring`), validasi keterampilan untuk kesiapan Phase 7.10, serta 14 operasi REST OpenAPI 3.1 (total 33 operasi tervalidasi) ditegakkan di server. Halaman `/regenerasi`, `/regenerasi/[slug]`, `/regenerasi/mentor/[id]`, `/regenerasi/aplikasi/[applicationId]`, panel tinjauan Mitra minimal `/mitra/regenerasi`, serta integrasi Arsip Budaya, Beranda, Aktivitas, dan Landing Page berjalan berbasis basis data tanpa mengubah status prioritas DD-014 (`Belum dinilai`). Verifikasi lulus meliputi Prettier, ESLint (0 peringatan), TypeScript strict, 73 tes Vitest, 49 tes Playwright Chromium (termasuk Axe WCAG 2.2 AA dan 19 tangkapan layar fungsional), uji SQL rollback, serta uji live PostgREST/RLS lintas pengguna/mitra dengan pembersihan 100% fixture sementara (`0` sisa). Phase 7.9 (**Tourism & Workshop**) berstatus **READY** dan tetap **NOT STARTED**. [DD-016](architecture/DESIGN_DECISIONS.md#dd-016) · [Implementasi](architecture/CULTURAL_REGENERATION_IMPLEMENTATION.md) · [Laporan pengujian](architecture/CULTURAL_REGENERATION_TEST_REPORT.md) · [Dataset](data/REGENERATION_PROGRAM_DATASET.md) · [Sumber](data/REGENERATION_PROGRAM_SOURCES.md)

Phase 7.7 (**Cultural Learning — Pembelajaran Bahasa Daerah**) ditutup dengan quality gate development **PASS** pada **16 Desember 2026 WIB**. Fitur memakai ulang lima tabel Group 03 tanpa migrasi skema tambahan dan menggunakan dataset terkurasi 4 bahasa daerah (Bahasa Sunda, Jawa, Minang, Bali: 12 unit, 36 pelajaran, 36 kuis, 198 kosakata, 180 soal lintas 5 tipe latihan) yang diterapkan secara idempoten (76 baris; ulang 0 baris) di Supabase Cloud Development. Seluruh penilaian jawaban, penguncian pelajaran, XP anti-duplikasi, streak WIB (`Asia/Jakarta`), dan 8 operasi REST OpenAPI 3.1 (total 19 operasi tervalidasi) ditegakkan di server. Beranda User dan pratinjau bahasa Landing Page kini bersumber dari database dengan mempertahankan baseline visual Phase 7.5. Verifikasi mencakup 55 tes Vitest, 48 tes Playwright Chromium (termasuk Axe WCAG 2.2 AA dan 14 tangkapan layar fungsional), uji SQL rollback, serta uji live PostgREST/RLS lintas pengguna dengan pembersihan fixture sintetis penuh (20 budaya dan 76 baris belajar tetap utuh). Phase 7.8 (**Cultural Regeneration**) berstatus **NOT STARTED**. [DD-015](architecture/DESIGN_DECISIONS.md#dd-015) · [Implementasi](architecture/CULTURAL_LEARNING_IMPLEMENTATION.md) · [Laporan pengujian](architecture/CULTURAL_LEARNING_TEST_REPORT.md) · [Dataset](data/LANGUAGE_LEARNING_DATASET.md) · [Sumber](data/LANGUAGE_LEARNING_SOURCES.md)

Phase 7.6 ditutup dengan quality gate **PASS** pada **16 Desember 2026 WIB**. Arsip Budaya, empat operasi REST, dan GIS memakai 20 budaya terbit di Supabase Development. Rubrik, ringkasan publik, dan migrasi yang disetujui pemilik lulus verifikasi. Fixture Development di-rollback dan seed budaya tetap tersedia dengan status **Belum dinilai**. Phase 7.7 **READY** dan tetap **NOT STARTED**. [DD-014](architecture/DESIGN_DECISIONS.md#dd-014) · [Laporan verifikasi](architecture/CULTURAL_ARCHIVE_TEST_REPORT.md) · [Manifest dataset](data/CULTURAL_DATASET.md)

Pemeliharaan Phase 7.6 menyederhanakan kode penilaian, peta, serta fixture Playwright. Kueri cakupan publik tetap dibagi per 80 ID dan kini menjalankan batch independen secara paralel. SonarQube for IDE dalam mode standalone mengecualikan berkas tipe Supabase hasil generator. Berkas tersebut tetap diperiksa oleh TypeScript.

Phase 7.2 selesai setelah tujuh migrasi diterapkan dengan persetujuan pada Supabase Cloud Development. Skema, tipe, RLS, Storage, dan concurrency diverifikasi, fixture pengujian dibersihkan, dan quality gate aplikasi lulus. Lihat [laporan pengujian database](architecture/DATABASE_TEST_REPORT.md).

Phase 7.3 mengimplementasikan sesi SSR, satu halaman login untuk ketiga peran, otorisasi server, konfirmasi dan pemulihan via Supabase, serta tujuh operasi Auth/profil. Regresi lokal dan live lulus. Akun Gmail pengirim baru dan tiga templat hosted telah diverifikasi. Penolakan SMTP 535 teratasi untuk pendaftaran setelah pemilik memperbarui App Password. Uji pemulihan dari inbox dan provisioning Administrator resmi telah lulus. Pemilik mengonfirmasi login ke /admin serta logout. Semua kriteria penerimaan development lulus. CAPTCHA berbasis risiko dijadwalkan pada Phase 7.15 sesuai DD-008 sebagai syarat sebelum rilis publik. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md).

Minimum kata sandi pendaftaran dan reset di aplikasi dan Supabase development telah diperbarui menjadi 6 karakter sesuai [DD-007](architecture/DESIGN_DECISIONS.md#dd-007). Tes lokal mencakup penolakan 5 karakter dan penerimaan 6 karakter. Uji langsung setelah pembaruan App Password mendapat SMTP `235` dari Gmail. Pemilik berhasil menerima email melalui Supabase, mengonfirmasi akun, dan masuk ke /profil. AC-05 lulus. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md).

Migrasi otorisasi Google OAuth Phase 7.3.11 diterapkan di Supabase development dengan persetujuan pemilik. Pemilik menguji pendaftaran dan login Google ulang, penautan ke akun lama, login kata sandi setelah penautan, dan logout. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md#phase-7311--google-oauth).

Phase 7.4 **COMPLETED** pada **10 Desember 2026 WIB** dengan quality gate development **PASS WITH NOTES**. Audit akhir memverifikasi sistem desain, Cultural Showcase, enam halaman autentikasi, dan dua halaman kebijakan pengembangan. Quality gate lokal mencakup 27 tes Vitest, 28 tes Playwright, dan tujuh operasi OpenAPI. Bukti visual tersedia untuk delapan halaman pada 390 dan 1440 px. Tinjauan visual final pemilik, INP, metrik produksi, uji manual pembaca layar, dan CI remote belum tercatat. [Pemetaan desain](design/AUTHENTICATION_UI.md) · [Laporan pengujian](architecture/FRONTEND_TEST_REPORT.md)

Revisi Phase 7.4 menyegarkan layout autentikasi dan memisahkan markup Cultural Showcase dari kontrol karusel untuk menjaga keluaran awal server dan browser tetap konsisten. [Antarmuka autentikasi](design/AUTHENTICATION_UI.md)

Penyesuaian visual lanjutan menempatkan formulir di kiri dan foto budaya bertepi lengkung di kanan pada desktop. Di mobile, foto tampil di atas formulir dalam satu panel. [Antarmuka autentikasi](design/AUTHENTICATION_UI.md)

Revisi layar penuh menjaga ukuran panel autentikasi antarhalaman di desktop, mengisolasi gulir formulir panjang, dan menambahkan transisi rute yang menghormati reduced motion.

Panel foto membulat tetap di kiri pada desktop. Formulir lebih rapat tanpa ikon dekoratif di atas judul. Animasi ringan berlaku pada isi formulir dan pergantian foto, dengan dukungan reduced motion.

Susunan Masuk dan Daftar mengikuti referensi formulir terbaru. Formulir memakai judul rata tengah dan menempatkan opsi Google di atas tombol utama dengan aksesibilitas label serta persetujuan tetap tersedia.

Panel foto desktop memiliki sisi kiri lurus dan input lebih lega. Halaman Masuk, Daftar, dan persetujuan Google menautkan Syarat & Ketentuan serta Kebijakan Privasi untuk lingkungan pengembangan WARISAN.

Pemeliharaan Phase 7.4 memperbaiki temuan analisis statis pada UI autentikasi, prototipe desain, dan skrip verifikasi. Konfigurasi editor mengenali direktif Tailwind CSS, dan skrip uji hosted tetap menjalankan skenario yang saling bergantung secara berurutan.

Baseline Phase 7.5 pada **11 Desember 2026 WIB** meraih quality gate development **PASS WITH NOTES**. Tujuan default User menjadi `/beranda` sesuai DD-011. Laporan baseline mencatat 29 tes Vitest, 39 tes Playwright, tujuh operasi OpenAPI, 90 kriteria penerimaan, dan delapan tangkapan layar. [Laporan baseline Phase 7.5](architecture/DISCOVERY_TEST_REPORT.md)

### Penutupan resmi Phase 7.5

| Atribut                  | Hasil                              |
| ------------------------ | ---------------------------------- |
| Phase                    | 7.5 — Landing Page & User Homepage |
| Status                   | COMPLETED                          |
| Development Quality Gate | PASS                               |
| Owner Visual Approval    | APPROVED                           |
| Tanggal selesai          | 15 Desember 2026 WIB               |
| Kesiapan Phase 7.6       | READY                              |
| Status Phase 7.6         | NOT STARTED                        |

Pemilik menyetujui landing, Beranda User, sidebar desktop, navigasi berbasis rute, tipografi, pratinjau peta budaya, dan navigasi bawah mobile. Pemeriksaan lokal mencatat 29 tes Vitest dan 42 tes Playwright Chromium lulus, termasuk sepuluh tujuan navigasi User dan regresi autentikasi serta otorisasi. Lint, format, TypeScript, build produksi, dan `git diff --check` lulus. Tangkapan landing sebelum dan sesudah revisi identik pada 390 dan 1440 px. Verifikasi lanjutan dijadwalkan sesuai fase terkait. [Pemetaan UI dan rute](design/DISCOVERY_UI.md) · [Laporan penutupan](architecture/DISCOVERY_TEST_REPORT.md#penutupan-resmi-phase-75)

Pemilik menyetujui Midtrans sebagai payment gateway transaksi workshop untuk Phase 7.9. Rancangan integrasi dan pengujiannya mengikuti perencanaan Phase 7.9. [DD-012](architecture/DESIGN_DECISIONS.md#dd-012)

### Riwayat penyempurnaan Phase 7.5

Koreksi visual awal Phase 7.5 mengikuti empat HTML Stitch. QA Chromium mencatat ukuran hero, navigasi dan tipografi utama yang sepadan, serta selisih pada foto dan bagian dinamis. [Pengukuran historis dan bukti perbandingan](design/DISCOVERY_VISUAL_CORRECTION.md)

Pemeliharaan Phase 7.5 memindahkan impor stylesheet Discovery bertingkat ke entri CSS global dengan urutan yang sama. Server Turbopack yang sebelumnya merespons HTTP 500 kembali melayani landing, Masuk dan Daftar. Akses tamu ke beranda kembali dialihkan ke Masuk.

Hero landing memiliki tinggi minimum 896 px di desktop dan 620 px di mobile. Teks dan tombol berada di atas gradasi menuju bagian tantangan budaya. Jarak dari tombol ke tepi bawah hero adalah 180 px di desktop dan 124 px di mobile.

Bagian tantangan budaya memakai judul beraksen hijau WARISAN dan foto dokumenter monokrom. Desktop menampilkan tiga topik berdampingan. Mobile memakai tiga pilihan topik dengan keterangan di atas foto dan satu uraian aktif.

Arsip Budaya di landing memakai peta Leaflet selebar halaman. Desktop membuka cakupan Nusantara dengan filter dan kartu lokasi di atas peta. Mobile menempatkan kontrol dan kartu secara vertikal serta memperbesar tampilan awal agar kedua penanda contoh bisa dipilih. Peta dasar GeoJSON tetap dapat digunakan ketika detail jalan belum dimuat.

Judul dan filter Arsip Budaya berada di atas bidang peta, dengan filter di sisi kanan pada desktop. Kartu lokasi berukuran ringkas di kanan bawah peta desktop dan memakai gradasi yang disesuaikan dengan foto tiap lokasi. Nama lokasi memakai Plus Jakarta Sans, dengan Inter untuk kategori, wilayah, dan uraian. Peta bisa ditarik dengan mouse, termasuk pada perangkat yang juga mendukung sentuhan. Mode geser dengan sentuhan tetap dapat diaktifkan melalui kontrol peta.

Destinasi pada kartu peta landing dipilih melalui penanda atau filter peta. Area deskripsi menyediakan ruang yang konsisten agar ukuran kartu setara saat destinasi berganti.

Peta landing menyediakan pencarian berdasarkan nama, wilayah, atau kategori. Ikon filter membuka pilihan kategori dan dapat digunakan bersama pencarian. Pada mobile, bagian peta memakai tinggi layar dengan kartu lokasi ringkas di atas peta.

Pemeliharaan frontend merapikan logika penanda Leaflet dan event keyboard, memakai landmark peta semantik, serta memperbaiki kontras label dan deklarasi CSS.

Perbaikan analisis statis menyelaraskan spasi JSX dan umpan balik kuis, memakai landmark semantik serta kontrol keyboard untuk karusel Workshop, dan menetapkan warna label destinasi peta dengan kontras yang konsisten.

Bagian Program Regenerasi di landing menampilkan pendekatan pendampingan dan dua kartu pratinjau program lokal secara langsung. Kelima kartu tahapan memakai latar hijau sage yang seragam, dengan judul dan deskripsi sejajar pada desktop.

Pada layar di bawah 768 px, Program Regenerasi memakai judul beraksen hijau miring, dua kartu program dengan posisi bertingkat, dan lima tombol tahap yang membuka satu uraian aktif.

Pratinjau Asisten Budaya AI pada landing dibuka dari tombol mengambang di kanan bawah sebagai panel ringkas. Panel menyisakan ruang di tepi layar dan dapat digulir jika kontennya panjang. Jawaban editorial tersedia melalui pilihan contoh. Integrasi model dan rujukan terkurasi mengikuti Phase 7.11.

Stylesheet Asisten Budaya dimuat langsung dari layout root agar Turbopack melacak berkasnya sebagai dependensi tersendiri saat server development berjalan.

Katalog Workshop pada landing memakai judul beraksen hijau miring, filter kategori bergaris bawah, dan karusel kartu dengan foto di sisi kiri pada desktop. Pada mobile, karusel menampilkan satu kartu utuh di tengah setiap kali berhenti. Biaya ditandai sebagai ilustrasi. Kontrol karusel di kiri sejajar dengan tombol Jelajahi Workshop di kanan.

Banner penutup dihapus dari landing. Kredit foto budaya tersedia di footer.

Pratinjau Bahasa Daerah di landing memakai judul beraksen hijau miring, kartu kosakata, dan kuis singkat untuk Sunda, Jawa, Minang, dan Bali. Pilihan bahasa di pengantar dan di kartu tersinkron, dan skor kuis tersimpan selama sesi pratinjau.

Bagian Mitra Budaya memakai latar hijau dengan gradasi ke latar putih di atas dan bawah. Foto batik Trusmi tampil di kanan pada desktop, dan berada di antara pengantar dan daftar manfaat pada mobile. Tombol bergabung berada di bawah daftar manfaat.

Tipografi landing memakai skala yang sama untuk judul bagian dan skala tersendiri untuk judul kartu. Plus Jakarta Sans digunakan pada judul dan tombol, Inter pada teks pengantar, serta Sometype Mono pada nomor dan informasi ringkas.

Bagian Bahasa Daerah dan Mitra Budaya langsung dimulai dengan judul utama.

## Pekerjaan terjadwal

| Fase                       | Pekerjaan                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.6 dan fase fitur terkait | Ingesti konten budaya dan koneksi data destinasi untuk Cultural Showcase.                                                                                                                                                                                                                                                                                                                                                                         |
| Fase unggahan terkait      | Validasi konten dan signature, pemindaian malware, serta penghapusan EXIF.                                                                                                                                                                                                                                                                                                                                                                        |
| 7.11                       | Benchmark HNSW dan keputusan indeks vektor.                                                                                                                                                                                                                                                                                                                                                                                                       |
| 7.12                       | Profil dan fitur pendukung.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 7.13                       | Pendaftaran, dasbor Partner, dan data Mitra terverifikasi untuk Cultural Showcase.                                                                                                                                                                                                                                                                                                                                                                |
| 7.14                       | Verifikasi dan dasbor Admin serta reautentikasi kata sandi untuk tindakan sensitif.                                                                                                                                                                                                                                                                                                                                                               |
| 7.15                       | Penyempurnaan UI/UX komprehensif dan finalisasi visual pada seluruh antarmuka User, Mitra, dan Admin sesuai [DD-019](architecture/DESIGN_DECISIONS.md#dd-019).                                                                                                                                                                                                                                                                                    |
| 7.16                       | Integrasi sistem akhir, verifikasi lintas fitur, pengujian regresi akhir, pengerasan keamanan, optimasi performa, tinjauan legal, infrastruktur produksi terpisah, CAPTCHA berbasis risiko, origin dan callback OAuth produksi, kredensial produksi terpisah, dan kesiapan publikasi Google sebelum rilis ([DD-019](architecture/DESIGN_DECISIONS.md#dd-019)). Pengukuran performa pengguna dilakukan saat lingkungan dan data produksi tersedia. |
| 08                         | Verifikasi CI remote, regresi aplikasi di lingkungan hosted termasuk login Google Partner, audit manual pembaca layar, dan pengukuran INP dengan interaksi representatif.                                                                                                                                                                                                                                                                         |
