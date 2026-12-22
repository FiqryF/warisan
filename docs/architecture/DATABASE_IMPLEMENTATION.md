# Implementasi database WARISAN

Phase 7.2 memakai Supabase Cloud Development `dodcgsuvunvkeihxmtmi` melalui Supabase CLI 3.5.0. Windows dan npm digunakan untuk pengembangan. Workflow ini tidak memerlukan Docker, stack Supabase lokal, atau database produksi. [DBML](database.dbml) tetap menjadi acuan fisik.

## Migrasi

| Versi                                        | Isi                                                                    |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| `20261208010100_extensions.sql`              | Skema ekstensi dan pgvector pada skema `extensions`.                   |
| `20261208010200_application_tables.sql`      | 34 tabel, RLS diaktifkan, privilege bawaan dicabut dari role aplikasi. |
| `20261208010300_relationships.sql`           | 51 FK internal dan FK eksternal `profiles.id → auth.users.id`.         |
| `20261208010400_constraints_and_indexes.sql` | Indeks DBML, CHECK, indeks partial, dan GIN.                           |
| `20261208010500_database_functions.sql`      | Provisioning, validasi, transaksi, proteksi, dan helper privat.        |
| `20261208010600_privileges_and_rls.sql`      | Grant eksplisit dan policy role aplikasi.                              |
| `20261208010700_storage.sql`                 | Konfigurasi 12 bucket dan policy Storage.                              |

Proyek development menjalankan PostgreSQL 17.12. Inspeksi sebelum migrasi menemukan nol tabel aplikasi, akun Auth, bucket, dan objek Storage. Dry-run resmi menampilkan tujuh migrasi tanpa seed, custom role, atau perubahan Vault. CLI menampilkan label `production` untuk cabang utama. Pemilik mengonfirmasi bahwa project ref tersebut dikhususkan untuk development, menyetujui penerapan dan uji SQL rollback, lalu menyetujui terpisah uji live dengan fixture sementara.

Ketujuh migrasi berhasil diterapkan. PostgreSQL cloud memuat 34 tabel, 51 relasi internal, 1 relasi eksternal Auth, dan 309 kolom yang cocok dengan DBML. Lihat [laporan uji](DATABASE_TEST_REPORT.md) untuk inventaris lengkap dan hasil pengujian live.

## Koneksi dan persetujuan

1. Isi variabel development di `.env.local` berdasarkan [contoh environment](../../.env.example). Gunakan HTTPS project origin dan publishable key untuk klien. Secret Key hanya boleh digunakan pada server untuk operasi istimewa. Password PostgreSQL khusus CLI.
2. Autentikasi secara lokal melalui `npx --no-install supabase login`, lalu link dengan `npx --no-install supabase link --project-ref dodcgsuvunvkeihxmtmi`. Login CLI membutuhkan autentikasi akun Supabase. Application Secret Key memiliki fungsi berbeda.
3. Jalankan `npm run db:inspect` dan `npm run db:dry-run`. Skrip memvalidasi referensi dan URL, memakai target remote eksplisit, dan menjalankan dry-run dengan `--skip-vault`.
4. Tinjau proyek, histori, data yang sudah ada, daftar migrasi, dan hasil dry-run sebelum meminta persetujuan. Setelah persetujuan, perintah penerapan manual adalah `npx --no-install supabase db push --remote=dodcgsuvunvkeihxmtmi --skip-vault`. Jangan sertakan seed, custom roles, atau flag konfirmasi otomatis.
5. Setelah penerapan, jalankan `npm run db:verify` dan `npm run db:types`. Generasi tipe memeriksa baseline sebelum menulis `src/types/database.generated.ts` dengan CLI resmi.

Skrip memuat `.env.local` sebagai environment proses dan tidak meneruskan password sebagai argumen CLI. Penerapan database tidak menjadi bagian dari npm install, dev, build, quality gate biasa, atau GitHub Actions.

## Klien dan batas fase

Factory browser memakai publishable key. Factory per request memakai cookie Next.js dan publishable key. Gunakan opsi `writeCookies` dalam konteks yang dapat menulis cookie saat alur autentikasi Phase 7.3 tersedia. Factory privileged memakai guard `server-only`, Secret Key, dan session persistence yang dinonaktifkan. Legacy service-role JWT tetap didukung sebagai fallback konfigurasi server. Ketiga factory memakai [tipe yang dihasilkan dari skema development](../../src/types/database.generated.ts).

Operasi mutasi SQL di skema `warisan_private` tidak diekspos sebagai REST/RPC publik. Integrasi server untuk operasi berotorisasi, login, verifikasi fixture melalui Auth API, dan workflow upload aplikasi mengikuti subfase terkait.

## Checkpoint sebelum penerapan

Rencana perubahan hanya mencakup tabel, FK, constraint, indeks, fungsi, trigger, policy, grant, dan bucket baru untuk proyek development. Migrasi tidak berisi drop tabel, truncate, reset, seed otomatis, atau perubahan vault. Pencabutan privilege berlaku pada tabel WARISAN yang dibuat migrasi. Jika inspeksi menemukan data atau objek bentrok, hentikan penerapan untuk tinjauan.

Skenario uji SQL memakai ID dan label sintetis yang spesifik serta `ROLLBACK`. Uji live menjalankan `npm run db:test:live -- --approved-temporary-development-fixtures` dengan persetujuan terpisah, TLS dengan CA resmi Supabase, dan daftar ID serta path untuk cleanup. Jangan meminta persetujuan penerapan sebelum inspeksi dan dry-run tersedia.

## Phase 7.14.1 dan DD-022

[Pengelolaan sesi](SESSION_MANAGEMENT.md) berlaku sebelum akses privat User, Partner dan Admin. Batas 120 menit diperiksa juga oleh RPC dan kebijakan restriktif. Migrasi 20261222010100_session_idle.sql menambah tabel privat dan 35 kebijakan publik serta satu kebijakan Storage. Total Development kini 104 kebijakan pada skema public dan 9 pada Storage. [Laporan uji](SESSION_SECURITY_TEST_REPORT.md).
