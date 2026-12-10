# Design system WARISAN

WARISAN memakai tema terang dengan hijau sebagai warna tindakan utama, aksen jingga, permukaan sage, dan fotografi budaya. Nilai warna berasal dari tangkapan layar Design System dan konfigurasi ekspor Stitch. [Token CSS](../../src/app/globals.css)

| Token                                 | Nilai                             | Penggunaan                                              |
| ------------------------------------- | --------------------------------- | ------------------------------------------------------- |
| Background, card, primary foreground  | `#FFFFFF`                         | Permukaan putih dan teks tombol hijau.                  |
| Foreground                            | `#191C1C`                         | Konten utama.                                           |
| Primary, ring, success                | `#1B4332`                         | Aksi utama, fokus, keberhasilan.                        |
| Primary hover                         | `#0E3727`                         | Hover tombol utama.                                     |
| Secondary / primary container         | `#EBF3EC`                         | Tindakan sekunder dan ikon.                             |
| Surface sage / warm / muted           | `#F2F6F4` / `#F7F9F8` / `#EFF1F0` | Pengelompokan, isian, dan keadaan nonaktif.             |
| Teks sekunder dan disabled foreground | `#5C5F5E`                         | Instruksi dan penjelasan isian.                         |
| Accent / accent container             | `#D97706` / `#FFEDE3`             | Penekanan dan latar peringatan.                         |
| Destructive / warning / info          | `#BA1A1A` / `#B36100` / `#245D71` | Pesan dengan ikon dan teks.                             |
| Border / border strong / input        | `#E5E7EB` / `#C1C8C2` / `#737D75` | Garis dekoratif, pemisah, dan batas kontrol interaktif. |

Border kontrol digelapkan agar dapat dikenali terhadap permukaan terang. Teks aksi utama putih pada hijau. Untuk aksen jingga gunakan teks foreground gelap. Fokus memakai outline 2 px dengan jarak 2 px. Latar foto memakai gradien gelap untuk teks putih dan outline putih pada kontrol foto.

Plus Jakarta Sans memimpin judul autentikasi. Judul Masuk dan Daftar memakai 2,35 rem serta rata tengah, sementara halaman autentikasi lainnya memakai 1,75 rem pada mobile dan 2,55 rem pada desktop. Inter dipakai untuk isi 16 px, label dan bantuan 14 px, dan atribusi 12 px. Font variabel Latin di-host lokal melalui Next.js Font dengan lisensi SIL OFL. Sometype Mono tampil pada referensi dan belum diperlukan pada autentikasi. [Lisensi Inter](../../src/styles/fonts/inter.OFL.txt) · [Lisensi Plus Jakarta Sans](../../src/styles/fonts/plus-jakarta-sans.OFL.txt)

Gunakan skala spasi Tailwind berbasis 4 px. Isi formulir Masuk dan Daftar memiliki lebar maksimum 376 px pada mobile dan 416 px pada desktop. Isian desktop sedikit lebih tinggi dan lebih renggang. Isian kedua halaman memakai radius sekitar 10 px, sedangkan tombol utama memakai bentuk pill. Kartu menggunakan border dan token shadow tersedia bila elevasi diperlukan.

Kontrol utama, ikon, dan perpindahan karusel menargetkan minimal 44 px. Checkbox Daftar dikelompokkan dalam label 28 px atau lebih dan tautan legal tampil inline. Transisi warna 150 ms, gerak isi formulir 220 ms, fade foto 260 ms, spinner, dan skeleton menghormati reduced motion. Gunakan tombol native agar status disabled, fokus, dan aksi keyboard tetap bekerja.
