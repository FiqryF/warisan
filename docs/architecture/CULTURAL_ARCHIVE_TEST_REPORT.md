# Laporan verifikasi Phase 7.6

Phase 7.6 dinyatakan **COMPLETED** pada **16 Desember 2026 WIB** dengan quality gate **PASS** untuk development. Pemilik menyetujui rubrik, format ringkasan publik, dan penerapan migrasi. Phase 7.7 **READY** dan tetap **NOT STARTED**.

[Arsitektur dan batas publikasi](CULTURAL_ARCHIVE_IMPLEMENTATION.md) · [Manifest dataset](../data/CULTURAL_DATASET.md) · [Kontrak API](../api/cultural-archive.openapi.yaml)

## Subfase

| Subfase | Hasil                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------- |
| 7.6.1   | Analisis dokumen dan pemetaan persyaratan selesai.                                                 |
| 7.6.2   | Dua puluh budaya dikurasi, dengan daftar sumber dan batas cakupan lokasi.                          |
| 7.6.3   | Seed development terpasang dan idempotensi diverifikasi.                                           |
| 7.6.4   | Empat operasi REST dan OpenAPI berjalan.                                                           |
| 7.6.5   | Peta database, bbox, marker, cluster, pilihan, dan fallback tersedia.                              |
| 7.6.6   | Pencarian, filter, pengurutan, dan paginasi berjalan.                                              |
| 7.6.7   | Arsip publik dan Arsip User tersedia.                                                              |
| 7.6.8   | Detail, sumber, media, lokasi, dan respons data tak tersedia diuji.                                |
| 7.6.9   | Rubrik, publikasi ringkasan, legenda, serta tautan dari pilihan marker ke sitasi lulus verifikasi. |
| 7.6.10  | Landing dan Beranda memuat pratinjau dari proyeksi budaya publik.                                  |
| 7.6.11  | Regresi lokal, verifikasi REST dan RLS Development, serta bukti browser tersedia.                  |

## Hasil pengujian

- Instalasi lockfile dengan `npm ci --prefer-offline --no-audit --no-fund` di direktori terisolasi memasang 352 paket.
- `npm run check` lulus untuk lint, Prettier, TypeScript, build produksi Next.js 16.5.1, 35 Vitest, dan 47 Playwright. Tes browser ringkasan memakai penilaian sintetis untuk memeriksa publikasi alasan, sumber, serta tautan dari marker. Suite Playwright standar memakai transport fixture untuk Auth dan katalog.
- `npm run auth:openapi` memvalidasi tujuh operasi autentikasi/profil dan empat operasi Arsip/GIS.
- Verifikasi REST Development mendapat total 20 budaya, 8 kategori dan 13 marker. Filter gabungan mengembalikan Borobudur. Halaman kedua memberikan lima item pada ukuran halaman lima. Filter prioritas tinggi menghasilkan nol marker terbit. Pemeriksaan browser tambahan memuat Beranda dan Arsip User dengan sesi sintetis serta data katalog aktual dari Development, lalu memeriksa marker dan tautan detail pada peta mobile serta landing.
- Pengujian rollback pada Supabase Development memverifikasi batas anon dan authenticated, serta pembatasan kolom penilaian internal. Semua fixture terhapus. Jadwal dan izin Auth hosted berada di luar pengujian browser ini.
- Migrasi `20261216010100_regeneration_public_summaries.sql` diterapkan setelah persetujuan pemilik. `npm run db:types` memverifikasi inventaris dan menghasilkan tipe resmi. Inventaris Development mencatat 35 tabel, 53 relasi internal, 67 kebijakan RLS, 12 bucket, dan PostgreSQL 17.12.
- PostgreSQL WASM memverifikasi 64 kombinasi skor dan aturan publikasi. Tes SQL Development memverifikasi akses dua peran publik, penolakan kolom privat, pencabutan visibilitas saat sumber menjadi privat, serta pembersihan dengan hasil `fixture_removed = true`. PostgREST dengan kunci publik mengembalikan 20 budaya, 13 lokasi, nol ringkasan terbit, serta kode `42501` untuk kolom privat.

## Kriteria penerimaan

| ID    | Status | Bukti                                                                                                                                              |
| ----- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-01 | PASS   | Dokumen, PRD FR-03–06, SDD GIS, DBML, RLS, dan akses publik/restricted ditinjau.                                                                   |
| CA-02 | PASS   | Matriks persyaratan ditautkan ke entitas, REST, UI, dan validasi.                                                                                  |
| CA-03 | PASS   | Enam tabel budaya dipakai sesuai DBML dan profil tetap menjadi referensi reviewer.                                                                 |
| CA-04 | PASS   | Guard User dan regresi peran dipertahankan.                                                                                                        |
| CA-05 | PASS   | Implementasi pada modul exploration dan maps, App Router, dan klien Supabase publik.                                                               |
| CA-06 | PASS   | Seed terapan berisi 20 budaya.                                                                                                                     |
| CA-07 | PASS   | Delapan kategori dan sepuluh provinsi terwakili.                                                                                                   |
| CA-08 | PASS   | Manifest memuat 33 referensi, termasuk UNESCO dan sumber pemerintah.                                                                               |
| CA-09 | PASS   | Tiga belas titik diperiksa dengan sumber geografis dan presisi tercatat.                                                                           |
| CA-10 | PASS   | Preflight dan eksekusi ulang memeriksa UUID, nama, slug, dan baris yang berbenturan.                                                               |
| CA-11 | PASS   | Eksekusi ulang menghasilkan 78 baris identik.                                                                                                      |
| CA-12 | PASS   | Empat foto tercatat dengan judul, kredit, sumber, dan lisensi.                                                                                     |
| CA-13 | PASS   | Status seed terpisah dari kemitraan, pemesanan, dan riset lapangan.                                                                                |
| CA-14 | PASS   | Inventaris ulang mendapati 20 budaya dan 13 lokasi tersimpan.                                                                                      |
| CA-15 | PASS   | PG Development menyimpan 78 baris dalam tabel existing.                                                                                            |
| CA-16 | PASS   | GET cultures menghasilkan HTTP 200 dan total 20.                                                                                                   |
| CA-17 | PASS   | GET cultures/borobudur menghasilkan HTTP 200 dan dua referensi.                                                                                    |
| CA-18 | PASS   | GET culture-categories mengembalikan delapan kategori. Wilayah ditampilkan melalui data lokasi dan saran formulir.                                 |
| CA-19 | PASS   | Skema Zod membatasi parameter, duplikat, serta ukuran.                                                                                             |
| CA-20 | PASS   | Filter Magelang, kategori Arsitektur, Jawa Tengah, dan belum dinilai menghasilkan Borobudur.                                                       |
| CA-21 | PASS   | Kueri dan pagination memakai pengurutan server dengan pemisah ID.                                                                                  |
| CA-22 | PASS   | Halaman 2 dan ukuran 5 menghasilkan lima item dari total 20.                                                                                       |
| CA-23 | PASS   | REST mengirim 400 untuk parameter salah, 404 untuk slug tak tersedia.                                                                              |
| CA-24 | PASS   | Uji transaksi peran anon/authenticated menolak draft, sumber privat, lokasi privat, dan penilaian draft.                                           |
| CA-25 | PASS   | Swagger Parser memvalidasi empat operasi Arsip/GIS.                                                                                                |
| CA-26 | PASS   | REST GeoJSON hosted mengembalikan 13 lokasi.                                                                                                       |
| CA-27 | PASS   | Browser menampilkan marker dari geometri GeoJSON.                                                                                                  |
| CA-28 | PASS   | Pemilihan Borobudur membuka panel informasinya.                                                                                                    |
| CA-29 | PASS   | Kategori, wilayah, dan prioritas dapat dikombinasikan.                                                                                             |
| CA-30 | PASS   | Playwright memeriksa pan, zoom, dan permintaan bbox.                                                                                               |
| CA-31 | PASS   | Panel menampilkan lokasi dan prioritas.                                                                                                            |
| CA-32 | PASS   | Tautan marker membuka detail budaya yang sesuai.                                                                                                   |
| CA-33 | PASS   | Atribusi Natural Earth dan OpenStreetMap tersedia.                                                                                                 |
| CA-34 | PASS   | Peta dasar dan daftar bertahan saat tile eksternal diblokir.                                                                                       |
| CA-35 | PASS   | Playwright memeriksa peta desktop dan mobile.                                                                                                      |
| CA-36 | PASS   | Rute Arsip publik dan rute User berfungsi.                                                                                                         |
| CA-37 | PASS   | Dev Supabase menyediakan data untuk arsip publik.                                                                                                  |
| CA-38 | PASS   | Pencarian nama, wilayah, dan kategori diuji melalui API dan browser.                                                                               |
| CA-39 | PASS   | Pilihan kategori Arsitektur membatasi hasil.                                                                                                       |
| CA-40 | PASS   | Jawa Tengah dan Magelang memiliki filter wilayah.                                                                                                  |
| CA-41 | PASS   | Browser memeriksa halaman berikutnya serta navigasi kembali.                                                                                       |
| CA-42 | PASS   | Indikator pemuatan serta hasil kosong/gagal dan tautan coba lagi tersedia.                                                                         |
| CA-43 | PASS   | Browser membuka halaman Borobudur dari hasil arsip.                                                                                                |
| CA-44 | PASS   | Browser memverifikasi halaman detail desktop dan mobile.                                                                                           |
| CA-45 | PASS   | Uraian, kategori, wilayah, dan konten opsional dirender dari record.                                                                               |
| CA-46 | PASS   | Foto Borobudur dan atribusi dirender.                                                                                                              |
| CA-47 | PASS   | Dua rujukan detail Borobudur tersedia dan mengarah ke UNESCO.                                                                                      |
| CA-48 | PASS   | Detail menampilkan koordinat/peta serta presisi representatif.                                                                                     |
| CA-49 | PASS   | Validasi slug dan respons 404 menangani catatan yang tidak tersedia.                                                                               |
| CA-50 | PASS   | Empat status mengikuti constraint existing. Tampilan mematuhi cakupan serta publikasi.                                                             |
| CA-51 | PASS   | Rubrik DD-014 diterapkan dan diverifikasi pada 64 kombinasi PostgreSQL WASM, batas skor Vitest, dan publikasi Development.                         |
| CA-52 | PASS   | Status yang tersedia diuji dengan fixture dan label terbit. Publikasi alasan dan sitasi spesifik penilaian belum tersedia melalui grant kolom.     |
| CA-53 | PASS   | UI dan tes membedakan belum dinilai dari rendah.                                                                                                   |
| CA-54 | PASS   | REST dan UI memeriksa filter prioritas dan keadaan kosong.                                                                                         |
| CA-55 | PASS   | Legenda dan label marker menggunakan teks.                                                                                                         |
| CA-56 | PASS   | Seed asli berisi nol penilaian. Penilaian fixture dipisah dari hasil publik.                                                                       |
| CA-57 | PASS   | Landing membaca Kampung Naga dan Borobudur melalui loader publik. Regresi layout lulus.                                                            |
| CA-58 | PASS   | Browser dengan sesi sintetis memverifikasi Beranda dan Arsip User memakai katalog aktual Supabase Development.                                     |
| CA-59 | PASS   | Sidebar dan rute aktif diuji.                                                                                                                      |
| CA-60 | PASS   | Bilah mobile dan akses User diuji.                                                                                                                 |
| CA-61 | PASS   | Suite Auth, consent, OAuth, logout, dan peran lulus dengan fixture.                                                                                |
| CA-62 | PASS   | Uji SQL hosted memeriksa RLS dan pembatasan kolom.                                                                                                 |
| CA-63 | PASS   | Inventaris development cocok dengan DBML. Seed memakai transisi publish yang sudah ada.                                                            |
| CA-64 | PASS   | REST, arsip publik, dan GeoJSON diverifikasi terhadap Development. Pengujian Auth browser menggunakan fixture.                                     |
| CA-65 | PASS   | Beranda, landing, dan Arsip User diuji pada 320, 390, 768, 1024, serta 1440 px.                                                                    |
| CA-66 | PASS   | Axe memeriksa arsip mobile, dengan regresi keyboard dan reflow pada suite Discovery.                                                               |
| CA-67 | PASS   | Tes query dan status penilaian, serta empat skenario Playwright baru, lulus.                                                                       |
| CA-68 | PASS   | Suite fase sebelumnya lulus bersama skenario baru.                                                                                                 |
| CA-69 | PASS   | Lint, format, TypeScript, dan build produksi Next.js 16.5.1 lulus.                                                                                 |
| CA-70 | PASS   | Manifest memuat sumber, koordinat, UUID, dan atribusi.                                                                                             |
| CA-71 | PASS   | Dokumentasi implementasi, dataset, OpenAPI, dan laporan QA tersedia.                                                                               |
| CA-72 | PASS   | Perubahan terbatas pada Arsip Budaya, GIS, integrasi presentasi, dan pengujian.                                                                    |
| CA-73 | PASS   | Rollback hosted mengonfirmasi fixture_removed true.                                                                                                |
| CA-74 | PASS   | Pemeriksaan git diff, status, dan branch dilakukan.                                                                                                |
| CA-75 | PASS   | Pekerjaan verifikasi ini tidak melakukan stage, commit, push, deployment, atau membuat branch. Snapshot ab5ea03 telah tersedia di awal kelanjutan. |

## Bukti visual

Direktori QA lokal `C:/Users/User/.codex/visualizations/2026/12/08/01a25638-c322-7df3-a1de-a3cee131ce0e/phase-76-exploration` menyimpan hasil seed dan tangkapan. Nama berkas dengan awalan `arsip-` berasal dari Playwright standar. Nama yang berawalan `hosted-` memakai data Supabase Development melalui aplikasi lokal.

| Bukti                       | Nama berkas                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Arsip desktop dan mobile    | `arsip-desktop.png`, `arsip-mobile.png`                                                                                 |
| Pencarian dan filter        | `arsip-pencarian.png`, `arsip-filter.png`                                                                               |
| Peta desktop dan mobile     | `arsip-peta-desktop.png`, `arsip-peta-mobile.png`                                                                       |
| Marker dan prioritas        | `arsip-penanda.png`, `arsip-prioritas.png`                                                                              |
| Detail desktop dan mobile   | `arsip-detail-desktop.png`, `arsip-detail-mobile.png`                                                                   |
| Beranda dan landing         | `arsip-beranda.png`, `arsip-landing.png`                                                                                |
| Data Development di browser | `hosted-beranda-sesi-fixture.png`, `hosted-peta-prioritas-mobile.png`, `hosted-landing.png`, `hosted-verification.json` |

## Batas dan tindak lanjut

Grant kolom penilaian membatasi akses ke bukti internal. Ringkasan publik memakai sumber yang terverifikasi dan dapat diakses. Kedua peran publik menerima hasil yang sama. Seed Development tetap menampilkan **Belum dinilai** pada 20 budaya karena belum tersedia bukti komunitas dan penilaian terbit untuk catatan tersebut.

Klasifikasi UNESCO dan tanggal akses dicatat di manifest. Foto tersedia pada empat catatan. Tradisi tanpa titik yang dapat diverifikasi tetap dapat dibaca dalam arsip. Polesan visual akhir dijadwalkan pada Phase 7.16. Verifikasi Auth hosted dengan akun nyata, CI remote, dan kesiapan produksi belum dijalankan dalam verifikasi ini.
