# Transaction History Implementation (Phase 7.12.7)

## 1. Tujuan & Sumber Data

Fitur Riwayat Transaksi (`/transaksi` dan `/transaksi/[id]`) menyajikan catatan lengkap partisipasi workshop berbayar (Midtrans Snap Sandbox) maupun reservasi workshop gratis milik pengguna secara akurat dari database Supabase:

- `public.bookings` (status reservasi, `total_price`, `expires_at`, `session_id`)
- `public.transactions` (status pembayaran, `amount`, `payment_method`, `paid_at`)
- `public.workshop_tickets` (kode E-Tiket dan tautan menuju halaman E-Tiket QR `/workshop/tiket/[ticketId]`)
- `public.program_sessions` & `public.programs` (judul workshop, wilayah, jadwal sesi)

## 2. Endpoint REST API

- `GET /api/v1/transactions?status=all|pending|paid|failed|expired|cancelled|refunded|free_confirmed&type=all|free|paid&page=1&page_size=15`
  - Mengembalikan daftar transaksi milik pengguna login saja, terfilter dan terpaginasi.
- `GET /api/v1/transactions/[id]`
  - Mengembalikan detail satu transaksi/reservasi milik pengguna login (mencocokkan `transactions.id` atau `bookings.id` untuk reservasi gratis).
  - Mengembalikan HTTP `404` bila ID tidak ditemukan atau milik pengguna lain.

## 3. Keamanan & Privasi Transaksi

- Query awal dijalankan menggunakan user-scoped Supabase client sehingga **RLS PostgreSQL** otomatis membatasi `bookings`, `transactions`, dan `workshop_tickets` hanya pada milik `auth.uid()`.
- Metode pembayaran diformat melalui `formatSafePaymentMethod(...)` (mis. `Transfer Bank (Sandbox)`, `QRIS (Sandbox)`, `Gratis (Tanpa Pembayaran)`).
- Tidak ada token rahasia Midtrans, signature key, payload webhook mentah, atau bukti pembayaran privat pengguna lain yang diekspos ke browser.
- Pengujian dan alur pembayaran tetap terbatas pada **Midtrans Snap Sandbox** (tidak ada transaksi uang nyata dan tidak ada perubahan konfigurasi merchant global).
