# Manifest Dataset Pratinjau Workshop Budaya (Phase 7.9)

Dataset ini menyimpan **8 workshop budaya demonstrasi** dan **16 sesi terjadwal** pada Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`) melalui skrip idempoten [seed-workshop-preview.mjs](../../scripts/seed-workshop-preview.mjs). Seluruh workshop diberi label eksplisit **Workshop Demonstrasi**, dan seluruh workshop berbayar diberi label **Pembayaran Simulasi — Midtrans Sandbox**.

## 1. Ringkasan Kuantitatif

| Metrik                                                         | Jumlah                                          |
| -------------------------------------------------------------- | ----------------------------------------------- |
| Total Workshop Terpublikasi (`programs.type = 'experience'`)   | 8                                               |
| Workshop Berbayar (Midtrans Sandbox)                           | 6                                               |
| Workshop Gratis (`Rp0`, tanpa Midtrans)                        | 2                                               |
| Total Sesi Terjadwal (`program_sessions`)                      | 16 (2 sesi per workshop, Feb–Mar 2027)          |
| Total Kapasitas 1 Sesi per Workshop                            | 125 peserta                                     |
| Total Kapasitas Seluruh 16 Sesi                                | 250 peserta                                     |
| Penyelenggara Mitra Demonstrasi Dipakai Ulang (dari Phase 7.8) | 8 (0 akun Auth baru)                            |
| Tautan Catatan Budaya Terbit (`cultures`)                      | 8 (100% valid FK; DD-014 tetap `Belum dinilai`) |
| Baris Diterapkan (Run 1 / Run 2 Idempoten)                     | 24 baru / 0 perubahan (24 unchanged)            |

## 2. Daftar 8 Workshop Demonstrasi

| No  | Judul Workshop             | Slug                         | Budaya Terkait                     | Wilayah             | Tarif        | Kapasitas / Sesi (Total 2 Sesi) | Penyelenggara Demonstrasi |
| --- | -------------------------- | ---------------------------- | ---------------------------------- | ------------------- | ------------ | ------------------------------- | ------------------------- |
| 01  | Bermain Angklung Bersama   | `bermain-angklung-bersama`   | Angklung (`angklung`)              | Jawa Barat          | Rp50.000     | 20 (40)                         | Mentor Angklung — Demo    |
| 02  | Pengalaman Membatik Tulis  | `pengalaman-membatik-tulis`  | Batik (`batik`)                    | Jawa Tengah         | Rp125.000    | 15 (30)                         | Mentor Batik — Demo       |
| 03  | Mengenal Seni Wayang Kulit | `mengenal-seni-wayang-kulit` | Wayang (`wayang`)                  | Jawa Tengah & DIY   | Rp75.000     | 15 (30)                         | Mentor Wayang — Demo      |
| 04  | Pengenalan Tari Saman      | `pengenalan-tari-saman`      | Tari Saman (`tari-saman`)          | Aceh                | Gratis (Rp0) | 20 (40)                         | Mentor Saman — Demo       |
| 05  | Mengenal Tradisi Wae Rebo  | `mengenal-tradisi-wae-rebo`  | Kampung Adat Wae Rebo (`wae-rebo`) | Nusa Tenggara Timur | Gratis (Rp0) | 15 (30)                         | Mentor Wae Rebo — Demo    |
| 06  | Membuat Miniatur Pinisi    | `membuat-miniatur-pinisi`    | Pinisi (`pinisi`)                  | Sulawesi Selatan    | Rp150.000    | 10 (20)                         | Mentor Pinisi — Demo      |
| 07  | Pengenalan Kerajinan Noken | `pengenalan-kerajinan-noken` | Noken (`noken`)                    | Papua               | Rp100.000    | 12 (24)                         | Mentor Noken — Demo       |
| 08  | Bermain Gamelan Bali       | `bermain-gamelan-bali`       | Gamelan (`gamelan`)                | Bali                | Rp85.000     | 18 (36)                         | Mentor Gamelan — Demo     |

## 3. Batasan Integritas Data

- Seluruh lokasi sesi diberi label ilustratif (`location_visibility = 'approximate'`, `latitude = NULL`, `longitude = NULL`) tanpa mengarang koordinat GPS ataupun mengklaim kerja sama venue nyata.
- Catatan keselamatan eksplisit disertakan untuk penanganan malam panas/pewarna pada Workshop 02 (Batik) dan perakitan miniatur skala aman pada Workshop 06 (Pinisi), serta penghormatan etika tradisi lokal pada Workshop 04 (Saman), 05 (Wae Rebo), dan 07 (Noken).
- Penerapan seed tidak mengubah 20 catatan budaya, 4 kursus bahasa, 8 program regenerasi, maupun status prioritas regenerasi DD-014 (`Belum dinilai`).
