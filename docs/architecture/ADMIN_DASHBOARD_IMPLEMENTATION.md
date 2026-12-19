# Implementasi Dashboard Admin (Phase 7.14)

- **Tanggal Penyelesaian:** 19 Desember 2026 WIB
- **Status:** COMPLETED — PASS
- **Lingkup:** 12 kelompok pekerjaan administratif (`7.14.1`–`7.14.12`) pada arsitektur Modular Monolith Next.js App Router + Supabase PostgreSQL.
- **Strategi:** `FUNCTIONALITY FIRST, UI POLISH LATER` (DD-013, revisi peta jalan DD-015 — penyempurnaan visual penuh dijadwalkan pada Phase 7.15).

## 1. Struktur Modul & Rute

### A. Shell & Navigasi Admin

- `src/app/admin/layout.tsx`: dilindungi `requirePageAccount("admin")` (memastikan sesi aktif berbasis email/kata sandi, `account_status === "active"`, `role === "admin"`).
- `src/config/admin-navigation.ts`: konfigurasi 14 rute administratif lintas kategori (Ringkasan, Pengguna & Mitra, Moderasi Konten, Operasi & AI, Analitik & Tata Kelola).
- `src/components/navigation/admin-navigation.tsx`: sidebar desktop, header responsif, serta navigasi bawah mobile terisolasi (`aria-label="Navigasi admin mobile"`, tidak menggunakan kelas `.user-bottom-nav`).

### B. Halaman Admin (`src/app/admin/*`)

1. `/admin` — Ringkasan Dasbor Admin (`7.14.1`)
2. `/admin/pengguna` — Pengelolaan Pengguna (`7.14.2`)
3. `/admin/mitra` — Verifikasi & Pengelolaan Mitra (`7.14.3`)
4. `/admin/budaya` — Pengelolaan & Moderasi Arsip Budaya (`7.14.4`)
5. `/admin/pembelajaran` — Moderasi Materi Pembelajaran (`7.14.5`)
6. `/admin/kegiatan` — Moderasi Program Regenerasi & Workshop (`7.14.6`)
7. `/admin/kompetensi` — Pengawasan Evaluasi & Kompetensi (`7.14.7`)
8. `/admin/ulasan` — Moderasi Ulasan & Laporan (`7.14.8`)
9. `/admin/transaksi` — Pengawasan Transaksi Sandbox (`7.14.9`)
10. `/admin/knowledge-base` — AI Knowledge Base (`7.14.10`)
11. `/admin/ai-monitoring` — Pemantauan Asisten Budaya AI (`7.14.10`)
12. `/admin/statistik` — Statistik & Dampak Platform (`7.14.11`)
13. `/admin/audit-logs` — Audit Logs Administrasi (`7.14.12`)
14. `/admin/pengaturan` — Pengaturan & Kebijakan Operasional Platform (`7.14.12`)

### C. Lapisan Domain & Server (`src/features/admin-dashboard/*`)

- `schemas.ts`: skema validasi Zod, mesin transisi status publikasi (`canAdminTransitionPublication`), perlindungan akun Admin resmi (`warisanusantaralch@gmail.com`), serta validasi URL sumber AI HTTPS anti-SSRF (`validateKnowledgeSourceUrl`).
- `server/guard.ts`: `requireAdminApi`, `verifyAdminReauthPassword` (reautentikasi kata sandi tanpa 2FA/MFA sesuai SDD), dan `recordAdminAuditLog` (append-only, bebas rahasia).
- `server/overview.ts`: agregasi metrik aktual platform, statistik lintas periode (`all`, `30d`, `90d`), audit logs, dan ringkasan konfigurasi non-sensitif.
- `server/users-partners.ts`: direktori pengguna, perubahan status akun terlindungi, antrean verifikasi mitra, Signed URL dokumen 60 detik, dan keputusan verifikasi mitra atomik.
- `server/moderation.ts`: moderasi Arsip Budaya, Materi Pembelajaran, Program Regenerasi, dan Workshop menggunakan `ctx.client` (authenticated Admin SSR client) agar mengeksekusi RLS `admin_moderation` / `program_owner_edit` dan trigger `warisan_private.guard_publication()` secara sah.
- `server/operations.ts`: pengawasan evaluasi & kompetensi, moderasi status ulasan tanpa mengubah teks pengguna, pemantauan transaksi read-only Midtrans Sandbox, pengelolaan `knowledge_sources` + re-ingestion embedding Gemini 768 dimensi via `warisan_replace_knowledge_chunks`, serta AI monitoring berbasis metadata.

### D. Kontrak REST API (`/api/v1/admin/*`)

Sebanyak **17 Route Handler** dan **22 operasi OpenAPI 3.1** didokumentasikan pada `docs/api/admin.openapi.yaml` (total kontrak platform tervalidasi: **113 operasi**).

## 2. Integrasi Database & Temuan Verifikasi Live

- **Zero migrasi tambahan:** seluruh 12 kelompok fitur berjalan di atas baseline 37 tabel, 59 foreign keys internal, 69 kebijakan RLS, 12 bucket Storage, dan 14 migrasi.
- **Temuan verifikasi live Supabase:**
  1. Constraint `partner_verifications_check` mewajibkan `reviewer_id` dan `reviewed_at` terisi saat status berubah ke `approved` atau `rejected`.
  2. Trigger `warisan_private.guard_publication()` pada tabel berstatus publikasi memanggil `warisan_private.is_admin()` dalam konteks `SECURITY INVOKER`; oleh karena itu moderasi status `cultures`, `culture_locations`, `culture_sources`, `courses`, `lessons`, dan `programs` dieksekusi menggunakan `ctx.client` (sesi Admin terautentikasi) yang memiliki izin `EXECUTE` dan kebijakan RLS `admin_moderation` / `program_owner_edit`.
  3. Untuk `knowledge_sources`, pembaruan non-status (`rights_metadata.ai_allowed`) berjalan langsung; bila di fase mendatang diperlukan pembuatan atau transisi `status` `knowledge_sources` lewat PostgREST `service_role`, diperlukan persetujuan migrasi 1 baris `GRANT EXECUTE ON FUNCTION warisan_private.is_admin() TO service_role`.
