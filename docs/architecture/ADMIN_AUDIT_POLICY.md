# Kebijakan Audit Logs & Pengaturan Platform (Phase 7.14.12)

## 1. Audit Logs Administrasi (`/admin/audit-logs`)

- Seluruh tindakan administratif sensitif direkam melalui `recordAdminAuditLog` ke tabel `public.audit_logs`.
- **Sifat Append-Only (Immutability):**
  - Tabel `audit_logs` tidak memiliki grant `UPDATE` maupun `DELETE` bagi peran `authenticated` maupun `service_role` (diverifikasi langsung di Supabase Cloud Development: baik User maupun Admin terautentikasi diblokir oleh PostgreSQL saat mencoba menghapus `audit_logs`).
- **Tindakan yang Wajib Diaudit:**
  - Perubahan status akun pengguna (`admin_user_status_change`).
  - Akses Signed URL dokumen verifikasi mitra (`admin_partner_document_signed_url`).
  - Keputusan verifikasi/suspensi mitra (`admin_partner_verification_approve|reject|suspend`).
  - Moderasi Arsip Budaya, Materi Pembelajaran, Program Regenerasi, dan Workshop.
  - Intervensi validasi kompetensi (`admin_competency_*`).
  - Moderasi status ulasan (`admin_review_status_change`).
  - Penambahan, perubahan status/hak akses, dan re-ingestion AI Knowledge Base.
- **Sanitasi Data:** kata sandi reautentikasi, JWT, API key, dan rahasia server dilarang keras masuk ke payload `audit_logs`.

## 2. Pengaturan Platform Read-Only (`/admin/pengaturan`)

- Menampilkan ringkasan konfigurasi operasional non-sensitif: lingkungan aplikasi, kebijakan autentikasi (Email/Password + Google OAuth non-Admin, tanpa 2FA/MFA), mode Midtrans Snap Sandbox, provider & model AI aktif, batas rate limit, serta kebijakan privasi.
- Tidak menyediakan pengeditan rahasia maupun tampilan nilai variabel lingkungan rahasia (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `MIDTRANS_SERVER_KEY`).
