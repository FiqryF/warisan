# Implementasi autentikasi Phase 7.3

Baseline sistem ialah [SDD Final v1.2](SDD.md) dan [PRD v1.1](../planning/PRD.md). Aplikasi memakai satu Supabase Auth email/kata sandi dan satu formulir `/masuk`. Rute tujuan ditentukan server dari `profiles`: User ke `/profil`, Partner terverifikasi ke `/mitra`, Admin ke `/admin`.

## Pendaftaran dan verifikasi

`POST /api/v1/auth/register` memvalidasi nama, email, konfirmasi kata sandi, pernyataan usia 18 tahun, serta persetujuan ketentuan dan privasi. Kata sandi baru untuk pendaftaran dan reset memakai 6–64 karakter dengan batas 72 byte UTF-8 sesuai [DD-007](DESIGN_DECISIONS.md#dd-007). Supabase membuat identitas, trigger database lama memberi profil User, dan trigger Phase 7.3 merekam dua persetujuan versi `development-v1` dalam transaksi yang sama. Payload publik memiliki daftar field yang diizinkan. Status akun, peran, dan verifikasi mitra dimiliki oleh database.

Templat WARISAN mengarahkan pengguna ke `GET /auth/callback` dengan `type` dan `token_hash`. GET memindahkan token ke cookie HttpOnly selama 10 menit dan menampilkan halaman konfirmasi. POST dengan origin aplikasi memvalidasi tautan ke Supabase; pemindai email yang hanya membuka GET tidak menghabiskan tautan. Tujuan dikunci dalam kode. Tautan yang ditolak memakai pesan generik.

## Sesi, pemulihan, dan profil

Supabase SSR menyimpan cookie HttpOnly, SameSite Lax, dan Secure pada HTTPS. Proxy mencoba menyegarkan sesi. Halaman dan API tetap memanggil Supabase Auth untuk identitas, lalu meminta fungsi `current_auth_context()` dengan JWT pengguna untuk memastikan sesi aktif dan mengambil status, peran, serta persetujuan Partner. Fungsi hanya mengembalikan konteks pemanggil. Keluar mencabut sesi lokal. Konfirmasi email berakhir tanpa memulai login aplikasi.

Pemulihan memakai sesi Supabase terisolasi. Setelah tautan diverifikasi, server menerbitkan bukti pemulihan sementara yang terikat pada ID pengguna dan sesi, berlaku 10 menit. Reset membutuhkan kedua bukti. Setelah kata sandi tersimpan, sesi pengguna dicabut dan pengguna harus masuk kembali.

Permintaan yang mengubah keadaan memakai origin yang sama. REST membatasi JSON hingga 8 KiB, mengembalikan status dan ID permintaan, dan memakai pesan yang telah ditetapkan. Profil memakai RLS dan allowlist field, termasuk kepemilikan path avatar. Privileged client hanya digunakan dari modul server untuk menyimpan reservasi percobaan. Login dibatasi 5 kali per menit per identitas maupun IP; pendaftaran, pemulihan, dan pengiriman ulang masing-masing 3 kali dalam lima menit. PostgreSQL menserialkan reservasi dan mencatat HMAC identitas/IP melalui kolom audit yang sudah ada. Saat alamat tepercaya tidak tersedia, permintaan berbagi satu bucket IP. Pengaturan laju Supabase tetap berlaku pada layanan Auth. Kelola `AUTH_FLOW_SECRET` sebagai rahasia server yang stabil per lingkungan.

Lihat [matriks otorisasi](AUTHORIZATION_MATRIX.md), [konfigurasi penyedia](AUTH_PROVIDER_CONFIGURATION.md), dan [kontrak OpenAPI](../api/authentication.openapi.yaml).

CAPTCHA berbasis risiko dijadwalkan pada Phase 7.15 sebelum pendaftaran publik dirilis, sesuai [DD-008](DESIGN_DECISIONS.md#dd-008). Token opsional sudah diteruskan oleh server ketika diberikan. Integrasi widget, pilihan provider, dan pengujian penolakan bot termasuk dalam lingkup fase tersebut.
