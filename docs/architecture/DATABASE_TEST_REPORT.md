# Laporan pengujian database Phase 7.2

## Lingkungan dan penerapan

- Supabase CLI 3.5.0, proyek development `warisan` dengan ref `dodcgsuvunvkeihxmtmi`, PostgreSQL 17.12. Endpoint Auth memberi HTTP 200.
- Inspeksi awal menemukan nol tabel aplikasi, akun Auth, bucket, objek Storage, dan migrasi yang diterapkan. CLI menampilkan label `production` pada cabang utama. Pemilik mengonfirmasi bahwa proyek itu khusus development.
- Dry-run resmi menampilkan tujuh migrasi dan nol seed atau custom role. Ketujuhnya diterapkan setelah persetujuan eksplisit, tanpa seed, custom role, atau perubahan Vault.
- Ekstensi cloud saat ini adalah `pg_stat_statements`, `pgcrypto`, `plpgsql`, `supabase_vault`, `uuid-ossp`, dan `vector`. `pgtap` tersedia, sedangkan tes cloud ini memakai assertion SQL transaksional tanpa ekstensi tambahan.

## Verifikasi yang dijalankan

| Pemeriksaan                                                         | Lingkungan dan hasil                                                                                                                                                                                                                |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eksekusi migrasi dan tes SQL awal                                   | PostgreSQL 17.5 di memori dengan pgvector dan mock Auth/Storage. Ketujuh migrasi, perbandingan 309 kolom terhadap DBML, verifikasi skema, dan tes SQL lulus.                                                                        |
| `npm run db:verify`                                                 | PostgreSQL cloud. 34 tabel, 34 PK, 51 relasi internal, 1 FK Auth, 309 kolom cocok menurut nama, tipe, default, dan nullability. 160 constraint, 103 indeks, 40 fungsi, 57 trigger, 66 policy aplikasi, 12 bucket, 8 policy Storage. |
| `npm run db:types`                                                  | Tipe resmi dihasilkan dari skema cloud dengan Supabase CLI, lalu diformat melalui Prettier.                                                                                                                                         |
| `npm run db:test -- --approved-rollback-tests`                      | Lulus di PostgreSQL cloud. Tes memakai role SQL non-istimewa dan identitas fixture dalam satu transaksi. Semua fixture di-rollback.                                                                                                 |
| `npm run db:test:live -- --approved-temporary-development-fixtures` | Lulus menggunakan empat identitas Auth sintetis melalui login nyata, PostgREST, Storage API, dan dua koneksi PostgreSQL melalui TLS dengan verifikasi CA serta hostname.                                                            |
| Cleanup setelah uji live                                            | Manifest run `8705fc94-cfcd-4a4f-9f96-2268e5991d71` diverifikasi. Akun Auth sintetis, profil, baris aplikasi, dan objek fixture dihapus berdasarkan ID dan path yang dicatat.                                                       |

## Skenario SQL

Instalasi reproducible dan quality gate aplikasi lulus pada salinan Windows bersih tanpa `.env.local`: `npm ci`, ESLint, format, typecheck, 8 tes Vitest, build, dan 1 smoke test Chromium. Uji build negatif memastikan Next.js menolak import klien privileged dari Client Component. Percobaan awal `npm ci` di workspace menemui kunci file native Windows, dan dependensi workspace dipulihkan dengan `npm install`.

- Provisioning profil mengabaikan role dari metadata registrasi. Pengunjung membaca data terbit yang memenuhi syarat. Pengguna membaca profil sendiri. Mitra membaca dokumen sendiri. Mentor yang ditugaskan dapat membuat evaluasi dan validasi. Admin dapat membaca proyeksi audit dan metadata sumber.
- Akses lintas pengguna atau mitra, akses akun suspended, peningkatan role, perubahan status akun, validasi keterampilan lintas budaya, evaluasi mandiri, konfirmasi oleh pembayar, mutasi audit, dan akses sumber AI privat ditolak. Pertanyaan dan snapshot kuis dilindungi oleh grant kolom.
- FK dan slug tidak valid, koordinat di luar rentang, sumber atau milestone yang tidak cocok, bookmark multi-target, kapasitas atau jadwal tidak valid, harga negatif, retry konflik, hold kedaluwarsa, pembayaran ganda, jumlah penerimaan salah, dan perubahan snapshot diuji.

## Skenario live

- Login dengan akun sintetis nyata. Pengunjung membaca budaya terbit, pengguna membaca notifikasi miliknya, dan percobaan baca notifikasi akun lain serta perubahan role ditolak.
- Sesi berkapasitas satu: koneksi kedua teramati menunggu lock, lalu ditolak ketika koneksi pertama mengonfirmasi kursi. Jumlah booking tercatat tepat satu.
- Storage menyajikan objek publik. Objek privat dapat diakses pemilik yang sah. Akses dokumen dan media lintas akun atau mitra ditolak. Storage API menolak MIME yang tidak didukung dengan 415 dan ukuran berlebih dengan 413.
- Fixture live termasuk akun Auth, profil, mitra, kategori, budaya, program, sesi, booking, notifikasi, dan objek penyimpanan. Hasil cleanup diverifikasi dari katalog, akun, dan path objek.

Verifikasi MIME di atas membuktikan pembatasan deklarasi tipe dan ukuran. Inspeksi signature, pemindaian berkas, penghapusan EXIF, dan alur promosi tetap menjadi tanggung jawab implementasi aplikasi pada subfase terkait. [Panduan TLS Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)
