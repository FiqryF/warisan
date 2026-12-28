# Integrasi Pembayaran Midtrans Snap Sandbox (Phase 7.9)

Dokumen ini menjelaskan kontrak keamanan, isolasi merchant shared, alur rekonsiliasi, dan panduan verifikasi webhook untuk integrasi **Midtrans Snap Sandbox** pada WARISAN Phase 7.9.

## 1. Pemisahan Lingkungan & Kredensial

Seluruh variabel lingkungan rahasia disimpan di `.env.local` (tidak pernah di-commit ke Git dan tidak pernah diekspos ke browser maupun log):

| Variabel                          | Sifat  | Fungsi                                                                                                                                                                                            |
| --------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MIDTRANS_IS_PRODUCTION`          | Server | **Wajib `"false"`** pada Development. Jika `"true"`, server menolak dengan `PAYMENT_PRODUCTION_BLOCKED` (`503`).                                                                                  |
| `MIDTRANS_MERCHANT_ID`            | Server | Identitas merchant Sandbox (referensi).                                                                                                                                                           |
| `MIDTRANS_SERVER_KEY`             | Server | Basic Auth (`base64(SERVER_KEY + ":")`) untuk Snap Creation API (`app.sandbox.midtrans.com/snap/v1/transactions`) dan Status/Cancel/Expire API (`api.sandbox.midtrans.com/v2/{order_id}/*`).      |
| `MIDTRANS_SIGNATURE_SECRET_KEY`   | Server | **Terpisah dari Server Key**; digunakan eksklusif untuk verifikasi `SHA-512(order_id + status_code + gross_amount + MIDTRANS_SIGNATURE_SECRET_KEY)` pada webhook dengan `crypto.timingSafeEqual`. |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Publik | Kunci klien Sandbox untuk memuat `https://app.sandbox.midtrans.com/snap/snap.js`.                                                                                                                 |
| `MIDTRANS_NOTIFICATION_URL`       | Server | URL HTTPS publik per-transaksi yang dikirim melalui header `X-Override-Notification` tanpa pernah mengubah URL notifikasi global merchant.                                                        |

## 2. Isolasi Merchant Shared

1. **Namespace Order Unik**: Seluruh order WARISAN memakai format `WARISAN-<12 hex booking>-<8 hex attempt>` (maksimal 30 karakter, validasi regex `^WARISAN-[A-Za-z0-9._~-]{6,42}$`).
2. **Per-Transaction Webhook Override**: Header `X-Override-Notification` dikirim saat pembuatan Snap menggunakan `MIDTRANS_NOTIFICATION_URL`. Jika `MIDTRANS_NOTIFICATION_URL` kosong pada Development, inisialisasi live Snap ditahan (`503 PAYMENT_WEBHOOK_REQUIRED`) agar notifikasi tidak bocor ke aplikasi lain pada merchant yang sama.
3. **Pengabaian Aman untuk Order Non-WARISAN**: Webhook yang lolos verifikasi signature tetapi `order_id`-nya tidak berawalan `WARISAN-` atau tidak tercatat di `public.midtrans_payments` dikembalikan `200 { handled: false, ignored: true }` tanpa menyentuh tabel mana pun.

## 3. Alur Rekonsiliasi Otoritatif & Penanganan Pengecualian

1. **Callback Snap Bersifat Advisori**: Event `onSuccess`/`onPending`/`onClose` pada browser tidak pernah dipakai untuk menandai pembayaran lunas; browser hanya memicu `POST /api/v1/bookings/[id]/payment/sync` ke server.
2. **Verifikasi Ganda di Server**: Baik webhook (`POST /api/v1/payments/midtrans/webhook`) maupun sinkronisasi manual selalu memanggil Midtrans Status API (`GET /v2/{order_id}/status`), memverifikasi kesesuaian eksak `order_id`, `currency === "IDR"`, dan `gross_amount` (tanpa drift floating-point), lalu menjalankan RPC atomik `warisan_reconcile_midtrans_payment`.
3. **Pemetaan Status Provider**:
   - `settlement` / `capture` (`accept`) → `confirmed` (booking `confirmed` + terbitkan 1 e-tiket).
   - `capture` (`challenge`) → `review_required` (`fraud_challenge`, tanpa tiket).
   - `capture` (`deny`) / `deny` / `failure` → `failed` (booking dibatalkan).
   - `pending` → `pending`.
   - `cancel` → `cancelled`; `expire` → `expired`.
   - `refund` / `partial_refund` / `chargeback` → `refunded` (e-tiket yang masih `valid` otomatis dibatalkan).
4. **Anti-Regresi & Late Payment**:
   - Notifikasi usang (`pending`/`expire`/`cancel`) tidak dapat menurunkan status transaksi yang sudah `confirmed`.
   - Jika `settlement` tiba setelah masa tahan kursi 15 menit habis atau kuota sudah terisi, pembayaran tetap disimpan dan ditandai `review_required` (`late_payment_after_expiry` atau `capacity_unavailable`) tanpa menerbitkan tiket melebihi kapasitas.

## 4. Panduan Menjalankan Webhook HTTPS Lokal (Windows — Cloudflare Tunnel)

Untuk menjalankan verifikasi live Midtrans Sandbox + webhook nyata tanpa mengubah pengaturan global Dashboard Midtrans:

1. Pastikan `cloudflared` terpasang (`winget install --id Cloudflare.cloudflared`).
2. Jalankan Next.js lokal (`npm run dev` pada port `3000`).
3. Jalankan relay webhook dan tunnel di dua terminal PowerShell. Relay hanya meneruskan POST ke rute webhook Midtrans pada aplikasi lokal.
   ```powershell
   node scripts/midtrans-webhook-relay.mjs
   ```
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:3097 --protocol http2
   ```
4. Atur variabel berikut pada `.env.local` lalu restart server Next.js:
   ```env
   MIDTRANS_NOTIFICATION_URL=https://<subdomain-tunnel>.trycloudflare.com/api/v1/payments/midtrans/webhook
   ```
5. Lakukan simulasi pembayaran di halaman `/workshop/reservasi/[bookingId]` menggunakan metode Midtrans Sandbox Simulator, lalu verifikasi webhook masuk ke endpoint lokal, status berubah `confirmed`, e-tiket terbit, dan Mitra dapat melakukan check-in di `/mitra/workshop`.

Alamat Quick Tunnel berlaku selama proses tunnel berjalan. Jika alamat lama gagal diresolusi, mulai tunnel baru, perbarui `MIDTRANS_NOTIFICATION_URL`, dan buat checkout Sandbox baru agar Snap memakai alamat webhook terbaru.

Uji langsung QRIS pada 28 Desember 2026 menggunakan satu reservasi sintetis di Supabase Development. Simulator menampilkan `PAID`, dua notifikasi Midtrans diterima dengan HTTP 200, dan status provider tercatat `settlement` dengan metode `qris`. Webhook mengonfirmasi booking dan transaksi secara otomatis. API pemilik mengembalikan satu tiket berstatus `valid` dengan QR SVG. Akun dan reservasi sintetis dihapus setelah pengujian, sedangkan audit log tetap tersimpan.
