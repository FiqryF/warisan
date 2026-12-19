# Pengelolaan AI Knowledge Base & AI Monitoring (Phase 7.14.10)

## 1. Pengelolaan Knowledge Sources (`/admin/knowledge-base`)

- Mengelola entitas `knowledge_sources` dan `knowledge_chunks` (pgvector 768 dimensi) tanpa menambah tabel baru.
- **Validasi Keamanan URL (`validateKnowledgeSourceUrl`):**
  - Hanya mengizinkan protokol `https://`.
  - Memblokir `http://`, `localhost`, `127.0.0.1`, `::1`, dan rentang IP privat (`10.*`, `192.168.*`, `172.16-31.*`, `169.254.*`) untuk mencegah SSRF.
- **Kontrol Kelayakan RAG (`rights_metadata.ai_allowed`):**
  - Menetapkan `ai_allowed: false` langsung mengecualikan sumber dari hasil retrieval Asisten Budaya AI tanpa perlu menghapus data historis.
- **Re-Ingestion & Embedding (`POST /api/v1/admin/knowledge-sources/{id}/ingest`):**
  - Memecah teks sumber yang disetujui menjadi chunk terukur.
  - Menghasilkan vektor embedding 768 dimensi melalui `getAiTransport().embedText(...)` (Gemini `gemini-embedding-001`).
  - Menyimpan chunk secara atomik melalui fungsi database `warisan_replace_knowledge_chunks`.
- **Catatan Privilege PostgreSQL:**
  - Baseline existing memiliki 40 `knowledge_sources`, 52 `knowledge_chunks`, dan 52 vector embeddings yang terjaga utuh.
  - Pembacaan `knowledge_sources` oleh Admin berjalan melalui RLS `admin_knowledge_metadata` (pengguna biasa mendapatkan 0 baris).
  - Trigger `warisan_private.guard_publication()` pada `INSERT`/`UPDATE OF status` memanggil `warisan_private.is_admin()`; apabila ke depan diperlukan `INSERT` atau transisi `status` `knowledge_sources` via PostgREST `service_role`, diperlukan persetujuan migrasi 1 baris `GRANT EXECUTE ON FUNCTION warisan_private.is_admin() TO service_role`.

## 2. AI Monitoring Berbasis Metadata (`/admin/ai-monitoring`)

- Mengagregasi metrik operasional dari `ai_request_logs`: total permintaan, tingkat keberhasilan, tingkat kegagalan/error, rata-rata latency (ms), pemakaian token input/output/embedding, distribusi umpan balik (`helpful` / `not_helpful`), serta konfigurasi runtime non-sensitif (provider, model chat, status web search, batas harian).
- **Perlindungan Privasi:** tidak menyimpan atau menampilkan riwayat percakapan permanen pengguna maupun nilai `GEMINI_API_KEY` / `MISTRAL_API_KEY`.
