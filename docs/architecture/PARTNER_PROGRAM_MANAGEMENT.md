# Partner Program, Workshop, & Competency Management (Phase 7.13.5 – 7.13.8)

## 1. Program Regenerasi (`/mitra/regenerasi`)

- Menggunakan `public.programs` dengan `type = 'regeneration'`.
- Mitra dapat membuat draf program (`status = 'draft'`), menambahkan milestone berurutan pada `program_milestones` (terikat ketat pada `program_id` yang sama), mengajukan moderasi (`pending_review`), dan mengarsipkan program.
- Pendaftaran peserta, kuota atomik (`guard_application`), tinjauan bukti milestone, dan keputusan terima/tolak terintegrasi dengan `<PartnerReviewBoard />` dan memicu notifikasi peserta.
- Mitra dapat memilih satu atau beberapa pendaftar yang masih menunggu seleksi, atau mencentang semua pendaftar yang tampil setelah filter. Terima pilihan dan Tolak pilihan memanggil keputusan yang sama untuk tiap pendaftar secara berurutan. Jika kuota penuh atau sebagian permintaan gagal, hasil sukses dan gagal ditampilkan, dan pendaftar yang masih memenuhi syarat tetap terpilih untuk dicoba lagi. Penolakan memerlukan konfirmasi.

## 2. Workshop Budaya (`/mitra/workshop`)

- Menggunakan `public.programs` dengan nilai enum aktual **`type = 'experience'`** (sesuai verifikasi live Phase 7.12).
- **Manajemen Sesi (`program_sessions`)**:
  - Validasi `starts_at < ends_at`, `capacity >= 1`, `price >= 0`, dan `location_visibility IN ('public', 'private')`.
  - Pencegahan overselling: pembaruan kapasitas menolak nilai lebih kecil dari jumlah kursi yang sudah terisi/ditahan (`409 CAPACITY_BELOW_OCCUPIED`).
  - Pembaruan jadwal sesi memicu notifikasi ke peserta terdampak melalui `createSystemNotification`.
- **Check-in QR & Kode Tiket**: Terintegrasi dengan `<PartnerWorkshopCheckinBoard />` dan endpoint atomik `/api/v1/partner/workshops/checkin` (mencegah duplicate check-in, tiket milik workshop lain, dan tiket dibatalkan).

## 3. Evaluasi & Validasi Kompetensi (`/mitra/evaluasi` & `/mitra/peserta`)

- Memisahkan secara tegas **Peserta Program Regenerasi** (mentorship berkelanjutan) dari **Peserta Workshop** (partisipasi wisata budaya).
- Mentor yang ditugaskan menilai bukti milestone (`milestone_progress`) dan mencatat evaluasi akhir (`skill_evaluations`) serta validasi keterampilan (`skill_validations`) yang langsung terhubung ke Portofolio Kompetensi Phase 7.10 (tetap mengikuti kontrol privasi default-private pengguna).
- Kehadiran Workshop **tidak** otomatis menghasilkan validasi kompetensi Program Regenerasi.
