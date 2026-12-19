# Arsitektur Web-Augmented RAG — Phase 7.11.1

Dokumen ini mendokumentasikan peningkatan arsitektur Asisten Budaya AI WARISAN dari Internal-Only RAG (Phase 7.11) menjadi **Web-Augmented RAG** (Phase 7.11.1) sesuai [DD-021](DESIGN_DECISIONS.md#dd-021).

Prinsip utama: **Perluas sumber pengetahuan AI, bukan ruang lingkup AI.**

## 1. Alur Pipeline Logis

```mermaid
flowchart TD
    A[Pertanyaan Pengguna] --> B[Autentikasi, Kuota Atomik, dan Sanitasi Input]
    B --> C[Klasifikasi Domain Ketat & Deteksi Prompt Injection]
    C --> D{Status Domain?}
    D -->|Security / Out of Scope| E[Penolakan Ramah Tanpa Pencarian Web & Tanpa LLM]
    D -->|Conversational| F[Jawaban Langsung / Reformat Tanpa Retrieval]
    D -->|In Scope / Contextual| G[Intelligent Retrieval Routing + Query Expansion Maks 2]
    G --> H[Internal RAG: 20 Semantic + 20 FTS -> RRF Diversity Cap]
    G --> I{Perlu Web Search & Kuota Web Tersedia?}
    I -->|Tidak / Authoritative WARISAN| L[Context Fusion Internal]
    I -->|Ya| J[External Open-Web Retrieval + SSRF Guard]
    J --> K[Spam Filter, Canonical URL Deduplication, Tier Ranking]
    K --> L[Context Fusion: Internal S# + External W# + Live Snapshot]
    H --> L
    L --> M[Gemini Streaming Generation]
    M --> N[Validasi Sitasi Server-Side S# & W# + Scrub Secret]
    N --> O[SSE Streaming + Badge Sumber Internal & Eksternal]
```

## 2. Analisis Kelayakan Live Web Search (Verifikasi 19 Desember 2026)

Sebelum implementasi, dilakukan pengujian langsung (`probe-grounding-and-before.mjs`) terhadap seluruh model Gemini aktif menggunakan `GEMINI_API_KEY` milik proyek di `.env.local`:

| Provider / Mekanisme                                                   | Status Pengujian Live             | Temuan Faktual                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gemini Grounding with Google Search (`tools: [{ google_search: {} }]`) | **HTTP `429 RESOURCE_EXHAUSTED`** | Ditolak pada seluruh model aktif (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-flash-latest`, `gemini-3.5-flash`, `gemini-3-flash-preview`) karena kunci API berada pada Free Tier tanpa billing aktif. Adapter tetap diimplementasikan siap pakai (`AI_WEB_SEARCH_PROVIDER=google`) bila pemilik mengaktifkan billing di masa depan.     |
| **Open Web Official Legal APIs (`open_web`, default aktif)**           | **HTTP `200 OK` (Live Verified)** | Menggunakan API publik resmi gratis tanpa API key tambahan dan tanpa scraping: **Wikipedia Bahasa Indonesia** (`id.wikipedia.org/w/api.php`), **Wikipedia English** (`en.wikipedia.org/w/api.php`), **Wikivoyage Bahasa Indonesia** (`id.wikivoyage.org/w/api.php`), dan **OpenAlex Scholarly API** (`api.openalex.org/works`, jurnal ilmiah ber-DOI). |
| Tavily Search API (`tavily`)                                           | Adapter Siap (Opsional)           | Tidak diaktifkan default karena memerlukan akun & `TAVILY_API_KEY` terpisah.                                                                                                                                                                                                                                                                           |
| Brave Search API (`brave`)                                             | Adapter Siap (Opsional)           | Tidak diaktifkan default karena memerlukan akun & `BRAVE_SEARCH_API_KEY` terpisah.                                                                                                                                                                                                                                                                     |

## 3. Intelligent Retrieval Routing (`src/features/cultural-ai/domain-router.ts`)

| Route Mode                    | Kondisi Pemicu                                                                                                                                       | Internal RAG          | External Web Search   | Contoh                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------- | ------------------------------------------------- |
| `conversational_no_retrieval` | Sapaan, terima kasih, pertanyaan kapabilitas, atau permintaan ringkasan ulang                                                                        | Tidak                 | Tidak                 | _"Halo, selamat pagi!"_, _"Terima kasih!"_        |
| `rejected`                    | Prompt injection atau topik di luar Budaya & Pariwisata Indonesia                                                                                    | Tidak                 | Tidak                 | _"Buatkan script Python trading Bitcoin"_         |
| `internal_only`               | Data otoritatif platform WARISAN (harga/kuota/jadwal workshop, daftar program regenerasi, modul bahasa WARISAN, portofolio) atau web search nonaktif | Ya + Live DB Snapshot | Tidak (`0` panggilan) | _"Apakah tersedia workshop membatik di WARISAN?"_ |
| `internal_plus_web`           | Sejarah, filosofi, makna motif, perbandingan budaya, wisata budaya, etika kunjungan, lintas disiplin budaya                                          | Ya                    | Ya (maks `4` sumber)  | _"Apa makna motif batik Parang?"_                 |

## 4. Source Diversity & Credibility Tiering

### 4.1 Internal RAG Diversity Cap (`src/features/cultural-ai/engine.ts`)

- `fuseReciprocalRank()` menggabungkan hingga `20` kandidat semantic dan `20` kandidat FTS dengan Reciprocal Rank Fusion (`k = 60`).
- Diterapkan batas keragaman **`maxPerSource = 2`** ketika tersedia `>= 3` sumber unik, sehingga satu dokumen panjang tidak lagi memonopoli seluruh 6 slot konteks.

### 4.2 External Source Filtering & Tiering (`src/lib/ai/web-search.ts`)

| Tier     | Kode             | Skor Kredibilitas | Contoh Host / Penerbit                                                                         | Label UI             |
| -------- | ---------------- | ----------------- | ---------------------------------------------------------------------------------------------- | -------------------- |
| Tier 1   | `tier1_official` | `0.95`            | `ich.unesco.org`, `*.go.id`, `kemdikbud.go.id`, `kemenparekraf.go.id`                          | **Sumber Resmi Web** |
| Tier 2   | `tier2_academic` | `0.90`            | `doi.org`, `*.ac.id`, `*.edu`, jurnal terindeks OpenAlex                                       | **Publikasi Ilmiah** |
| Tier 3   | `tier3_web`      | `0.78`–`0.80`     | `id.wikipedia.org`, `en.wikipedia.org`, `id.wikivoyage.org`                                    | **Sumber Web**       |
| Diblokir | —                | Ditolak           | `pinterest.*`, `brainly.*`, `scribd.*`, `blogspot.*`, `wordpress.com`, `quora.*`, media sosial | Tidak masuk konteks  |

## 5. Pengendalian Biaya, Kuota, dan Graceful Fallback

- **Query Expansion & Semantic Planner**: Kueri budaya umum yang belum dikenal regex maupun database internal diproses oleh **Semantic Domain & Query Planner** (`planQuery` berbasis `gemini-3.5-flash-lite`) untuk mengklasifikasi domain secara semantik dan menghasilkan **1–3 kueri fokus entitas/aspek**; sementara topik budaya eksplisit memakai pembersihan kueri cepat (`cleanSearchQueryText`) agar tetap hemat kuota Free Tier (`15 RPM`).
- **Multi-Source Open Web 4 Kanal**: Menjalankan pencarian paralel ke **Wikipedia Bahasa Indonesia** (`exchars=1400`), **Wikipedia English** (`exchars=1400`), **OpenAlex Scholarly API** (jurnal ber-DOI), dan **Wikivoyage Indonesia** (destinasi/etika wisata) dengan **Relevance Scoring** (membuang hasil bising tidak relevan), deduplikasi URL kanonis, serta **publisher diversity cap (`maxPerPublisher = 2`, target `3–5` sumber independen)**.
- **Pemisahan 3 Peran Data**:
  1. **Cultural Knowledge Evidence** (`cultural_archive`, `language_learning`, + sumber web `[W#]`): Katalog demonstrasi (`workshop_catalog`, `regeneration_catalog`) dikecualikan dari bukti faktual sejarah/filosofi (`excludeDemoCatalogs: true`).
  2. **WARISAN Service Data**: Katalog layanan dan `<live_platform_snapshot>` hanya dimuat ketika pengguna bertanya tentang layanan/workshop/program/kursus WARISAN (`internal_only`).
  3. **Related Feature Recommendations**: Ditampilkan terpisah di kartu rekomendasi UI dan hanya untuk konten yang benar-benar cocok dengan topik pertanyaan.
- **Batas Harian Pencarian Web**: `AI_WEB_SEARCH_MAX_PER_DAY=15` per pengguna per hari UTC (dihitung dari `ai_request_logs.source_references->>'web_search_used'` tanpa migrasi skema tambahan).
- **Graceful Fallback**: Jika pencarian web gagal (timeout 8 detik, gangguan jaringan) atau batas harian web tercapai, layanan otomatis jatuh kembali ke **Internal RAG** dan mengirim `web_fallback_notice` transparan di event SSE `done`.
- **Proteksi SSRF**: Hanya host publik resmi pada `ALLOWED_EXTERNAL_HOSTS` yang diizinkan diakses dengan `redirect: "error"`, batas respons `512 KB`, serta penolakan IP privat/localhost/skema non-HTTP(S).

## 6. Transparansi Sitasi & Streaming SSE

Event SSE `/api/v1/ai/chat` kini mendukung 5 tipe event:

1. `meta` (`request_id`, `provider`, `model`, `route_mode`)
2. `stage` (`searching_internal` → `searching_web` [hanya bila benar-benar dijalankan] → `generating`)
3. `delta` (potongan teks streaming)
4. `done` (`status`, `route_mode`, `web_search_used`, `web_search_queries`, `web_fallback_notice`, `answer`, `citations` berlabel `origin: "internal" | "external"` & `source_tier`, `recommendations`, `quota`, `latency_ms`, `ttft_ms`)
5. `error` (pesan sanitasi aman)
