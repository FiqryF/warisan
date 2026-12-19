# Supporting Features Implementation (Phase 7.12)

> **Status**: Implemented & Verified (Phase 7.12 — Supporting Features)  
> **Arsitektur**: Modular Monolith (Next.js App Router, TypeScript strict, Supabase PostgreSQL, RLS, Supabase Storage)  
> **Skema Database**: Memanfaatkan 100% tabel, constraint, indeks unik parsial, RLS policy, dan bucket Storage existing (0 migrasi destruktif / 0 tabel baru).

## 1. Ringkasan Modul Phase 7.12

Phase 7.12 melengkapi tujuh kelompok fitur pendukung di seluruh ekosistem WARISAN tanpa menduplikasi modul inti yang telah lulus pada fase sebelumnya:

| Sub-lingkup | Fitur                         | Rute UI Utama                                                | Endpoint REST API (`/api/v1`)                                                                  | Modul Fitur (`src/features/`) |
| ----------- | ----------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------- |
| **7.12.1**  | Profil Saya & Pengajuan Mitra | `/profil`                                                    | `GET/PATCH /profiles/me`, `POST/DELETE /profiles/me/avatar`, `GET/POST /partners/applications` | `profile`, `partners`, `auth` |
| **7.12.2**  | Profil Pelaku Budaya          | `/pelaku-budaya`, `/pelaku-budaya/[id]`                      | `GET /partners`, `GET /partners/[id]`                                                          | `partners`                    |
| **7.12.3**  | Pencarian & Filter Global     | `/pencarian`                                                 | `GET /search`                                                                                  | `search`                      |
| **7.12.4**  | Koleksi Saya (Bookmarks)      | `/tersimpan` + tombol di detail Budaya, Regenerasi, Workshop | `GET/POST/DELETE /bookmarks`, `DELETE /bookmarks/[id]`                                         | `bookmarks`                   |
| **7.12.5**  | Ulasan & Penilaian            | Bagian Ulasan di `/workshop/[slug]` & `/pelaku-budaya/[id]`  | `GET/POST /reviews`                                                                            | `reviews`                     |
| **7.12.6**  | Sistem Notifikasi             | `/notifikasi` + lonceng topbar `NotificationBellMenu`        | `GET /notifications`, `PATCH /notifications/[id]/read`, `POST /notifications/read-all`         | `notifications`               |
| **7.12.7**  | Riwayat Transaksi             | `/transaksi`, `/transaksi/[id]`                              | `GET /transactions`, `GET /transactions/[id]`                                                  | `transactions`                |

## 2. Integrasi Lintas Fitur

- **Navigasi Pengguna (`src/components/navigation/user-navigation.tsx`)**:
  - Topbar mengganti dropdown statis notifikasi dengan `<NotificationBellMenu />` live yang menampilkan jumlah belum dibaca, daftar singkat, aksi tandai terbaca, dan tautan ke `/notifikasi`.
  - Menu pencarian cepat topbar menambahkan tautan langsung **Pencarian Global** (`/pencarian`) dengan meneruskan kata kunci aktif tanpa mengganggu pencarian cepat Arsip Budaya.
  - Dropdown akun kini menyediakan akses langsung ke **Profil Saya** (`/profil`), **Pelaku Budaya** (`/pelaku-budaya`), **Riwayat Transaksi** (`/transaksi`), dan **Daftar Mitra Budaya** (`/profil#pengajuan-mitra`).
- **Tombol Koleksi (`<BookmarkButton />`)**:
  - Disematkan pada halaman detail Arsip Budaya (`/arsip-budaya/[slug]`), Program Regenerasi (`/regenerasi/[slug]`), dan Workshop (`/workshop/[slug]`) untuk pengguna terautentikasi.
  - Halaman publik tamu (`/budaya/[slug]`) tetap bebas autentikasi tanpa mutasi bookmark.
- **Ulasan & Tautan Pelaku Budaya**:
  - Halaman detail Workshop (`/workshop/[slug]`) menautkan nama penyelenggara ke `/pelaku-budaya/[id]` dan menampilkan `<ProgramReviewsSection />` (agregasi rating hanya dari ulasan berstatus `published`, serta formulir ulasan hanya bila pengguna memiliki booking berstatus `completed` yang belum diulas).
- **Hook Notifikasi Sistem (`createSystemNotification`)**:
  - Dipicu secara idempoten dari server pada pendaftaran Program Regenerasi, keputusan mentor, evaluasi/penyelesaian kompetensi, reservasi workshop (gratis & berbayar), rekonsiliasi pembayaran Midtrans Sandbox (`paid`, `expired`, `failed`/`cancelled`), pengajuan Mitra Budaya, dan pengiriman ulasan.

## 3. Kontrak API & Validasi

Seluruh 18 operasi REST baru didokumentasikan pada [`docs/api/supporting-features.openapi.yaml`](../api/supporting-features.openapi.yaml) dan tervalidasi oleh `npm run auth:openapi` bersama 56 operasi fase sebelumnya (total **74 operasi OpenAPI 3.1 tervalidasi**).

## 4. Keterkaitan Fase Berikutnya

- Moderasi ulasan (`pending` → `published`/`rejected`) dan persetujuan pengajuan Mitra Budaya (`pending` → `verified`/`rejected`) dikelola oleh Admin pada **Phase 7.14 — Admin Dashboard**.
- Pengelolaan penuh profil dan program oleh Mitra dikelola pada **Phase 7.13 — Partner Dashboard**.
- Penyempurnaan visual dan animasi menyeluruh dijadwalkan pada **Phase 7.15 — UI/UX Refinement & Visual Finalization** (DD-016), diikuti **Phase 7.16 — System Integration & Finalization**.
