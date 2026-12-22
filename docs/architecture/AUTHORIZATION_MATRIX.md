# Matriks otorisasi Phase 7.3

| Akses                               | Tamu                  | User aktif              | Partner aktif terverifikasi | Admin aktif           |
| ----------------------------------- | --------------------- | ----------------------- | --------------------------- | --------------------- |
| Konten publik                       | Diizinkan             | Diizinkan               | Diizinkan                   | Diizinkan             |
| `/masuk`                            | Formulir bersama      | Dialihkan ke `/beranda` | Dialihkan ke `/mitra`       | Dialihkan ke `/admin` |
| `/beranda`                          | Dialihkan ke `/masuk` | Diizinkan               | Ditolak                     | Ditolak               |
| `/profil`                           | Dialihkan ke `/masuk` | Profil sendiri          | Profil sendiri              | Profil sendiri        |
| `/mitra`                            | Dialihkan ke `/masuk` | Ditolak                 | Diizinkan                   | Ditolak               |
| `/admin`                            | Dialihkan ke `/masuk` | Ditolak                 | Ditolak                     | Diizinkan             |
| GET dan PATCH `/api/v1/profiles/me` | 401                   | Milik sendiri           | Milik sendiri               | Milik sendiri         |

Akun belum terkonfirmasi ditolak saat login. Akun suspended/deactivated dan Partner tanpa status verified serta catatan approved ditolak, termasuk ketika status berubah sesudah login. Halaman menampilkan `/akses-ditolak`; API memakai 403 untuk sesi dengan status atau izin yang ditolak. API pendaftaran, login, dan pemulihan dapat dibuka tamu dari origin aplikasi. Reset membutuhkan sesi pemulihan khusus dan bukti pemulihan berumur pendek. Logout mengakhiri sesi lokal dan bersifat idempoten.

RLS serta privilese kolom tetap berlaku untuk pembacaan dan pembaruan profil. REST hanya menerima `full_name`, `bio`, `avatar_path`, `portfolio_visibility`, dan `privacy_settings.show_portfolio`. Hak Partner dan Admin diverifikasi di server untuk setiap akses terlindungi. Onboarding Partner, persetujuan berkas, dan dasbor mengikuti Phase 7.13–7.14. Rincian kebijakan data ada pada [matriks RLS](RLS_POLICY_MATRIX.md).

Undangan administrator membuat profil awal berperan User. Hak Admin baru berlaku setelah pemilik membuktikan akses inbox, menetapkan kata sandi, dan menyetujui promosi terpisah untuk ID yang diverifikasi. Lihat [prosedur provisioning administrator](ADMIN_PROVISIONING.md).

## Aturan tambahan Google OAuth

| Sesi                                                                                          | Hasil                                                                                                         |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| User Google dengan persetujuan belum lengkap                                                  | Halaman privat mengalihkan ke `/lengkapi-pendaftaran`, API profil memberi 403, dan RLS membatasi data privat. |
| User aktif dengan persetujuan lengkap                                                         | Masuk ke `/beranda`, termasuk saat kembali dengan Google.                                                     |
| Partner aktif terverifikasi dengan identitas Google yang sah                                  | Masuk ke `/mitra`; otorisasi tetap memerlukan status verified dan verifikasi approved.                        |
| Admin dengan sesi aktif berbasis kata sandi                                                   | Masuk ke `/admin` dengan hak sesuai database.                                                                 |
| Sesi Admin tanpa bukti kata sandi                                                             | Akses Admin ditolak di server dan RLS. Database juga mencegah pembentukan identitas Google pada akun Admin.   |
| Akun suspended atau deactivated, Partner belum terverifikasi, atau identitas Google tidak sah | Akses privat ditolak.                                                                                         |

Logout tersedia dari formulir persetujuan dan halaman privat. [DD-010](DESIGN_DECISIONS.md#dd-010)

## Phase 7.14.1 dan DD-022

[Pengelolaan sesi](SESSION_MANAGEMENT.md) berlaku sebelum akses privat User, Partner dan Admin. Batas 120 menit diperiksa juga oleh RPC dan kebijakan restriktif. Migrasi 20261222010100_session_idle.sql menambah tabel privat dan 35 kebijakan publik serta satu kebijakan Storage. Total Development kini 104 kebijakan pada skema public dan 9 pada Storage. [Laporan uji](SESSION_SECURITY_TEST_REPORT.md).
