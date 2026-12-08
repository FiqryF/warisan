# Matriks kebijakan Storage

Konfigurasi mengikuti [migrasi Storage](../../supabase/migrations/20261208010700_storage.sql). Batas ukuran memakai MB desimal. Skema path menyatakan direktori pertama dan nama objek yang dibuat acak oleh server. Kebijakan aktual memeriksa identitas atau kepemilikan untuk setiap referensi, termasuk nama objek pada staging.

| Bucket                 | Visibilitas | Maksimum | Tipe yang diterima                   | Path dan akses                                                                                     |
| ---------------------- | ----------- | -------- | ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| avatars-public         | Publik      | 2 MB     | JPEG, PNG, WebP                      | `<user-id>/<objek>`, URL publik setelah promosi server                                             |
| culture-media-public   | Publik      | 5 MB     | JPEG, PNG, WebP                      | `<culture-id>/<objek>`, URL publik setelah promosi server                                          |
| culture-media-private  | Privat      | 5 MB     | JPEG, PNG, WebP                      | `<culture-id>/<objek>`, admin atau server berotorisasi                                             |
| learning-media-public  | Publik      | 50 MB    | JPEG, PNG, WebP, MP3, Ogg, MP4, WebM | `<lesson-id>/<objek>`, URL publik setelah promosi server                                           |
| learning-media-private | Privat      | 50 MB    | JPEG, PNG, WebP, MP3, Ogg, MP4, WebM | `<lesson-id>/<objek>`, admin atau server berotorisasi                                              |
| program-media-public   | Publik      | 50 MB    | JPEG, PNG, WebP, MP3, Ogg, MP4, WebM | `<program-id>/<objek>`, URL publik setelah promosi server                                          |
| program-media-private  | Privat      | 50 MB    | JPEG, PNG, WebP, MP3, Ogg, MP4, WebM | `<program-id>/<objek>`, mitra pemilik yang terverifikasi dan admin                                 |
| portfolio-media        | Privat      | 10 MB    | JPEG, PNG, WebP, MP3, Ogg, PDF       | `<user-id>/<objek>`, pemilik aktif atau URL bertanda tangan melalui server setelah opt-in          |
| partner-documents      | Privat      | 5 MB     | PDF, JPEG, PNG                       | `<partner-id>/<objek>`, pemilik pengajuan aktif dan admin                                          |
| payment-proofs         | Privat      | 5 MB     | PDF, JPEG, PNG                       | `<booking-id>/<objek>`, peserta pemilik dan mitra terverifikasi pemilik program                    |
| knowledge-documents    | Privat      | 20 MB    | PDF, teks biasa                      | `<source-id>/<objek>`, admin atau server berotorisasi                                              |
| upload-staging         | Privat      | 50 MB    | Gabungan tipe di atas                | `<user-id>/<objek>`, I/S/D untuk owner aktif yang cocok dengan auth.uid dan owner_id; tanpa UPDATE |

Bucket final hanya menerima promosi dan perubahan melalui server berotorisasi. URL objek dalam bucket publik dapat diakses tanpa autentikasi. Semua data privat tetap berada pada bucket privat. Aplikasi memakai URL bertanda tangan dengan target durasi lima menit bila akses privat perlu diberikan melalui server.

Batas bucket adalah batas atas lintas tipe. Untuk bucket audio/video campuran, server tetap menerapkan batas per jenis pada SDD, termasuk audio 10 MB. MIME deklaratif bukan validasi signature. Pemeriksaan autentisitas file, scan malware, penghapusan EXIF, promosi staging, penghapusan setelah retensi, dan penerbitan URL bertanda tangan ditangani pada workflow unggahan fase terkait.
