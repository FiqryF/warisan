# Profile & Partner Application Policy (Phase 7.12.1 & 7.12.2)

## 1. Profil Saya (`/profil`)

### Atribut yang Dapat Diperbarui Pengguna

Mengacu pada `public.profiles` dan kebijakan `GRANT UPDATE (full_name, avatar_path, bio, portfolio_visibility, privacy_settings) ON public.profiles TO authenticated`:

- **Nama lengkap** (`full_name`)
- **Bio** (`bio`)
- **Foto profil** (`avatar_path` — dikelola melalui `/api/v1/profiles/me/avatar`)
- **Preferensi privasi & profil** (`privacy_settings` JSONB: `domicile`, `cultural_interests`, `email_notifications`)
- **Visibilitas portofolio** (`portfolio_visibility`: `private` secara default; hanya berubah ke `public` atas persetujuan eksplisit pengguna pada modul Portofolio Phase 7.10)

### Perlindungan Privilege & Anti-Self-Promotion

- Kolom `role` dan `status` tidak diberikan hak `SELECT` maupun `UPDATE` kepada peran browser `authenticated` (ditegakkan di tingkat PostgreSQL column-level privilege dan trigger `guard_profiles`).
- Formulir profil tidak menerima perubahan `role` atau `status`.
- Kebijakan autentikasi tetap mengikuti baseline WARISAN: email/password dan Google OAuth untuk User, tanpa 2FA/MFA.

### Kebijakan Foto Profil (`avatars-public`)

- Bucket: `avatars-public` (sesuai `STORAGE_POLICY_MATRIX.md`).
- Format yang diizinkan: **JPEG, PNG, WebP** — divalidasi melalui **magic bytes** di server (`validateAvatarMagicBytes`), bukan sekadar ekstensi atau header MIME.
- Batas ukuran maksimum: **2 MB** (`2.000.000` byte).
- Jalur penyimpanan terisolasi per pengguna: `<user_id>/<uuid>.<ext>`.
- Penggantian atau penghapusan foto profil membersihkan objek lama secara aman.

## 2. Pengajuan Menjadi Mitra Budaya (`/profil#pengajuan-mitra`)

- Pengguna terautentikasi dengan peran `user` dapat mengajukan diri sebagai Mitra Budaya melalui `POST /api/v1/partners/applications`.
- Pengajuan selalu disimpan dengan `partners.status = 'pending'` dan `partner_verifications.status = 'pending'`.
- **Tidak ada promosi peran otomatis**; perubahan status menjadi `verified` dan promosi peran hanya dilakukan melalui alur verifikasi Admin (Phase 7.14).
- Duplikasi pengajuan aktif ditolak dengan HTTP `409 Conflict`.
- Dokumen pendukung (PDF, JPEG, PNG; maks **5 MB**; validasi magic bytes) disimpan pada bucket privat `partner-documents` dan tidak pernah diekspos ke profil publik.

## 3. Profil Publik Pelaku Budaya (`/pelaku-budaya` & `/pelaku-budaya/[id]`)

- Hanya entri `partners` berstatus **`verified`** yang tampil pada direktori dan halaman detail publik.
- Pelaku budaya berstatus `pending`, `rejected`, atau `suspended` mengembalikan HTTP `404` pada rute publik.
- Data sensitif (`owner_id`, email/telepon pribadi, dokumen verifikasi, data keuangan) tidak pernah diproyeksikan ke respons publik.
- Label demonstrasi (`is_demo`) dipertahankan secara transparan untuk akun pelaku budaya demonstrasi.
