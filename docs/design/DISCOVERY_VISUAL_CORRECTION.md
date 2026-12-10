# Koreksi visual Phase 7.5

## Acuan dan prosedur

ZIP `landing page & dashboard.zip` berisi empat HTML yang menjadi acuan visual. Audit membaca struktur, aturan responsif, konfigurasi Tailwind, font, gambar dan ikon, lalu merender tiap HTML di Chromium terisolasi. Skrip aplikasi dalam referensi dinonaktifkan. Pengukuran memakai CSS yang dikompilasi dari konfigurasi prototipe. Aplikasi merender komponen Next.js dan Tailwind lokal.

## Hasil perbandingan

| Layar           | Sebelum koreksi                                         | Setelah koreksi                                                                                           |
| --------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Landing desktop | Hero dalam dua kolom dengan gambar terpisah dari judul. | Hero penuh 1440 × 760, header transparan 80 px, judul dan CTA di atas foto.                               |
| Landing mobile  | Judul tiga baris, foto terpisah, menu dalam pil.        | Hero 390 × 540, judul dua baris, CTA bertumpuk, header 68 px.                                             |
| Beranda desktop | Sapaan mendahului kartu banner dalam area konten.       | Banner 1184 × 640 di samping sidebar 256 px, topbar 80 px, sapaan di bawahnya.                            |
| Beranda mobile  | Susunan konten dan navigasi berangkat dari versi awal.  | Banner 390 × 540, topbar 64 px, pencarian di bawah sapaan, navigasi bawah tetap 64 px ditambah safe area. |

Chromium melaporkan Plus Jakarta Sans untuk heading, Inter untuk teks dan Sometype Mono 500 untuk metadata. H1 empat layar cocok pada keluarga, bobot dan metrik. Desktop memakai ukuran 48 px, line-height 56 px, bobot 800 dan letter-spacing −0,96 px. Mobile memakai 32 px, 40 px, 800 dan −0,48 px. Posisi dan dimensi H1 desktop cocok persis. Posisi vertikal H1 mobile berselisih 0,05 px. Material Symbols Outlined digunakan untuk ikon navigasi dan sebagian besar komponennya. Token, font lokal dan aturan visual dibatasi pada landing dan beranda.

## Bukti Chromium

File QA diabaikan Git dan berada di `test-results/phase-7-5-fidelity/`. Nama berikut relatif terhadap direktori tersebut.

| Layar           | Asli                        | Sebelum                   | Hasil                    | Perbandingan                  |
| --------------- | --------------------------- | ------------------------- | ------------------------ | ----------------------------- |
| Landing desktop | `original/landing-1440.png` | `before/landing-1440.png` | `after/landing-1440.png` | `comparison-landing-1440.png` |
| Landing mobile  | `original/landing-390.png`  | `before/landing-390.png`  | `after/landing-390.png`  | `comparison-landing-390.png`  |
| Beranda desktop | `original/beranda-1440.png` | `before/beranda-1440.png` | `after/beranda-1440.png` | `comparison-beranda-1440.png` |
| Beranda mobile  | `original/beranda-390.png`  | `before/beranda-390.png`  | `after/beranda-390.png`  | `comparison-beranda-390.png`  |

Perbandingan memakai viewport 1440 × 900 dan 390 × 844. Tangkapan asli dan hasil pada dimensi bawaan 1440 × 1024 dan 390 × 884 memakai akhiran `-native.png`. `reference-metrics.json` dan `after-metrics.json` menyimpan ukuran, computed styles dan status pemuatan font. Bukti sebelum koreksi berasal dari tangkapan Chromium yang dipulihkan dari arsip QA chat. Panel sebelum pada komposit memakai potongan viewport dari gambar arsip yang sudah diperkecil.

`overlay-*.png` menumpuk gambar asli dan hasil pada opasitas 50% untuk memeriksa posisi elemen pada viewport. `full-comparison-*.png` menempatkan halaman penuh asli dan hasil berdampingan untuk memeriksa urutan serta tinggi bagian. Selisih foto, peta dan data dinamis terlihat di dalam overlay, sehingga verifikasi memakai ukuran elemen dan tipografi tanpa menetapkan ambang kesamaan piksel global.

## Selisih dan batas verifikasi

- URL foto Stitch mengarah ke login Google di Chromium. Seluruh 34 elemen gambar gagal memuat foto asli. Implementasi memakai foto lokal yang berlisensi, dengan framing dan overlay mengikuti referensi. Detail foto, crop sumber, dan nilai pikselnya berbeda. [Atribusi foto](DISCOVERY_UI.md#foto-dan-atribusi)
- Peta Leaflet menampilkan kontrol, kategori, lokasi, daftar alternatif dan fallback yang berfungsi. Konten peta dan sebagian tinggi bagian berbeda dari prototipe. Profil, aktivitas, dan ketersediaan memakai data pengguna atau status aktual.
- Pada 390 px, bagian peta berukuran 864 px pada landing dan 796 px pada beranda, dibandingkan 656 px dan 576 px di prototipe. Pada 1440 px, workshop landing berukuran 710 px dibandingkan 776 px di prototipe. Selisih ini tetap terlihat pada perbandingan halaman penuh.
- Perbandingan menguji kecocokan geometri dan tipografi utama. Kecocokan piksel penuh dan persetujuan visual pemilik masih terbuka.

## Regresi lokal

`npm run check` mencakup lint, format, typecheck, 29 tes Vitest, build Next.js 16.5.1 dan 39 tes Playwright. Tes Chromium memakai fixture autentikasi terisolasi untuk memeriksa akses tamu, redirect User, Partner dan Admin, OAuth, consent, logout, navigasi, reflow 200% dan interaksi Leaflet. `npm run auth:openapi` memvalidasi tujuh operasi. Quality gate keseluruhan **PASS WITH NOTES** karena keterbatasan visual di atas. Phase 7.6 tetap **NOT STARTED**.
