# Fondasi peta budaya Phase 7.5

`CulturalMap` dipakai pada `/` dan `/beranda`. API komponen menerima lokasi, koordinat, kategori, filter, mode tampilan, center/zoom, pilihan lokasi, dan slot detail. Lokasi contoh bertipe TypeScript tersimpan terpisah dari entitas database. Sumber koordinat adalah [UNESCO](https://whc.unesco.org/fr/list/592/cartes) untuk Candi Borobudur dan [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Kampung_Naga) untuk Kampung Naga. Tampilan awal berfokus pada Jawa karena kedua lokasi contoh berada di pulau tersebut.

Leaflet 1.9.4 dimuat hanya di browser setelah peta mendekati viewport. `@types/leaflet` 1.9.21 menyediakan tipe; React Leaflet tidak dibutuhkan untuk API ini. `ResizeObserver` memperbarui ukuran saat layout, viewport, atau sidebar berubah. Cleanup React melepas instance, observer, dan permintaan peta dasar.

Pemeriksaan baca-saja pada Supabase Cloud Development menemukan nol baris dalam tabel `cultures` dan `culture_locations`. Seed SQL yang tersedia memakai rekaman sintetis Phase 7.2, sehingga komponen menampilkan dua lokasi editorial lokal.

GeoJSON peta dasar bersumber dari Natural Earth 1:110m, tag v5.1.2. Berkas lokal mencakup poligon daratan yang memiliki titik di wilayah sekitar Asia Tenggara, dengan pembulatan 4 desimal. Peta dasar bertujuan orientasi regional. [Data sumber](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson) · [Lisensi domain publik](https://www.naturalearthdata.com/about/terms-of-use/)

Detail jalan opsional meminta tile OpenStreetMap dari browser setelah pengguna mengaktifkannya. Atribusi tetap ditampilkan, tanpa prefetch atau cache offline khusus. Kegagalan tile mempertahankan peta dasar dan daftar lokasi. Pengujian otomatis menahan permintaan eksternal. Untuk penggunaan produksi, evaluasi penyedia tile berdasarkan volume dan SLA. [Kebijakan tile](https://operations.osmfoundation.org/policies/tiles/)

Keyboard dapat menggeser dan memilih marker. Zoom dan reset menggunakan tombol berlabel. Daftar lokasi dan panel teks tersedia di luar peta. Gulir roda tetap menggulir halaman. Pada perangkat sentuh, kontrol Geser peta memungkinkan pengguna mengaktifkan dan menonaktifkan drag dan pinch zoom. Tidak ada geolokasi perangkat.

Phase 7.6 menambahkan data budaya terverifikasi, API Arsip/GIS, penelusuran tingkat lanjut, dan alur prioritas regenerasi yang disetujui.
