# Implementasi Pembelajaran Bahasa Daerah (Phase 7.7)

Dokumen ini menjelaskan arsitektur, pemetaan persyaratan, mesin latihan, aturan progresi, gamifikasi server-authoritative, kontrak API, keamanan RLS, dan integrasi frontend **Pembelajaran Bahasa Daerah** WARISAN.

## 1. Matriks Keterlacakan Persyaratan (PRD & SDD → Implementasi)

| Persyaratan                                                 | Sumber                                               | Implementasi Aktual                                                                                                                                                 |
| ----------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Katalog kursus bahasa daerah terbit                         | PRD FR-04, SDD §3.3                                  | `public.courses`, `GET /api/v1/courses`, `/belajar-bahasa`                                                                                                          |
| Struktur unit dan pelajaran berurutan                       | PRD FR-04, DBML Group 03                             | `public.lessons` (`sort_order`, `content.unit`), `GET /api/v1/courses/{id}`, `/belajar-bahasa/[slug]`                                                               |
| Konten kosakata, tingkat tutur, dan dialog                  | PRD FR-04, Phase 7.7.3                               | `lessons.content` tervalidasi Zod (`lessonContentSchema`), `LessonWorkspace`                                                                                        |
| Latihan interaktif multi-tipe dengan penilaian server       | PRD FR-05, SDD §3.3                                  | `public.quizzes`, `src/features/learning/engine.ts`, `ExerciseSession` (5 tipe: `multiple_choice`, `matching`, `sentence_arrangement`, `fill_blank`, `translation`) |
| Kunci jawaban tidak dikirim ke browser                      | SDD §6 (Keamanan), Phase 7.7.5                       | `sanitizeExerciseForClient()`, pembatasan kolom DB `quizzes.questions` (tidak dapat di-`SELECT` oleh `authenticated`/`anon`)                                        |
| Progresi, penguncian pelajaran, dan persistensi lintas sesi | PRD FR-05, DBML `learning_progress`                  | `computeCourseProgression()`, `PATCH /api/v1/lessons/{id}/progress`, server guard pada `/belajar-bahasa/[slug]/pelajaran/[lessonId]`                                |
| Pencatatan percobaan kuis immutable                         | DBML `quiz_attempts`, Migration `guard_quiz_attempt` | `POST /api/v1/quizzes/{id}/attempts`, snapshot otomatis `quiz_snapshot`, idempotensi per `idempotency_key`                                                          |
| XP anti-duplikasi, streak WIB, pencapaian, dan riwayat      | PRD FR-05, DD-015                                    | `computeGamificationStats()`, `computeStreak()` zona waktu `Asia/Jakarta`, `GET /api/v1/learning/progress`                                                          |
| Integrasi Beranda User & Pratinjau Landing Publik           | Phase 7.7.9                                          | `src/app/(protected)/beranda/page.tsx` (`readUserLearningOverview`), `src/app/(public)/(discovery)/page.tsx` (`readPublicLandingLanguages`)                         |

## 2. Arsitektur Data dan Pemanfaatan Ulang Skema Database

Phase 7.7 memanfaatkan sepenuhnya 5 tabel Group 03 pada skema 35 tabel Supabase Cloud Development (`dodcgsuvunvkeihxmtmi`) **tanpa menambah migrasi atau mengubah kebijakan RLS**:

- **`public.courses`**: Menyimpan 4 kursus bahasa daerah terbit (`Bahasa Sunda Dasar`, `Bahasa Jawa Dasar`, `Bahasa Minang Dasar`, `Bahasa Bali Dasar`) yang terhubung ke budaya terbit di `public.cultures`.
- **`public.lessons`**: Menyimpan 36 pelajaran terbit dengan `sort_order` (1–9 per bahasa) serta payload `content` JSONB tervalidasi Zod yang memuat metadata bahasa, unit (1–3), tujuan belajar, catatan budaya & etiket, kosakata (198 item), contoh dialog, sumber rujukan, dan status audio (`audio_available: false`).
- **`public.quizzes`**: Menyimpan 36 kuis versi 1 (`passing_score = 60`) beserta 180 soal pada kolom `questions` JSONB. Kolom `questions` dilindungi grant PostgreSQL sehingga peran `authenticated` dan `anon` tidak dapat membaca kunci jawaban langsung melalui PostgREST.
- **`public.learning_progress`**: Menyimpan status unik `(user_id, lesson_id)` (`not_started`, `in_progress`, `completed`) dengan `CHECK ((status = 'completed') = (completed_at IS NOT NULL))` dan RLS kepemilikan per pengguna.
- **`public.quiz_attempts`**: Menyimpan riwayat percobaan latihan secara append-only (trigger `guard_quiz_attempt` mengisi `quiz_snapshot` otomatis dan menolak `UPDATE`). Penulisan hanya dilakukan oleh server setelah verifikasi sesi, penguncian pelajaran, dan validasi jawaban.

## Audio pelafalan

API pelafalan menerima ID pelajaran dan indeks kosakata. Pratinjau hanya membuka entri pertama dari pelajaran yang ditampilkan di landing page. Permintaan dari halaman pelajaran mengikuti akses dan progres pengguna.

Audio pelafalan dibuat melalui API ElevenLabs `eleven_v4` hanya dari server. Atur `ELEVENLABS_API_KEY` dan `ELEVENLABS_VOICE_ID` pada `.env.local`; jangan gunakan awalan `NEXT_PUBLIC_`. Teks tetap dibaca dari Supabase, hasil MP3 disimpan di bucket privat `learning-media-private`, dan kunci cache mencakup model, voice, bahasa, format, serta teks. Audio cache yang cocok digunakan ulang tanpa memanggil provider.

ElevenLabs v4 mencantumkan bahasa Sunda, Jawa, dan Bali. Minangkabau belum tercantum sebagai bahasa yang didukung; implementasi mengirim petunjuk bahasa Indonesia untuk teks Minang dan tidak menjanjikan aksen Minang yang akurat. Uji live Development dengan Voice Design berhasil untuk empat bahasa: API menghasilkan MP3, endpoint aplikasi merespons HTTP 200, dan pemutaran ulang memakai audio cache Supabase yang sama. [Bahasa yang didukung](https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support/) · [API Text to Speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)

## 3. Mesin Latihan dan Validasi Jawaban

Modul domain berada di:

- [src/features/learning/schemas.ts](../../src/features/learning/schemas.ts) — Skema Zod strict (`.strict()`) untuk menolak properti tidak sah seperti `xp`, `score`, `passed`, atau `user_id` dari klien.
- [src/features/learning/engine.ts](../../src/features/learning/engine.ts) — Logika murni sanitasi soal, normalisasi teks (`normalizeAnswerText`), penilaian 5 tipe soal (`gradeExercise`, `gradeQuizSubmission`), progresi/penguncian (`computeCourseProgression`), XP turunan (`computeGamificationStats`), dan streak `Asia/Jakarta` (`computeStreak`).
- [src/features/learning/server/catalogue.ts](../../src/features/learning/server/catalogue.ts) (`server-only`) — Akses data Supabase yang memisahkan klien request-scoped (patuh RLS) dari operasi sempit pembacaan `quizzes.questions` dan penyimpanan `quiz_attempts` pada layanan server terpercaya.

Lima tipe latihan yang didukung:

1. **Pilihan Ganda (`multiple_choice`)**: Pilihan indeks jawaban divalidasi terhadap `correct_index` di server.
2. **Cocokkan Pasangan (`matching`)**: Pasangan `left_id`–`right_id` dioperasikan melalui tombol ramah keyboard (tanpa ketergantungan drag-and-drop); server memverifikasi keunikan dan kecocokan seluruh pasangan.
3. **Susun Kalimat (`sentence_arrangement`)**: Token kata yang diacak secara deterministik disusun berurutan dan dibandingkan terhadap `accepted_sentences` setelah normalisasi.
4. **Lengkapi Kalimat (`fill_blank`)**: Input teks dibandingkan terhadap daftar `accepted_answers` (mendukung variasi kapitalisasi, tanda baca, dan ejaan yang diterima).
5. **Terjemahan (`translation`)**: Terjemahan dua arah (`regional_to_id` / `id_to_regional`) dengan pencocokan eksplisit `accepted_answers` tanpa panggilan model AI.

## 4. Progresi, Gamifikasi, dan Integritas Sesi (DD-015)

- **Penguncian**: Pelajaran pertama (`sort_order = 1`) selalu `available`. Pelajaran ke-$N$ terbuka hanya setelah pelajaran ke-$(N-1)$ berstatus `completed`. Akses URL langsung ke pelajaran terkunci ditolak di server (`LessonWorkspace` tidak dirender; API mengembalikan `403 LESSON_LOCKED`).
- **Kelulusan**: Skor minimal `60%` pada `POST /api/v1/quizzes/{id}/attempts` menandai pelajaran `completed` dan membuka pelajaran berikutnya. Klien tidak dapat memaksa status `completed` lewat `PATCH /api/v1/lessons/{id}/progress` (`403 QUIZ_REQUIRED`).
- **XP Turunan Anti-Duplikasi**:
  - `+20 XP` per pelajaran tuntas unik.
  - `+30 XP` bonus penyelesaian satu unit utuh (3 pelajaran selesai).
  - `+10 XP` bonus nilai sempurna (`score = 100`) maksimal sekali per pelajaran.
  - Pengulangan pelajaran tuntas maupun percobaan duplikat/konkuren tidak pernah menambah XP ganda.
- **Idempotensi Sesi**: Setiap pengiriman akhir membawa `idempotency_key` (header `Idempotency-Key` atau body). Pengiriman ulang dengan jawaban identik mengembalikan `200` dari percobaan sebelumnya; penggunaan kunci sama dengan jawaban berbeda ditolak `409 IDEMPOTENCY_CONFLICT`.
- **Streak WIB**: Dihitung di server menggunakan batas hari `Asia/Jakarta` (`UTC+7`). Aktivitas ganda pada hari WIB yang sama dihitung 1 hari; hari terlewat mereset `current_streak` sambil mempertahankan `longest_streak`.
- **Pemulihan Sesi Terputus**: Draf langkah/jawaban sesi aktif disimpan sementara di `sessionStorage` browser agar muat ulang halaman tidak langsung menghilangkan jawaban yang belum dikirim, sementara seluruh progres dan hasil resmi tetap bersumber dari PostgreSQL.

## 5. Kontrak REST API (`/api/v1`)

Seluruh 8 operasi terdokumentasi dan tervalidasi dalam [docs/api/learning.openapi.yaml](../api/learning.openapi.yaml):

| Metode & Jalur                        | Akses                 | Fungsi                                                                                               |
| ------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET /api/v1/courses`                 | Publik / User         | Daftar kursus bahasa daerah terbit (filter `difficulty`, `search`)                                   |
| `GET /api/v1/courses/{id}`            | Publik / User         | Detail kursus, unit, pelajaran terbit, dan progres (bila terautentikasi)                             |
| `GET /api/v1/lessons/{id}`            | Publik / User         | Detail konten pelajaran (tanpa kunci jawaban kuis)                                                   |
| `PATCH /api/v1/lessons/{id}/progress` | User (terautentikasi) | Menandai pelajaran `in_progress` (menolak `completed` jika ada kuis)                                 |
| `GET /api/v1/quizzes/{id}`            | User (terautentikasi) | Mengambil soal latihan yang telah disanitasi (tanpa kunci jawaban)                                   |
| `POST /api/v1/quizzes/{id}/check`     | User (terautentikasi) | Memeriksa satu jawaban soal di server dan mengembalikan umpan balik + penjelasan                     |
| `POST /api/v1/quizzes/{id}/attempts`  | User (terautentikasi) | Menilai seluruh sesi, mencatat `quiz_attempts`, memperbarui progres, XP, dan streak secara idempoten |
| `GET /api/v1/learning/progress`       | User (terautentikasi) | Ringkasan progres lintas bahasa, XP, streak, pencapaian, dan riwayat latihan                         |

## 6. Rute Frontend dan Integrasi

- `/belajar-bahasa` — Katalog 4 bahasa daerah dari database, ringkasan XP/Streak/Pelajaran Tuntas, kartu lanjutkan belajar, daftar pencapaian, dan riwayat latihan terbaru.
- `/belajar-bahasa/[slug]` — Jalur belajar terstruktur per bahasa (3 unit, 9 pelajaran, status Terkunci / Tersedia / Sedang dipelajari / Selesai, skor terbaik, tautan Arsip Budaya induk, dan daftar rujukan).
- `/belajar-bahasa/[slug]/pelajaran/[lessonId]` — Ruang belajar materi (catatan budaya, transparansi audio, kartu kosakata, percakapan, rujukan) dan sesi latihan interaktif penuh (`ExerciseSession`) beserta tampilan terkunci jika pelajaran belum terbuka.
- `/beranda` — Kartu `Pembelajaran Bahasa Daerah` kini memuat data aktual dari `readUserLearningOverview()`: menampilkan jumlah bahasa tersedia + `Mulai Belajar` sebelum mendaftar, atau bahasa aktif + persentase progres + XP/streak + tautan `Lanjutkan Belajar` langsung ke pelajaran berikutnya setelah mulai belajar.
- `/` (Landing Page) — Pratinjau bahasa daerah (`LandingLanguagePreview`) kini bersumber dari `readPublicLandingLanguages()` (hanya membaca kosakata publik `lessons.content` via peran `anon`) dengan mempertahankan desain visual Phase 7.5 yang telah disetujui pemilik.
