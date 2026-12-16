# Dataset Pratinjau Program Regenerasi (Phase 7.8)

Dokumen ini mencatat manifes lengkap dataset pratinjau **Program Regenerasi** yang ditanam secara deterministik dan idempoten ke lingkungan **Supabase Cloud Development** (`dodcgsuvunvkeihxmtmi`).

> [!IMPORTANT]
> Seluruh 8 program, 8 profil mentor, 56 milestone, jadwal, dan kuota pada dataset ini adalah **skenario demonstrasi pengembangan WARISAN** (berlabel eksplisit `Program Demonstrasi` dan `Mentor [Bidang] — Demo`). Dataset ini bukan jadwal pelatihan operasional nyata, bukan klaim kemitraan resmi komunitas, dan tidak mengubah status prioritas regenerasi `Belum dinilai` (DD-014) pada 20 catatan budaya terbit.

## 1. Ringkasan Manifes Terpasang

| Entitas                                                                                      | Jumlah | Catatan                                                                            |
| -------------------------------------------------------------------------------------------- | -----: | ---------------------------------------------------------------------------------- |
| Program Regenerasi terbit (`programs`)                                                       |      8 | Seluruhnya `type = 'regeneration'`, `status = 'published'`                         |
| Profil Mitra / Mentor Demonstrasi (`partners` + `partner_verifications` + `program_mentors`) |      8 | Domain khusus `@demo.warisan.invalid`, `status = 'verified'`                       |
| Sesi Jadwal & Lokasi Ilustrasi (`program_sessions` + `locations`)                            |      8 | Periode daftar 1 Des 2026 – 31 Des 2027, `price = 0`, tanpa koordinat GPS karangan |
| Milestone Pembelajaran Terstruktur (`program_milestones`)                                    |     56 | 6–8 tahapan per program, terurut lewat `sort_order`                                |
| Keterampilan Terkait (`skills`)                                                              |      8 | 1 keterampilan dasar per program untuk integrasi evaluasi & Phase 7.10             |
| Total baris seed idempoten (`scripts/seed-regeneration-preview.mjs`)                         |    120 | Run 1: `120 inserted, 0 unchanged`; Run 2: `0 inserted, 120 unchanged`             |

## 2. Daftar 8 Program Regenerasi Terbit

|  No | Judul Program                      | Slug                          | Budaya Terbit Tertaut                  | Wilayah                     | Kategori                                  |    Durasi | Kuota | Milestone | Mentor Demonstrasi     |
| --: | ---------------------------------- | ----------------------------- | -------------------------------------- | --------------------------- | ----------------------------------------- | --------: | ----: | --------: | ---------------------- |
|   1 | Pewaris Nada Angklung              | `pewaris-nada-angklung`       | Angklung (`angklung`)                  | Jawa Barat                  | Seni Musik Tradisional                    |  6 minggu |    12 |         6 | Mentor Angklung — Demo |
|   2 | Jejak Canting Nusantara            | `jejak-canting-nusantara`     | Batik Indonesia (`batik-indonesia`)    | Jawa Tengah                 | Kriya Tradisional                         |  8 minggu |    10 |         8 | Mentor Batik — Demo    |
|   3 | Generasi Dalang Muda               | `generasi-dalang-muda`        | Teater Wayang (`wayang`)               | DI Yogyakarta & Jawa Tengah | Seni Pertunjukan                          | 10 minggu |     8 |         8 | Mentor Wayang — Demo   |
|   4 | Pewaris Gerak Saman                | `pewaris-gerak-saman`         | Tari Saman (`tari-saman`)              | Aceh                        | Seni Tari Tradisional                     |  8 minggu |    15 |         6 | Mentor Saman — Demo    |
|   5 | Merawat Tradisi Komunitas Wae Rebo | `merawat-tradisi-wae-rebo`    | Kampung Adat Wae Rebo (`wae-rebo`)     | Nusa Tenggara Timur         | Tradisi Komunitas & Arsitektur Vernakular | 12 minggu |     8 |         8 | Mentor Wae Rebo — Demo |
|   6 | Pewaris Keterampilan Pinisi        | `pewaris-keterampilan-pinisi` | Seni Pembuatan Kapal Pinisi (`pinisi`) | Sulawesi Selatan            | Kriya & Pengetahuan Bahari                | 12 minggu |     6 |         8 | Mentor Pinisi — Demo   |
|   7 | Noken untuk Generasi Baru          | `noken-untuk-generasi-baru`   | Noken Papua (`noken`)                  | Papua                       | Kriya Tradisional                         |  6 minggu |    10 |         6 | Mentor Noken — Demo    |
|   8 | Harmoni Gamelan Bali               | `harmoni-gamelan-bali`        | Gamelan (`gamelan`)                    | Bali                        | Seni Musik Tradisional                    |  8 minggu |    12 |         6 | Mentor Gamelan — Demo  |

> [!NOTE]
> **Adaptasi Program 05 (Keputusan A2 / DD-016)**: Program 05 diadaptasi ke catatan budaya terbit `wae-rebo` (_Kampung Adat Wae Rebo_, Manggarai, NTT) agar seluruh 8 program tertaut secara faktual ke 20 catatan budaya terbit tanpa memalsukan foreign key dan tetap menjaga keterwakilan wilayah Nusa Tenggara Timur.

## 3. Catatan Keselamatan & Etika Budaya dalam Kurikulum

- **Batik (`jejak-canting-nusantara`)**: Penanganan malam panas, kompor kecil/wajan, dan pewarna wajib dilakukan dengan pendampingan dan ventilasi memadai.
- **Tari Saman (`pewaris-gerak-saman`)**: Menghormati konteks budaya Gayo, tata krama tradisi, dan ketentuan partisipasi komunitas setempat.
- **Wae Rebo (`merawat-tradisi-wae-rebo`)**: Materi berfokus pada literasi budaya, etika kunjungan adat, dan dokumentasi nilai gotong royong Mbaru Niang; tidak mengklaim izin konstruksi adat.
- **Pinisi (`pewaris-keterampilan-pinisi`)**: Praktik dibatasi pada model skala kecil terbimbing, tidak menyertakan konstruksi berat tanpa pengawasan, dan tidak menyatakan peserta sebagai pembuat kapal bersertifikat.
- **Noken (`noken-untuk-generasi-baru`)**: Mengakui keragaman teknik dan bahan Noken antar komunitas Papua tanpa menyeragamkannya menjadi satu teknik tunggal.

## 4. Berkas Seed & Validasi

- Dataset: [`supabase/seed/regeneration-preview.mjs`](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/supabase/seed/regeneration-preview.mjs)
- Validator deterministik: [`supabase/seed/validate-regeneration-preview.mjs`](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/supabase/seed/validate-regeneration-preview.mjs)
- Skrip penanam idempoten (TLS CA-pinned): [`scripts/seed-regeneration-preview.mjs`](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/scripts/seed-regeneration-preview.mjs)
  - Validasi lokal: `node scripts/seed-regeneration-preview.mjs --validate`
  - Preflight rollback: `node scripts/seed-regeneration-preview.mjs --preflight`
  - Penanaman Development: `node scripts/seed-regeneration-preview.mjs --apply-development`
