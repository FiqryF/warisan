# Manajemen Basis Pengetahuan Asisten Budaya AI (Phase 7.11)

## Kriteria Sumber yang Diizinkan

Sesuai SDD v1.2 dan trigger PostgreSQL `warisan_private.guard_knowledge`, hanya dokumen yang memenuhi seluruh syarat berikut yang dapat diaktifkan dan ditemukan pada retrieval:

1. `status = 'published'` (melalui transisi valid `draft` → `pending_review` → `published`).
2. `access_level = 'public'`.
3. `verification_status = 'verified'`.
4. `reviewed_by` menunjuk akun Administrator aktif (`role = 'admin'`, `account_status = 'active'`).
5. `rights_metadata -> 'ai_allowed' = 'true'::jsonb`.

Konten `draft`, `private`, `restricted`, `archived`, kunci jawaban kuis, bukti praktik privat regenerasi, data transaksi, maupun informasi sakral/terbatas dikecualikan secara permanen dari ingestion dan diblokir oleh pre-filter SQL.

## Manifest Basis Pengetahuan Awal (Supabase Cloud Development)

Hasil ingestion idempoten (`node scripts/ingest-knowledge-base.mjs`) pada **19 Desember 2026 WIB**:

| Jenis Sumber (`source_type`) | Jumlah Sumber | Status Fakta & Provenance                                                                                                                                              | Cakupan Topik                                                                                                                                                                                                              |
| ---------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cultural_archive`           | **20**        | Fakta budaya terbit dengan `33` `culture_sources` terverifikasi & `13` `culture_locations` publik; status prioritas regenerasi dipertahankan `Belum dinilai` (DD-014). | Angklung, Batik Indonesia, Borobudur, Gamelan, Jamu, Kampung Naga, Keris, Noken, Ombilin, Pencak Silat, Pinisi, Prambanan, Reog Ponorogo, Sangiran, Subak Bali, Sumbu Yogyakarta, Tari Bali, Tari Saman, Wae Rebo, Wayang. |
| `language_learning`          | **4**         | Materi edukasi terbit (12 unit, 36 pelajaran, 198 kosakata & catatan tutur tanpa kunci jawaban kuis; bukan sertifikasi kemahiran formal).                              | Bahasa Sunda, Bahasa Jawa, Bahasa Minang, Bahasa Bali.                                                                                                                                                                     |
| `regeneration_catalog`       | **8**         | Ditandai eksplisit sebagai **Program Demonstrasi WARISAN** (`is_demo_catalog: true`), tidak diklaim sebagai kolaborasi eksternal resmi.                                | 8 Program Regenerasi Phase 7.8 (Angklung, Batik, Wayang, Saman, Wae Rebo, Pinisi, Noken, Gamelan).                                                                                                                         |
| `workshop_catalog`           | **8**         | Ditandai eksplisit sebagai **Workshop Demonstrasi** (`is_demo_catalog: true`); harga, jadwal, dan sisa kursi dibaca langsung secara live dari database.                | 8 Workshop Demonstrasi Phase 7.9.                                                                                                                                                                                          |
| **Total**                    | **40 sumber** | **52 chunks** · **52 embeddings (`gemini-embedding-001`, 768 dimensi)** · **0 kegagalan**                                                                              | Lintas 10+ provinsi dan 8 kategori budaya.                                                                                                                                                                                 |

## Idempotency, Versioning, dan Re-Indexing

- **Preflight aman:** `node scripts/ingest-knowledge-base.mjs --dry-run` memeriksa jumlah kandidat tanpa menulis database maupun memanggil Gemini API.
- **Idempotency:** Menjalankan `node scripts/ingest-knowledge-base.mjs` kedua kalinya menghasilkan `inserted_sources: 0`, `updated_sources: 0`, `skipped_unchanged: 40`, `total_chunks: 52`, `total_embeddings: 0`.
- **Versioning & Re-indexing:** Ketika konten sumber berubah (`content_hash` SHA-256 berbeda) atau `GEMINI_EMBEDDING_MODEL` berubah, skrip menaikkan `version`, menghasilkan ulang embedding 768 dimensi, dan mengganti seluruh chunk sumber tersebut secara atomik lewat `public.warisan_replace_knowledge_chunks`.
- **Penonaktifan Sumber:** Mengubah `status` sumber menjadi `archived` (atau mencabut `ai_allowed`) otomatis mengecualikan sumber dari `warisan_hybrid_search_knowledge` tanpa perlu menghapus riwayat audit.

## Sumber Eksternal & Batasan Review

Phase 7.11 memprioritaskan seluruh basis data terbit internal WARISAN yang sudah terverifikasi (termasuk referensi UNESCO ICH, Kemendikbudristek, dan Balai Bahasa yang tercatat di `culture_sources` & `lessons`). Tidak ada scraping eksternal sepihak dan tidak ada sumber eksternal baru yang dimasukkan tanpa persetujuan pemilik. Penambahan korpus eksternal baru tetap melalui prosedur verifikasi izin, provenance, dan persetujuan Admin pada Phase 7.14.

### Pemisahan Referensi Web Ephemeral (Phase 7.11.1)

Pada Phase 7.11.1, hasil pencarian web eksternal (`open_web`: Wikipedia ID/EN, Wikivoyage ID, OpenAlex) bersifat **ephemeral per permintaan** dan **tidak ditulis ke tabel `knowledge_sources` maupun `knowledge_chunks`** tanpa proses review Admin. Basis pengetahuan internal tetap bersih di **40 sumber terverifikasi / 52 chunks / 52 embeddings**, sementara referensi web ditampilkan dengan penanda `[W#]` dan badge terpisah (**Sumber Resmi Web** / **Publikasi Ilmiah** / **Sumber Web**) agar selalu terbedakan dari **Arsip WARISAN** (`[S#]`).
