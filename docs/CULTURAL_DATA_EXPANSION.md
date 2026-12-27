# Pengayaan Data Budaya dan Peta Nusantara

## Hasil audit Supabase Development

| Ukuran                                                    | Sebelum | Sesudah |
| --------------------------------------------------------- | ------: | ------: |
| Budaya terbit                                             |      20 |      23 |
| Lokasi publik valid                                       |      13 |      16 |
| Provinsi dengan marker                                    |      10 |      13 |
| Lokasi dengan koordinat kosong, di luar rentang, atau 0/0 |       0 |       0 |
| Lokasi tanpa budaya atau sumber lokasi yang cocok         |       0 |       0 |
| Budaya tanpa lokasi                                       |       8 |       8 |
| Budaya terbit tanpa foto terbit                           |      16 |      16 |
| Sumber budaya                                             |      33 |      40 |
| Sumber basis pengetahuan publik terbit                    |      40 |      43 |
| Penilaian regenerasi                                      |       0 |       0 |

Marker dihitung dari baris yang dapat dibaca sebagai `anon`, dengan budaya induk terbit dan posisi valid. Jumlah ikon di layar bergantung pada zoom karena pengelompokan.

| Provinsi            | Marker sebelum | Marker sesudah |
| ------------------- | -------------: | -------------: |
| Aceh                |              1 |              1 |
| Bali                |              2 |              2 |
| DI Yogyakarta       |              2 |              2 |
| Jambi               |              0 |              1 |
| Jawa Barat          |              1 |              1 |
| Jawa Tengah         |              2 |              2 |
| Jawa Timur          |              1 |              1 |
| Maluku              |              0 |              1 |
| Nusa Tenggara Timur |              1 |              1 |
| Papua               |              1 |              1 |
| Sulawesi Selatan    |              1 |              1 |
| Sulawesi Tengah     |              0 |              1 |
| Sumatera Barat      |              1 |              1 |

Delapan budaya tanpa lokasi tetap tersedia di Arsip. Keterangan lokasi baru menandai titik representatif dan tidak mengklaim titik asal tunggal.

## Peta dan integrasi

Landing dan Beranda semula meminta paling banyak delapan baris, dengan daftar yang hanya mengizinkan Kampung Naga dan Borobudur. Endpoint peta serta faset wilayah juga menghentikan kueri pada 500 baris. Landing dan Beranda kini membaca hasil publik yang sama dengan Arsip. Kueri mengambil halaman berurutan dengan pengurutan stabil dan menyaring posisi yang tidak valid. RLS tetap membatasi lokasi privat dan konten yang belum terbit. Tidak ada migrasi skema.

Peta membuka cakupan Indonesia dan menyediakan pencarian, kategori, provinsi, panel detail, serta tautan ke Arsip. Leaflet tetap dimuat saat mendekati viewport. Penanda dikelompokkan dalam grid piksel pada zoom rendah. Lokasi yang bertumpuk persis tetap dapat dipilih dari popup. Panel menampilkan satu ringkasan terpilih agar jumlah elemen dokumen tidak bertambah sebanding dengan ukuran katalog.

## Entri, lokasi, dan hak gambar

- **Kompleks Percandian Muarajambi** memakai Candi Gumpung, Kabupaten Muaro Jambi, sebagai titik representatif pada `-1.477192, 103.667048`. Foto Rd ramadrian diperkecil dan dikonversi ke WebP dalam lisensi CC BY-SA 4.0. [Registrasi Candi Gumpung](https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB000220) · [Dokumen pengajuan Muarajambi](https://whc.unesco.org/en/tentativelists/6827/) · [Foto dan lisensi](https://commons.wikimedia.org/wiki/File:Candi_Muaro_Jambi.jpg)
- **Warisan Megalitik Lore Lindu** memakai Situs Pokekea, Kabupaten Poso. Koordinat DMS pada dokumen pengajuan dikonversi ke desimal sekitar `-1.691232, 120.213039`. Foto Sander.van.hulsenbeek diperkecil dan dikonversi ke WebP dalam lisensi CC BY-SA 4.0. [Dokumen dan koordinat Pokekea](https://whc.unesco.org/en/tentativelists/6826/) · [Foto dan lisensi](https://commons.wikimedia.org/wiki/File:Kalamba%27s_at_Pokekea.jpg)
- **Lanskap Sejarah Kepulauan Banda** memakai titik pandang foto Benteng Belgica di Banda Neira, Kabupaten Maluku Tengah, pada `-4.525906, 129.898545`. Posisi ini merupakan lokasi pengambilan foto. Foto David Stanley diperkecil dan dikonversi ke WebP dengan lisensi CC BY 2.0. [Dokumen pengajuan Kepulauan Banda](https://whc.unesco.org/en/tentativelists/6065/) · [Foto, geotag, dan lisensi](<https://commons.wikimedia.org/wiki/File:Fort_Belgica_(48250814991).jpg>)

Ketiga catatan UNESCO di atas merupakan pengajuan Indonesia di Daftar Tentatif. Status pendaftaran Warisan Dunia dan prioritas regenerasi tidak ditetapkan dari catatan tersebut. Seed memakai identitas tetap, memeriksa benturan slug dan nama, memakai alur draft, tinjauan, lalu terbit. Ingestion menghasilkan masing-masing satu sumber, potongan teks, dan embedding melalui pipeline Gemini yang tersedia. Pencarian Global membaca budaya terbit dari katalog.

## Baseline sebelum pengayaan 25 provinsi

Target sekitar 400 budaya dan 38 provinsi masih kekurangan sekitar 377 budaya dan marker di 25 provinsi. Provinsi tanpa marker adalah Sumatera Utara, Riau, Kepulauan Riau, Bengkulu, Sumatera Selatan, Kepulauan Bangka Belitung, Lampung, Banten, DKI Jakarta, Nusa Tenggara Barat, Kalimantan Barat, Kalimantan Tengah, Kalimantan Selatan, Kalimantan Timur, Kalimantan Utara, Sulawesi Barat, Sulawesi Tenggara, Sulawesi Utara, Gorontalo, Maluku Utara, Papua Barat, Papua Barat Daya, Papua Tengah, Papua Selatan, dan Papua Pegunungan.

Pemeriksaan sumber menghasilkan temuan berikut.

- Tabel DAPOBUD menyediakan kerangka nomor, nama, domain, provinsi, dan tahun penetapan. Pemeriksaan halaman publik belum menghasilkan ekspor lengkap per objek yang siap dikurasi. [DAPOBUD WBTb](https://dapobud.kemenbud.go.id/wbtb/)
- Halaman negara UNESCO ICH menampilkan tantangan akses pada pemeriksaan ini. Daftar ICH dapat dipakai sebagai rujukan status masing-masing entri ketika dapat diakses. [UNESCO ICH Indonesia](https://ich.unesco.org/en/state/indonesia-ID)
- Dataset nasional Satu Data yang ditemukan merangkum jumlah atau persentase. Sebagian dataset daerah menyediakan tautan yang tercatat bermasalah. [Jumlah penetapan WBTb 2024](https://data.go.id/dataset/dataset/jumlah-warisan-budaya-takbenda-yang-telah-ditetapkan-tahun-2024-2024) · [Contoh dataset daerah](https://data.go.id/dataset/dataset/objek-warisan-budaya-yang-dipublikasikan2)
- Ina-Geoportal membutuhkan JavaScript dan pemeriksaan belum memperoleh lapisan publik yang dapat digabungkan langsung dengan objek budaya. [Ina-Geoportal BIG](https://tanahair.indonesia.go.id/portal-web/)

Pengayaan berikutnya memerlukan ekspor per objek dari registri budaya dengan ID tetap dan kode wilayah, referensi lokasi dari BIG atau registri situs, serta foto dengan pencipta dan tautan lisensi masing-masing. Catatan sejarah dan nilai budaya ditinjau per entri. Titik untuk tradisi tersebar memerlukan rujukan tempat yang relevan dan pelabelan representatif.

## Verifikasi

- Audit SQL dilakukan pada Supabase Cloud Development melalui TLS. Preflight seed memakai satu transaksi yang di-rollback sebelum penerapan. Uji ulang idempotensi mencakup penambahan budaya dan sumber basis pengetahuan.
- Build produksi, pemeriksaan tipe, dan uji Vitest discovery lulus. API aplikasi lokal yang terhubung ke Development mengembalikan 16 marker di 13 provinsi. Detail, filter provinsi dan kategori, dan Pencarian Global menemukan masing-masing dari tiga entri baru. Ingestion menambahkan 3 sumber dan 3 embedding dengan 0 gagal. Pengulangan melewati ketiganya tanpa membuat embedding baru.
- Sembilan skenario Playwright terarah lulus pada pengujian dan pengulangan terkait. Cakupannya meliputi Arsip, API GeoJSON dengan 405 titik sintetis valid dan satu titik 0/0 yang ditolak, filter provinsi Beranda, pencarian marker, klaster, navigasi detail, serta peta Landing pada desktop dan mobile.
- Tambahan data berada di Supabase Development. Kode, manifest, dan aset berada di working tree `main`. Tidak ada commit, push, deploy, atau perubahan skema.

## Pengayaan cakupan 38 provinsi

Tahap berikutnya menyiapkan satu entri untuk setiap provinsi yang belum mempunyai marker. Gelombang pertama memuat Bawomataluo, Muara Takus, Masjid Penyengat, Benteng Marlborough, Benteng Kuto Besak, Pugung Raharjo, Keraton Kaibon, Museum Fatahillah, Benteng Kalamata, dan Masjid Agung Keraton Buton. Gelombang kedua memuat 15 provinsi lainnya.

Nama, koordinat, jenis lokasi, rujukan resmi, pencipta foto, serta pranala lisensi per entri dicatat di [manifest cakupan provinsi](../supabase/seed/culture-province-coverage.mjs). Untuk lokasi yang sumber resminya memberikan alamat, koordinat diperiksa melalui peta situs. Untuk objek yang mencakup kawasan luas atau tradisi yang tersebar, marker diberi label titik representatif dan sumbernya menjelaskan titik orientasi yang dipakai.

- Koordinat Waruga Sawangan memakai survei lapangan dalam publikasi katalog arkeologi pemerintah. Titik itu berada di sekitar Desa Sawangan, sedangkan koordinat pada entri registrasi menunjuk lokasi berbeda. [Survei](https://repositori.kemendikdasmen.go.id/24365/1/Ragam%20wadah%20kubur%20di%20indonesia.pdf#page=64) · [Registrasi](https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB001679)
- Bawomataluo dicatat berdasarkan dokumen pengajuan Indonesia pada Daftar Tentatif. Entri pengayaan ini tidak menetapkan status UNESCO atau tingkat risiko regenerasi. [Dokumen pengajuan](https://whc.unesco.org/en/tentativelists/5463/)
- Foto lokal berupa WebP dengan lebar maksimal 960 px. Kredit dan sumber lisensi dicatat untuk setiap gambar. Foto Pulau Doom adalah arsip udara 1955 berstatus CC0. Foto Kamoro adalah dokumentasi pameran dari Kedutaan Besar AS yang ditandai domain publik. Foto perisai Asmat memperlihatkan koleksi Museum Nasional dan dikreditkan kepada fotografer yang memberikan lisensi CC BY-SA 4.0. [Doom](https://commons.wikimedia.org/wiki/File:Doom_Island_1955.jpg) · [Kamoro](https://commons.wikimedia.org/wiki/File:Ambassador_and_Mrs._Marciel_host_Kamoro_Art_Exhibit_to_support_Papuan_art_and_culture_%286285144357%29.jpg) · [Asmat](https://commons.wikimedia.org/wiki/File:Perisai_Asmat_20261011_135407_650.jpg)

Opsi `--province-coverage` pada `scripts/seed-culture-preview.mjs` memakai alur moderasi dan mekanisme pencegahan duplikasi yang sama dengan seed sebelumnya. Gelombang kedua memverifikasi sepuluh entri gelombang pertama sebagai data yang sudah cocok. Aset foto berada di working tree dan dilayani oleh aplikasi lokal.

| Audit publik Supabase Development | Sebelum | Gelombang 1 | Gelombang 2 |
| --------------------------------- | ------: | ----------: | ----------: |
| Budaya terbit                     |      23 |          33 |          48 |
| Marker valid                      |      16 |          26 |          41 |
| Provinsi dengan marker            |      13 |          23 |          38 |
| Rujukan budaya                    |      40 |          60 |         103 |

Audit anonim setelah gelombang kedua menemukan semua 25 entri baru, koordinat sesuai manifest, dan foto dengan atribusi berlisensi pada setiap entri. Seluruh provinsi mempunyai marker. Katalog masih berjarak 352 entri dari target sekitar 400 budaya.

Audit SQL menemukan nol koordinat tidak valid dan nol relasi lokasi yang tidak lengkap. Preflight setelah penerapan melaporkan 146 baris cocok dan tanpa perubahan. Ingestion menambahkan 25 sumber dan 25 embedding, sehingga jumlah sumber basis pengetahuan publik terbit menjadi 68. Pengulangan melewati semua 25 entri tanpa membuat embedding baru.

API aplikasi lokal yang terhubung ke Development mengembalikan 41 marker di 38 provinsi. Untuk setiap entri baru, uji terarah memeriksa detail Arsip, filter provinsi dan kategori, koordinat GeoJSON, hasil Pencarian Global, serta respons gambar WebP. Seluruh 25 entri lulus. Lint, format berkas terkait, typecheck, dua tes unit discovery, dan build Next.js 16.5.1 lulus. Pemeriksaan `npm run check` global berhenti di format berkas `docs/ADMIN_DASHBOARD_REDESIGN_REPORT.md` yang sudah ada.

Playwright Arsip dan Discovery menghasilkan 18 lulus dan 3 gagal. Keenam tes Arsip serta interaksi peta pada lebar 390 dan 1440 piksel lulus. Tiga kegagalan yang tercatat adalah ukuran target sentuh beberapa marker pada Landing, heading Kampung Naga yang tidak ditemukan pada skenario Beranda, dan kontrol Mulai Belajar Bahasa yang tidak ditemukan pada skenario kuis.

## Penambahan dari provinsi dengan satu entri

Audit awal menemukan 35 provinsi dengan satu marker. Dua gelombang pertama memakai [manifest kedalaman provinsi](../supabase/seed/culture-province-depth.mjs) dan menambahkan masing-masing satu entri di 26 provinsi tersebut.

| Audit Supabase Development  | Sebelum | Gelombang 1 | Gelombang 2 |
| --------------------------- | ------: | ----------: | ----------: |
| Budaya terbit               |      48 |          60 |          74 |
| Marker publik               |      41 |          53 |          67 |
| Provinsi dengan marker      |      38 |          38 |          38 |
| Provinsi dengan satu marker |      35 |          23 |           9 |

Untuk memperbesar batch, objek katalog DAPOBUD dipadankan dengan kandidat berfoto berdasarkan nama. Pasangan itu diperiksa lagi melalui detail resmi, kecocokan titik di peta atau geotag foto, serta metadata lisensi dan kecocokan subjek di Commons. Nama yang sama saja tidak cukup untuk publikasi. [Katalog Cagar Budaya DAPOBUD](https://dapobud.kemenbud.go.id/cagar-budaya/)

Tiga gelombang lanjutan menerbitkan situs terdaftar, mengisi delapan provinsi yang masih memiliki satu marker setelah Jawa Barat mendapat tambahan, lalu menambahkan 39 tradisi hidup. Sepuluh situs tambahan berikutnya lolos pencocokan nama dan koordinat fitur peta.

| Gelombang                               | Entri baru | Budaya terbit | Marker publik | Provinsi dengan satu marker |
| --------------------------------------- | ---------: | ------------: | ------------: | --------------------------: |
| 3 · Situs terdaftar                     |         62 |           136 |           129 |                           8 |
| 4 · Provinsi prioritas                  |          8 |           144 |           137 |                           0 |
| 5 · Tradisi hidup                       |         39 |           183 |           176 |                           0 |
| 6 · Situs terdaftar                     |         10 |           193 |           186 |                           0 |
| 7 · Museum bernomor registrasi nasional |         71 |           264 |           257 |                           0 |
| 8 · Tradisi terdaftar                   |         37 |           301 |           294 |                           0 |
| 9 · Entri dengan rujukan daerah         |          9 |           310 |           303 |                           0 |

[Manifest situs terdaftar](../supabase/seed/culture-registered-sites.mjs) mencatat detail DAPOBUD, koordinat pembanding, dan foto per objek. [Manifest tradisi](../supabase/seed/culture-registered-traditions.mjs) merekam nomor penetapan DAPOBUD modern. Nomor lama pada indeks kandidat berbeda format, sehingga pencocokan dilakukan dari pencarian nama dan pemeriksaan detail, wilayah sebaran, serta subjek foto.

Marker tradisi memakai titik pandang foto jika geotag mendukung wilayah yang didokumentasikan. Untuk tradisi yang lokasinya dicatat sebagai sebaran, marker diberi label titik orientasi provinsi atau wilayah. Pemilihan titik tersebut tidak menetapkan asal tunggal atau lokasi pelaksanaan. Foto yang memperlihatkan konteks koleksi, pementasan, atau wilayah diberi keterangan pada entri terkait.

[Manifest museum](../supabase/seed/culture-registered-museums.mjs) mencatat nomor registrasi nasional dan rujukan direktori Kementerian Kebudayaan. Lokasi museum diperiksa terhadap peta pada profil resmi. Foto diperiksa berdasarkan subjek, pencipta, dan lisensi yang tercantum pada halaman sumber. [Sistem Registrasi Museum](https://museum.kemenbud.go.id/museum)

Gelombang kesembilan menambahkan antara lain Suling Tambur Arborek, Tari Tumbu Tanah, Tumbilotohe, dan Kampung Adat Praijing. Rujukan Kementerian Pariwisata, Pemerintah Provinsi Papua Barat, DAPOBUD, dan sumber peta tersimpan di [manifest kedalaman provinsi](../supabase/seed/culture-province-depth.mjs). Marker Tumbu Tanah memakai titik orientasi Kabupaten Manokwari pada koordinat Pulau Mansinam. Foto menampilkan penampilan di Pegunungan Arfak.

Sembilan gelombang menambah 262 budaya dan 262 marker ke Supabase Development. Seluruh 38 provinsi mempunyai sedikitnya dua marker. Target 400 masih berjarak 90 budaya. Katalog DAPOBUD menyediakan kandidat tambahan, tetapi sebagian belum mempunyai padanan koordinat atau foto dengan lisensi yang dapat diverifikasi. Kandidat dengan bukti tersebut belum lengkap ditahan dari publikasi. [Katalog WBTB DAPOBUD](https://dapobud.kemenbud.go.id/wbtb/)

### Verifikasi akhir

- Audit REST anonim memeriksa deskripsi, sejarah, koordinat, presisi lokasi, rujukan, dan atribusi foto untuk semua 262 entri tambahan. Audit menemukan 859 rujukan budaya. Audit SQL menemukan nol koordinat tidak valid dan nol relasi tidak lengkap. Delapan budaya lama belum memiliki lokasi dan 16 budaya lama belum memiliki foto terbit.
- API lokal mengembalikan 303 fitur GeoJSON. Semua 262 marker tambahan dibandingkan dengan manifest. Lima belas sampel lulus untuk detail, filter kategori dan provinsi, Pencarian Global, dan respons gambar WebP.
- Ingestion menambahkan 262 sumber dan 262 embedding tanpa kegagalan. Total sumber basis pengetahuan publik menjadi 330. Preflight ulang keempat kelompok seed tidak menemukan perubahan yang perlu disimpan.
- Lint, typecheck, dua tes unit discovery, build Next.js 16.5.1, dan delapan skenario Playwright terarah lulus. Pemeriksaan global `npm run check` berhenti pada format laporan desain Admin yang sudah ada. Pengujian dilakukan secara lokal dan di Supabase Development.
- Perubahan kode, manifest, dan foto berada di working tree `main`. Foto terlayani di aplikasi lokal. Tidak ada commit, push, deployment, perubahan skema, atau perubahan kebijakan RLS.

## Penyelesaian target sekitar 400 budaya

Tiga gelombang tambahan menerbitkan 91 budaya dan 91 marker di Supabase Development. Setiap entri mencantumkan sumber deskripsi, rujukan koordinat, dan kredit serta lisensi foto di [manifest kedalaman provinsi](../supabase/seed/culture-province-depth.mjs).

| Gelombang                                                    | Entri baru | Budaya terbit | Marker publik |
| ------------------------------------------------------------ | ---------: | ------------: | ------------: |
| Awal                                                         |          0 |           310 |           303 |
| 10 · Provinsi dengan marker paling sedikit dan tradisi lokal |         31 |           341 |           334 |
| 11 · Provinsi prioritas, cagar budaya, dan museum            |         38 |           379 |           372 |
| 12 · Kuliner, batik, dan artefak tradisional                 |         22 |           401 |           394 |

Ketujuh provinsi yang semula memiliki dua marker sekarang memiliki sedikitnya tiga. Bengkulu dan Papua Selatan mencapai lima marker. Kalimantan Tengah, Kepulauan Riau, Papua Pegunungan, dan Sulawesi Barat mencapai empat. Papua Tengah mencapai tiga. Titik orientasi dipakai untuk tradisi yang tersebar. Sebagai contoh, Paniai menjadi orientasi Emawa Mee dan foto mendokumentasikan sebuah Emawa di Nabire. [Katalog WBTB DAPOBUD](https://dapobud.kemenbud.go.id/wbtb/) · [Naskah Akademik RTRW Papua Tengah](https://jdih.papuatengahprov.go.id/wp-content/uploads/2025/08/Naskah-Akademik-Raperda-RTRW-Provinsi-Papua-Tengah.pdf#page=108)

Gelombang tematik menambahkan antara lain batik tulis Jambi, batik Garutan, batik Madura, ikan asar, mi Aceh, sate lilit, dan nasi liwet. Rencong, sikin panyang, rudus, dan salawaku didokumentasikan melalui sejarah, identitas budaya, atau koleksi museum. Foto rudus berasal dari program Open Access The Metropolitan Museum of Art. Foto sikin panyang berasal dari koleksi Museum aan de Stroom. [Rudus](https://www.metmuseum.org/art/collection/search/662961) · [Sikin panyang](https://commons.wikimedia.org/wiki/File:Sikin_panjang_zwaard_met_schede,_asset_NJWjIivLLMsYLnFgXNCYoILS.jpg)

### Verifikasi gelombang 10–12

- Audit REST anonim membaca seluruh 1.131 rujukan dan memverifikasi foto, rujukan, koordinat, serta presisi marker baru. Seluruh 91 foto tambahan lolos pemeriksaan WebP dengan lebar maksimal 960 piksel.
- API lokal mengembalikan 394 fitur GeoJSON. Koordinat 91 marker terbaru cocok dengan manifest. Tiga belas sampel lulus pemeriksaan detail Arsip, filter peta, Pencarian Global, dan respons foto.
- Setelah rujukan budaya melewati batas 1.000 baris per respons, ingestion membaca rujukan dalam halaman 500 baris dengan urutan stabil. Ketiga gelombang menambahkan 91 sumber pengetahuan dan 91 embedding tanpa kegagalan pada penerapan akhir. Audit SQL mencatat 421 sumber pengetahuan berstatus terbit, nol lokasi dengan koordinat tidak valid, dan nol relasi lokasi yang tidak lengkap. Preflight ulang memeriksa 799 baris tanpa perubahan.
- Lint dan format berkas terkait, typecheck, dua tes unit discovery, serta delapan skenario Playwright Arsip dan Peta lulus. Skenario browser mencakup viewport 390 dan 1440 piksel, filter, navigasi, pagination, dan cadangan ubin peta. `npm run check` berhenti pada format laporan Admin yang sudah ada.
- Seluruh publikasi dilakukan di Supabase Development. Aset dan manifest berada di working tree `main`. Foto diuji di aplikasi lokal. Tidak ada commit, push, deployment, migrasi, atau perubahan RLS.

## Audit ulang lokasi dan peta bersama

Audit mencakup seluruh 401 budaya terbit pada Development. Awalnya tersedia 394 titik publik, dengan satu budaya mempunyai lebih dari satu titik dan delapan budaya masih tanpa titik. Angklung, Batik Indonesia, Wayang, Keris, Gamelan, Jamu, Pencak Silat, dan Tari Bali kini mempunyai titik representatif yang tertaut ke rujukan lokasi pertunjukan, koleksi, sentra, atau lembaga pelestarian. Peta menjelaskan fungsi titik dan cakupan tradisinya.

| Koreksi lokasi                        | Lintang dan bujur sebelum | Lintang dan bujur sesudah |
| ------------------------------------- | ------------------------- | ------------------------- |
| Situs Gunung Padang, Cianjur          | −0.965432, 100.348707     | −6.993714, 107.056265     |
| Stasiun Malang Kota Baru, Kota Malang | −3.731080, 104.331979     | −7.977540, 112.637040     |

Kedua titik lama merujuk tempat lain yang bernama mirip. Rujukan lama ditandai sebagai ditolak. Foto Gunung Padang juga diganti dengan dokumentasi Situs Megalitikum Gunung Padang di Cianjur oleh Mohammad Fadli, berlisensi CC BY-SA 3.0. [Koordinat Gunung Padang dari BIG](https://sinar.big.go.id/Pencarian/Detail/47597) · [Peta bangunan lama Stasiun Malang](https://mapcarta.com/W427952883) · [Foto Gunung Padang](https://commons.wikimedia.org/wiki/File:Gunung_Padang_Site.jpg)

Uji spasial akhir membandingkan 402 lokasi dengan layer BIG untuk 38 provinsi, lalu memakai peta administrasi kabupaten atau kota sebagai pembanding. Sebanyak 387 titik berada di dalam poligon provinsi terdaftar. Empat belas titik berada dalam jarak paling jauh 200 meter dari garis pesisir pada poligon yang disederhanakan. Titik rujukan UNESCO untuk Kompleks Prambanan berada pada kawasan lintas Sleman dan Klaten, sekitar 240 meter dari garis DI Yogyakarta pada layer audit. Titik tepi tersebut ditinjau terhadap identitas tempat dan sumbernya. Total akhir mencakup 215 titik situs dan 187 titik representatif. [Layer batas provinsi BIG](https://geoservices.big.go.id/gis/rest/services/STIG/Batas_Provinsi/MapServer/0) · [Peta UNESCO Prambanan](https://whc.unesco.org/en/list/642/maps)

Landing dan Beranda merender komponen peta yang sama dan membaca sumber data publik yang dipaginasi. Kedua halaman menampilkan 402 lokasi untuk 401 budaya. Kontrol dan penanda pada peta Arsip User juga memakai komponen yang sama. Penanda dan klaster mempunyai target 44 piksel, penanda terpilih dibedakan secara visual, dan hasil pencarian atau filter dibingkai otomatis. Titik yang berimpit tetap bisa dipilih lewat daftar klaster.

Audit aplikasi lokal memverifikasi 402 fitur, 401 slug unik, koordinat hasil koreksi, tautan detail, dan reset filter. Penanda awal tidak saling tumpang tindih pada lebar 390 dan 1440 piksel. Sepuluh entri terdampak berhasil disinkronkan ulang ke Asisten Budaya. Preflight ulang untuk data inti dan situs terdaftar hanya menemukan baris yang sudah sesuai.

Build Next.js 16.5.1, dua tes unit discovery, dan sembilan skenario Playwright lulus. Pemeriksaan global `npm run check` berhenti pada format laporan Admin yang sudah ada. Data diterapkan hanya di Supabase Development. Perubahan aplikasi diuji secara lokal di working tree `main`.

## Penempatan titik yang berimpit

Pemeriksaan ulang 402 titik menemukan 42 kelompok koordinat identik yang mencakup 166 entri. Sebagian memakai titik orientasi provinsi untuk tradisi dari wilayah yang lebih spesifik. Sebanyak 28 titik representatif kini memakai rujukan lokal. Enam entri yang berbagi koordinat Gedung Merdeka dipindahkan ke Sukamantri, Battembat, Mulyasari, Museum Sri Baduga, Cibungur, dan Cisaat. Titik Gedung Merdeka kini hanya menampilkan situs tersebut. [Manifest hasil peninjauan](../supabase/seed/culture-location-review.mjs)

Audit akhir menemukan 38 kelompok koordinat identik dengan 135 entri. Entri yang masih berbagi titik mencakup tradisi dengan tempat pelestarian atau titik orientasi yang sama. Klik klaster membuka penanda individual yang terhubung oleh garis ke koordinat bersama. Koordinat yang dikirim API tetap mengikuti sumber. Klik penanda memusatkan tampilan pada pilihan dan memperbarui panel detail.

Seluruh 401 budaya tetap terpetakan di 38 provinsi. Pembandingan ulang dengan poligon BIG menemukan 14 titik pesisir atau perbatasan yang sudah teridentifikasi pada audit sebelumnya. Seluruh 28 entri yang direvisi berhasil disinkronkan ke Asisten Budaya. Data diperbarui hanya di Supabase Development.

Build dan sembilan skenario Playwright lulus. Dry-run ulang untuk seed tradisi, kedalaman provinsi, dan ekspansi tidak menemukan perubahan yang perlu diterapkan.

### Peninjauan 38 kelompok tersisa

Peninjauan lanjutan mencakup 135 entri yang berbagi koordinat dalam 38 kelompok. Sebanyak 34 penanda dari 21 kelompok asal dipindahkan ke rujukan yang lebih spesifik di Supabase Development. Jumlah entri yang berbagi titik turun menjadi 106 dalam 37 kelompok. Kelompok terbesar turun dari 13 menjadi 8 entri. Cakupan tetap 402 penanda untuk 401 budaya terbit di 38 provinsi.

Rujukan resmi digunakan untuk menetapkan keterkaitan budaya dengan tempat. Koordinat diperiksa pada gazeter BIG, direktori pemerintah, atau peta rujukan yang menyebut wilayah yang sama. Penanda Kasongan memakai ruas jalan yang tercatat di Bangunjiwo. Tamanmartani memakai titik wilayah sentra kuliner Kalasan. Mak Yong memakai titik orientasi Kayu Arang di Desa Mantang Lama. Setiap perubahan menyimpan rujukan dan mempertahankan jenis penanda representatif. [Gazeter Kasongan](https://sinar.big.go.id/pencarian/detail/660097), [Sentra Kalasan](https://pasti.slemankab.go.id/place/ayam-goreng-candisari-kalasan), [Rujukan Mak Yong](https://repositori.kemendikdasmen.go.id/27158/2/Deskripsi%20Seni%20Kepulauan%20Riau.pdf#page=84), [Manifest hasil peninjauan](../supabase/seed/culture-location-review.mjs)

Kawasan yang punya rujukan bersama tetap berbagi titik, termasuk Setu Babakan, Desa Lembar Selatan, dan Pasar Gede Harjonagoro. Situs tetap dipetakan pada koordinat situsnya. Penempatan budaya yang rujukannya masih terlalu umum perlu ditinjau lagi saat sumber tingkat desa, kawasan, atau tempat tersedia.

Seluruh 34 penanda hasil koreksi lulus pemeriksaan batas provinsi BIG. Titik orientasi Museum Betawi di Setu Babakan mengikuti gazeter BIG yang mencatat Srengseng Sawah, Jakarta Selatan. Untuk Kayu Arang, KPU Bintan memberi rujukan koordinat hingga tingkat alamat dan menempatkannya di Kecamatan Mantang. Kedua rujukan resmi tersebut dipakai saat poligon kabupaten atau kota yang disederhanakan menghasilkan selisih di perbatasan dan pulau kecil. [Museum Betawi Setu Babakan](https://sinar.big.go.id/Pencarian/Detail/129379), [Lampiran koordinat KPU Kabupaten Bintan](https://jdih.kpu.go.id/data-kabko/bintan/data_kepkpud/601%20SALINAN%20SK%20Perubahan%20Alamat%20TPS%20Pilkada%202024.pdf#page=15)

Penerapan memperbarui 34 lokasi dan preflight ulang mengonfirmasi semuanya sudah sesuai. Pembacaan publik dengan peran `anon` mengonfirmasi 402 penanda. Audit seluruh lokasi menemukan nol koordinat tidak valid dan nol relasi lokasi yang tidak lengkap. Validasi seed untuk 401 budaya lulus dan indeks Asisten Budaya menyinkronkan ulang 34 sumber tanpa kegagalan. Pemeriksaan global berhenti pada format dokumen laporan Admin. Pemeriksaan format terarah mencakup dokumen dan manifest audit.

### Peninjauan 37 kelompok tersisa

Peninjauan 106 entri dimulai dari kelompok terbesar di Museum Fatahillah, Museum Tsunami Aceh, dan Setu Babakan. Tiga puluh penanda dari 17 kelompok asal diperbarui di Supabase Development. Penanda yang memakai koordinat bersama berkurang dari 106 menjadi 68, dalam 27 kelompok. Kelompok terbesar kini memuat tujuh budaya di Setu Babakan. Dua lokasi tambahan di kawasan tersebut memiliki rujukan khusus untuk tradisi Roti Buaya dan kuliner Gabus Pucung. [Pekan Lebaran Betawi](https://barat.jakarta.go.id/index.php/berita/gubernur-dki-jakarta-istri-hadiri-lebaran-betawi), [Gabus Pucung di Setu Babakan](https://jadesta.kemenpar.go.id/paket/sayur_gabus_pucung)

Asinan Betawi kini menunjuk ke Rawamangun, Keumamah ke Lampulo, Mi Aceh ke Peunayong, Tumbilotohe ke Tinelo Ayula, dan Tahu Gejrot ke Jatiseeng Kidul. Rujukan resmi menetapkan hubungan budaya dengan lokasi. Titik wilayah digunakan untuk tradisi atau sentra yang meliputi suatu kawasan. Entri yang masih memakai lokasi bersama mencakup kawasan pelestarian yang didokumentasikan dan budaya yang masih membutuhkan rujukan lokal lebih spesifik. [Asinan Kamboja](https://m.beritajakarta.id/read/157442/asinan-kamboja-eksis-sampai-tiga-generasi), [Rujukan Keumamah Lampulo](https://ppid.acehprov.go.id/assets/uploads/3lE1/informasi-publik/owkb/Daftar_Sertifikat_Halal_2022_Kelompok_Industri_Pengolahan1.pdf#page=7), [Mi Aceh Peunayong](https://prokopim.bandaacehkota.go.id/berita/28483/aminullah-perkenalkan-mie-aceh-pada-tamu-jkpi.html), [Festival Tumbilotohe](https://berita.gorontaloprov.go.id/2026/03/17/festival-tumbilotohe-hadirkan-inovasi-baru-wagub-harap-masuk-event-nasional/), [Kampung Tematik Tahu Gejrot](https://jdih.cirebonkab.go.id/storage/app/uploads/public/sk_/no_/620/sk_no_620_tahun_2024_tentang_penetapan_kampung_tematik_di_kabupaten_cirebon_tahun_2024.pdf#page=4)

Poligon BIG tingkat provinsi mengonfirmasi seluruh 30 titik hasil koreksi. Pemeriksaan dengan poligon kabupaten dan kota yang disederhanakan memberi selisih untuk dua titik Setu Babakan dan satu titik Laksa Betawi. Koordinat dan kota untuk titik tersebut mengikuti gazeter BIG dan data kelurahan Pemerintah Provinsi DKI Jakarta. [Museum Betawi Setu Babakan](https://sinar.big.go.id/Pencarian/Detail/129379), [Koordinat kelurahan Jakarta Barat](https://jdih.jakarta.go.id/tarikDataLokasiWilayah/jakarta_barat), [Manifest hasil peninjauan](../supabase/seed/culture-location-review.mjs)

Pembacaan ulang sebagai `anon` mengonfirmasi 402 penanda publik untuk 401 budaya di 38 provinsi. Perbandingan data sebelum dan sesudah mengonfirmasi 372 penanda lainnya tetap sama. Basis data mencatat nol koordinat tidak valid dan nol relasi lokasi tidak lengkap. Pemeriksaan poligon seluruh data masih menandai 13 titik pesisir dan perbatasan dari audit sebelumnya. Preflight ulang mengonfirmasi 30 penanda sudah sesuai. Asisten Budaya menyinkronkan ulang 30 sumber tanpa kegagalan. Validasi seed dan dua tes discovery lulus. `npm run check` berhenti di pemeriksaan format laporan Admin yang sudah ada.

### Peninjauan 27 kelompok tersisa

Audit lanjutan memprioritaskan Museum Negeri Lampung Ruwa Jurai dan Benteng Kalamata. Sebanyak 18 penanda representatif dari 14 kelompok asal diperbarui di Supabase Development. Setelah penerapan, entri dengan koordinat bersama berkurang dari 68 menjadi 42, dalam 17 kelompok. Kedua situs prioritas kini masing-masing memiliki satu penanda pada koordinat aslinya.

Seruit memakai titik wilayah kegiatan Nyeruit di Sabah Balau. Siger Pepadun memakai titik wilayah Begawi di Kotabumi Ilir. Badik Lampung memakai titik representatif Kelurahan Korpri Raya, Sukarame, berdasarkan catatan komunitas dalam katalog nasional. [Kegiatan Nyeruit](https://www.lampungprov.go.id/detail-post/gelar-kegiatan-nyeruit-bareng-upaya-pemprov-lampung-bersama-pkk-provinsi-lampung-lestarikan-budaya-lampung), [Begawi Kotabumi Ilir](https://www.lampungprov.go.id/detail-post/begawi-adat-keratuan-ratu-dipuncak), [Katalog Badik Lampung](https://upload.wikimedia.org/wikipedia/commons/f/f2/Katalog_Warisan_Budaya_Takbenda_Indonesia_2018_%28Buku_2%29.pdf#page=72)

Gohu Ikan memakai Pantai Sulamadaha sebagai lokasi jamuan budaya yang didokumentasikan Pemkot Ternate. Salawaku memakai Desa Sasur, Halmahera Barat, sebagai wilayah pertunjukan adat Sara re Selo yang diteliti Universitas Khairun. [Jamuan di Sulamadaha](https://ternatekota.go.id/berita/tonjolkan-ciri-khas-ternate-penutupan-rasaikota-diwarnai-dengan-tarian-daerah-dan-makanan-tradisional-ternate), [Koordinat Desa Sasur](https://satudata.malutprov.go.id/public/dataset/document/614), [Penelitian Sara re Selo](https://ejournal.unkhair.ac.id/index.php/geocivic/article/download/9254/pdf#page=3)

Setu Babakan memuat delapan penanda pada titik orientasi bersama setelah penambahan Sayur Besan dari Museum Fatahillah. Kementerian Pariwisata mencatat Sayur Besan di Perkampungan Budaya Betawi. Agats memakai koordinat museum untuk tiang Mbis berdasarkan catatan koleksinya. Kelompok bersama yang terdokumentasi tetap memakai koordinat tempat tersebut. [Perkampungan Budaya Betawi](https://jadesta.kemenpar.go.id/desa/perkampungan_budaya_betawi), [Dokumentasi koleksi Asmat](https://bp4d.asmatkab.go.id/uploads/1/2/0/8/120894538/rpjpd_kab_asmat_2025-2045.pdf#page=128)

Seluruh 18 koreksi lulus pemeriksaan poligon BIG tingkat provinsi. Poligon kabupaten dan kota yang disederhanakan menghasilkan selisih di Setu Babakan dan Korpri Raya. Setu Babakan mengikuti gazeter BIG. Titik Korpri Raya menggunakan rujukan kelurahan yang dicocokkan dengan GeoNames dan catatan resmi kelurahan di Kota Bandar Lampung. [Gazeter Setu Babakan](https://sinar.big.go.id/Pencarian/Detail/129379), [Kelurahan Korpri Raya](https://www.geonames.org/12489077/kelurahan-korpri-raya.html), [Data pendidikan Korpri Raya](https://referensi.data.kemendikdasmen.go.id/tabs.php?npsn=10807438), [Manifest hasil peninjauan](../supabase/seed/culture-location-review.mjs)

Pembacaan publik sesudah koreksi mengonfirmasi 402 penanda untuk 401 budaya di 38 provinsi. Sebanyak 384 penanda lain cocok dengan snapshot awal. Pemeriksaan menemukan nol koordinat tidak valid dan nol relasi lokasi tidak lengkap. Sepuluh titik yang ditandai poligon BIG tingkat provinsi berasal dari audit sebelumnya. Preflight ulang mengonfirmasi 18 penanda sudah sesuai dan Asisten Budaya menyinkronkan ulang 18 sumber tanpa kegagalan. Validasi seed, dua tes discovery, dan pemeriksaan format terarah lulus. Pemeriksaan global berhenti pada format laporan Admin yang sudah ada.
