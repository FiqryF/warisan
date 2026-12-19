# Konfigurasi AI Provider (Phase 7.11)

## Variabel Environment

Seluruh kredensial AI bersifat **server-only** (dilarang menggunakan awalan `NEXT_PUBLIC_`, dilarang dicetak ke log/terminal, dan dilarang masuk ke Git). Placeholder aman didokumentasikan pada [.env.example](../../.env.example).

| Variabel                 | Wajib                         | Default / Nilai Terverifikasi | Keterangan                                                                             |
| ------------------------ | ----------------------------- | ----------------------------- | -------------------------------------------------------------------------------------- |
| `AI_PROVIDER`            | Opsional                      | `gemini`                      | Pilihan provider aktif: `gemini` atau `mistral`. Tidak ada _auto-fallback_ otomatis.   |
| `GEMINI_API_KEY`         | Ya (untuk Gemini & embedding) | Disimpan di `.env.local`      | Kunci API Google AI Studio (server-only).                                              |
| `GEMINI_CHAT_MODEL`      | Opsional                      | `gemini-3.5-flash-lite`       | Model generasi utama (fallback ke `GEMINI_MODEL` bila hanya variabel lama yang diisi). |
| `GEMINI_EMBEDDING_MODEL` | Opsional                      | `gemini-embedding-001`        | Model embedding RAG dengan `outputDimensionality: 768` + L2 normalization.             |
| `MISTRAL_API_KEY`        | Opsional                      | Kosong                        | Diaktifkan secara eksplisit hanya bila `AI_PROVIDER=mistral` dan kunci tersedia.       |
| `MISTRAL_CHAT_MODEL`     | Opsional                      | `mistral-small-latest`        | Model alternatif Mistral (fallback ke `MISTRAL_MODEL`).                                |

## Verifikasi Model Live (19 Desember 2026 WIB)

Pengujian langsung terhadap Google Generative Language API dengan `GEMINI_API_KEY` pemilik menunjukkan:

- `gemini-2.5-flash` dan `gemini-2.5-flash-lite` mengembalikan HTTP `404` (_no longer available to new users_, dengan rekomendasi resmi Google ke `models/gemini-3.5-flash-lite`).
- **`gemini-3.5-flash-lite`** mengembalikan HTTP `200 OK` untuk `generateContent` dan `streamGenerateContent?alt=sse` melalui `@ai-sdk/google@4.0.146` + `ai@7.1.15`.
- **`gemini-embedding-001`** mengembalikan HTTP `200 OK` dengan tepat **768 dimensi** (`outputDimensionality: 768`). Karena vektor terpotong Matryoshka memiliki norma L2 awal `~0,581` (belum unit-length), adapter `src/lib/ai/provider.ts` melakukan **L2 normalization** deterministik sebelum menyimpan maupun mencari di `pgvector`.

## Degradasi Aman saat Konfigurasi Kosong

- `npm run build` dan seluruh fitur inti non-AI tetap berjalan penuh meskipun `GEMINI_API_KEY` tidak diatur.
- Ketika kunci tidak tersedia, `GET /api/v1/ai/usage` mengembalikan `provider_ready: false` disertai pesan ramah, dan `POST /api/v1/ai/chat` mengembalikan HTTP `503` (`AI_PROVIDER_UNAVAILABLE`) tanpa membocorkan detail konfigurasi internal.

## Ketentuan Privasi Tier API

Sesuai SDD v1.2, lingkungan Development hanya mengirim konten publik/terkurasi dan pertanyaan pengguna sesi tanpa menyertakan PII privat (email, kata sandi, nomor telepon, bukti pembayaran, portofolio privat, atau data pengguna lain) ke provider eksternal. Sebelum rilis produksi, ketentuan pemrosesan data dan tier berbayar provider ditinjau pada Phase 7.16.

## Konfigurasi Web-Augmented Retrieval (Phase 7.11.1 — DD-021)

| Variabel                    | Wajib    | Default    | Keterangan                                                                                                                                                                                          |
| --------------------------- | -------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AI_WEB_SEARCH_ENABLED`     | Opsional | `true`     | Mengaktifkan atau menonaktifkan pencarian web eksternal secara terpusat (server-only).                                                                                                              |
| `AI_WEB_SEARCH_PROVIDER`    | Opsional | `open_web` | Pilihan: `open_web` (gratis resmi Wikipedia ID/EN, Wikivoyage ID, OpenAlex tanpa API key), `google` (native Gemini Google Search Grounding — memerlukan Paid Tier/Billing), `tavily`, atau `brave`. |
| `AI_WEB_SEARCH_MODE`        | Opsional | `auto`     | `auto` (diputuskan oleh intelligent router) atau `off`.                                                                                                                                             |
| `AI_WEB_SEARCH_MAX_PER_DAY` | Opsional | `15`       | Batas pencarian web harian per pengguna (UTC); di atas batas ini otomatis fallback ke Internal RAG.                                                                                                 |
| `TAVILY_API_KEY`            | Opsional | Kosong     | Hanya diperlukan bila `AI_WEB_SEARCH_PROVIDER=tavily`.                                                                                                                                              |
| `BRAVE_SEARCH_API_KEY`      | Opsional | Kosong     | Hanya diperlukan bila `AI_WEB_SEARCH_PROVIDER=brave`.                                                                                                                                               |

### Hasil Uji Kelayakan Google Search Grounding Live (19 Desember 2026 WIB)

Uji langsung terhadap `tools: [{ google_search: {} }]` menggunakan `GEMINI_API_KEY` Free Tier mengembalikan HTTP `429 RESOURCE_EXHAUSTED` pada seluruh model aktif (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-flash-latest`, `gemini-3.5-flash`, `gemini-3-flash-preview`) karena Google membatasi grounding pencarian native pada tier berbayar. Sesuai kebijakan tidak mengaktifkan billing secara sepihak, default aktif menggunakan `AI_WEB_SEARCH_PROVIDER=open_web` yang telah diverifikasi HTTP `200 OK` secara live, sementara adapter `google` siap diaktifkan kapan saja melalui `.env.local` jika pemilik mengaktifkan billing di kemudian hari.
