# Landing page dan beranda User

Untuk implementasi terbaru dan bukti perbandingan Chromium, lihat [koreksi visual Phase 7.5](DISCOVERY_VISUAL_CORRECTION.md). Inventaris di bawah mencatat penelaahan awal sebelum koreksi terhadap empat referensi Stitch.

## Inventaris Stitch

| Referensi                                   | Temuan                                                                                                                                                               | Penerapan                                                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `warisan_landing_page_v2_desktop/code.html` | Hero fotografi, navigasi lebar, peta simulasi, program, alur lima tahap, workshop, pembelajaran, contoh AI dan undangan mitra. Banyak kelompok kartu berukuran sama. | Pertahankan urutan dan konsep, gunakan komposisi editorial dua kolom dan garis alur, ganti foto sementara dan peta simulasi.                                |
| `warisan_landing_page_v2_mobile/code.html`  | Navigasi ringkas, foto dan form demo bertumpuk, potongan mentor dan workshop, peta ringkas.                                                                          | Hierarki diatur ulang dengan tajuk terbaca dari 320 px, menu disclosure native, peta dan detail bertumpuk, serta footer responsif.                          |
| `warisan_dashboard/code.html`               | Sidebar dan header, sapaan contoh, switch pengguna, progres dan jadwal fiktif, peta simulasi dan deret rekomendasi.                                                  | Ambil nama dari profil server, tampilkan status aktivitas yang jujur, gunakan seleksi editorial, peta Leaflet, pencarian lokal, serta menu dropdown native. |
| `warisan_dashboard_mobile/code.html`        | Lima slot navigasi, banner, peta dan aktivitas ringkas. Foto dan progres prototipe memakai data hardcoded.                                                           | Pertahankan lima tujuan dan peta di bagian atas. Gunakan safe area, target sentuh, dan pengelompokan dengan tautan yang benar.                              |

Empat file dianalisis tanpa menjalankan skrip referensi. URL foto Stitch bersifat referensi visual. Implementasi memakai warna semantik, Inter dan Plus Jakarta Sans, fokus terlihat dan reduced motion dari sistem desain. Komposisinya bergantian antara foto lebar, artikel, peta dengan panel detail, alur terhubung, dan latihan interaktif.

## Landing page

Rute publik `/` memakai hero Kampung Naga dan dua CTA. Bagian berikutnya membahas kebutuhan pelestarian, Arsip Budaya, Program Regenerasi, alur Eksplorasi–Pembelajaran–Praktik–Regenerasi–Dokumentasi, Katalog Workshop, latihan Bahasa Daerah, dan undangan mitra. Footer memuat tautan kebijakan dan kredit foto. Tombol Asisten Budaya AI mengambang di kanan bawah dan membuka panel pratinjau percakapan dengan ukuran responsif. Foto dokumenter dan contoh kegiatan diidentifikasi sesuai konteks. Pendaftaran mitra memiliki status yang jelas dan tautan ke pendaftaran akun umum.

## Beranda User

Rute `/beranda` menggunakan nama dari konteks akun server. Banner Borobudur, panel aktivitas, dan peta muncul sebelum pilihan editorial, program, workshop, latihan bahasa, serta asisten. Aplikasi belum memiliki sumber aktivitas yang diotorisasi untuk ditampilkan di layar ini. Akun baru dan akun yang kembali mendapat akses awal yang sama, dengan pesan bahwa riwayat belum tersedia. Tanggal pendaftaran, persentase fiktif, dan switch simulasi akun tidak digunakan.

Lima pintu navigasi Phase 7.5 adalah Arsip Budaya, Program Regenerasi, Katalog Workshop, Pembelajaran Bahasa Daerah, dan Asisten Budaya AI. PRD tetap mendefinisikan lima fitur produknya dengan Portofolio Keterampilan, serta AI sebagai pendukung. Daftar UI Phase 7.5 berfungsi sebagai lingkup presentasi dan tidak mengubah definisi PRD atau roadmap Portofolio.

## Navigasi dan ketersediaan

- Publik memakai navigasi desktop dan menu mobile. Tautan fitur menuju bagian yang relevan pada landing page.
- Sidebar User punya mode ringkas, label aksesibel, judul hover, serta indikator halaman atau bagian aktif. Header membuka pencarian lokal berdasarkan nama atau topik, status notifikasi, dan menu akun dengan tautan profil dan aksi logout.
- Mobile menampilkan Beranda, Jelajahi, Belajar, Aktivitas dan Profil. Jelajahi mengarah ke arsip, peta, serta akses workshop. Belajar memulai dari latihan bahasa, dengan jalur ke bagian regenerasi dan AI. Aktivitas memberi status riwayat serta pintu ke latihan dan workshop. Profil mempertahankan rute lama.
- Halaman fitur lengkap, notifikasi fungsional, data kegiatan, dan alur mitra mengikuti fase yang tercantum pada [status pengembangan](../DEVELOPMENT_STATUS.md).
- Pratinjau bahasa di landing memuat kartu kosakata dan kuis singkat untuk Sunda, Jawa, Minang, dan Bali tanpa menyimpan progres. Contoh percakapan AI adalah konten editorial. [Kamus Jawa UII](https://www.uii.ac.id/wp-content/uploads/2025/08/Guidebook-Maba-2025.pdf#page=5) · [Rujukan kosakata Sunda](https://openjournal.unpam.ac.id/index.php/SNS/article/download/10816/6757#page=4) · [Sapaan Minangkabau di Kabupaten Agam](https://repositori.kemendikdasmen.go.id/2964/1/kata%20sapaan%20bahasa%20minangkabau%20di%20kabupaten%20agam.pdf) · [Rujukan bahasa Bali](https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/vocabulary-lists/survival-vocabulary-lists/survival-balinese.pdf) · [Contoh percakapan Bali](https://basaibubali.org/Sakadi)

## Foto dan atribusi

| Aset                                    | Kredit dan lisensi                                                                                                                                                                                                                           |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/images/discovery/kampung.webp`  | DANIEL JULIE, CC BY 2.0. [Foto asli](<https://commons.wikimedia.org/wiki/File:DSC00032_Java_Ouest_Little_Village_Kampung_Naga_(6220092346).jpg>) · [Lisensi](https://creativecommons.org/licenses/by/2.0/)                                   |
| `public/images/discovery/batik.webp`    | Ahaetulla, CC BY-SA 4.0. [Foto asli](https://commons.wikimedia.org/wiki/File:Intergenerational_Batik_Making_in_Trusmi_Cirebon_-_Mother_and_Daughter_Practicing_Batik_Tulis.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/) |
| `public/images/discovery/angklung.webp` | Clarasaragih, CC BY-SA 4.0. [Foto asli](https://commons.wikimedia.org/wiki/File:Pertunjukan_Saung_Angklung_Udjo.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/)                                                            |
| Borobudur dan Rancabali                 | Aset lokal Phase 7.4. [Kredit asli](AUTHENTICATION_UI.md#cultural-showcase)                                                                                                                                                                  |

Turunan lokal mengubah ukuran dan format menjadi WebP. Lisensi masing-masing berlaku pada turunan foto. Crop responsif diterapkan melalui CSS. Atribusi tersedia di antarmuka.
