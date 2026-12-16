# Antarmuka autentikasi WARISAN

ZIP Stitch berisi 10 file HTML untuk lima halaman, dengan pasangan desktop dan mobile. Ekspor memakai pembagian desktop 6:6, panel foto di kiri, formulir sampai 460 px (480 px pada prototype verifikasi), input dan tombol pill, serta panel foto mobile sekitar 256–288 px. Ekspor menjadi acuan ukuran dan susunan. Tangkapan layar Design System menetapkan hierarki warna dan tipografi. Arsip berisi tautan foto eksternal tanpa bukti izin penggunaan.

| Rute                    | Referensi dan penyesuaian                                                                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/masuk`                | `waris_halaman_masuk_split_showcase` dan versi `_mobile`. Sapaan, form email/kata sandi, lupa kata sandi, Google, dan tautan daftar.                                               |
| `/daftar`               | `waris_daftar_akun` dan versi `_mobile`. Form tetap memuat nama, email, kata sandi, konfirmasi, pernyataan usia, serta persetujuan. Opsi Google tetap tersedia.                    |
| `/verifikasi-email`     | `waris_verifikasi_email` dan versi `_mobile`. Ikon email dan panel status diadaptasi untuk verifikasi tautan. Pengiriman ulang memakai form dan pembatasan backend yang sudah ada. |
| `/lupa-password`        | `waris_lupa_kata_sandi` dan versi `_mobile`. Ikon, instruksi, email, tombol minta tautan, serta hasil generik agar status registrasi tetap privat.                                 |
| `/reset-password`       | `waris_atur_ulang_kata_sandi` dan versi `_mobile`. Tampilkan dua input password setelah konteks pemulihan tervalidasi, atau tampilkan keadaan tautan tidak valid.                  |
| `/lengkapi-pendaftaran` | Adaptasi tanpa referensi khusus. Tiga persetujuan belum dicentang, dengan opsi keluar. Akses tetap ditentukan berdasarkan konteks sesi.                                            |

Pada desktop, foto budaya yang membulat selalu berada di kiri dan mendapat bagian layar sedikit lebih besar. Formulir di kanan memakai satu lebar maksimum, jarak yang rapat, dan heading tanpa ikon dekoratif. Formulir panjang memakai scroll di kolom formulir. Di bawah 1024 px, foto tampil di atas formulir dengan sambungan panel yang sedikit bertumpuk, dan seluruh halaman memakai scroll biasa.

Isi formulir bergerak ringan 6 px selama 220 ms dengan teks tetap terlihat penuh sepanjang transisi. Saat foto karusel diganti, foto baru muncul dengan fade 260 ms. Kedua panel tetap di posisinya antarhalaman dan foto aktif di karusel dipertahankan. Animasi tidak berjalan jika reduced motion aktif.

Referensi lanjutan untuk Masuk dan Daftar memakai judul rata tengah, petunjuk di dalam field, sudut input membulat, serta urutan input, pemisah, Google, lalu tombol utama. Input desktop sedikit lebih lebar dan tinggi, dengan jarak lebih renggang. Sisi kiri foto desktop menempel lurus pada tepi layar. Label tetap terhubung ke input bagi teknologi bantu. Form Google tetap terpisah dari pengiriman email. Daftar menerima semua domain email dan petunjuk sandi tampil saat field mendapat fokus.

Halaman Masuk, Daftar, dan persetujuan Google menautkan `/syarat-dan-ketentuan` dan `/kebijakan-privasi`. Kedua halaman memakai isi lingkungan pengembangan WARISAN. Tautan dibuka di tab baru agar isi formulir tetap tersedia. Checkbox persetujuan dan versi consent `development-v1` tetap memakai alur yang sudah ada.

Kedua dokumen publik tersebut berstatus dokumen pengembangan tanpa persetujuan legal formal. Tinjauan akhir atas isi, kontak pengelola, pemrosesan data aktual, dan persyaratan rilis wajib selesai pada Phase 7.16 (revisi dari Phase 7.15 sesuai [DD-019](../architecture/DESIGN_DECISIONS.md#dd-019)) sebelum produksi publik.

## Cultural Showcase

Komponen memakai dua foto destinasi sebagai konten editorial sementara. Server menyusun foto, caption, dan atribusi dari data statis, lalu mengirim markup tersebut ke karusel. Browser memulai dari foto pertama dan mengelola perpindahan slide saja. Tombol sebelumnya dan berikutnya bekerja dengan keyboard dan sentuhan. Karusel tidak autoplay. Hanya gambar aktif dimuat. Foto awal diberi prioritas dan gambar selanjutnya diminta setelah navigasi. Atribusi dan lisensi tersedia di panel. Foto WebP ditampilkan dengan crop responsif dan gradien.

| Foto                         | Pemilik dan lisensi      | Sumber                                                                                                                                          |
| ---------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Perkebunan Teh Rancabali     | Kerildoank, CC BY-SA 4.0 | [Foto asli](https://commons.wikimedia.org/wiki/File:Perkebunan_Teh_Rancabali.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/)  |
| Borobudur Sunrise 2012-01-05 | Justine Hong, CC BY 2.0  | [Foto asli](https://commons.wikimedia.org/wiki/File:Borobudur_Sunrise_2012-01-05.jpg) · [Lisensi](https://creativecommons.org/licenses/by/2.0/) |

Nama destinasi memberi konteks foto. Data destinasi terverifikasi akan terhubung pada Phase 7.6 dan data Mitra pada Phase 7.13. Potret dan afiliasi Mitra di prototype tidak digunakan karena statusnya belum terverifikasi.
