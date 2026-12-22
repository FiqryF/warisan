# Implementasi autentikasi Phase 7.3

## Pendaftaran dan akses Google

Tombol pada `/masuk` dan `/daftar` memulai `signInWithOAuth` dengan provider Google, pemilih akun, PKCE, dan hanya scope `openid email profile`. Callback `/auth/callback` memisahkan penukaran kode OAuth dari konfirmasi email, undangan, dan recovery. Verifier disimpan di cookie HttpOnly terpisah. Setelah penukaran kode dan pemeriksaan identitas serta otorisasi, aplikasi menyimpan sesi Supabase SSR. Token Google dibuang.

Trigger profil yang ada memberi peran User kepada pendaftar Google baru. Untuk email Google terverifikasi, `/lengkapi-pendaftaran` meminta pengguna menyatakan usia minimal 18 tahun dan secara eksplisit menyetujui ketentuan serta privasi. RPC `complete_google_registration` menyimpan dua catatan persetujuan berversi serta audit pernyataan usia dalam satu transaksi. Server dan RLS menahan akses halaman privat, API profil dan data privat sampai proses tuntas. OAuth Google mengandalkan bukti email terverifikasi dari provider sehingga tidak memerlukan tautan verifikasi SMTP tersendiri.

Supabase menautkan identitas Google yang terverifikasi secara otomatis ke akun yang memenuhi kebijakan penautannya. Aplikasi memakai ID profil, peran, status, serta persetujuan yang sudah tersedia. Penyediaan peran dan status selalu berasal dari database. Peran Admin memerlukan metode kata sandi dari klaim sesi tepercaya dan sesi aktif di database. Trigger melarang penautan Google ke Admin. Lihat [DD-010](DESIGN_DECISIONS.md#dd-010) dan [matriks otorisasi](AUTHORIZATION_MATRIX.md).

Baseline sistem ialah [SDD Final v1.2](SDD.md) dan [PRD v1.1](../planning/PRD.md). Aplikasi memakai satu Supabase Auth email/kata sandi dan satu formulir `/masuk`. Rute tujuan ditentukan server dari `profiles`: User ke `/profil`, Partner terverifikasi ke `/mitra`, Admin ke `/admin`.

## Pendaftaran dan verifikasi

`POST /api/v1/auth/register` memvalidasi nama, email, konfirmasi kata sandi, pernyataan usia 18 tahun, serta persetujuan ketentuan dan privasi. Kata sandi baru untuk pendaftaran dan reset memakai 6–64 karakter dengan batas 72 byte UTF-8 sesuai [DD-007](DESIGN_DECISIONS.md#dd-007). Supabase membuat identitas, trigger database lama memberi profil User, dan trigger Phase 7.3 merekam dua persetujuan versi `development-v1` dalam transaksi yang sama. Payload publik memiliki daftar field yang diizinkan. Status akun, peran, dan verifikasi mitra dimiliki oleh database.

Templat WARISAN mengarahkan pengguna ke `GET /auth/callback` dengan `type` dan `token_hash`. GET memindahkan token ke cookie HttpOnly selama 10 menit dan menampilkan halaman konfirmasi. POST dengan origin aplikasi memvalidasi tautan ke Supabase; pemindai email yang hanya membuka GET tidak menghabiskan tautan. Tujuan dikunci dalam kode. Tautan yang ditolak memakai pesan generik.

## Sesi, pemulihan, dan profil

Supabase SSR menyimpan cookie HttpOnly, SameSite Lax, dan Secure pada HTTPS. Proxy mencoba menyegarkan sesi. Halaman dan API tetap memanggil Supabase Auth untuk identitas, lalu meminta fungsi `current_auth_context()` dengan JWT pengguna untuk memastikan sesi aktif dan mengambil status, peran, serta persetujuan Partner. Fungsi hanya mengembalikan konteks pemanggil. Keluar mencabut sesi lokal. Konfirmasi email berakhir tanpa memulai login aplikasi.

Pemulihan memakai sesi Supabase terisolasi. Setelah tautan diverifikasi, server menerbitkan bukti pemulihan sementara yang terikat pada ID pengguna dan sesi, berlaku 10 menit. Reset membutuhkan kedua bukti. Setelah kata sandi tersimpan, sesi pengguna dicabut dan pengguna harus masuk kembali.

Permintaan yang mengubah keadaan memakai origin yang sama. REST membatasi JSON hingga 8 KiB, mengembalikan status dan ID permintaan, dan memakai pesan yang telah ditetapkan. Profil memakai RLS dan allowlist field, termasuk kepemilikan path avatar. Privileged client hanya digunakan dari modul server untuk menyimpan reservasi percobaan. Login dibatasi 5 kali per menit per identitas maupun IP; pendaftaran, pemulihan, dan pengiriman ulang masing-masing 3 kali dalam lima menit. PostgreSQL menserialkan reservasi dan mencatat HMAC identitas/IP melalui kolom audit yang sudah ada. Saat alamat tepercaya tidak tersedia, permintaan berbagi satu bucket IP. Pengaturan laju Supabase tetap berlaku pada layanan Auth. Kelola `AUTH_FLOW_SECRET` sebagai rahasia server yang stabil per lingkungan.

Lihat [matriks otorisasi](AUTHORIZATION_MATRIX.md), [konfigurasi penyedia](AUTH_PROVIDER_CONFIGURATION.md), dan [kontrak OpenAPI](../api/authentication.openapi.yaml).

CAPTCHA berbasis risiko dijadwalkan pada Phase 7.16 (revisi dari jadwal awal Phase 7.15 sesuai [DD-019](DESIGN_DECISIONS.md#dd-019)) sebelum pendaftaran publik dirilis, sesuai [DD-008](DESIGN_DECISIONS.md#dd-008). Token opsional sudah diteruskan oleh server ketika diberikan. Integrasi widget, pilihan provider, dan pengujian penolakan bot termasuk dalam lingkup fase tersebut.

## Tujuan setelah login mulai Phase 7.5

User yang memenuhi pemeriksaan sesi, status akun, dan persetujuan menuju `/beranda` setelah login kata sandi, login Google, atau penyelesaian consent Google. Tujuan Partner tetap `/mitra` dan Admin `/admin`. Konfirmasi email menampilkan keberhasilan lalu meminta login, karena sesi konfirmasi diisolasi. Rute `/profil` tetap memakai izin yang sudah berlaku. [DD-011](DESIGN_DECISIONS.md#dd-011)

## Phase 7.14.1 dan DD-022

[Pengelolaan sesi](SESSION_MANAGEMENT.md) berlaku sebelum akses privat User, Partner dan Admin. Batas 120 menit diperiksa juga oleh RPC dan kebijakan restriktif. Migrasi 20261222010100_session_idle.sql menambah tabel privat dan 35 kebijakan publik serta satu kebijakan Storage. Total Development kini 104 kebijakan pada skema public dan 9 pada Storage. [Laporan uji](SESSION_SECURITY_TEST_REPORT.md).
