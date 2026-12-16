# Manifest Dataset Pembelajaran Bahasa Daerah (Phase 7.7)

Dokumen ini mencatat struktur, cakupan, aturan validasi, dan hasil penerapan dataset pratinjau pengembangan **Pembelajaran Bahasa Daerah** WARISAN pada Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`).

## Ringkasan Dataset

| Atribut                     | Nilai Terverifikasi                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Bahasa daerah terbit        | 4 (`Bahasa Sunda`, `Bahasa Jawa`, `Bahasa Minang`, `Bahasa Bali`)                                                       |
| Total unit belajar          | 12 (3 unit per bahasa)                                                                                                  |
| Total pelajaran (`lessons`) | 36 (3 pelajaran per unit, 9 pelajaran per bahasa)                                                                       |
| Total kuis (`quizzes`)      | 36 (1 kuis versi 1 per pelajaran, batas lulus `60%`)                                                                    |
| Total kosakata & ungkapan   | 198 entri terstruktur dengan suku kata, ragam tutur, penjelasan, dan contoh kalimat                                     |
| Total soal latihan          | 180 soal (5 soal per pelajaran)                                                                                         |
| Distribusi tipe soal        | `multiple_choice`: 36 · `matching`: 36 · `sentence_arrangement`: 36 · `fill_blank`: 36 · `translation`: 36              |
| Sumber rujukan unik         | 6 URL HTTPS terverifikasi (lihat [LANGUAGE_LEARNING_SOURCES.md](LANGUAGE_LEARNING_SOURCES.md))                          |
| Ketersediaan audio          | `audio_available: false` (tidak ada audio rekayasa atau TTS generik)                                                    |
| Status tinjauan linguistik  | `editorial_reference_based` (disusun dari rujukan kamus/akademik; belum melalui verifikasi penutur asli tersertifikasi) |

## Pemetaan Kursus dan Relasi Arsip Budaya

Seluruh kursus disimpan pada tabel `public.courses`, pelajaran pada `public.lessons`, dan kuis pada `public.quizzes` dengan ID deterministik SHA-256 melalui [validate-learning-preview.mjs](../../supabase/seed/validate-learning-preview.mjs) tanpa mengubah skema 35 tabel yang ada.

| Bahasa              | Kode ISO | Varian & Tingkat Tutur                                                            | Budaya Induk (`cultures.id`)                                              | Jumlah Unit / Pelajaran / Soal |
| ------------------- | -------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------ |
| Bahasa Sunda Dasar  | `su`     | Sunda Priangan · _Undak-usuk basa_ (Lemes & Loma)                                 | Kampung Naga (`75a155f4-a738-8d6e-a8c1-a94c46f670d6`)                     | 3 unit / 9 pelajaran / 45 soal |
| Bahasa Jawa Dasar   | `jv`     | Jawa Yogyakarta & Jawa Tengah · Krama (sopan) dengan perbandingan eksplisit Ngoko | Sumbu Filosofi Yogyakarta (`4843aadb-d10c-8b6d-abf6-15e5242fa877`)        | 3 unit / 9 pelajaran / 45 soal |
| Bahasa Minang Dasar | `min`    | Minangkabau Umum (Padang / Agam) · Umum & sapaan sopan (_Kato Nan Ampek_ dasar)   | Warisan Tambang Batubara Ombilin (`98186c75-3cd4-8f40-a2a1-857037e1d3ee`) | 3 unit / 9 pelajaran / 45 soal |
| Bahasa Bali Dasar   | `ban`    | Bali Dataran · Alus (sopan/hormat) dengan penandaan Kepara (umum)                 | Sistem Subak Bali (`bc73cb0c-dd24-8d4b-a6b9-3893b05ad191`)                | 3 unit / 9 pelajaran / 45 soal |

## Struktur Kurikulum Seragam per Bahasa

1. **Unit 1 — Komunikasi Dasar** (`sort_order` 1–3):
   - Pelajaran 1: Sapaan & Ungkapan Sopan (memuat kosakata pratinjau publik yang konsisten dengan pratinjau Landing Page).
   - Pelajaran 2: Perkenalan Diri.
   - Pelajaran 3: Ungkapan Dasar & Etika Berbicara.
2. **Unit 2 — Kosakata Harian** (`sort_order` 4–6):
   - Pelajaran 4: Bilangan Dasar.
   - Pelajaran 5: Keluarga & Sapaan Kekerabatan.
   - Pelajaran 6: Benda & Aktivitas Sehari-hari.
3. **Unit 3 — Percakapan Sederhana** (`sort_order` 7–9):
   - Pelajaran 7: Percakapan Sehari-hari.
   - Pelajaran 8: Tanya Jawab Dasar.
   - Pelajaran 9: Evaluasi Unit (merangkum kosakata dan struktur lintas unit).

## Prosedur Seed dan Bukti Idempotensi

Skrip seed tersedia di [scripts/seed-learning-preview.mjs](../../scripts/seed-learning-preview.mjs) dengan data sumber di [supabase/seed/learning-preview.mjs](../../supabase/seed/learning-preview.mjs).

- Validasi lokal: `node scripts/seed-learning-preview.mjs --validate` → **PASS** (4 bahasa, 12 unit, 36 pelajaran, 36 kuis, 198 kosakata, 180 soal).
- Preflight dry-run (`ROLLBACK`): `node scripts/seed-learning-preview.mjs --preflight` → **PASS** (`before: { cultures: 20, courses: 0, lessons: 0, quizzes: 0 }`, `after: { cultures: 20, courses: 4, lessons: 36, quizzes: 36 }`, `inserted_rows: 76`, `committed: false`).
- Penerapan Development: `node scripts/seed-learning-preview.mjs --apply-development` → **PASS** (`inserted_rows: 76`, `committed: true`, 20 budaya Arsip Budaya tidak berubah).
- Uji idempotensi (eksekusi ulang): `node scripts/seed-learning-preview.mjs --apply-development` → **PASS** (`inserted_rows: 0`, `unchanged: 76`, 0 duplikasi).

## Keterbatasan Data yang Dicatat Secara Jujur

- Dataset ini merupakan data pratinjau pengembangan dan demonstrasi fungsional yang disusun berdasarkan rujukan kamus dan publikasi akademik, **bukan** klaim cakupan linguistik lengkap dan **belum** melalui proses verifikasi resmi penutur asli tersertifikasi.
- Tidak ada berkas audio pelafalan berlisensi yang diunggah pada fase ini (`audio_available: false`); seluruh pelajaran menampilkan catatan transparan kepada pengguna untuk menggunakan panduan pemenggalan suku kata sebagai rujukan baca awal.
