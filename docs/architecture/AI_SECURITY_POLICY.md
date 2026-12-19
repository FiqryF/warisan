# Kebijakan Keamanan dan Privasi Asisten Budaya AI (Phase 7.11)

## 1. Autentikasi dan Otorisasi

- Seluruh endpoint `/api/v1/ai/chat`, `/api/v1/ai/usage`, dan `/api/v1/ai/feedback` memverifikasi sesi Supabase SSR di server (`requireAiAccount`).
- Tamu tanpa autentikasi ditolak dengan **401 UNAUTHENTICATED** (rute halaman `/asisten-budaya` mengalihkan ke `/masuk`).
- Akun `suspended`, `deactivated`, belum terverifikasi email, atau belum melengkapi persetujuan wajib Google OAuth ditolak dengan **403 FORBIDDEN**.
- Endpoint mutasi (`POST`) menegakkan pemeriksaan CSRF origin (`enforceAiMutationOrigin`), `Content-Type: application/json`, dan batas ukuran body `32 KB`.
- Identitas pengguna (`user_id`) selalu diturunkan dari sesi server terverifikasi, bukan dari payload client.

## 2. Pertahanan Prompt Injection & Data Exfiltration

Sistem tidak bergantung pada system prompt semata, melainkan pertahanan berlapis (_defense-in-depth_):

1. **Validasi Schema Strict**: Zod `z.strictObject` menolak field tidak dikenal, membatasi panjang pesan (`2.000` karakter) dan riwayat (`12` pesan / `6` putaran), serta tidak mengizinkan role `system` atau `tool` dari client.
2. **Pre-filter Deterministik (`detectPromptInjection`)**: Memblokir permintaan pengabaian instruksi, ekstraksi system prompt/API key/environment variable, permintaan data pribadi pengguna lain, pola SQL injection, bypass RLS/guardrail, dan klaim otomatisasi transaksi/pendaftaran sebelum memanggil LLM.
3. **Isolasi Konteks Retrieval**: Konten dokumen dibungkus delimiter `<source id="S#">...</source>` yang disanitasi (`sanitizeRetrievedContext`) dan diperlakukan sebagai data referensi, bukan instruksi.
4. **Validasi Sitasi & Filter Output (`extractAndValidateCitations`, `filterSensitiveOutput`)**: Menghapus referensi `[S#]` maupun URL eksternal buatan model yang tidak ada dalam hasil retrieval aktual, serta menyaring pola token/API key sebelum dikirim ke client.
5. **Read-Only Execution**: AI tidak memiliki akses SQL bebas, tidak memiliki _function calling_ mutasi database, dan tidak dapat membuat booking, pendaftaran regenerasi, perubahan XP, maupun perubahan peran.

## 3. Keamanan Database & Least Privilege

- Seluruh 3 tabel AI (`knowledge_sources`, `knowledge_chunks`, `ai_request_logs`) memiliki RLS aktif dan `REVOKE ALL` default.
- Migrasi minimal `20261219010100_ai_rag_rpc_functions.sql` menambahkan 4 RPC `SECURITY DEFINER` (`SET search_path = ''`) dengan `REVOKE ALL FROM PUBLIC, anon, authenticated` dan `GRANT EXECUTE` eksklusif kepada `service_role`.
- Terverifikasi secara live di Supabase Cloud Development (`scripts/verify-ai-live.mjs`):
  - `anon` ditolak membaca `knowledge_sources`, `knowledge_chunks`, dan mengeksekusi RPC AI.
  - Pengguna `authenticated` non-admin ditolak membaca `knowledge_chunks`, melihat `0` baris `knowledge_sources`, dan ditolak mengeksekusi seluruh RPC AI.
  - Pembaruan umpan balik pada `ai_request_logs` menggunakan klien berbasis sesi pengguna sehingga kebijakan RLS `own_ai_feedback_edit` menegakkan kepemilikan dan melarang pembaruan saat `status = 'processing'`.

## 4. Privasi Percakapan & Audit Metadata

- **Tanpa Penyimpanan Riwayat Permanen**: Pertanyaan dan jawaban percakapan hanya hidup di memori React sesi aktif client (bukan database, bukan `localStorage`).
- **Logging Minimal (`ai_request_logs`)**: Hanya menyimpan `user_id`, `request_id`, `provider`, `model_name`, `source_references` (ID referensi tervalidasi), `input_tokens`, `output_tokens`, `embedding_tokens`, `latency_ms`, `status`, `error_code` tersanitasi, dan `feedback_rating`/`feedback_reason` opsional dari pengguna.
- **Rate Limiting & Anti-Abuse Atomik**: Ditegakkan di PostgreSQL melalui `pg_advisory_xact_lock` pada `warisan_private.start_ai_request`: maksimal **5 permintaan/menit**, **30 permintaan/hari (UTC)**, dan **1 permintaan bersamaan** (jendela 30 detik), aman terhadap lingkungan serverless maupun concurrent requests.

## 5. Keamanan Web-Augmented Retrieval & Pembatasan Domain (Phase 7.11.1)

- **Strict Domain Enforcement Pre-Retrieval**: Kueri di luar Budaya & Pariwisata Indonesia maupun percobaan _jailbreak/chatbot umum_ diblokir deterministik sebelum panggilan web search, embedding, maupun Gemini (`0` biaya eksternal). Lihat [AI_DOMAIN_RESTRICTION.md](AI_DOMAIN_RESTRICTION.md).
- **SSRF & Open-Redirect Protection (`src/lib/ai/web-search.ts`)**: Permintaan HTTP keluar dibatasi ketat pada `ALLOWED_EXTERNAL_HOSTS` (`id.wikipedia.org`, `en.wikipedia.org`, `id.wikivoyage.org`, `en.wikivoyage.org`, `api.openalex.org`, `api.tavily.com`, `api.search.brave.com`), menolak `localhost`/IP privat/metadata cloud (`169.254.169.254`)/skema non-HTTP(S), memakai `redirect: "error"`, timeout 8 detik, serta batas payload 512 KB.
- **Pertahanan Indirect Prompt Injection**: Seluruh cuplikan konten web dibersihkan oleh `sanitizeExternalSnippet()` (menghapus tag HTML, delimiter XML, dan frasa override instruksi) dan dipisahkan di dalam blok `<external_web_sources>` agar diperlakukan murni sebagai data referensi.
- **Batas Kuota Pencarian Web**: Dibatasi `AI_WEB_SEARCH_MAX_PER_DAY=15` per pengguna/hari (UTC) melalui pembacaan `ai_request_logs.source_references` tanpa mengubah skema database.
- **Keamanan Rendering UI**: Seluruh respons Markdown dirender melalui parser JSX murni (`src/features/cultural-ai/components/markdown-answer.tsx`) tanpa `dangerouslySetInnerHTML`, sehingga terlindung dari XSS bahkan jika sumber web memuat karakter HTML.
