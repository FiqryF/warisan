# Supporting Features Test & Verification Report (Phase 7.12)

> **Tanggal Verifikasi**: 19 Desember 2026 WIB  
> **Lingkungan**: Windows, Next.js 16.5.1 (Turbopack), Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`), Branch `main`  
> **Hasil Akhir**: **PASS** (100% lulus di seluruh lapisan pengujian tanpa regresi)

## 1. Ringkasan Eksekusi Quality Gates

| Lapisan Pengujian                        | Perintah Aktual                           | Hasil                                                                                                        |
| ---------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **TypeScript Strict**                    | `npm run typecheck`                       | **PASS** (0 error)                                                                                           |
| **ESLint (Zero Warnings)**               | `npm run lint`                            | **PASS** (0 error, 0 warning)                                                                                |
| **Prettier Format Check**                | `npm run format:check`                    | **PASS** (seluruh berkas terformat)                                                                          |
| **OpenAPI 3.1 Validation**               | `npm run auth:openapi`                    | **PASS** (**74** operasi tervalidasi: 56 existing + 18 Phase 7.12)                                           |
| **Unit & Integration Tests (Vitest)**    | `npm test`                                | **PASS** (**20/20** file, **143/143** tes: 126 existing + 17 Phase 7.12)                                     |
| **Live Supabase Cloud Dev Verification** | `node scripts/verify-supporting-live.mjs` | **PASS** (**6/6** skenario DB + Storage + RLS live, 0 sisa data uji)                                         |
| **Production Build**                     | `npm run build`                           | **PASS** (kompilasi bersih, 66 halaman statis/dinamis + seluruh route handlers)                              |
| **Playwright E2E & WCAG 2.2 AA**         | `npx playwright test --reporter=list`     | **PASS** (**53/53** tes Chromium lulus; 0 pelanggaran Axe WCAG 2.2 AA; 0 overflow horizontal 390px & 1440px) |
| **Git Diff Hygiene**                     | `git diff --check`                        | **PASS** (0 whitespace error)                                                                                |

## 2. Rincian Pengujian Unit & Integrasi Baru (17 Tes)

- [`tests/unit/supporting-features.test.ts`](../../tests/unit/supporting-features.test.ts) (**11 tes**):
  - Validasi magic bytes avatar (JPEG/PNG/WebP diterima; spoofed SVG, kosong, > 2 MB ditolak).
  - Parsing preferensi profil (`domicile`, `cultural_interests`, `email_notifications`).
  - Validasi magic bytes dokumen mitra (PDF diterima; spoofed & > 5 MB ditolak) & skema `partnerApplicationSchema`.
  - Normalisasi kata kunci pencarian & validasi parameter `globalSearchQuerySchema`.
  - Skema bookmark, agregasi rating khusus `status = 'published'` (`computePublishedRatingAggregate`), dan validasi rating 1–5 + panjang komentar.
  - Penyematan tautan notifikasi internal aman (menolak `https://` dan `//`) serta pemformatan metode pembayaran aman (`formatSafePaymentMethod`).
- [`tests/integration/supporting-features-api.test.ts`](../../tests/integration/supporting-features-api.test.ts) (**6 tes**):
  - `POST/DELETE /api/v1/profiles/me/avatar` (upload, hapus, tolak cross-origin `403`).
  - `GET /api/v1/partners`, `GET /api/v1/partners/[id]` (`404` untuk tidak ditemukan/belum terverifikasi), `GET/POST /api/v1/partners/applications` (`201` berstatus `pending`).
  - `GET /api/v1/search` (pencarian global lintas fitur).
  - `GET/POST/DELETE /api/v1/bookmarks` & `DELETE /api/v1/bookmarks/[id]` (idempoten).
  - `GET/POST /api/v1/reviews` (`403` untuk booking belum selesai, `201` berstatus `pending` untuk booking selesai).
  - `GET /api/v1/notifications`, `PATCH /[id]/read`, `POST /read-all`, `GET /api/v1/transactions`, `GET /api/v1/transactions/[id]` (`404` lintas pengguna).

## 3. Verifikasi Live Supabase Cloud Development (`run da07d5dc`)

Dieksekusi melalui [`scripts/verify-supporting-live.mjs`](../../scripts/verify-supporting-live.mjs) menggunakan 2 akun terisolasi sementara (`@fixture.warisan.invalid`):

1. **Profil & Avatar**: Upload PNG ke `avatars-public`, update `profiles`, penolakan promosi peran `role = 'admin'` oleh column-level privilege & RLS PostgreSQL.
2. **Pelaku Budaya & Pengajuan Mitra**: Direktori publik menampilkan ≥ 8 mitra `verified`; mitra `pending` baru tersembunyi dari klien anon; dokumen PDF tersimpan privat di `partner-documents`.
3. **Bookmarks**: Simpan bookmark, penolakan duplikasi oleh partial unique index, isolasi lintas pengguna (`User B` melihat 0 baris milik `User A`), hapus bookmark.
4. **Reviews**: Reservasi via RPC `warisan_reserve_workshop_booking`, penolakan ulasan sebelum `status = 'completed'` oleh RLS `completed_booking_review`, penerimaan ulasan `status = 'pending'` setelah `completed`, penolakan duplikasi `UNIQUE (booking_id)`, dan isolasi ulasan `pending` dari `User B`.
5. **Notifications**: Penolakan `INSERT` langsung oleh `authenticated`, penyisipan oleh `service_role`, isolasi lintas pengguna, dan pembaruan `read_at` oleh pemilik.
6. **Transactions/Bookings**: Isolasi lintas pengguna (`User B` melihat 0 baris milik `User A`).
7. **Pembersihan**: 100% baris uji, objek Storage, dan kedua akun Auth sementara dihapus bersih (0 sisa data).

> **Temuan Nyata yang Diperbaiki Selama Verifikasi Live**: Eksekusi live mendeteksi bahwa enum `programs.type` untuk workshop pada database adalah `'experience'` (bukan `'workshop'`). Ketiga layanan terkait (`bookmarks`, `partners`, dan `search`) langsung diselaraskan ke `'experience'` sehingga seluruh workshop tampil akurat di pencarian global, profil pelaku budaya, dan koleksi tersimpan.

## 4. Bukti Visual Playwright E2E

Tersimpan di `test-results/phase-7-12-supporting-features/`:

- `01-profil-desktop.png`
- `02-pelaku-budaya-directory.png`
- `03-pelaku-budaya-detail.png`
- `04-pencarian-global.png`
- `05-koleksi-saya.png`
- `06-notifikasi.png`
- `07-riwayat-transaksi.png`
- `08-pencarian-mobile.png`
- `09-profil-mobile.png`
