# Matriks Otorisasi Administrator (Phase 7.14)

Dokumen ini melengkapi `docs/architecture/AUTHORIZATION_MATRIX.md` dan `docs/architecture/PARTNER_AUTHORIZATION_MATRIX.md` untuk seluruh rute halaman `/admin/*` dan API `/api/v1/admin/*`.

## 1. Kebijakan Autentikasi Admin

- **Metode Login Wajib:** Email dan Kata Sandi (`password`). Login Google OAuth untuk akun Admin ditolak oleh kebijakan `current_auth_context` (`password_required`) sebagaimana ditetapkan dalam `ADMIN_PROVISIONING.md`.
- **Tanpa 2FA/MFA:** sesuai keputusan produk dan SDD yang disetujui, tidak ada 2FA/MFA; operasi sensitif menggunakan **reautentikasi kata sandi Admin** (`verifyAdminReauthPassword`).
- **Akun Admin Resmi Terlindungi:** `warisanusantaralch@gmail.com` tidak dapat ditangguhkan, dinonaktifkan, diturunkan perannya, atau dihapus melalui dasbor maupun API.

## 2. Matriks Akses Berdasarkan Peran

| Rute / Endpoint                                               | Guest             | User                      | Partner                   | Admin Aktif | Reauth Kata Sandi    | Audit Log |
| ------------------------------------------------------------- | ----------------- | ------------------------- | ------------------------- | ----------- | -------------------- | --------- |
| `/admin` & seluruh `/admin/*`                                 | Redirect `/masuk` | Redirect `/akses-ditolak` | Redirect `/akses-ditolak` | Izinkan     | Tidak                | Tidak     |
| `GET /api/v1/admin/overview`                                  | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `GET /api/v1/admin/users`                                     | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `PATCH /api/v1/admin/users/{id}/status`                       | `401`             | `403`                     | `403`                     | `200`       | **Wajib**            | **Wajib** |
| `GET /api/v1/admin/partners`                                  | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `GET /api/v1/admin/verifications/{id}/decision` (Signed Doc)  | `401`             | `403`                     | `403`                     | `200`       | Tidak                | **Wajib** |
| `POST /api/v1/admin/verifications/{id}/decision`              | `401`             | `403`                     | `403`                     | `200`       | **Wajib**            | **Wajib** |
| `GET /api/v1/admin/cultures`, `courses`, `programs`           | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `PATCH /api/v1/admin/cultures`, `courses`, `programs`         | `401`             | `403`                     | `403`                     | `200`       | Tidak (alasan wajib) | **Wajib** |
| `PATCH /api/v1/admin/competencies/{id}`                       | `401`             | `403`                     | `403`                     | `200`       | **Wajib**            | **Wajib** |
| `PATCH /api/v1/admin/reviews/{id}/status`                     | `401`             | `403`                     | `403`                     | `200`       | Tidak (alasan wajib) | **Wajib** |
| `GET /api/v1/admin/transactions`                              | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `GET /api/v1/admin/knowledge-sources`                         | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |
| `POST/PATCH /api/v1/admin/knowledge-sources` & `/ingest`      | `401`             | `403`                     | `403`                     | `200`/`201` | Tidak (alasan wajib) | **Wajib** |
| `GET /api/v1/admin/ai-monitoring`, `statistics`, `audit-logs` | `401`             | `403`                     | `403`                     | `200`       | Tidak                | Tidak     |

## 3. Pengaman Anti-Lockout & Privasi

- Admin dilarang menangguhkan atau menonaktifkan dirinya sendiri (`SELF_LOCKOUT_BLOCKED`).
- Admin dilarang menangguhkan atau menonaktifkan Admin aktif terakhir pada sistem (`LAST_ADMIN_PROTECTED`).
- Promosi atau demosi peran sewenang-wenang tidak dibuka pada formulir pengelolaan pengguna; promosi ke peran `partner` hanya terjadi secara atomik melalui keputusan verifikasi mitra yang sah.
- Dokumen verifikasi pada bucket privat `partner-documents` tidak pernah diekspos secara publik dan hanya diakses melalui Signed URL berdurasi **60 detik**.
