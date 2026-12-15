# Phase 7.6 — Arsip Budaya dan GIS

Implementasi memakai pola modular monolith, tabel yang disetujui, dan komponen WARISAN. Strategi mulai Phase 7.6 mengutamakan fungsi, akurasi, keamanan, dan verifikasi. Phase 7.16 menangani penyempurnaan visual. [DD-013](DESIGN_DECISIONS.md#dd-013)

## Pemetaan persyaratan

| Persyaratan                                                       | Entitas dan akses                                                                                                                          | REST dan UI                                                                                                                                                            | Validasi dan penerimaan                                                                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| PRD FR-03, informasi dan dokumentasi budaya                       | `cultures`, `culture_categories`, `culture_sources`, `culture_media`. Kultur terbit, media terbit publik, dan sumber publik terverifikasi. | `GET /api/v1/cultures` dan `GET /api/v1/cultures/{slug}`. Arsip, detail, sumber, foto, dan budaya terkait.                                                             | Slug terbatas, 404 untuk catatan yang tidak tersedia, proyeksi kolom, dan atribusi media. CA-15–18 dan CA-44–49.                 |
| PRD FR-04, peta persebaran budaya                                 | `culture_locations` terkait `cultures` dan `culture_sources`. Lokasi terbit dan publik pada budaya terbit.                                 | `GET /api/v1/maps/cultures`, varian publik dan User dari halaman peta, pratinjau landing dan Beranda.                                                                  | Koordinat WGS 84, bbox berurutan, maksimum 500 titik, GeoJSON dan atribusi. CA-26–35 dan CA-57–58.                               |
| PRD FR-05, kebutuhan regenerasi terverifikasi                     | `regeneration_needs` terkait budaya, sumber, lokasi opsional, dan reviewer Admin aktif.                                                    | Prioritas pada respons peta, daftar, dan detail. Layer regenerasi dan legenda tekstual.                                                                                | Tampilkan tingkat terbit dan tanggal yang diizinkan. Pisahkan tingkat rendah dan belum dinilai. CA-50–56.                        |
| PRD FR-06, pencarian dan filter                                   | Basis data mencari nama, deskripsi, kategori, dan lokasi arsip; filter kategori, wilayah, dan prioritas.                                   | `GET /api/v1/cultures`, `GET /api/v1/culture-categories`, formulir URL, filter, pengurutan dan paginasi. Peta memakai data kategori dan wilayah dari relasi yang sama. | Daftar hanya menerima parameter yang dikenali, nilai harus tunggal dan dibatasi, `page_size` maksimum 48. CA-19–25 dan CA-36–43. |
| PRD NFR-01–07, responsivitas, keamanan, privasi, dan pemeliharaan | Factory REST memakai publishable key dan peran publik. Rute User memakai guard yang sudah tersedia.                                        | UI responsif, kontrol semantik, alternatif daftar peta, status memuat, hasil kosong, gagal, dan coba lagi.                                                             | Viewport, keyboard, regresi sesi dan RLS. CA-59–69.                                                                              |

## Rute dan kontrak

- `/arsip-budaya`, `/arsip-budaya/peta`, dan `/arsip-budaya/[slug]` memakai shell dan otorisasi User yang sudah ada.
- `/budaya`, `/budaya/peta`, dan `/budaya/[slug]` menyediakan informasi terbit kepada semua pengunjung sesuai PRD dan matriks otorisasi. Landing membuka rute publik. Beranda membuka rute User.
- Empat operasi REST mengikuti SDD. Lokasi dan wilayah tersedia dari proyeksi hasil daftar, detail, dan peta. Kategori mempunyai operasi khusus. [OpenAPI Arsip Budaya](../api/cultural-archive.openapi.yaml)
- Arsip memakai pengurutan A–Z atau pembaruan terbaru, dengan pemisah konsisten berupa ID. Skema mempunyai `updated_at` dan belum menyediakan tanggal publikasi pertama. Halaman dan filter menjadi bagian dari URL.
- Pencarian menormalkan karakter menjadi token huruf, angka, atau tanda diakritik, lalu membuat pola tertutup. Pencarian dilakukan di PostgreSQL melalui PostgREST. Alias join meminta kolom `id` yang sudah diizinkan agar proyeksi publik terjaga. Tidak ada pencarian penuh client atau service-role dalam operasi baca publik.
- Galeri menggunakan aset WebP lokal berlisensi yang direferensikan dari baris media. Foto hanya dirender jika path aset yang disetujui tersedia. Tautan sumber dibatasi ke HTTP/HTTPS.

## GIS

Leaflet dimuat setelah komponen mendekati viewport. Pan dan zoom peta khusus mengirim bbox melalui `moveend`, dengan debounce 350 ms dan AbortController. `ResizeObserver` memperbarui ukuran peta saat viewport atau sidebar berubah. Penanda di peta khusus dikelompokkan pada jarak sekitar 60 px di bawah zoom 16 karena beberapa situs Jawa bertumpuk pada skala nasional. Pengelompokan memakai koordinat proyeksi Leaflet. Daftar lokasi tetap dapat dipakai pada setiap zoom.

GeoJSON menggunakan urutan bujur lalu lintang. API membatasi pengambilan lokasi per viewport, lalu menerapkan prioritas yang sesuai cakupan lokasi. Metadata `truncated` menandai batas kandidat sehingga pengguna dapat mempersempit area. Filter wilayah diikat ke kolom provinsi dan kabupaten/kota dari lokasi publik. Pratinjau memakai pilihan editorial Kampung Naga dan Borobudur serta membaca ulang data terbit dari database. Natural Earth tersedia sebagai dasar lokal. Tile jalan OpenStreetMap bersifat opsional dan atribusi tetap ditampilkan. [Fondasi peta Phase 7.5](CULTURAL_MAP_FOUNDATION.md)

Dalam ukuran seed ini, kueri membatasi jumlah hasil utama dan relasi, serta memanfaatkan indeks kategori/status, budaya/lokasi, dan koordinat. Search substring tetap perlu diukur ulang bila volume katalog meningkat. Schema, indeks, dan RLS existing dipertahankan.

## Regenerasi dan batas publikasi

SDD menyetujui `high`, `medium`, `low`, dan `unassessed`. Lokasi memakai penilaian terbit yang khusus untuk lokasinya jika tersedia, lalu penilaian yang berlaku untuk keseluruhan budaya. Dalam cakupan yang sama, tanggal ulasan paling baru dipakai. Data asli seed memiliki 20 budaya tanpa penilaian dan tidak dibuatkan skor. Pengujian fixture mencakup keempat keadaan dan perbedaan cakupan.

Dokumen proyek memberi aturan sumber, alasan, tanggal, cakupan, dan reviewer. Rumus, bobot, dan ambang perhitungan belum disetujui. Grant kolom publik juga tidak menyediakan `source_id`, bukti, atau catatan penilaian. Daftar sumber budaya tersedia, sedangkan alasan dan sitasi spesifik penilaian belum dapat ditampilkan dengan proyeksi saat ini. Penyelesaian memerlukan metodologi yang disetujui serta keputusan atas proyeksi publik untuk alasan dan sumber tanpa membuka bukti internal. Perubahan skema dan RLS memerlukan persetujuan terpisah.

[Laporan pengujian](CULTURAL_ARCHIVE_TEST_REPORT.md) · [Dataset dan atribusi](../data/CULTURAL_DATASET.md)
