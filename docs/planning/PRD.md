# Product Planning & PRD WARISAN

**Baseline persyaratan produk disetujui** sesuai [DD-002](../architecture/DESIGN_DECISIONS.md#dd-002). Sumbernya adalah [Product Planning & PRD WARIS Phase 04](../references/PRD.pdf), versi 1.1, revisi Asisten Budaya AI, 3 Desember 2026. Label “Ready for Review” dan status roadmap dalam sumber dipertahankan sebagai catatan historis. Target dan simulasi keuangan tetap dicatat sesuai statusnya. Progres pengembangan tercatat di [DEVELOPMENT_STATUS.md](../DEVELOPMENT_STATUS.md).

Lihat [BMC](BMC.md), [SDD Final v1.2](../architecture/SDD.md), dan [keputusan pembayaran MVP](../architecture/DESIGN_DECISIONS.md#dd-004) untuk membaca opsi payment gateway historis di bagian 10.

<!-- Sumber: halaman 1 -->

## Identitas dokumen

PERENCANAAN PRODUK / PHASE 04

WARIS

Living Cultural Heritage Ecosystem

Product Planning & PRD

Subtema: Budaya dan Pariwisata

3 Desember 2026 | Versi 1.1 – revisi Asisten Budaya AI

STATUS: READY FOR REVIEW

Lima fitur utama dan Asisten Budaya AI sebagai fitur pendukung telah disetujui. Dokumen ini

merangkum perencanaan produk, ruang lingkup MVP, persyaratan, model bisnis, dan kriteria

penerimaan sebagai dasar System Design.

<!-- Sumber: halaman 2 -->

## 01 / Product Overview

WARISAN merupakan platform digital kebudayaan yang mengintegrasikan eksplorasi, edukasi interaktif, regenerasi keterampilan, wisata budaya, dan pemberdayaan ekonomi untuk mendukung keberlanjutan warisan budaya Indonesia. Masyarakat dapat mengenal, memahami, mempelajari, dan mengalami budaya tanpa diwajibkan menjadi penerus. Regenerasi tetap menjadi inti inovasi melalui Cultural Regeneration Loop (CRL). Asisten Budaya AI membantu eksplorasi dan edukasi berdasarkan sumber budaya yang telah disetujui.

### 1.1 Visi dan misi

Visi: membangun ekosistem digital agar budaya Indonesia tetap dikenal, dipelajari, dipraktikkan, dan diwariskan. Misi: memperluas akses informasi dan edukasi; mendukung transfer keterampilan antargenerasi; membuka peluang ekonomi; mendorong wisata partisipatif; serta mendokumentasikan pengetahuan dengan persetujuan komunitas.

### 1.2 Identitas dan penamaan aplikasi: WARISAN

Nama aplikasi yang ditetapkan dalam dokumen ini adalah WARISAN, menggantikan nama kerja WARIS yang digunakan pada Phase 01–03. Nama WARISAN merujuk pada sesuatu yang diwariskan antargenerasi dan mencerminkan ruang lingkup produk yang lebih luas daripada pencarian penerus semata. Nama ini digunakan untuk identitas aplikasi. Cover laporan tetap memakai WARIS sebagai nama proyek. Subjudul Living Cultural Heritage Ecosystem tetap dipertahankan. Tagline usulan: Discover. Learn. Experience. Preserve. (Kenali. Pelajari. Alami. Lestarikan.)

Nama WARISAN bukan akronim baru. Ketersediaan merek, domain, dan identitas visual belum diperiksa. Gambar BMC asli tetap menggunakan nama WARIS karena merupakan artefak yang dibuat sebelum perubahan nama; substansi model bisnis tetap berlaku.

## 02 / Product Scope

| Dalam cakupan                                   | Di luar MVP                                                                 |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| Peta, informasi dan dokumentasi budaya          | Aplikasi Android/iOS native                                                 |
| Edukasi interaktif; bahasa dan aksara dasar     | Pembelajaran bahasa selengkap Duolingo                                      |
| Regenerasi bersama mentor dan evaluasi          | Sertifikasi profesi resmi                                                   |
| Wisata, workshop, reservasi dan portofolio      | Marketplace produk fisik, AR/VR                                             |
| Pengelolaan mitra, moderasi dan statistik       | Cakupan semua budaya Indonesia sekaligus                                    |
| Asisten Budaya AI berbasis sumber terverifikasi | AI pengenal objek, tutor percakapan bebas dan pencocokan mentor berbasis AI |

## 03 / Target pengguna dan persona

| Segmen                    | Kebutuhan dan tujuan                                         |
| ------------------------- | ------------------------------------------------------------ |
| Masyarakat umum           | Informasi budaya yang mudah dipahami.                        |
| Generasi muda / pelajar   | Edukasi interaktif dan pengembangan keterampilan.            |
| Wisatawan                 | Menemukan dan mengikuti aktivitas budaya autentik.           |
| Pelaku budaya / pengrajin | Mewariskan keterampilan, memperoleh peserta dan penghasilan. |
| Komunitas / sanggar       | Mengelola program, dokumentasi dan regenerasi.               |

Persona konseptual berdasarkan riset sekunder; belum tervalidasi dengan wawancara langsung.

<!-- Sumber: halaman 3 -->

## 04 / Role & Permission

Tiga role akun diusulkan: Pengguna, Mitra Budaya, dan Admin. Guest bukan role akun dan dapat melihat informasi budaya serta katalog publik tanpa login. Mitra mencakup mentor, pengrajin, sanggar dan komunitas.

| Hak akses                                | Pengguna | Mitra | Admin |
| ---------------------------------------- | -------- | ----- | ----- |
| Eksplorasi publik                        | Ya       | Ya    | Ya    |
| Belajar, mendaftar regenerasi, reservasi | Ya       | —     | —     |
| Kelola portofolio pribadi                | Ya       | —     | —     |
| Ajukan dokumentasi dan materi            | —        | Ya    | Ya    |
| Buka program dan workshop                | —        | Ya    | —     |
| Kelola peserta dan validasi keterampilan | —        | Ya    | —     |
| Verifikasi mitra dan moderasi            | —        | —     | Ya    |
| Tanya Asisten Budaya AI                  | Ya       | Ya    | Ya    |
| Kelola sumber AI dan laporan jawaban     | —        | —     | Ya    |
| Statistik aktivitas sendiri              | Ya       | Ya    | Ya    |
| Statistik seluruh platform               | —        | —     | Ya    |

## 05 / Spesifikasi lima fitur utama

### 5.1 Eksplorasi Budaya

Cakupan: Peta dan ensiklopedia budaya, sejarah, filosofi, foto/video, dokumentasi, profil komunitas, filter wilayah dan kategori, serta layer kebutuhan regenerasi yang terverifikasi.

Cara kerja: Pengguna mencari budaya atau memilih titik peta, membuka detail, lalu menemukan materi, program regenerasi atau aktivitas terkait. Asisten Budaya AI dapat membantu menjelaskan informasi pada halaman budaya.

### 5.2 Belajar Budaya

Cakupan: Kategori, modul bertahap, teks/gambar/audio/video, kuis, latihan kosakata dan percakapan, aksara, evaluasi dan progres.

Cara kerja: Pengguna memilih topik, menyelesaikan materi dan latihan; sistem menilai jawaban dan menyimpan progres. Bahasa daerah menggunakan microlearning sederhana dengan konten tervalidasi. Asisten Budaya AI membantu menjelaskan materi tanpa menggantikan penilaian kuis.

### 5.3 Program Regenerasi

Cakupan: Katalog program, pencarian mentor, persyaratan, pendaftaran, seleksi, target keterampilan, pemantauan progres, evaluasi dan validasi.

Cara kerja: Mitra membuka program berkelanjutan; pengguna mendaftar; mentor menyeleksi, mendampingi dan menilai karya. Calon penerus hanya diakui sesuai standar komunitas.

### 5.4 Wisata & Workshop

Cakupan: Katalog destinasi dan aktivitas, jadwal, kapasitas, harga, lokasi, reservasi, riwayat, ulasan, rekomendasi program lanjutan.

Cara kerja: Pengguna memilih aktivitas dan jadwal, memesan tempat, mengikuti kegiatan lalu memberikan ulasan. Jika berminat, dapat mendaftar program regenerasi terkait.

<!-- Sumber: halaman 4 -->

### 5.5 Portofolio Keterampilan

Cakupan: Riwayat belajar dan kegiatan, unggahan karya, pencapaian, progres kompetensi dan validasi mentor.

Cara kerja: Sistem mencatat aktivitas; pengguna mengunggah karya; mentor berwenang menilai kemampuan praktik. Portofolio berada di Profil Saya; hasil kuis dibedakan dari kompetensi praktik.

### 5.6 Perbedaan Program Regenerasi dan Workshop

| Aspek  | Regenerasi                   | Wisata & Workshop         |
| ------ | ---------------------------- | ------------------------- |
| Tujuan | Pewarisan keterampilan       | Pengalaman dan pengenalan |
| Durasi | Minggu/bulan                 | Jam/hari                  |
| Akses  | Pendaftaran dan seleksi      | Reservasi                 |
| Proses | Target belajar, pendampingan | Praktik dasar / kunjungan |
| Hasil  | Evaluasi kompetensi          | Pengalaman dan ulasan     |

Keduanya berbagi mekanisme pengelolaan mitra, jadwal, lokasi, kapasitas, dan peserta, tetapi memiliki aturan bisnis berbeda. Tidak diperlukan dua sistem pengelolaan yang sepenuhnya terpisah.

## 06 / Fitur pendukung

| ID    | Fitur                | Fungsi                                               |
| ----- | -------------------- | ---------------------------------------------------- |
| SF-01 | Masuk & Daftar       | Registrasi dan autentikasi                           |
| SF-02 | Profil Saya          | Identitas, portofolio dan riwayat                    |
| SF-03 | Profil Pelaku Budaya | Keahlian, komunitas dan program                      |
| SF-04 | Pencarian & Filter   | Pencarian konten dan layanan                         |
| SF-05 | Koleksi Saya         | Menyimpan konten yang diminati                       |
| SF-06 | Ulasan & Penilaian   | Evaluasi aktivitas yang selesai                      |
| SF-07 | Notifikasi           | Informasi aktivitas dan jadwal                       |
| SF-08 | Transaksi            | Pencatatan pembayaran dan penghasilan                |
| SF-09 | Dasbor Mitra         | Kelola program, materi, peserta dan statistik        |
| SF-10 | Dasbor Admin         | Verifikasi, moderasi dan statistik platform          |
| SF-11 | Asisten Budaya AI    | Tanya jawab bersumber dan rekomendasi konten terkait |

### 6.1 Asisten Budaya AI (SF-11)

Asisten berbentuk percakapan teks berbahasa Indonesia, tersedia pada Eksplorasi Budaya dan Belajar Budaya. Pengguna dapat bertanya tentang sejarah, filosofi, teknik yang boleh dipublikasikan, atau materi pembelajaran. Asisten dapat menyarankan materi, workshop dan program regenerasi yang tercatat di platform, tanpa melakukan reservasi atau pendaftaran otomatis. Akses percakapan memerlukan akun untuk pembatasan penggunaan; konten publik tetap dapat dibaca tanpa akun.

### 6.2 Mekanisme dan batasan AI

Pendekatan yang diusulkan adalah Retrieval-Augmented Generation (RAG): pertanyaan digunakan untuk mencari potongan sumber publik yang telah dimoderasi; model menyusun jawaban berdasarkan hasil pencarian dan menampilkan rujukan. Jika bukti tidak cukup, asisten menyatakan keterbatasan dan mengarahkan pengguna ke sumber atau mentor. Rujukan harus berasal dari dokumen yang benar-benar ditemukan, bukan tautan buatan model. AI tidak menentukan status budaya terancam, memvalidasi kompetensi, menggantikan mentor atau menerjemahkan dialek secara bebas tanpa sumber yang memadai.

<!-- Sumber: halaman 5 -->

| Komponen          | Perilaku MVP                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| Masukan           | Pertanyaan teks; konteks halaman budaya atau materi bersifat opsional.                                              |
| Basis pengetahuan | Konten publik yang disetujui admin, sumber resmi dan dokumentasi berizin. Konten privat atau terbatas dikecualikan. |
| Keluaran          | Jawaban ringkas dalam bahasa Indonesia, tautan sumber dan rekomendasi relevan bila tersedia.                        |
| Pengawasan        | Admin dapat menonaktifkan sumber, meninjau laporan jawaban dan menonaktifkan layanan AI.                            |
| Kegagalan         | Jika sumber tidak cukup atau layanan gagal, tampilkan pesan jujur serta alternatif akses materi tanpa AI.           |

RAG adalah pendekatan rancangan, bukan jaminan akurasi. Model, penyedia API, metode retrieval dan anggaran dipilih pada System Design.

## 07 / Cultural Regeneration Loop

| Tahap      | Implementasi                                                           |
| ---------- | ---------------------------------------------------------------------- |
| Identify   | Identifikasi kebutuhan regenerasi oleh komunitas; Eksplorasi Budaya.   |
| Discover   | Menemukan budaya; Eksplorasi Budaya.                                   |
| Understand | Memahami nilai, sejarah, bahasa; Belajar Budaya dan Asisten Budaya AI. |
| Experience | Partisipasi nyata; Wisata & Workshop.                                  |
| Learn      | Pendampingan berkelanjutan; Program Regenerasi.                        |
| Validate   | Evaluasi mentor; Portofolio Keterampilan.                              |
| Sustain    | Melanjutkan praktik; Program Regenerasi.                               |
| Regenerate | Calon penerus dan evaluasi ulang kebutuhan; Dasbor Mitra.              |

Siklus bersifat fleksibel; pengguna boleh langsung mengikuti program jika memenuhi persyaratan. Tidak semua wisatawan dan peserta edukasi harus menjadi penerus. Komunitas mengevaluasi kebutuhan kembali untuk menutup siklus.

## 08 / Business Process & User Flow

### 8.1 Pendaftaran mitra

Pengajuan profil dan bukti → Verifikasi admin → Disetujui: akses mitra aktif; atau ditolak/diminta revisi.

### 8.2 Program regenerasi

Mitra membuat program → Moderasi dan publikasi → Pengguna mendaftar → Seleksi → Pendampingan → Unggah karya → Evaluasi mentor → Portofolio diperbarui.

Peserta yang ditolak atau belum kompeten memperoleh status dan tindak lanjut sesuai ketentuan program.

### 8.3 Reservasi workshop

Mitra membuat aktivitas → Pengguna memilih jadwal → Cek kapasitas → Reservasi → Konfirmasi pembayaran jika berbayar → Konfirmasi pemesanan → Kegiatan selesai → Ulasan.

### 8.4 Pembelajaran digital

Pilih topik → Buka modul → Selesaikan materi → Latihan/kuis → Evaluasi jawaban → Simpan progres → Tampilkan pencapaian.

### 8.5 Eksplorasi dan portofolio

Cari budaya → Buka detail → Pilih materi atau aktivitas terkait (opsional).

<!-- Sumber: halaman 6 -->

Pengguna membuka Profil Saya untuk melihat riwayat, mengunggah karya, dan melihat status validasi mentor.

### 8.6 Tanya jawab Asisten Budaya AI

Pengguna masuk → Buka asisten dari Eksplorasi atau Belajar → Kirim pertanyaan → Cari sumber publik yang disetujui → Jawaban dengan rujukan atau pemberitahuan bukti tidak cukup → Buka materi terkait atau laporkan jawaban.

Admin meninjau laporan dan memperbaiki sumber bila diperlukan. Kegagalan AI tidak menghambat fitur utama.

## 09 / Business Rules

| ID    | Aturan                                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------- |
| BR-01 | Informasi budaya publik dapat diakses tanpa login.                                                        |
| BR-02 | Penyimpanan progres dan reservasi membutuhkan akun.                                                       |
| BR-03 | Mitra wajib terverifikasi sebelum membuka program.                                                        |
| BR-04 | Konten yang diajukan harus dimoderasi.                                                                    |
| BR-05 | Status kebutuhan regenerasi wajib memiliki bukti.                                                         |
| BR-06 | Reservasi tidak boleh melebihi kapasitas.                                                                 |
| BR-07 | Program dapat memiliki persyaratan peserta.                                                               |
| BR-08 | Validasi keterampilan hanya oleh mentor berwenang.                                                        |
| BR-09 | Ulasan hanya oleh peserta yang menyelesaikan kegiatan.                                                    |
| BR-10 | Dokumentasi memerlukan persetujuan pemilik budaya.                                                        |
| BR-11 | Pengetahuan terbatas tidak dipublikasikan tanpa izin.                                                     |
| BR-12 | Status calon penerus tidak ditentukan otomatis dari kuis.                                                 |
| BR-13 | AI hanya boleh memakai sumber publik yang disetujui dan menampilkan rujukan yang ditemukan.               |
| BR-14 | AI wajib menyatakan keterbatasan jika bukti tidak cukup; tidak mengarang jawaban atau sumber.             |
| BR-15 | AI tidak berwenang mengubah status budaya, memvalidasi kompetensi atau melakukan transaksi.               |
| BR-16 | Data pribadi, konten terbatas dan percakapan sensitif tidak boleh digunakan sebagai basis pengetahuan AI. |
| BR-17 | Pengguna dapat melaporkan jawaban; admin dapat menonaktifkan sumber dan layanan AI.                       |

## 10 / Prioritas dan definisi MVP

| MoSCoW      | Cakupan                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Must Have   | 5 fitur utama; Asisten Budaya AI dasar; autentikasi, profil, pencarian, profil mitra, Dasbor Mitra dan Admin. |
| Should Have | Notifikasi, ulasan, statistik dampak, pencatatan transaksi.                                                   |
| Could Have  | Koleksi Saya, gamifikasi lanjutan, rekomendasi personal, payment gateway.                                     |
| Won’t Have  | Aplikasi native, marketplace produk fisik, AR/VR, pembelajaran bahasa skala besar.                            |

Kelima fitur utama dan Asisten Budaya AI dasar ditargetkan tersedia pada MVP; AI tetap fitur pendukung. Fitur utama harus tetap berfungsi tanpa AI. Kedalaman implementasi dibatasi. Kegiatan berbayar pada MVP memerlukan pencatatan dan konfirmasi sederhana jika transaksi diaktifkan. Tanpa mekanisme pembayaran nyata, demonstrasi harus diberi label simulasi.

<!-- Sumber: halaman 7 -->

| Modul             | Target MVP usulan                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| Eksplorasi        | 15 budaya terdokumentasi, peta interaktif.                                                                            |
| Belajar           | 3 kategori, kuis; 1 bahasa dengan beberapa pelajaran dasar.                                                           |
| Regenerasi        | Pendaftaran, seleksi, progres, evaluasi.                                                                              |
| Wisata & Workshop | Katalog, jadwal, kapasitas, reservasi.                                                                                |
| Portofolio        | Riwayat, karya, validasi.                                                                                             |
| Dasbor Mitra      | Kelola program, materi dan peserta.                                                                                   |
| Dasbor Admin      | Verifikasi, moderasi, statistik dasar.                                                                                |
| Transaksi         | Pencatatan dan konfirmasi sederhana.                                                                                  |
| Asisten Budaya AI | Tanya jawab teks berbasis sumber, rujukan, penanganan bukti tidak cukup, pelaporan jawaban dan tautan materi terkait. |

Budaya Sunda disarankan sebagai fokus konten awal. Target konten bukan inventaris yang sudah tersedia. Data mitra demonstrasi wajib ditandai apabila belum berasal dari mitra nyata.

<!-- Sumber: halaman 8 -->

## 11 / Functional Requirements

| ID    | Persyaratan sistem                                                                                              | Prioritas     |
| ----- | --------------------------------------------------------------------------------------------------------------- | ------------- |
| FR-01 | Registrasi dan autentikasi pengguna.                                                                            | Must          |
| FR-02 | Pendaftaran dan verifikasi mitra budaya.                                                                        | Must          |
| FR-03 | Informasi dan dokumentasi budaya.                                                                               | Must          |
| FR-04 | Peta persebaran budaya.                                                                                         | Must          |
| FR-05 | Kebutuhan regenerasi terverifikasi.                                                                             | Must          |
| FR-06 | Pencarian dan filter.                                                                                           | Must          |
| FR-07 | Modul pembelajaran budaya.                                                                                      | Must          |
| FR-08 | Latihan dan kuis interaktif.                                                                                    | Must          |
| FR-09 | Penyimpanan progres pembelajaran.                                                                               | Must          |
| FR-10 | Mitra membuat program regenerasi.                                                                               | Must          |
| FR-11 | Pengguna mendaftar program.                                                                                     | Must          |
| FR-12 | Mitra menyeleksi peserta.                                                                                       | Must          |
| FR-13 | Pencatatan perkembangan peserta.                                                                                | Must          |
| FR-14 | Evaluasi dan validasi keterampilan.                                                                             | Must          |
| FR-15 | Mitra membuat wisata dan workshop.                                                                              | Must          |
| FR-16 | Reservasi berdasarkan kapasitas dan jadwal.                                                                     | Must          |
| FR-17 | Pencatatan transaksi dan status pembayaran.                                                                     | Should        |
| FR-18 | Riwayat reservasi.                                                                                              | Must          |
| FR-19 | Ulasan dan penilaian.                                                                                           | Should        |
| FR-20 | Portofolio keterampilan.                                                                                        | Must          |
| FR-21 | Unggah hasil karya.                                                                                             | Must          |
| FR-22 | Pengelolaan profil dan koleksi.                                                                                 | Must / Could* |
| FR-23 | Notifikasi aktivitas.                                                                                           | Should        |
| FR-24 | Dasbor Mitra.                                                                                                   | Must          |
| FR-25 | Dasbor Admin.                                                                                                   | Must          |
| FR-26 | Moderasi konten.                                                                                                | Must          |
| FR-27 | Statistik aktivitas dan dampak regenerasi.                                                                      | Should        |
| FR-28 | Pengguna terautentikasi dapat mengirim pertanyaan dari halaman Eksplorasi dan Belajar.                          | Must          |
| FR-29 | Sistem mengambil hanya sumber publik yang telah disetujui dan menghasilkan jawaban berdasarkan sumber tersebut. | Must          |
| FR-30 | Sistem menampilkan rujukan yang ditemukan serta tautan materi atau program terkait jika relevan.                | Must          |
| FR-31 | Sistem menyatakan bukti tidak cukup atau kegagalan layanan tanpa mengarang jawaban.                             | Must          |
| FR-32 | Pengguna dapat melaporkan jawaban AI; admin dapat meninjau laporan dan menonaktifkan sumber atau layanan.       | Must          |

<!-- Sumber: halaman 9 -->

| ID    | Persyaratan sistem                                                                                                     | Prioritas |
| ----- | ---------------------------------------------------------------------------------------------------------------------- | --------- |
| FR-33 | Sistem menerapkan batas penggunaan per akun dan tidak mengizinkan AI mengubah data program, kompetensi atau transaksi. | Must      |

- FR-22: pengelolaan profil wajib; koleksi merupakan fitur tambahan. Persyaratan Should/Could tidak menjadi syarat wajib rilis MVP, kecuali diperlukan oleh alur berbayar yang diaktifkan.

## 12 / Non-Functional Requirements

| ID     | Aspek                 | Target                                                                                                                                                    |
| ------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Responsiveness        | Mobile-first, desktop dan tablet.                                                                                                                         |
| NFR-02 | Performance           | Target LCP ≤ 2,5 detik pada kondisi uji yang ditentukan.                                                                                                  |
| NFR-03 | Accessibility         | Mengacu WCAG 2.2 Level AA.                                                                                                                                |
| NFR-04 | Security              | HTTPS, validasi input, kontrol akses.                                                                                                                     |
| NFR-05 | Privacy               | Perlindungan data dan persetujuan publikasi.                                                                                                              |
| NFR-06 | Usability             | Navigasi sederhana, bahasa mudah dipahami.                                                                                                                |
| NFR-07 | Maintainability       | Codebase modular dan terdokumentasi.                                                                                                                      |
| NFR-08 | Compatibility         | Browser modern.                                                                                                                                           |
| NFR-09 | Reliability           | Penanganan error dan pencegahan reservasi ganda.                                                                                                          |
| NFR-10 | Data Integrity        | Validasi dan konsistensi data.                                                                                                                            |
| NFR-11 | Cost Efficiency       | Biaya sesuai kebutuhan MVP.                                                                                                                               |
| NFR-12 | Scalability           | Mendukung penambahan budaya, pengguna dan mitra.                                                                                                          |
| NFR-13 | AI Grounding          | Target minimal 90% jawaban faktual didukung rujukan pada 30 pertanyaan terkurasi; 100% rujukan harus dapat ditelusuri.                                    |
| NFR-14 | AI Safety & Privacy   | Konten terbatas tidak masuk retrieval; instruksi dari sumber diperlakukan sebagai data; minimalkan data pribadi dan jangan kirim identitas akun ke model. |
| NFR-15 | AI Reliability & Cost | Batas permintaan, timeout dan fallback; target respons maksimal 15 detik pada kondisi uji normal; anggaran dan kuota ditetapkan pada Phase 05.            |

Target kualitas, bukan hasil pengujian atau klaim kepatuhan.

## 13 / Information Architecture

| Area              | Halaman / modul                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Publik & pengguna | Beranda, Eksplorasi dan Detail Budaya, Belajar dan Detail Materi/Kuis, Program Regenerasi dan Detail Program, Wisata & Workshop dan Detail Aktivitas/Reservasi, Profil Saya, Portofolio, Riwayat, Koleksi, Transaksi, Notifikasi, panel Asisten Budaya AI di Eksplorasi dan Belajar. |
| Dasbor Mitra      | Ringkasan, profil, konten budaya, materi, program regenerasi, wisata & workshop, peserta, evaluasi, transaksi/penghasilan, statistik.                                                                                                                                                |
| Dasbor Admin      | Ringkasan, pengguna, verifikasi mitra, data budaya, moderasi materi/program/aktivitas/ulasan, transaksi, statistik, pengaturan, sumber AI dan laporan jawaban.                                                                                                                       |

<!-- Sumber: halaman 10 -->

## 14 / Business Model Canvas

Pendekatan social enterprise diusulkan untuk menjaga dampak sosial dan keberlanjutan operasional. Model B2C dan B2B2C menghubungkan masyarakat, pelaku budaya dan komunitas melalui akses edukasi dasar gratis, komisi transaksi berbayar, serta kemitraan strategis.

![Business Model Canvas asli WARIS](figures/business-model-canvas.png)

Gambar 1. BMC asli WARIS sebelum penambahan AI; penyesuaian tercantum pada tabel berikut.

| Blok BMC               | Rancangan                                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Key Partners           | Pelaku budaya, pengrajin, sanggar, komunitas, dinas kebudayaan/pariwisata, institusi pendidikan, desa wisata, sponsor dan mitra pendanaan.                                         |
| Key Activities         | Dokumentasi, pengembangan materi, pengelolaan regenerasi, reservasi, verifikasi, pengukuran dampak serta kurasi basis pengetahuan dan evaluasi AI.                                 |
| Value Propositions     | Eksplorasi, edukasi interaktif, pewarisan keterampilan, pengalaman autentik, portofolio tervalidasi, peluang ekonomi, regenerasi terukur serta bantuan belajar AI berbasis sumber. |
| Customer Relationships | Belajar mandiri, mentoring, interaksi komunitas, notifikasi, ulasan, bantuan pengguna dan asisten edukasi AI.                                                                      |
| Customer Segments      | Pelajar, mahasiswa, generasi muda, masyarakat, wisatawan, pengrajin dan komunitas.                                                                                                 |
| Key Resources          | Website, database budaya, materi, jaringan mentor, tim, infrastruktur, basis pengetahuan terkurasi dan layanan model AI.                                                           |
| Channels               | Website, Instagram, TikTok, komunitas, sekolah/kampus, desa wisata dan festival.                                                                                                   |
| Cost Structure         | Pengembangan, hosting, konten, verifikasi, promosi, pemeliharaan, operasional, biaya inferensi AI dan evaluasi konten.                                                             |

<!-- Sumber: halaman 11 -->

| Blok BMC        | Rancangan                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| Revenue Streams | Komisi reservasi workshop, wisata dan pembelajaran berbayar; sponsorship, kerja sama institusi, hibah pelestarian. |

### 14.1 Model monetisasi

Eksplorasi, edukasi dasar dan portofolio gratis. Program Regenerasi dapat gratis atau berbayar sesuai komunitas. Komisi diterapkan pada transaksi berbayar yang berhasil diselesaikan; tidak ada kewajiban komisi untuk kegiatan gratis. Langganan premium tidak diprioritaskan. Asisten Budaya AI dasar diusulkan gratis dengan kuota wajar; biaya penggunaan dimasukkan ke operasional, bukan sumber pendapatan baru.

| Simulasi per transaksi               | Nilai        |
| ------------------------------------ | ------------ |
| Harga kegiatan                       | Rp100.000    |
| Komisi usulan 5%                     | Rp5.000      |
| Bagian mitra sebelum biaya lain      | Rp95.000     |
| 100 transaksi/bulan: nilai transaksi | Rp10.000.000 |
| Pendapatan kotor WARISAN             | Rp500.000    |
| Bagian seluruh mitra                 | Rp9.500.000  |

Simulasi, bukan proyeksi pendapatan atau tarif final. Belum termasuk pajak, biaya pembayaran, refund dan operasional. Kemitraan dan pendanaan belum terkonfirmasi.

## 15 / Success Metrics

| Dimensi           | Indikator                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Eksplorasi        | Budaya terdokumentasi dan terverifikasi.                                                                                           |
| Edukasi           | Penyelesaian materi dan hasil evaluasi.                                                                                            |
| Pembelajaran      | Peserta aktif dan jam transfer keterampilan.                                                                                       |
| Regenerasi        | Peserta aktif program berkelanjutan dan calon penerus yang dinilai komunitas.                                                      |
| Kompetensi        | Keterampilan tervalidasi mentor.                                                                                                   |
| Pariwisata        | Reservasi yang selesai.                                                                                                            |
| Ekonomi           | Pendapatan mitra yang tercatat.                                                                                                    |
| Retensi           | Peserta yang melanjutkan pembelajaran.                                                                                             |
| Pelestarian       | Dokumentasi yang disetujui komunitas.                                                                                              |
| Asisten Budaya AI | Proporsi jawaban yang didukung sumber, keberhasilan penelusuran rujukan, laporan jawaban keliru, latensi dan biaya per permintaan. |

North Star Metric: jumlah peserta aktif dalam program pewarisan budaya berkelanjutan. Pengukuran hasil regenerasi yang sebenarnya membutuhkan pemantauan kemampuan dan keberlanjutan praktik dalam jangka panjang.

<!-- Sumber: halaman 12 -->

## 16 / Risk Analysis

| Risiko                                 | Dampak | Mitigasi                                                                                 |
| -------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| Terlalu banyak fitur                   | Tinggi | Batasi kedalaman MVP.                                                                    |
| Kesulitan mitra                        | Tinggi | Mulai komunitas lokal.                                                                   |
| Informasi budaya keliru                | Tinggi | Moderasi dan sumber rujukan.                                                             |
| Materi bahasa keliru                   | Tinggi | Validasi penutur kompeten.                                                               |
| Penyalahgunaan dokumentasi             | Tinggi | Persetujuan dan pembatasan akses.                                                        |
| Validasi palsu                         | Tinggi | Verifikasi mentor dan riwayat evaluasi.                                                  |
| Reservasi berlebih                     | Sedang | Validasi kapasitas konsisten.                                                            |
| Literasi digital mitra                 | Sedang | Dasbor sederhana.                                                                        |
| Komersialisasi berlebihan              | Tinggi | Kendali komunitas.                                                                       |
| Waktu kompetisi                        | Tinggi | Prioritas MVP.                                                                           |
| Halusinasi dan bias budaya AI          | Tinggi | RAG, rujukan nyata, evaluasi oleh penelaah dan penolakan saat bukti kurang.              |
| Kebocoran informasi / prompt injection | Tinggi | Filter akses sumber, minimisasi data, abaikan instruksi dari konten dan uji adversarial. |
| Kuota, biaya dan gangguan AI           | Sedang | Pembatasan permintaan, timeout, pemantauan biaya dan fallback tanpa AI.                  |

## 17 / Acceptance Criteria

| Modul             | Kriteria penerimaan                                                                                                                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eksplorasi        | Cari dan filter; peta dan detail tampil; dokumentasi dan sumber tersedia.                                                                                                                                                                                                    |
| Belajar           | Materi dapat diselesaikan; kuis dinilai; progres tersimpan.                                                                                                                                                                                                                  |
| Regenerasi        | Mitra membuat program; pengguna mendaftar; seleksi dan evaluasi mentor berhasil.                                                                                                                                                                                             |
| Wisata & Workshop | Aktivitas dapat dibuat; reservasi berhasil; kapasitas tidak terlampaui; status terlihat.                                                                                                                                                                                     |
| Portofolio        | Riwayat tampil; karya dapat diunggah; kompetensi dapat divalidasi.                                                                                                                                                                                                           |
| Operasional       | Autentikasi dan hak akses; dasbor mitra/admin; moderasi; responsif mobile dan desktop.                                                                                                                                                                                       |
| Asisten Budaya AI | Tanya jawab dari dua modul; sumber yang dirujuk dapat dibuka; tautan rekomendasi sesuai data; jawaban dapat dilaporkan; admin dapat menonaktifkan sumber.                                                                                                                    |
| Pengujian AI      | 30 pertanyaan faktual terkurasi: minimal 27 jawaban didukung sumber; semua rujukan valid. Uji tambahan pertanyaan tanpa sumber, akses terbatas, prompt injection, kuota dan gangguan API; tidak boleh bocor konten terbatas atau mengubah data. Fitur utama tetap berfungsi. |

Pengujian aktual dilakukan pada Phase 08. Kriteria tambahan mengikuti prioritas FR/NFR dan aturan bisnis yang disepakati.

<!-- Sumber: halaman 13 -->

## 18 / Finalisasi dan roadmap

| Phase                            | Status                                                  |
| -------------------------------- | ------------------------------------------------------- |
| 01 Research & Problem Validation | Pass with notes                                         |
| 02 Competitor Analysis           | Pass with notes                                         |
| 03 Novelty & Value Proposition   | Pass with notes                                         |
| 04 Product Planning              | Ready for review – 5 fitur utama + Asisten AI disetujui |
| 05 System Design                 | Berikutnya setelah review PRD                           |
| 06 UI/UX Design                  | Belum                                                   |
| 07 Development                   | Belum                                                   |
| 08 Testing & Validation          | Belum                                                   |
| 09 Competition Preparation       | Belum                                                   |

Dokumen ini mencakup 5 fitur utama, 11 fitur pendukung, 3 role akun, 33 FR, 15 NFR dan 17 aturan bisnis. Nama aplikasi WARISAN, cover WARIS, lima fitur utama dan Asisten Budaya AI mengikuti keputusan pengguna. Role, prioritas rinci, target konten, komisi, model bisnis dan standar teknis merupakan rancangan untuk review; belum dinyatakan tervalidasi atau telah diimplementasikan. Prioritas AI dasar sebagai Must Have, akses dengan akun, kuota, target uji dan batas latensi merupakan usulan perencanaan. Tech stack, ERD, API, model AI, penyedia, retrieval dan deployment akan dirancang pada Phase 05.

### Dokumen acuan

Phase 01 – Research & Problem Validation (revisi layout); Phase 02 – Competitor Analysis; Phase 03 – Novelty & Value Proposition (revisi); pembahasan Product Planning dan BMC pada 3 Desember 2026. Dokumen ini merupakan konsolidasi perencanaan, bukan verifikasi ulang riset atau kompetitor.
