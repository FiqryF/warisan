# Landing page dan beranda User

Inventaris di bawah mencatat penelaahan awal terhadap empat referensi Stitch. Revisi dashboard memakai landing yang saat ini dirender aplikasi sebagai acuan visual. [Koreksi visual historis Phase 7.5](DISCOVERY_VISUAL_CORRECTION.md)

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

Beranda menyapa pengguna dengan nama di profil server. Foto pilihan Kampung Naga mengantar ke entri arsip. Peta Leaflet menampilkan lokasi pilihan dengan penanda, filter, dan detail lokasi. Arsip menampilkan dua pilihan, Regenerasi satu contoh program, dan Workshop dua contoh lokakarya. Kosakata Sunda serta satu contoh pertanyaan AI mengarah ke halaman masing-masing. Aktivitas dan Portofolio mengarahkan pengguna ke ruang pribadinya tanpa menampilkan progres atau pencapaian rekaan.

Komposisi desktop memakai foto lebar, peta, galeri, dan daftar ringkas. Mobile memakai susunan vertikal dengan peta selebar ruang konten. Tipografi mengacu pada landing yang dirender, dengan Plus Jakarta Sans untuk judul serta tombol, Inter untuk isi, dan Sometype Mono untuk keterangan singkat. Aset foto dan palet hijau WARISAN mengikuti sumber yang sama. Tautan dan tombol memakai fokus terlihat, dan kredit foto juga tersedia dari layout User.

## Navigasi dan ketersediaan

- Publik memakai navigasi desktop dan menu mobile. Tautan fitur menuju bagian yang relevan pada landing page.
- Layout App Router `(protected)` memasang satu shell persisten bagi peran User. Sidebar desktop memuat tautan rute, indikator berdasarkan pathname, dan mode ringkas yang bertahan saat berpindah halaman. Header memuat pencarian konten pratinjau, status kesiapan notifikasi, identitas akun, dan logout.
- Bilah mobile tetap di bawah, memperhitungkan safe area, dan menampilkan Beranda, Jelajahi, Belajar, Aktivitas, serta Profil. Jelajahi membuka lembar navigasi ke Arsip Budaya dan Katalog Workshop. Belajar membuka lembar navigasi ke Bahasa Daerah, Program Regenerasi, dan Asisten Budaya AI. Tiga tujuan lain membuka rute secara langsung. Lembar navigasi mendukung fokus keyboard, tutup dengan Escape, dan tutup setelah memilih tautan.
- Rute fitur menggunakan penjagaan peran User. Profil menggunakan akses akun yang sudah ada, termasuk tampilan akun Partner dan Admin. Landing, halaman autentikasi, serta dashboard Partner dan Admin memakai layout masing-masing.
- Pratinjau bahasa di landing memuat kartu kosakata dan kuis singkat untuk Sunda, Jawa, Minang, dan Bali tanpa menyimpan progres. Contoh percakapan AI adalah konten editorial. [Kamus Jawa UII](https://www.uii.ac.id/wp-content/uploads/2025/08/Guidebook-Maba-2025.pdf#page=5) · [Rujukan kosakata Sunda](https://openjournal.unpam.ac.id/index.php/SNS/article/download/10816/6757#page=4) · [Sapaan Minangkabau di Kabupaten Agam](https://repositori.kemendikdasmen.go.id/2964/1/kata%20sapaan%20bahasa%20minangkabau%20di%20kabupaten%20agam.pdf) · [Rujukan bahasa Bali](https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/vocabulary-lists/survival-vocabulary-lists/survival-balinese.pdf) · [Contoh percakapan Bali](https://basaibubali.org/Sakadi)

## Rute dan kesiapan fitur

| Tujuan                     | Rute                 | Cakupan revisi                                                                      |
| -------------------------- | -------------------- | ----------------------------------------------------------------------------------- |
| Beranda                    | `/beranda`           | Pratinjau fitur dan navigasi.                                                       |
| Arsip Budaya               | `/arsip-budaya`      | Peta, filter, dan konten editorial lokal. Implementasi arsip dan GIS mengikuti 7.6. |
| Program Regenerasi         | `/regenerasi`        | Contoh program. Alur peserta dan mentor mengikuti 7.8.                              |
| Katalog Workshop           | `/workshop`          | Contoh lokakarya. Jadwal dan reservasi mengikuti 7.9.                               |
| Pembelajaran Bahasa Daerah | `/belajar-bahasa`    | Kartu dan kuis lokal. Kursus dan progres akun mengikuti 7.7.                        |
| Asisten Budaya AI          | `/asisten-budaya`    | Contoh jawaban editorial. Integrasi model dan sumber terkurasi mengikuti 7.11.      |
| Aktivitas Saya             | `/aktivitas`         | Panduan mulai dan tautan ke fitur. Riwayat mengikuti modul terkait dan 7.12.        |
| Portofolio                 | `/profil/portofolio` | Rute dalam Profil sesuai posisi fitur di PRD. Unggahan dan validasi mengikuti 7.10. |
| Tersimpan                  | `/tersimpan`         | Halaman awal. Penyimpanan koleksi mengikuti 7.12.                                   |
| Profil                     | `/profil`            | Identitas, peran, status, dan tautan pribadi.                                       |

## Verifikasi revisi dashboard

Pada 15 Desember 2026 WIB, `npm run check` lulus dengan lint, Prettier, TypeScript, 29 tes Vitest, build produksi Next.js 16.5.1, dan 42 tes Playwright Chromium. Pengujian lokal menjalankan akun sintetis untuk login, logout, OAuth, tujuan tiap peran, dan penolakan akses langsung. Pengujian navigasi mencakup sepuluh tujuan sidebar, tombol kembali dan maju, pemuatan ulang halaman fitur, serta buka dan tutup lembar navigasi mobile. Ukuran pengujian landing dan Beranda mencakup 320, 390, 768, 1024, dan 1440 px. Pemeriksaan axe pada 390 dan 1440 px tidak menemukan pelanggaran dalam aturan WCAG yang dijalankan.

Chromium membandingkan font yang dirender beserta ukuran, bobot, tinggi baris, dan spasi huruf. Pada 390 dan 1440 px, sampel judul utama, judul bagian, teks pengantar, dan tombol utama memiliki nilai yang sama pada landing dan Beranda. Teks navigasi desktop memakai Plus Jakarta Sans 14/20,02 px dengan bobot 600 pada kedua halaman. Bilah navigasi mobile User memakai Plus Jakarta Sans 12/15,6 px dengan bobot 600 agar lima label muat. Tangkapan landing sebelum dan sesudah revisi memiliki SHA-256 yang sama pada kedua ukuran, dengan reduced motion dan peta dasar GeoJSON. Tangkapan dashboard dan hasil pengukuran font disimpan sebagai bukti lokal di luar repositori.

Pemilik menyetujui landing, Beranda User, sidebar desktop, navigasi berbasis rute, tipografi, pratinjau peta budaya, dan navigasi bawah mobile pada **15 Desember 2026 WIB**. Owner Visual Approval **APPROVED**, Development Quality Gate **PASS**, dan Phase 7.5 **COMPLETED**. Phase 7.6 **READY** dengan status **NOT STARTED**. [Penutupan dan verifikasi lanjutan](../architecture/DISCOVERY_TEST_REPORT.md#penutupan-resmi-phase-75)

## Foto dan atribusi

| Aset                                    | Kredit dan lisensi                                                                                                                                                                                                                           |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/images/discovery/kampung.webp`  | DANIEL JULIE, CC BY 2.0. [Foto asli](<https://commons.wikimedia.org/wiki/File:DSC00032_Java_Ouest_Little_Village_Kampung_Naga_(6220092346).jpg>) · [Lisensi](https://creativecommons.org/licenses/by/2.0/)                                   |
| `public/images/discovery/batik.webp`    | Ahaetulla, CC BY-SA 4.0. [Foto asli](https://commons.wikimedia.org/wiki/File:Intergenerational_Batik_Making_in_Trusmi_Cirebon_-_Mother_and_Daughter_Practicing_Batik_Tulis.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/) |
| `public/images/discovery/angklung.webp` | Clarasaragih, CC BY-SA 4.0. [Foto asli](https://commons.wikimedia.org/wiki/File:Pertunjukan_Saung_Angklung_Udjo.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/)                                                            |
| Borobudur dan Rancabali                 | Aset lokal Phase 7.4. [Kredit asli](AUTHENTICATION_UI.md#cultural-showcase)                                                                                                                                                                  |

Turunan lokal mengubah ukuran dan format menjadi WebP. Lisensi masing-masing berlaku pada turunan foto. Crop responsif diterapkan melalui CSS. Atribusi tersedia di antarmuka.
