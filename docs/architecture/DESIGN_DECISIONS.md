# Keputusan desain WARISAN

Dokumen ini mencatat keputusan baseline Phase 7.1 dan keputusan desain yang disetujui pada fase berikutnya. Label historis serta isi dokumen sumber tetap dipertahankan. Status pelaksanaan setiap subfase tercatat di [status pengembangan](../DEVELOPMENT_STATUS.md).

<a id="dd-001"></a>

## DD-001 — Business Model Canvas

- **Status** — Disetujui.
- **Keputusan** — [BMC.md](../planning/BMC.md) yang diekstrak dari PRD v1.1 §14–14.1 adalah referensi resmi model bisnis. PDF BMC mandiri tidak diperlukan.
- **Alasan** — PRD v1.1 memuat sembilan blok BMC, model monetisasi, dan simulasi yang menjadi sumber referensi bisnis.
- **Implikasi implementasi** — Gunakan BMC untuk keputusan model bisnis dan strategi produk. Gunakan [PRD asli halaman 10–11](../references/PRD.pdf#page=10) untuk menelusuri sumbernya.

<a id="dd-002"></a>

## DD-002 — Persyaratan produk

- **Status** — Disetujui.
- **Keputusan** — [PRD v1.1](../planning/PRD.md) adalah baseline persyaratan produk yang disetujui. Label “Ready for Review” pada dokumen asli adalah catatan historis.
- **Alasan** — Satu versi rujukan menjaga konsistensi lingkup fitur, aturan bisnis, kriteria penerimaan, dan penelusuran setiap persyaratan.
- **Implikasi implementasi** — Pertahankan persyaratan yang disetujui, ID persyaratan, aturan bisnis, dan lingkup fitur. Sajikan target dan simulasi keuangan sesuai statusnya sebagai target dan simulasi. Klaim capaian memerlukan hasil pengukuran atau verifikasi.

<a id="dd-003"></a>

## DD-003 — Desain sistem

- **Status** — Disetujui.
- **Keputusan** — [SDD Final v1.2](SDD.md) adalah baseline teknis otoritatif. Penyebutan v1.1 dalam sumber asli adalah label versi historis.
- **Alasan** — Tim memerlukan versi teknis yang jelas untuk keputusan arsitektur, keamanan, infrastruktur, dan kontrak teknis.
- **Implikasi implementasi** — Gunakan Final v1.2 untuk implementasi teknis. Pertahankan label asli pada konversi Markdown dan arsip PDF untuk penelusuran sumber.

<a id="dd-004"></a>

## DD-004 — Pembayaran MVP

- **Status** — Disetujui.
- **Keputusan** — Pengajuan dan verifikasi pembayaran secara manual adalah baseline MVP. Integrasi payment gateway berada di luar lingkup MVP. Integrasi otomatis dapat dipertimbangkan pada pengembangan mendatang.
- **Alasan** — Verifikasi penerimaan dana diperlukan agar transaksi hanya dikonfirmasi setelah dana benar-benar diterima.
- **Implikasi implementasi** — Bukti pembayaran yang diunggah mendukung peninjauan. Verifikator wajib mencocokkannya dengan catatan penerimaan dana yang sesungguhnya sebelum mengonfirmasi transaksi. Bukti unggahan saja tidak cukup untuk konfirmasi.

<a id="dd-005"></a>

## DD-005 — Desain basis data

- **Status** — Disetujui.
- **Keputusan** — [database.dbml](database.dbml) adalah acuan otoritatif tabel, atribut, dan relasi. Baseline mencakup 34 tabel aplikasi dan 51 relasi internal. [ERD.png](ERD.png) digunakan sebagai referensi visual.
- **Alasan** — DBML mencatat detail struktur fisik yang diperlukan untuk menyusun dan memverifikasi skema.
- **Implikasi implementasi** — Pada Phase 7.2, implementasikan dan verifikasi constraint kompleks, kebijakan Row-Level Security (RLS), trigger, indeks, dan integritas operasi transaksional sesuai baseline.

<a id="dd-006"></a>

## DD-006 — Desain API

- **Status** — Disetujui.
- **Keputusan** — Lampiran B [SDD Final v1.2](SDD.md#sdd-hlm-50) menetapkan 94 operasi REST yang direncanakan. Kontrak OpenAPI yang dapat dijalankan dikembangkan secara bertahap bersama implementasi API.
- **Alasan** — Pengembangan kontrak bersama implementasi menjaga dokumentasi API selaras dengan perilaku yang sudah dibangun dan diuji.
- **Implikasi implementasi** — Susun dan verifikasi kontrak OpenAPI untuk operasi yang dikerjakan pada subfase terkait. Endpoint khusus fitur dikerjakan ketika subfase fitur tersebut dimulai.

<a id="dd-007"></a>

## DD-007 — Minimum kata sandi Phase 7.3

- **Status** — Disetujui oleh pemilik proyek.
- **Keputusan** — Pendaftaran dan reset kata sandi menerima minimal 6 karakter. Keputusan ini memperbarui batas minimum 12 karakter pada SDD Final v1.2 untuk implementasi Phase 7.3.
- **Dampak keamanan** — Kata sandi sepanjang 6 karakter lebih mudah ditebak. Panjang 12 karakter atau lebih tetap dianjurkan, terutama untuk akun Administrator. Pembatasan percobaan login dan verifikasi email tetap diterapkan.
- **Implikasi implementasi** — Samakan validasi aplikasi dan Supabase Auth development. Batas 64 karakter dan 72 byte UTF-8, konfirmasi kata sandi, dan verifikasi email tetap berlaku.

<a id="dd-008"></a>

## DD-008 — Penjadwalan CAPTCHA berbasis risiko

- **Status** — Pemilik menyetujui penundaan implementasi ke fase System Integration & Finalization (semula Phase 7.15; direvisi menjadi **Phase 7.16** sesuai [DD-019](#dd-019)) sebelum rilis publik.
- **Keputusan** — CAPTCHA berbasis risiko tetap menjadi persyaratan SDD. Phase 7.3 memakai pembatasan percobaan dan verifikasi email untuk pengembangan. Fase System Integration & Finalization (**Phase 7.16** sesuai [DD-019](#dd-019)) memilih, mengonfigurasi, dan menguji provider serta integrasi browser dan server sebelum pendaftaran publik dirilis.
- **Dampak keamanan** — Pengujian development telah mencakup pembatasan percobaan. Perlindungan bot melalui CAPTCHA masih menunggu implementasi dan pengujian pada fase yang disetujui.

<a id="dd-009"></a>

## DD-009 — Identitas Administrator resmi

- **Status** — Perubahan disetujui oleh pemilik proyek saat penutupan Phase 7.3.
- **Keputusan** — Identitas Administrator resmi Supabase development adalah `warisanusantaralch@gmail.com`. Alamat yang sama juga digunakan sebagai pengirim SMTP.
- **Implikasi implementasi** — Penetapan peran tetap membutuhkan konfirmasi inbox, penetapan kata sandi secara privat, dan persetujuan promosi untuk ID profil yang sudah diverifikasi. Akun undangan sebelumnya `warisanlch@gmail.com` dipertahankan pada peran User.

<a id="dd-010"></a>

## DD-010 — Google OAuth dan pembatasan sesi Admin

- **Status** — Rancangan Google OAuth, aturan sesi Admin berbasis kata sandi, dan migrasi development disetujui oleh pemilik proyek.
- **Keputusan** — WARISAN mendukung login dan pendaftaran Google melalui Supabase Auth SSR dengan PKCE serta scope `openid`, `email`, dan `profile`. Akun baru menerima peran User. Penautan ke akun yang sudah terverifikasi mengikuti mekanisme otomatis Supabase.
- **Alasan** — Pengguna dapat memilih metode masuk sambil mempertahankan profil dan peran yang sudah ada. Akses Admin memerlukan bukti autentikasi kata sandi dari sesi aktif. Database menolak penautan identitas Google ke akun Admin.
- **Implikasi implementasi** — Pengguna yang terdaftar pertama kali lewat Google wajib menyatakan usia minimal 18 tahun dan menyetujui ketentuan dan privasi. Server dan RLS membatasi akses sampai persetujuan tersimpan. Konfigurasi Google, redirect URL, dan kredensial produksi diverifikasi pada fase System Integration & Finalization (semula Phase 7.15; kini **Phase 7.16** sesuai [DD-019](#dd-019)).

<a id="dd-011"></a>

## DD-011 — Tujuan default User pada Phase 7.5

- **Status** — Disetujui melalui brief Phase 7.5.
- **Alasan** — Beranda memberi akses awal ke peta, pratinjau budaya, dan aktivitas.
- **Implikasi implementasi** — User dengan sesi sah dan persetujuan lengkap memakai `/beranda` setelah login kata sandi, Google, atau penyelesaian consent Google. Partner terverifikasi menuju `/mitra` dan Admin menuju `/admin`. `/profil` tetap tersedia. Konfirmasi email tetap memakai sesi isolasi dan meminta pengguna login sebelum membuka rute privat.

<a id="dd-012"></a>

## DD-012 — Midtrans untuk pembayaran workshop

- **Status** — APPROVED. Pemilik proyek menyetujui keputusan pada 15 Desember 2026 WIB.
- **Keputusan** — Midtrans dipilih sebagai payment gateway WARISAN untuk transaksi workshop pada Phase 7.9.
- **Alasan** — Pilihan penyedia memberi acuan untuk merencanakan integrasi pembayaran pada fase Workshop.
- **Implikasi implementasi** — Desain integrasi dan pengujiannya ditetapkan dalam perencanaan Phase 7.9. Baseline pembayaran manual pada [DD-004](#dd-004) tetap tercatat untuk lingkup MVP. Persetujuan ini menetapkan penyedia untuk transaksi workshop. Lihat [DD-017](#dd-017) untuk implementasi Phase 7.9 dan kebijakan Midtrans Sandbox.

<a id="dd-013"></a>

## DD-013 — Prioritas fungsi mulai Phase 7.6

- **Status** — APPROVED melalui brief Phase 7.6.
- **Keputusan** — Prioritaskan kelengkapan fungsi, integritas dan akurasi data, keamanan, kegunaan responsif, dan verifikasi.
- **Implikasi implementasi** — Gunakan sistem desain dan layout WARISAN yang sudah tersedia. Sertakan umpan balik memuat, kosong, gagal, dan berhasil pada fitur yang relevan. Penyempurnaan estetika akhir semula dijadwalkan pada Phase 7.16 dan resmi dipindahkan ke **Phase 7.15** sebelum integrasi sistem akhir pada **Phase 7.16** sesuai [DD-019](#dd-019).

<a id="dd-014"></a>

## DD-014 — Rubrik dan ringkasan publik prioritas regenerasi

- **Status** — Metode, format publik, dan migrasi Development disetujui pemilik. Penerapan dan tes rollback Development berhasil.
- **Metode WARISAN 1.0** — Skor setiap indikator berupa bilangan bulat 0–3. Bobot pewarisan 40%, pengajar dan penerus 35%, serta hambatan 25%. Nilai akhir adalah jumlah skor berbobot dibagi 3. Rendah di bawah 35, sedang mulai 35 hingga sebelum 65, dan tinggi mulai 65, berdasarkan nilai sebelum pembulatan.
- **Bukti dan cakupan** — Nilai tiap indikator didukung sumber yang dapat ditelusuri dan masukan komunitas atau praktisi. Bukti kurang, konflik yang belum dijelaskan, dan penilaian dalam proses ditampilkan sebagai Belum dinilai. Peninjauan diusulkan tiap 12 bulan atau setelah perubahan penting dikonfirmasi komunitas.
- **Publikasi** — Penilaian terbit menampilkan tingkat, cakupan, periode bukti, alasan, sitasi yang sudah publik, tanggal tinjauan, dan versi metode. Rincian indikator, masukan komunitas, bukti internal, dan catatan peninjau hanya diakses sesuai kewenangan internal.

<a id="dd-015"></a>

## DD-015 — Aturan Progresi, Gamifikasi Server-Authoritative, dan Keamanan Kunci Jawaban Pembelajaran Bahasa Daerah

- **Status** — Diterapkan pada Phase 7.7 mengikuti strategi prioritas fungsi (DD-013) dengan memanfaatkan ulang skema Group 03 tanpa migrasi skema tambahan.
- **Keputusan** —
  1. **Hirarki & Penguncian Progresi**: Setiap bahasa daerah direpresentasikan sebagai satu baris `courses` yang memuat 3 unit (disimpan terstruktur di `lessons.content.unit`) dan 9 pelajaran berurutan (`lessons.sort_order`). Pelajaran pertama (`sort_order = 1`) selalu terbuka (`available`). Pelajaran berikutnya terbuka di server setelah pelajaran sebelumnya berstatus `completed` di `learning_progress`. Pelajaran yang sudah tuntas dapat diulang kapan saja tanpa membuka ulang XP.
  2. **Kriteria Kelulusan & Validasi Server**: Setiap pelajaran terbit memiliki kuis versi berurutan di `quizzes` dengan `passing_score = 60` dan 5 tipe soal (`multiple_choice`, `matching`, `sentence_arrangement`, `fill_blank`, `translation`). Seluruh kunci jawaban dan penjelasan tersimpan di `quizzes.questions` yang hanya dapat dibaca oleh layanan server terpercaya (`authenticated` tidak memiliki izin `SELECT` pada kolom `questions` maupun `INSERT` pada `quiz_attempts`). Endpoint `PATCH /api/v1/lessons/{id}/progress` menolak status `completed` langsung dari klien (`403 QUIZ_REQUIRED`) apabila pelajaran memiliki kuis terbit.
  3. **XP Turunan Anti-Duplikasi**: Total XP dihitung secara deterministik di server dari baris progres dan percobaan tersimpan (bukan kolom mutable yang dapat dipalsukan klien): **+20 XP** per pelajaran tuntas unik, **+30 XP** bonus penuntasan 1 unit lengkap (ketiga pelajaran unit selesai), dan **+10 XP** bonus nilai sempurna (`score = 100`) maksimal satu kali per pelajaran. Pengiriman ulang idempoten (`idempotency_key` sama dengan payload identik mengembalikan `200`, payload berbeda mengembalikan `409 IDEMPOTENCY_CONFLICT`) maupun pengulangan pelajaran yang sudah tuntas tidak pernah menggandakan XP.
  4. **Streak Zona Waktu WIB (`Asia/Jakarta`)**: Hari belajar aktif dihitung di server berdasarkan tanggal `Asia/Jakarta` (UTC+7) dari stempel waktu penyelesaian pelajaran atau percobaan kuis yang lulus. Aktivitas berulang pada hari WIB yang sama dihitung satu hari; hari yang terlewat mereset `current_streak` menjadi 0 sambil mempertahankan `longest_streak`.
  5. **Transparansi Audio & Pratinjau Publik**: Audio tidak dibuat dari TTS generik (`audio_available: false`). Pratinjau bahasa di halaman publik `/` hanya membaca kosakata publik dari `lessons.content` melalui peran `anon` tanpa pernah mengakses `quizzes.questions`.
- **Implikasi implementasi** — Tidak memerlukan migrasi atau perubahan RLS pada Supabase Cloud Development. Seluruh perhitungan progres, XP, streak, pencapaian, dan validasi jawaban berada pada modul server `src/features/learning/`.

<a id="dd-016"></a>

## DD-016 — Alur Regenerasi, Fixture Mitra Demonstrasi, Pemetaan Budaya Wae Rebo, dan Aturan Progresi Milestone

- **Status** — APPROVED oleh pemilik proyek (Keputusan A1 & A2) dan diterapkan pada Phase 7.8 dengan memanfaatkan ulang skema Group 04–05 serta bucket privat `portfolio-media` tanpa migrasi skema dan tanpa perubahan RLS.
- **Keputusan** —
  1. **Fixture Mitra Demonstrasi Terisolasi (Persetujuan A1)**: Untuk memenuhi integritas foreign key (`programs.partner_id`, `program_mentors.mentor_id`), trigger `guard_program`/`guard_mentoring`, serta RLS `partners.status = 'verified'` tanpa melemahkan kebijakan keamanan, 8 akun mitra demonstrasi terisolasi dibuat khusus di lingkungan Supabase Cloud Development (`mentor-*-demo@demo.warisan.invalid`, `role = 'partner'`, `partners.status = 'verified'`, dan rekaman `partner_verifications` terverifikasi). Seluruh akun dan program diberi label eksplisit `Mentor [Bidang] — Demo` dan `Program Demonstrasi`, tidak mengklaim kemitraan operasional nyata, serta tidak mengubah akun Admin resmi maupun akun pengguna lain.
  2. **Adaptasi Program 05 ke Budaya Terbit NTT `wae-rebo` (Persetujuan A2)**: Karena tidak terdapat catatan budaya tenun ikat NTT pada 20 catatan budaya terbit baseline Phase 7.6, Program 05 diadaptasi menjadi **Merawat Tradisi Komunitas Wae Rebo** yang tertaut secara faktual ke catatan budaya terbit `wae-rebo` (_Kampung Adat Wae Rebo_, Manggarai, NTT) tanpa memalsukan foreign key dan tanpa mengubah 20 catatan budaya terbit.
  3. **Siklus Hidup Pendaftaran & Kapasitas Atomik**: Pendaftaran baru dibuat melalui peran `authenticated` menggunakan izin kolom `INSERT (program_id, user_id, motivation)` (nilai default `status = 'submitted'`) tanpa `RETURNING` dalam satu perintah agar kebijakan `SELECT` `STABLE` (`warisan_private.can_read_application`) tidak gagal pada snapshot intra-perintah, lalu dibaca segera melalui kueri `SELECT` terotorisasi. Transisi mengikuti `guard_application` (`submitted -> under_review -> accepted|rejected`, `accepted -> in_progress -> completed`, serta pembatalan `withdrawn` oleh pemohon). Kapasitas peserta dikunci atomik di PostgreSQL (`SELECT ... FROM programs FOR UPDATE`), sementara `program_applications_active_uidx` mencegah duplikasi lamaran aktif.
  4. **Progresi Milestone Berurutan & Bukti Privat**: Hanya peserta berstatus `accepted`/`in_progress`/`completed` yang dapat mengakses milestone. Tahap 1 terbuka otomatis (`available`); tahap berikutnya terkunci (`locked`) hingga tahap sebelumnya disetujui mentor (`approved`). Bukti praktik terstruktur (ringkasan, refleksi, tautan HTTPS opsional, dan lampiran privat opsional di bucket `portfolio-media` ber-signed URL 5 menit maks. 10 MB untuk JPG/PNG/WebP/PDF) disimpan lewat layanan server yang memverifikasi kepemilikan aplikasi, urutan milestone, dan kepemilikan jalur berkas (`<userId>/...`). Mentor yang ditugaskan meninjau melalui klien ber-RLS (`approved` atau `rejected`/perlu revisi beserta catatan umpan balik).
  5. **Penuntasan Program & Integrasi Portofolio Masa Depan**: Status `completed` hanya dapat dicatat oleh mentor berwenang setelah seluruh milestone berstatus `approved` dan evaluasi akhir pada `skill_evaluations` berstatus `competent` (dengan validasi opsional ke `skill_validations` untuk konsumsi Phase 7.10). Bukti praktik privat tidak pernah dipublikasikan otomatis ke publik.
  6. **Integritas Prioritas Regenerasi (DD-014)**: Seluruh 20 catatan budaya tetap berstatus `Belum dinilai`; Phase 7.8 tidak mengubah ataupun mengarang penilaian prioritas regenerasi.
- **Implikasi implementasi** — Nol migrasi SQL, nol perubahan RLS, nol perubahan bucket Storage, dan pemisahan tegas dari Katalog Workshop / pembayaran Midtrans (Phase 7.9) maupun Dasbor Mitra lengkap (Phase 7.13).

<a id="dd-017"></a>

## DD-017 — Katalog Workshop, Midtrans Snap Sandbox, E-Tiket QR, dan Kebijakan Reservasi Phase 7.9

- **Status** — APPROVED oleh pemilik proyek (Keputusan A1, A2, A3) pada 16 Desember 2026 WIB; diterapkan di Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`) melalui migrasi minimal `20261216020100_workshop_midtrans_ticketing.sql` dan hotfix kualifikasi kolom RPC `20261216020200_fix_midtrans_rpc_column_qualification.sql`.
- **Keputusan** —
  1. **Skema Minimal Terotorisasi (Persetujuan A1)**: Mempertahankan tabel inti `programs` (`type = 'experience'`), `program_sessions`, `bookings`, dan `transactions`, serta menambahkan dua tabel terkunci RLS (`midtrans_payments` untuk status provider terpisah dari status reservasi internal, dan `workshop_tickets` untuk e-tiket satu-banding-satu dengan `qr_token_hash` SHA-256 tanpa PII), indeks unik parsial `bookings_active_session_user_uidx`, serta tujuh fungsi RPC `service_role`-only (`warisan_reserve_workshop_booking`, `warisan_expire_due_bookings`, `warisan_issue_workshop_ticket`, `warisan_init_midtrans_payment`, `warisan_reconcile_midtrans_payment`, `warisan_cancel_unpaid_booking`, `warisan_checkin_workshop_ticket`). Inventaris Development kini: **37 tabel publik**, **69 kebijakan RLS**, **12 bucket Storage**, dan **45 operasi REST OpenAPI 3.1**.
  2. **Kebijakan Operasional Development (Persetujuan A2)**:
     - Mata uang eksklusif **IDR (Rupiah)**; **1 peserta / 1 tiket per reservasi**; **0% komisi platform** dan **Rp0 biaya layanan** selama Development.
     - Workshop gratis (`price = 0`) terkonfirmasi otomatis dan menerbitkan e-tiket QR tanpa memanggil Midtrans.
     - Workshop berbayar (`price > 0`) menahan kursi selama **15 menit** (selaras dengan `expiry: { duration: 15, unit: "minute" }` pada Midtrans Snap Sandbox) dan hanya diterbitkan tiket setelah verifikasi pembayaran otoritatif di server.
     - **Tidak ada refund otomatis** pada tahap Development; notifikasi `refund`/`partial_refund` dari provider dicatat dan membatalkan tiket terkait.
     - **Jendela Check-in Kehadiran**: dibuka mulai **2 jam sebelum sesi dimulai hingga 1 jam setelah sesi selesai**; setiap tiket berlaku tepat **1 kali check-in atomik** oleh Mitra Budaya terverifikasi pemilik sesi.
  3. **Isolasi Merchant Shared & Verifikasi Midtrans Sandbox (Persetujuan A3)**:
     - Mode Development mengunci `MIDTRANS_IS_PRODUCTION=false` serta endpoint resmi Sandbox (`app.sandbox.midtrans.com`, `api.sandbox.midtrans.com`).
     - Memisahkan `MIDTRANS_SERVER_KEY` (Basic Auth API) dari `MIDTRANS_SIGNATURE_SECRET_KEY` (verifikasi SHA-512 webhook dengan `timingSafeEqual`).
     - Memakai namespace order `WARISAN-<id>-<suffix>` (maks. 50 karakter), mengirim header `X-Override-Notification` per-transaksi dari `MIDTRANS_NOTIFICATION_URL` tanpa pernah mengubah pengaturan global merchant, serta mengabaikan aman (`200 ignored`) notifikasi order milik aplikasi lain.
     - Pembayaran terlambat setelah hold berakhir atau konflik kuota dicatat sebagai `review_required` (`late_payment_after_expiry` / `capacity_unavailable`) tanpa pernah menerbitkan tiket melebihi kapasitas.
- **Implikasi implementasi** — Verifikasi live Midtrans Sandbox + pengiriman webhook nyata mewajibkan `MIDTRANS_NOTIFICATION_URL` HTTPS publik (via Cloudflare Tunnel) di `.env.local`; sebelum dikonfigurasi, inisialisasi live Snap ditahan aman dan uji webhook hosted dicatat jujur sebagai `BLOCKED`.

<a id="dd-018"></a>

## DD-018 — Arsitektur Portofolio Keterampilan Budaya, Privasi Default Privat (Opt-In), dan Proteksi Media Storage Phase 7.10

- **Status** — APPROVED melalui otorisasi Phase 7.10 pada 16 Desember 2026 WIB; diterapkan dengan memanfaatkan ulang skema Group 01–06 (`profiles`, `portfolio_items`, `skills`, `skill_evaluations`, `skill_validations`, `program_applications`, `learning_progress`, `bookings`, `workshop_tickets`) dan bucket privat `portfolio-media` tanpa migrasi skema tambahan, tanpa perubahan RLS, dan tanpa perubahan kebijakan Storage.
- **Keputusan** —
  1. **Sumber Kebenaran Tunggal & Klasifikasi Empat Kategori**:
     - **Kategori A — Keterampilan Tervalidasi**: diturunkan secara otoritatif dari `skill_validations` (`status = 'valid'`) yang tertaut ke `skill_evaluations` (`result = 'competent'`) dan `program_applications` (`status = 'completed'`). Pengguna tidak dapat memalsukan validasi sendiri (ditolak oleh Zod `z.strictObject` dan RLS `mentor_validates`). Validasi berstatus `revoked` tidak dihitung sebagai aktif.
     - **Kategori B — Karya Budaya (`Karya Mandiri`)**: disimpan di `public.portfolio_items` dengan metadata terstruktur di `description` (`<!-- warisan-portfolio-meta:{...} -->`) tanpa kolom skema baru, dibedakan eksplisit dari kompetensi tervalidasi mentor.
     - **Kategori C — Pencapaian Pembelajaran**: memakai ulang langsung layanan `readUserLearningOverview` Phase 7.7 tanpa menggandakan logika XP atau streak (DD-015 tetap utuh) dengan penafian eksplisit bukan sertifikasi kemahiran bahasa formal.
     - **Kategori D — Partisipasi Budaya (`Partisipasi Terverifikasi`)**: memakai ulang `listUserWorkshopBookings` Phase 7.9 dan hanya menghitung sesi berstatus `completed` / `workshop_tickets.status = 'used'` (reservasi belum bayar atau belum check-in tidak dihitung hadir; tidak mengekspos ID transaksi/Midtrans/token QR; tidak dianggap sertifikasi kompetensi).
  2. **Privasi Default Privat & Proyeksi Publik Opt-In (`/portofolio/[userId]`)**:
     - Portofolio bersifat **Privat secara default** (`profiles.portfolio_visibility = 'private'`). Publikasi memerlukan tindakan eksplisit pemilik (`PATCH /api/v1/portfolio/visibility` menyinkronkan `portfolio_visibility` dan `privacy_settings.show_portfolio`).
     - Proyeksi publik (`GET /api/v1/portfolio/[userId]` & `/portofolio/[userId]`) hanya menampilkan nama tampilan, biografi singkat, keterampilan tervalidasi `valid`, karya budaya bertanda `visibility = 'public'`, ringkasan pembelajaran, dan workshop dihadiri, dengan `Cache-Control: no-store` / `force-dynamic` sehingga pencabutan publikasi langsung mengembalikan `404`.
     - Email, bukti praktik privat Program Regenerasi, catatan evaluasi internal mentor, lamaran ditolak, dan kredensial pembayaran/QR tidak pernah diekspos ke publik.
  3. **Keamanan Media `portfolio-media` & Retensi Bukti Bersama**:
     - Bucket `portfolio-media` tetap **privat** (`public = false`, batas 10 MB, MIME `image/jpeg`, `image/png`, `image/webp`, `application/pdf`). Jalur objek dihasilkan server (`<userId>/pf_<id>.<ext>`), unggahan memakai signed upload URL, dan pembacaan media memakai signed URL berumur pendek (5 menit) melalui server setelah memverifikasi kepemilikan atau publikasi eksplisit.
     - Penghapusan karya budaya hanya menghapus objek Storage yang tidak lagi dirujuk oleh `portfolio_items` lain maupun `milestone_progress.evidence_path`, sehingga bukti praktik Program Regenerasi (Phase 7.8) selalu terlindungi.
- **Implikasi implementasi** — Nol migrasi SQL, nol perubahan RLS, nol perubahan bucket Storage, serta pemisahan tegas dari Asisten Budaya AI (Phase 7.11) dan Dasbor Mitra/Admin lengkap (Phase 7.13–7.14).

<a id="dd-019"></a>

## DD-019 — Revisi Resmi Urutan Roadmap: Phase 7.15 (UI/UX Refinement & Visual Finalization) dan Phase 7.16 (System Integration & Finalization)

- **Status** — APPROVED oleh pemilik proyek pada 16 Desember 2026 WIB.
- **Keputusan** — Menukar urutan resmi dua subfase akhir Phase 7:
  - **Phase 7.15 — UI/UX Refinement & Visual Finalization** (semula Phase 7.16).
  - **Phase 7.16 — System Integration & Finalization** (semula Phase 7.15).
  - Urutan roadmap tersisa yang berlaku: Phase 7.10 (COMPLETED) → Phase 7.11 (Cultural AI Assistant) → Phase 7.12 (Supporting Features) → Phase 7.13 (Partner Dashboard) → Phase 7.14 (Admin Dashboard) → **Phase 7.15 (UI/UX Refinement & Visual Finalization)** → **Phase 7.16 (System Integration & Finalization)** → Phase 08 (Testing & Evaluation) → Phase 09 (Competition Preparation & Release).
- **Alasan** — Seluruh fitur fungsional (Pengguna, Dasbor Mitra, dan Dasbor Admin) harus selesai sebelum penyempurnaan visual menyeluruh, sedangkan integrasi sistem akhir, verifikasi lintas fitur, pengujian regresi akhir, pengerasan keamanan, optimasi performa, dan finalisasi teknis harus memverifikasi tampilan aplikasi final bukan antarmuka antara.
- **Implikasi implementasi** — Strategi **FUNCTIONALITY FIRST, UI POLISH LATER** ([DD-013](#dd-013)) tetap berlaku tanpa perubahan. Integrasi tingkat fitur, verifikasi keamanan, dan pengujian otomatis tetap wajib dijalankan pada setiap fase pengembangan dan tidak ditunda ke Phase 7.16. Seluruh laporan pengujian historis sebelum keputusan ini dipertahankan sebagai arsip historis.

<a id="dd-020"></a>

## DD-020 — Arsitektur Asisten Budaya AI (RAG), Model Gemini Terverifikasi, Migrasi RPC-Only, dan Keputusan Indeks Vektor Phase 7.11

- **Status** — APPROVED oleh pemilik proyek (Keputusan A1 dan A2) pada 19 Desember 2026 WIB; diterapkan pada Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`) melalui migrasi minimal `20261219010100_ai_rag_rpc_functions.sql`.
- **Keputusan** —
  1. **Skema RPC-Only Minimal (Persetujuan A1)**: Mempertahankan utuh 3 tabel AI Group 07 (`knowledge_sources`, `knowledge_chunks`, `ai_request_logs`), 37 tabel publik, 59 relasi FK internal, 69 kebijakan RLS, dan 12 bucket Storage tanpa menambah tabel, kolom, maupun melonggarkan RLS. Menambahkan 4 fungsi RPC `SECURITY DEFINER` (`SET search_path = ''`, eksklusif `service_role`): `warisan_start_ai_request`, `warisan_read_ai_quota`, `warisan_replace_knowledge_chunks`, dan `warisan_hybrid_search_knowledge`.
  2. **Model AI Terverifikasi Live**: Verifikasi terhadap Google Generative Language API menunjukkan `gemini-2.5-flash` mengembalikan `404` untuk pengguna baru dengan rekomendasi resmi ke **`gemini-3.5-flash-lite`**. Model chat default ditetapkan ke `gemini-3.5-flash-lite` (via Vercel AI SDK `ai@7.1.15` + `@ai-sdk/google`), sedangkan embedding menggunakan **`gemini-embedding-001`** (`outputDimensionality: 768`) dengan **L2 unit-normalization** deterministik di server agar kesamaan kosinus `pgvector` presisi. Mistral (`@ai-sdk/mistral`) tersedia sebagai alternatif konfigurasi eksplisit (`AI_PROVIDER=mistral`) tanpa _auto-fallback_.
  3. **Basis Pengetahuan Internal Terkurasi & Pemisahan Katalog Demonstrasi (Persetujuan A2)**: Mengindeks 40 sumber publik internal terbit (20 Arsip Budaya terverifikasi, 4 Kursus Bahasa Daerah tanpa kunci kuis, 8 Program Regenerasi demonstrasi, 8 Workshop demonstrasi → 52 chunks & 52 embeddings) menggunakan akun Admin aktif sebagai `reviewed_by`. Harga, jadwal, dan sisa kursi workshop tetap dibaca secara _live read-only_ dari PostgreSQL, bukan dari embedding statis. Status prioritas regenerasi DD-014 (`Belum dinilai`) tetap dipertahankan.
  4. **Keputusan Indeks Vektor (Exact Search vs HNSW)**: Benchmark pada PostgreSQL `17.12` + `pgvector 0.8.2` untuk `52` chunks mencatat latensi hybrid search median **77 ms** dan p95 **175 ms** (target SDD `<= 1.500 ms`) dengan **100% Recall@6 (22/22)**. Exact cosine scan dipilih untuk skala Development; indeks HNSW (`vector_cosine_ops`) ditangguhkan hingga korpus melampaui ~5.000 chunks.
- **Implikasi implementasi** — Riwayat percakapan tetap sementara di memori client (maksimal 6 putaran, tidak disimpan permanen di database maupun `localStorage`), sitasi `[S1]`/`[S1, S2]` divalidasi ketat di server terhadap hasil retrieval aktual, dan AI bersifat sepenuhnya _read-only_ tanpa mutasi data bisnis.

## DD-021

- **Keputusan** — Peningkatan Asisten Budaya AI menjadi **Web-Augmented RAG** dengan **Strict Domain Restriction** (Phase 7.11.1) memakai provider resmi gratis tanpa API key tambahan **`AI_WEB_SEARCH_PROVIDER=open_web`** (Wikipedia Bahasa Indonesia, Wikipedia English, Wikivoyage Bahasa Indonesia, dan OpenAlex Scholarly API) sebagai default aktif di Free Tier, sementara adapter native Gemini Google Search Grounding (`google`), `tavily`, dan `brave` tersedia secara pluggable tanpa mengaktifkan billing sepihak.
- **Alasan** — Uji kelayakan live 19 Desember 2026 membuktikan `tools: [{ google_search: {} }]` mengembalikan HTTP `429 RESOURCE_EXHAUSTED` pada seluruh model aktif Gemini dengan kunci API Free Tier pemilik, sedangkan API publik resmi legal (`id.wikipedia.org`, `id.wikivoyage.org`, `api.openalex.org`) mengembalikan HTTP `200 OK` tanpa scraping dan tanpa biaya. Penggabungan dengan RRF diversity cap (`maxPerSource = 2`) serta router domain ketat (`conversational_no_retrieval`, `internal_only`, `internal_plus_web`, `rejected`) meningkatkan kedalaman dan keragaman referensi tanpa memperluas ruang lingkup chatbot keluar dari Budaya & Pariwisata Indonesia.
- **Implikasi implementasi** — Tidak ada migrasi skema database baru (tetap 37 tabel publik, 59 FK internal, 69 kebijakan RLS, 14 migrasi). Klasifikasi domain kini menggabungkan jalur cepat deterministik dengan **Semantic Domain & Query Planner** (`planQuery`) agar topik budaya/pariwisata Indonesia di luar 20 arsip internal tidak pernah ditolak keliru, sambil tetap menolak topik non-budaya non-regex dengan 0 panggilan web. Katalog demonstrasi workshop/regenerasi dipisahkan ketat dari bukti faktual sejarah/filosofi (`excludeDemoCatalogs: true`), pencarian eksternal berjalan paralel lintas 4 kanal (`id.wikipedia.org`, `en.wikipedia.org`, `id.wikivoyage.org`, `api.openalex.org`) dengan _relevance scoring_ dan batas maks 5 sumber independen (`maxPerPublisher = 2`), serta batas pencarian web harian (`AI_WEB_SEARCH_MAX_PER_DAY=15` UTC) dihitung dari `ai_request_logs.source_references`. Sitasi internal (`[S#]`, **Arsip WARISAN**) dan eksternal (`[W#]`, **Referensi Web Eksternal — Pencarian Langsung**) dipisahkan tegas pada UI dan divalidasi di server dengan SSRF allowlist (`ALLOWED_EXTERNAL_HOSTS`, `redirect: "error"`). Status Phase 7.11.1 tetap `IN PROGRESS` sampai pemilik meninjau dan menyetujui kualitas jawaban secara langsung.

## DD-022

Pada 22 Desember 2026 pemilik menyetujui batas idle 120 menit dan peringatan menit ke-115 untuk User, Partner dan Admin. Ini menggantikan ketentuan idle Admin yang lebih pendek. Browser tertutup tetap dihitung. Refresh dan permintaan otomatis tidak memperpanjang sesi. Aktivitas berkelanjutan diperbolehkan tanpa batas absolut baru. Sesi lama wajib login ulang. DD-010, reautentikasi sensitif dan keputusan lain tetap berlaku. Lihat [pengelolaan sesi](SESSION_MANAGEMENT.md).
