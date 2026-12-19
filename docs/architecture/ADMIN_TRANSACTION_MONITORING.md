# Pengawasan Transaksi & Transparansi Sandbox (Phase 7.14.9)

## 1. Prinsip Pengawasan Keuangan

- Halaman `/admin/transaksi` dan endpoint `GET /api/v1/admin/transactions` bersifat **read-only**.
- Sumber kebenaran status pembayaran tetap berasal dari **verifikasi webhook SHA-512 Midtrans dan Midtrans Status API** (Phase 7.9).
- **Dilarang:**
  - Bypass status pembayaran secara manual dari dasbor Admin.
  - Eksekusi payout/settlement dana ke mitra.
  - Pemrosesan refund otomatis tanpa kebijakan yang disetujui.
  - Perubahan kredensial Midtrans atau konfigurasi global pembayaran dari antarmuka Admin.

## 2. Transparansi Mode Sandbox

- Banner **Transparansi Midtrans Snap Sandbox** ditampilkan secara eksplisit pada `/admin/transaksi`.
- Komisi platform pada lingkungan development ditampilkan transparan sebesar **Rp0** (tidak ada pemotongan finansial nyata).
- Setiap baris menampilkan referensi pesanan (`order_id`), judul workshop, nama peserta, nominal bruto, status pembayaran, serta status reservasi terkait untuk kebutuhan pemantauan operasional.
