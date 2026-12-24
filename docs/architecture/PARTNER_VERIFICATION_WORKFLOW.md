# Alur Kerja Verifikasi Mitra (Phase 7.14.3)

Dokumen ini mendefinisikan siklus end-to-end pengajuan dan verifikasi Mitra WARISAN antara User (Phase 7.12), Partner (Phase 7.13), dan Admin (Phase 7.14).

## 1. Siklus Status

1. **Pengajuan melalui Profil.** Route Handler memverifikasi akun dan sesi, lalu layanan server memakai ID pemilik dari akun tersebut. Jika dokumen dilampirkan, layanan memvalidasi isi dan mengunggah ke bucket privat `partner-documents`. Pengajuan dan antrean verifikasi disimpan dengan status `pending`. Dua pengiriman paralel untuk putaran yang sama memakai primary key yang sama. Jika pembuatan antrean terputus setelah data Mitra tersimpan, pemilik dapat melanjutkan pengajuan yang sama. Respons status hanya menunjukkan apakah dokumen tersedia.
2. **Pemeriksaan Dokumen (Admin — Phase 7.14):** Admin membuka `/admin/mitra` dan meminta Signed URL sementara (berlaku 60 detik) melalui `GET /api/v1/admin/verifications/{id}/decision`. Setiap akses dokumen dicatat di `audit_logs`.
3. **Keputusan Administratif (Admin — Phase 7.14):** Admin mengirimkan `POST /api/v1/admin/verifications/{id}/decision` dengan **reautentikasi kata sandi Admin** dan **alasan administratif wajib**:
   - **`approve`:**
     - Memperbarui `partner_verifications` secara kondisional (`WHERE id = :id AND status = 'pending'`) menjadi `status = 'approved'`, `reviewer_id = admin.id`, `reviewed_at = now()` (menolak keputusan ganda dengan `409 DUPLICATE_DECISION`).
     - Memperbarui `partners.status = 'verified'`.
     - Memperbarui `profiles.role = 'partner'` (untuk akun non-Admin).
     - Mengirim notifikasi sistem ke pemohon menuju `/mitra`.
     - Mencatat `audit_logs`.
   - **`reject`:**
     - Memperbarui `partner_verifications` menjadi `status = 'rejected'`, `reviewer_id = admin.id`, `reviewed_at = now()`.
     - Memperbarui `partners.status = 'rejected'`.
     - Peran pengguna tetap `user`.
     - Mengirim notifikasi dengan alasan penolakan.
     - Mencatat `audit_logs`.
   - **`suspend`:**
     - Memperbarui `partners.status = 'suspended'` (menonaktifkan publikasi baru dan menyembunyikan profil mitra dari katalog publik).
     - Mengirim notifikasi dan mencatat `audit_logs`.

## 2. Verifikasi Lintas Peran Live

Telah diverifikasi langsung pada Supabase Cloud Development melalui `scripts/verify-admin-dashboard-live.mjs` (Lifecycle A): pengajuan user -> unggah `partner-documents` -> pembuatan Signed URL -> persetujuan atomik -> visibilitas publik `partners.status = 'verified'` untuk `anon`, diikuti pembersihan total (0 sisa data).

Pada perbaikan Profil, request lama menghasilkan HTTP 503 dengan SQLSTATE `42501`. Klien User mencoba menulis `partners.status` dan membaca kolom privat yang tidak diberikan kepada peran tersebut. Pemeriksaan TLS juga menemukan bahwa keputusan Admin memerlukan `reviewer_id` dan waktu tinjauan pada baris verifikasi. Akses kolom, RLS sesi, dan bucket privat dipertahankan.

Uji browser dengan akun sintetis mengonfirmasi pengajuan dengan dan tanpa berkas, penolakan format dan ukuran berkas, satu keberhasilan untuk dua pengajuan paralel, kemunculan antrean Admin, unduhan melalui tautan bertanda tangan khusus Admin, persetujuan dan penolakan, penolakan keputusan kedua, akses Mitra dari sesi yang masih aktif, notifikasi, pemulihan pengajuan dengan antrean yang belum tersimpan, dan HTTP 401 setelah sesi idle. Pembersihan akun Auth, profil, pengajuan, verifikasi, notifikasi, dan objek Storage diverifikasi untuk fixture. Audit append-only tetap tersimpan sesuai kebijakan.
