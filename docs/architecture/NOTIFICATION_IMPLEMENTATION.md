# Notification System Implementation (Phase 7.12.6)

## 1. Arsitektur Notifikasi In-App

- **Penyimpanan**: Tabel `public.notifications` pada Supabase PostgreSQL.
- **Kontrol Akses (RLS)**:
  - Peran `authenticated` hanya dapat `SELECT` dan `UPDATE (read_at)` pada baris miliknya sendiri (`user_id = auth.uid()`).
  - Peran `authenticated` **dilarang** melakukan `INSERT` langsung ke `public.notifications`.
  - Seluruh notifikasi sistem dibuat secara server-only melalui `createSystemNotification(...)` menggunakan privileged client (`service_role`).
- **Deduplikasi**: `createSystemNotification` memeriksa kecocokan penerima, tipe, judul, dan pesan termasuk tautannya dalam jendela 10 menit. Panggilan berulang berurutan memakai baris yang sama. Dua pesanan berbeda dapat menghasilkan notifikasi dengan judul sama. Pemeriksaan sebelum insert tidak memberi jaminan atomik untuk panggilan serentak.
- **Keamanan Tautan Aksi**: Tautan internal disematkan dengan validator `embedNotificationLink` yang hanya menerima path relatif internal (`/transaksi`, `/aktivitas`, `/workshop/...`, dll.) dan menolak URL eksternal (`https://...`) atau protocol-relative (`//...`).

## 2. Peristiwa Bisnis yang Memicu Notifikasi Nyata

| Jenis (`type`)                                          | Sumber Peristiwa Server                                                            | Tautan Tujuan                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `regeneration_applied`                                  | Pendaftaran Program Regenerasi (`submitProgramApplicationForUser`)                 | `/regenerasi/aplikasi/[id]`                            |
| `regeneration_decision`                                 | Keputusan mentor/mitra (`decideApplicationForPartner`)                             | `/regenerasi/aplikasi/[id]`                            |
| `regeneration_evaluated` / `regeneration_completed`     | Evaluasi mentor & penyelesaian kompetensi (`recordEvaluationForMentor`)            | `/portofolio` atau `/regenerasi/aplikasi/[id]`         |
| `booking_created` / `payment_pending` / `ticket_issued` | Pembuatan reservasi workshop gratis atau berbayar (`createWorkshopBookingForUser`) | `/workshop/tiket/[id]` atau `/workshop/reservasi/[id]` |
| `payment_paid` / `payment_expired` / `payment_failed`   | Rekonsiliasi Midtrans Sandbox (`reconcileOrderWithMidtransStatus`)                 | `/workshop/reservasi/[id]`                             |
| `partner_applied`                                       | Pengajuan menjadi Mitra Budaya (`submitPartnerApplication`)                        | `/profil#pengajuan-mitra`                              |
| `review_submitted`                                      | Pengiriman ulasan kegiatan (`createVerifiedReview`)                                | `/aktivitas`                                           |

## 3. Antarmuka & Endpoint API

- **Topbar Bell (`NotificationBellMenu`)**: Memuat ringkasan notifikasi dan jumlah belum dibaca, mendukung tandai terbaca per item, serta tautan ke pusat notifikasi.
- **Pusat Notifikasi (`/notifikasi`)**: Menampilkan daftar notifikasi, tab filter **Semua** dan **Belum Dibaca**, tombol **Tandai Semua Terbaca**, dan navigasi langsung ke halaman terkait.
- **Endpoint REST**:
  - `GET /api/v1/notifications?filter=all|unread&page=1&page_size=20`
  - `PATCH /api/v1/notifications/[id]/read`
  - `POST /api/v1/notifications/read-all`

## 4. Catatan Operasional & Batasan Jujur (Phase 7.12)

- **Pengingat Terjadwal (Scheduled Reminders)**: Pengingat otomatis berbasis waktu (misalnya H-1 sebelum sesi workshop dimulai) memerlukan background scheduler / cron worker (seperti Vercel Cron atau Supabase pg_cron) yang tidak aktif pada runtime request-response lokal. Tidak ada timer browser palsu yang disimulasikan; infrastruktur cron pengingat dijadwalkan pada tahap integrasi operasional / deployment.
- **Email Transaksional Non-Auth**: Gmail SMTP yang telah terkonfigurasi pada Supabase Auth digunakan untuk email autentikasi (konfirmasi akun & pemulihan sandi). Pengiriman email transaksional non-auth (mis. salinan notifikasi reservasi/mitra ke email) belum diaktifkan pada Phase 7.12; preferensi `email_notifications` sudah disimpan pada `profiles.privacy_settings` sebagai persiapan integrasi pengirim email transaksional di fase lanjutan.
