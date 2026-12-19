# Alur Kerja Verifikasi Mitra (Phase 7.14.3)

Dokumen ini mendefinisikan siklus end-to-end pengajuan dan verifikasi Mitra WARISAN antara User (Phase 7.12), Partner (Phase 7.13), dan Admin (Phase 7.14).

## 1. Siklus Status

1. **Pengajuan (User — Phase 7.12):** User mengajukan diri menjadi mitra melalui `/profil` -> `partners` (`status = 'pending'`), dokumen bukti diunggah ke bucket privat `partner-documents`, dan baris `partner_verifications` dibuat dengan `status = 'pending'`.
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
