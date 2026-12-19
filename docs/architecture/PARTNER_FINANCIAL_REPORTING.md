# Partner Financial & Impact Reporting (Phase 7.13.9 & 7.13.10)

## 1. Transaksi & Penghasilan Mitra (`/mitra/transaksi`, `GET /api/v1/partner/transactions`)

- Menampilkan seluruh transaksi Midtrans Snap Sandbox dan reservasi gratis yang terhubung dengan Workshop (`programs.type = 'experience'`) milik Mitra login.
- **Ringkasan Keuangan (`computePartnerFinancialSummary`)**:
  - `confirmed_count`: jumlah transaksi berbayar berstatus `confirmed`/`paid`.
  - `gross_recorded_idr`: total nominal transaksi berhasil tercatat (Sandbox).
  - `platform_fee_idr`: `Rp0` pada lingkungan development (tidak ada hardcode komisi produksi dari BMC).
  - `net_recorded_idr`: `gross_recorded_idr - platform_fee_idr`.
  - `pending_count`, `free_confirmed_count`, dan `failed_or_cancelled_count`.
- **Transparansi Sandbox & Batas Wewenang**:
  - Banner peringatan eksplisit menjelaskan bahwa nominal berasal dari **Midtrans Snap Sandbox** dan **bukan pendapatan uang nyata / bukan saldo yang dapat ditarik**.
  - Tidak ada fitur penarikan dana (payout), wallet, atau refund otomatis pada Phase 7.13.
  - Mitra tidak memiliki wewenang mengubah status transaksi secara manual (`transactions` bersifat baca-saja via RLS; status pembayaran hanya diperbarui oleh webhook/Status API Midtrans di server).

## 2. Statistik & Dampak Pelestarian (`/mitra/statistik`, `GET /api/v1/partner/statistics`)

- Mendukung filter periode aktual: `all` (Seluruh Waktu), `30d` (30 Hari Terakhir), dan `90d` (90 Hari Terakhir).
- **Pemisahan Metrik yang Jujur**:
  - **Dampak Regenerasi**: memisahkan total pendaftar (`total_applicants`), peserta diterima (`accepted_count`), aktif (`active_in_progress_count`), selesai (`completed_count`), milestone disetujui (`approved_milestones_count`), keterampilan unik tervalidasi (`unique_validated_skills_count`), dan peserta dengan kompetensi tervalidasi (`verified_learners_count`).
  - **Operasional Workshop**: menampilkan jumlah workshop, kehadiran check-in (`workshop_attendance_rate`), rating rata-rata ulasan terbit (`published`), dan nominal tercatat Sandbox.
- Visualisasi distribusi menggunakan elemen semantik `<progress>` berbasis data aktual (menampilkan empty state bila belum ada data; tidak ada chart fiktif).
