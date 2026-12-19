# Arsitektur RAG, Hybrid Search, dan Evaluasi Indeks Vektor (Phase 7.11)

## Alur Pipeline

### 1. Knowledge Ingestion Pipeline (`scripts/ingest-knowledge-base.mjs`)

1. Mengambil hanya konten terbit publik yang memenuhi syarat dari PostgreSQL (`cultures` + `culture_sources` terverifikasi + `culture_locations` publik, `courses` + `lessons` terbit tanpa kunci kuis, `programs` terbit untuk regenerasi dan workshop).
2. Normalisasi teks (menghapus komentar metadata internal `<!-- ... -->` dan karakter kontrol).
3. Chunking sadar paragraf/kalimat dengan target **~500 token** dan **overlap ~80 token** agar konteks budaya tidak terpotong secara tidak wajar.
4. Menghitung `content_hash` SHA-256 (64 karakter heksadesimal). Sumber yang sudah berstatus `published` dengan hash dan `embedding_model` sama dilewati (idempoten, 0 duplikasi).
5. Membuat embedding melalui `gemini-embedding-001` (`taskType: RETRIEVAL_DOCUMENT`, `outputDimensionality: 768`), memvalidasi panjang vektor tepat `768`, lalu menerapkan **L2 unit-normalization** (`v / ||v||_2`) sesuai spesifikasi Matryoshka Gemini.
6. Menerapkan siklus hidup `guard_publication` (`draft` → `pending_review` → `published`) dan `guard_knowledge` (`access_level = 'public'`, `verification_status = 'verified'`, `reviewed_by = <admin aktif>`, `rights_metadata->>'ai_allowed' = 'true'`).
7. Menyimpan chunk secara atomik melalui RPC `public.warisan_replace_knowledge_chunks` yang menghitung `search_vector = to_tsvector('simple', search_text)` langsung di PostgreSQL.

### 2. Question Answering & Hybrid Retrieval Pipeline

1. Autentikasi sesi, validasi Zod strict, cek kesiapan provider, dan reservasi slot kuota atomik melalui `public.warisan_start_ai_request`.
2. Pre-check deterministik prompt injection dan permintaan data privat.
3. Pembentukan query retrieval (menggabungkan pertanyaan aktif, konteks halaman opsional `culture_id`/`lesson_id`, dan topik putaran pengguna terakhir bila berupa follow-up singkat).
4. Embedding pertanyaan (`gemini-embedding-001`, `taskType: RETRIEVAL_QUERY`, `768` dimensi, L2-normalized).
5. Eksekusi RPC `public.warisan_hybrid_search_knowledge` (read-only, `service_role`-only):
   - **Pre-filtering keamanan** dilakukan sebelum ranking (`ks.status = 'published'`, `ks.access_level = 'public'`, `ks.verification_status = 'verified'`, `rights_metadata->'ai_allowed' = 'true'`).
   - **Semantic Search**: hingga **20 kandidat** berdasarkan jarak kosinus `extensions.<=>` (`1 - distance`).
   - **Keyword Search**: hingga **20 kandidat** menggunakan PostgreSQL Full-Text Search `simple` (`websearch_to_tsquery` + fallback token OR untuk istilah budaya/bahasa daerah Indonesia) dengan `ts_rank_cd`.
6. **Reciprocal Rank Fusion (RRF)** di `src/features/cultural-ai/engine.ts`:
   - `rrf_score = (1 / (60 + semantic_rank)) + (1 / (60 + keyword_rank))` dengan deduplikasi berdasarkan `chunk_id`.
   - Ambang relevansi semantik minimum `0.56` (bila tidak ada kecocokan keyword) agar dokumen tidak relevan tidak bocor ke konteks.
   - Penyesuaian prioritas otoritas sumber (`+0.005` untuk `cultural_archive`/`language_learning` pada pertanyaan budaya umum; `+0.005` untuk `workshop_catalog`/`regeneration_catalog` saat pengguna bertanya mengenai workshop/program regenerasi).
   - Dibatasi maksimal **6 chunks** final sebagai `<knowledge_context>`.
7. Validasi cakupan (`out_of_scope` / `insufficient_context`) sebelum memanggil LLM.
8. Integrasi data dinamis _read-only_ (`<live_platform_snapshot>`) untuk harga, jadwal, dan kuota sesi terkini.
9. Streaming jawaban dari `gemini-3.5-flash-lite` (batas `maxOutputTokens: 1200`, timeout `30 detik`, `AbortSignal` terhubung ke pemutusan client).
10. Validasi sitasi server-side (`extractAndValidateCitations`): mencocokkan setiap `[S1]` / `[S1, S2]` ke chunk retrieval aktual serta menghapus tag sitasi maupun URL eksternal buatan model yang tidak terdapat pada sumber terambil.

## Benchmark & Keputusan Indeks Vektor (Exact Search vs HNSW)

Sesuai agenda Phase 7.11 pada `docs/DEVELOPMENT_STATUS.md` (_Benchmark HNSW dan keputusan indeks vektor_):

| Parameter                                                | Hasil Pengukuran Aktual (Supabase Cloud Development)                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Versi Database                                           | PostgreSQL `17.12` + `pgvector 0.8.2`                                                                                    |
| Dimensi Vektor                                           | `768` (`extensions.vector(768)`, L2-normalized)                                                                          |
| Volume Basis Pengetahuan                                 | `40` `knowledge_sources`, `52` `knowledge_chunks`                                                                        |
| Indeks Aktif                                             | GIN `knowledge_chunks_search_idx` pada `search_vector` + **Exact Sequential Scan** pada `embedding`                      |
| Latensi Hybrid Search (22 query uji + 3 benchmark ulang) | Median **77 ms**, p95 **175 ms** (rentang benchmark ulang: `80–161 ms` termasuk RTT jaringan ke region `ap-southeast-1`) |
| Target Latensi SDD                                       | p95 `<= 1.500 ms`                                                                                                        |
| Recall@6 pada 22 Kasus Evaluasi                          | **100,0% (22/22)**                                                                                                       |

**Keputusan ([DD-020](DESIGN_DECISIONS.md#dd-020)):** Untuk skala dataset Development (`52` chunks), **exact cosine search** memberikan **100% exact recall** dengan latensi p95 **175 ms** (~8,5× lebih cepat dari ambang SDD 1.500 ms) tanpa overhead memori maupun potensi penurunan recall aproksimasi dari HNSW. Indeks HNSW (`vector_cosine_ops`) ditangguhkan sampai volume `knowledge_chunks` melampaui ambang ~5.000 chunks pada fase produksi/skala lanjut.

## Pembaruan Phase 7.11.1 — Diversity Cap & Web-Augmented Context Fusion

- **Source Diversity Cap (`maxPerSource = 2`)**: `fuseReciprocalRank()` kini membatasi maksimal 2 chunk per `source_id` ketika tersedia `>= 3` sumber unik, mencegah dominasi satu dokumen panjang di jendela konteks.
- **Intelligent Retrieval Routing**: Permintaan data otoritatif WARISAN (workshop, regenerasi, kursus bahasa, portofolio) dirutekan ke `internal_only` (0 pencarian web); pertanyaan budaya mendalam/pariwisata/lintas disiplin budaya dirutekan ke `internal_plus_web` (internal RAG paralel + maks 4 sumber eksternal terkurasi).
- **Context Fusion & Dual Citation Validation**: `<knowledge_context>` (`[S#]`), `<external_web_sources>` (`[W#]`), dan `<live_platform_snapshot>` dipisahkan secara eksplisit, lalu divalidasi oleh `extractAndValidateCitations()` terhadap hasil retrieval aktual. Detail lengkap tersedia di [WEB_AUGMENTED_RAG.md](WEB_AUGMENTED_RAG.md).
