# Partner Authorization & Isolation Matrix (Phase 7.13)

## 1. Kontrol Akses Berdasarkan Peran & Status Verifikasi

| Aktor                                       | `/mitra` & Sub-rute                                | `/api/v1/partner/*`                  | Mutasi Data Mitra Lain         | Persetujuan Verifikasi / Publikasi                                           |
| ------------------------------------------- | -------------------------------------------------- | ------------------------------------ | ------------------------------ | ---------------------------------------------------------------------------- |
| **Tamu (Guest)**                            | Redirect `/masuk`                                  | `401 UNAUTHENTICATED`                | Ditolak                        | Ditolak                                                                      |
| **User Aktif**                              | Redirect `/akses-ditolak`                          | `403 FORBIDDEN`                      | Ditolak                        | Ditolak                                                                      |
| **Partner Pending / Rejected / Suspended**  | Redirect `/akses-ditolak`                          | `403 PARTNER_UNVERIFIED`             | Ditolak                        | Ditolak (tidak bisa self-approve)                                            |
| **Partner Aktif Terverifikasi (Partner A)** | Diizinkan (hanya data Partner A)                   | Diizinkan (hanya resource Partner A) | Ditolak (`403` / RLS `0 rows`) | Ditolak (`draft` → `pending_review` saja; publikasi khusus Admin Phase 7.14) |
| **Admin Aktif**                             | Redirect `/akses-ditolak` (rute Admin di `/admin`) | Jalur Admin terpisah (Phase 7.14)    | Sesuai kebijakan Admin         | Wewenang moderasi Admin (Phase 7.14)                                         |

## 2. Lapisan Proteksi Keamanan

1. **Server Guard (`requireVerifiedPartnerApi`)**: Memeriksa sesi Supabase Auth, status akun aktif, `profile.role === "partner"`, dan baris `partners` milik `auth.uid()` berstatus `verified`.
2. **PostgreSQL RLS & Column Privileges**:
   - `partners`: `own_partner_edit` hanya mengizinkan `UPDATE (name, type, description, contact_info)` milik sendiri; kolom `status` tidak dapat diubah.
   - `programs`, `program_sessions`, `program_milestones`: dibatasi oleh `my_verified_partner(partner_id)` dan `my_program(program_id)`; trigger memblokir transisi langsung ke `published`.
   - `transactions`: hanya `SELECT` untuk peserta/penyelenggara terkait (`can_read_booking`); tidak ada hak `INSERT`/`UPDATE` untuk mencegah pemalsuan status pembayaran.
3. **Kepemilikan Konten & Audit Trail**: Setiap pembuatan draf `cultures` dan `courses` dicatat pada `public.audit_logs` dengan `actor_id = profile.id` dan diverifikasi pada setiap permintaan `GET`/`PATCH`.
4. **Proteksi CSRF & Origin**: Seluruh endpoint mutasi (`POST`/`PATCH`) memvalidasi header `Origin` melalui `allowedOrigin(origin, appOrigin())`.
