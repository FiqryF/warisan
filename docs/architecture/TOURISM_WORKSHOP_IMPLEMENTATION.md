# Implementasi Cultural Tourism & Workshop (Phase 7.9)

Dokumen ini mencatat arsitektur implementasi **Katalog Workshop, Reservasi, Pembayaran Midtrans Snap Sandbox, E-Tiket QR, dan Check-in Mitra** pada aplikasi **WARISAN** (Phase 7.9) sesuai [PRD](../planning/PRD.md), [SDD](SDD.md), [DD-012](DESIGN_DECISIONS.md#dd-012), [DD-013](DESIGN_DECISIONS.md#dd-013), dan [DD-017](DESIGN_DECISIONS.md#dd-017).

## 1. Pemetaan Domain & Skema Database

Phase 7.9 memanfaatkan ulang struktur Group 04–06 yang sudah ada serta menambahkan ekstensi minimal yang disetujui pemilik proyek melalui [20261216020100_workshop_midtrans_ticketing.sql](../../supabase/migrations/20261216020100_workshop_midtrans_ticketing.sql) dan [20261216020200_fix_midtrans_rpc_column_qualification.sql](../../supabase/migrations/20261216020200_fix_midtrans_rpc_column_qualification.sql):

| Konsep Domain            | Tabel / Fungsi PostgreSQL                                         | Catatan Otoritas & Keamanan                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Katalog Workshop         | `public.programs` (`type = 'experience'`, `status = 'published'`) | Terhubung ke `public.cultures` dan `public.partners` (verified)                                                                                      |
| Jadwal & Kuota Sesi      | `public.program_sessions`                                         | Menyimpan `starts_at`, `ends_at`, `capacity`, `price`, lokasi ilustratif                                                                             |
| Reservasi Peserta        | `public.bookings` + `bookings_active_session_user_uidx`           | Penguncian kursi atomik `FOR UPDATE` lewat `warisan_reserve_workshop_booking`                                                                        |
| Transaksi Internal       | `public.transactions` (`payment_method = 'midtrans_snap'`)        | Mendukung status `pending`, `confirmed`, `failed`, `expired`, `cancelled`, `review_required`, `refund_pending`, `refunded`                           |
| Status Provider Midtrans | `public.midtrans_payments` (RLS aktif)                            | Menyimpan `provider_order_id` (`WARISAN-*`), `snap_token`, `provider_status`, `fraud_status`, `exception_code`, `redacted_payload`                   |
| E-Tiket & QR Check-in    | `public.workshop_tickets` (RLS aktif)                             | 1 tiket per booking (`booking_id` UNIQUE), `ticket_code` (`WRS-XXXX-XXXX`), `qr_token_hash` SHA-256 (tanpa PII)                                      |
| Check-in Atomik Mitra    | `public.warisan_checkin_workshop_ticket`                          | Memverifikasi pemilik Mitra terverifikasi, jendela kehadiran `-2 jam..+1 jam`, status `valid`, dan menandai `used` + `bookings.status = 'completed'` |

## 2. Arsitektur Modul (`src/features/experiences`)

- [schemas.ts](../../src/features/experiences/schemas.ts) — Validasi Zod v4 ketat (`z.strictObject` menolak field palsu seperti `price`, `total_price`, `status`, `user_id`, dan membatasi `quantity: 1`).
- [engine.ts](../../src/features/experiences/engine.ts) — Logika domain murni: ekstraksi metadata workshop, pemformatan Rupiah, perhitungan ketersediaan sesi, pemetaan status provider Midtrans, verifikasi nominal eksak IDR, validasi jendela kehadiran DD-017, serta label status Bahasa Indonesia.
- [server/midtrans.ts](../../src/features/experiences/server/midtrans.ts) — Klien Midtrans Sandbox (`server-only`), verifikasi signature SHA-512 memakai `MIDTRANS_SIGNATURE_SECRET_KEY` + `timingSafeEqual`, derivasi token QR buram `WRSQR1.<hmac>`, dan redaksi payload.
- [server/api.ts](../../src/features/experiences/server/api.ts) — Pengaman autentikasi/peran, pemeriksaan Origin CSRF untuk mutasi browser, pembatasan ukuran body 16 KiB, dan envelope respons terstandar.
- [server/catalogue.ts](../../src/features/experiences/server/catalogue.ts) — Layanan data berbasis Supabase (katalog dengan pengayaan lokasi khusus `location_visibility = 'public'` mematuhi izin kolom RLS `program_sessions`, reservasi gratis/berbayar, inisialisasi & persistensi `snap_token` melalui RPC `SECURITY DEFINER` `warisan_init_midtrans_payment` untuk reuse idempoten, rekonsiliasi Status API, webhook, pembatalan belum bayar, e-tiket QR SVG via `qrcode`, serta daftar sesi & check-in Mitra).

## 3. Rute REST API & OpenAPI 3.1

Seluruh 12 operasi baru terdokumentasi dan tervalidasi pada [workshop.openapi.yaml](../api/workshop.openapi.yaml) (9 operasi) dan [payment.openapi.yaml](../api/payment.openapi.yaml) (3 operasi), sehingga total kontrak OpenAPI 3.1 WARISAN mencapai **45 operasi tervalidasi**:

- `GET /api/v1/workshops` & `GET /api/v1/workshops/[id]`
- `GET /api/v1/bookings`, `POST /api/v1/bookings`, `GET /api/v1/bookings/[id]`, `PATCH /api/v1/bookings/[id]`
- `POST /api/v1/bookings/[id]/payment` & `POST /api/v1/bookings/[id]/payment/sync`
- `POST /api/v1/payments/midtrans/webhook` (publik HTTPS tanpa cookie sesi, verifikasi SHA-512)
- `GET /api/v1/tickets/[id]`
- `GET /api/v1/partner/workshops` & `POST /api/v1/partner/workshops/checkin`

## 4. Rute Frontend & Integrasi Lintas Fitur

- **Pengguna**:
  - `/workshop` — Katalog berbasis basis data dengan pencarian, filter kategori/wilayah/biaya/ketersediaan, pengurutan, strip reservasi aktif, serta label `Workshop Demonstrasi` dan `Pembayaran Simulasi — Midtrans Sandbox`.
  - `/workshop/[slug]` — Detail workshop, tautan Arsip Budaya (mempertahankan DD-014 `Belum dinilai`), catatan keselamatan, referensi budaya, dan pemilih sesi real-time ([workshop-session-booking.tsx](../../src/features/experiences/components/workshop-session-booking.tsx)).
  - `/workshop/reservasi/[bookingId]` — Halaman checkout & status otoritatif ([booking-checkout-panel.tsx](../../src/features/experiences/components/booking-checkout-panel.tsx)) memuat `snap.js` Sandbox, sinkronisasi server, pembatalan belum bayar, dan pemberitahuan rekonsiliasi.
  - `/workshop/tiket/[ticketId]` — E-tiket responsif mobile-first dengan QR Code SVG server-side dan fallback kode manual `WRS-XXXX-XXXX`.
- **Mitra Terverifikasi**:
  - `/mitra/workshop` — Panel check-in minimal ([partner-workshop-checkin.tsx](../../src/features/experiences/components/partner-workshop-checkin.tsx)) dengan pemindai kamera `jsqr` + fallback input manual kode tiket dan tabel kehadiran peserta; ditautkan dari `/mitra`.
- **Integrasi Lintas Fitur**:
  - `/beranda` menampilkan pratinjau workshop berbasis basis data dan reservasi terbaru pengguna.
  - `/aktivitas` menampilkan riwayat reservasi & e-tiket workshop berdampingan dengan aktivitas Program Regenerasi.
  - `/arsip-budaya/[slug]` dan `/budaya/[slug]` menampilkan bagian **Workshop Budaya Terkait** tanpa mengubah status prioritas regenerasi DD-014.
  - Landing Page publik (`/`) mempertahankan baseline visual yang telah disetujui pemilik proyek pada Phase 7.5.
