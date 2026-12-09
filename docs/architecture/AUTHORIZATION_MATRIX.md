# Matriks otorisasi Phase 7.3

| Akses                               | Tamu                  | User aktif             | Partner aktif terverifikasi | Admin aktif           |
| ----------------------------------- | --------------------- | ---------------------- | --------------------------- | --------------------- |
| Konten publik                       | Diizinkan             | Diizinkan              | Diizinkan                   | Diizinkan             |
| `/masuk`                            | Formulir bersama      | Dialihkan ke `/profil` | Dialihkan ke `/mitra`       | Dialihkan ke `/admin` |
| `/profil`                           | Dialihkan ke `/masuk` | Profil sendiri         | Profil sendiri              | Profil sendiri        |
| `/mitra`                            | Dialihkan ke `/masuk` | Ditolak                | Diizinkan                   | Ditolak               |
| `/admin`                            | Dialihkan ke `/masuk` | Ditolak                | Ditolak                     | Diizinkan             |
| GET dan PATCH `/api/v1/profiles/me` | 401                   | Milik sendiri          | Milik sendiri               | Milik sendiri         |

Akun belum terkonfirmasi ditolak saat login. Akun suspended/deactivated dan Partner tanpa status verified serta catatan approved ditolak, termasuk ketika status berubah sesudah login. Halaman menampilkan `/akses-ditolak`; API memakai 403 untuk sesi dengan status atau izin yang ditolak. API pendaftaran, login, dan pemulihan dapat dibuka tamu dari origin aplikasi. Reset membutuhkan sesi pemulihan khusus dan bukti pemulihan berumur pendek. Logout mengakhiri sesi lokal dan bersifat idempoten.

RLS serta privilese kolom tetap berlaku untuk pembacaan dan pembaruan profil. REST hanya menerima `full_name`, `bio`, `avatar_path`, `portfolio_visibility`, dan `privacy_settings.show_portfolio`. Hak Partner dan Admin diverifikasi di server untuk setiap akses terlindungi. Onboarding Partner, persetujuan berkas, dan dasbor mengikuti Phase 7.13–7.14. Rincian kebijakan data ada pada [matriks RLS](RLS_POLICY_MATRIX.md).

Undangan administrator membuat profil awal berperan User. Hak Admin baru berlaku setelah pemilik membuktikan akses inbox, menetapkan kata sandi, dan menyetujui promosi terpisah untuk ID yang diverifikasi. Lihat [prosedur provisioning administrator](ADMIN_PROVISIONING.md).
