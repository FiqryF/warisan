# Status pengembangan WARISAN

| Subfase | Lingkup                           | Status      |
| ------- | --------------------------------- | ----------- |
| 7.1     | Project Initialization            | COMPLETED   |
| 7.2     | Database & Infrastructure         | COMPLETED   |
| 7.3     | Authentication & Authorization    | COMPLETED   |
| 7.3.11  | Google OAuth Integration          | COMPLETED   |
| 7.4     | Frontend Foundation               | NOT STARTED |
| 7.5     | Landing Page Development          | NOT STARTED |
| 7.6     | Cultural Exploration & GIS        | NOT STARTED |
| 7.7     | Cultural Learning                 | NOT STARTED |
| 7.8     | Cultural Regeneration             | NOT STARTED |
| 7.9     | Tourism & Workshop                | NOT STARTED |
| 7.10    | Skill Portfolio                   | NOT STARTED |
| 7.11    | Cultural AI Assistant             | NOT STARTED |
| 7.12    | Supporting Features               | NOT STARTED |
| 7.13    | Partner Dashboard                 | NOT STARTED |
| 7.14    | Admin Dashboard                   | NOT STARTED |
| 7.15    | System Integration & Finalization | NOT STARTED |

Status yang digunakan ialah NOT STARTED, IN PROGRESS, COMPLETED, dan BLOCKED. Status COMPLETED diberikan setelah kriteria penerimaan dan quality gate fase lulus.

Phase 7.2 selesai setelah tujuh migrasi diterapkan dengan persetujuan pada Supabase Cloud Development. Skema, tipe, RLS, Storage, dan concurrency diverifikasi, fixture pengujian dibersihkan, dan quality gate aplikasi lulus. Lihat [laporan pengujian database](architecture/DATABASE_TEST_REPORT.md).

Phase 7.3 mengimplementasikan sesi SSR, satu halaman login untuk ketiga peran, otorisasi server, konfirmasi dan pemulihan via Supabase, serta tujuh operasi Auth/profil. Regresi lokal dan live lulus. Akun Gmail pengirim baru dan tiga templat hosted telah diverifikasi. Penolakan SMTP 535 teratasi untuk pendaftaran setelah pemilik memperbarui App Password. Uji pemulihan dari inbox dan provisioning Administrator resmi telah lulus. Pemilik mengonfirmasi login ke /admin serta logout. Semua kriteria penerimaan development lulus. CAPTCHA berbasis risiko dijadwalkan pada Phase 7.15 sesuai DD-008 sebagai syarat sebelum rilis publik. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md).

Minimum kata sandi pendaftaran dan reset di aplikasi dan Supabase development telah diperbarui menjadi 6 karakter sesuai [DD-007](architecture/DESIGN_DECISIONS.md#dd-007). Tes lokal mencakup penolakan 5 karakter dan penerimaan 6 karakter. Uji langsung setelah pembaruan App Password mendapat SMTP `235` dari Gmail. Pemilik berhasil menerima email melalui Supabase, mengonfirmasi akun, dan masuk ke /profil. AC-05 lulus. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md).

Migrasi otorisasi Google OAuth Phase 7.3.11 diterapkan di Supabase development dengan persetujuan pemilik. Pemilik menguji pendaftaran dan login Google ulang, penautan ke akun lama, login kata sandi setelah penautan, dan logout. Lihat [laporan pengujian autentikasi](architecture/AUTHENTICATION_TEST_REPORT.md#phase-7311--google-oauth).

## Pekerjaan terjadwal

| Fase                       | Pekerjaan                                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 7.4                        | Styling akhir autentikasi dan design system.                                                                                                                 |
| 7.5                        | Landing page akhir.                                                                                                                                          |
| 7.6 dan fase fitur terkait | Ingesti konten budaya.                                                                                                                                       |
| Fase unggahan terkait      | Validasi konten dan signature, pemindaian malware, serta penghapusan EXIF.                                                                                   |
| 7.11                       | Benchmark HNSW dan keputusan indeks vektor.                                                                                                                  |
| 7.13                       | Pendaftaran dan dasbor Partner.                                                                                                                              |
| 7.14                       | Verifikasi dan dasbor Admin serta reautentikasi kata sandi untuk tindakan sensitif.                                                                          |
| 7.15 atau menjelang rilis  | Infrastruktur produksi terpisah, CAPTCHA berbasis risiko, origin serta callback OAuth produksi, kredensial produksi terpisah, dan kesiapan publikasi Google. |
| 08                         | Verifikasi CI remote.                                                                                                                                        |
