# Panduan pengembangan WARISAN

## Identitas, ruang lingkup, dan acuan

WARISAN adalah aplikasi proyek WARIS, Living Cultural Heritage Ecosystem. Tujuannya mendukung eksplorasi, pembelajaran, regenerasi, pengalaman budaya, dan portofolio keterampilan budaya yang tervalidasi. Gunakan Bahasa Indonesia untuk konten pengguna dan Bahasa Inggris untuk penamaan kode.

Kerjakan lingkup subfase aktif. Periksa workspace dan perubahan yang sudah ada, buat rencana ringkas, implementasikan, verifikasi, lalu perbarui dokumentasi terkait. Jangan memulai fase berikutnya secara otomatis. Jangan menambahkan fitur di luar fase, mengarang persyaratan, atau mengubah arsitektur tanpa persetujuan.

## Referensi dokumentasi

Sebelum setiap tugas pengembangan, baca `AGENTS.md`, [README](README.md), dan [status pengembangan](docs/DEVELOPMENT_STATUS.md). Konsultasikan dokumen yang relevan dengan subfase aktif.

| Dokumen                                                   | Tanggung jawab                                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [BMC](docs/planning/BMC.md)                               | Referensi resmi model bisnis dan strategi produk.                                                                  |
| [PRD v1.1](docs/planning/PRD.md)                          | Baseline produk yang disetujui untuk lingkup fitur, persyaratan fungsional dan nonfungsional, serta aturan bisnis. |
| [SDD Final v1.2](docs/architecture/SDD.md)                | Arsitektur sistem, spesifikasi teknis, desain API, keamanan, infrastruktur, dan batas implementasi.                |
| [DBML](docs/architecture/database.dbml)                   | Acuan otoritatif tabel, atribut, dan relasi basis data.                                                            |
| [Keputusan desain](docs/architecture/DESIGN_DECISIONS.md) | Keputusan Phase 7.1 yang disetujui dan implikasinya terhadap implementasi.                                         |
| [ERD ringkas](docs/architecture/ERD.png)                  | Referensi visual kelompok dan nama tabel.                                                                          |
| [Referensi UI/UX](docs/design/landing-page.html)          | Panduan implementasi visual ketika subfase frontend terkait dimulai.                                               |
| [Status pengembangan](docs/DEVELOPMENT_STATUS.md)         | Progres pengembangan dan status subfase saat ini.                                                                  |

Gunakan [keputusan desain](docs/architecture/DESIGN_DECISIONS.md) untuk membaca label historis dan perbedaan yang sudah diputuskan. Lihat [arsip sumber](docs/references/README.md) untuk menelusuri dokumen asli. Jika ditemukan perbedaan baru, catat lokasi dan dampaknya, lalu minta keputusan sebelum menerapkan interpretasi. Laporkan sumber yang belum tersedia dan gunakan hanya persyaratan yang sudah disetujui.

Untuk perubahan autentikasi, baca [implementasi autentikasi](docs/architecture/AUTHENTICATION_IMPLEMENTATION.md), [matriks otorisasi](docs/architecture/AUTHORIZATION_MATRIX.md), dan [kontrak REST](docs/api/authentication.openapi.yaml). Instruksi untuk perubahan hosted dan akun resmi tersedia pada [konfigurasi penyedia](docs/architecture/AUTH_PROVIDER_CONFIGURATION.md) dan [provisioning administrator](docs/architecture/ADMIN_PROVISIONING.md).

## Stack dan arsitektur

Gunakan Modular Monolith dengan Next.js App Router, React, Node.js LTS, TypeScript strict, dan npm dengan `package-lock.json`. Stack frontend yang disetujui meliputi Tailwind CSS, shadcn/ui, Lucide React, Motion, TanStack Query, React Hook Form, dan Zod. Untuk integrasi terjadwal, gunakan Supabase PostgreSQL, Auth, Storage, Supabase SSR, RLS, dan pgvector. GIS memakai Leaflet, React Leaflet, GeoJSON, dan OpenStreetMap. AI memakai Vercel AI SDK, RAG, dan Gemini dengan Mistral sebagai alternatif. Gunakan ESLint, Prettier, Vitest, React Testing Library, Playwright, dan GitHub Actions untuk mutu kode. Target deployment adalah Vercel.

Baca panduan versi Next.js yang terpasang di `node_modules/next/dist/docs` sebelum mengubah kode yang bergantung pada framework.

- `src/app` menyimpan rute, metadata, layout, CSS global, dan Route Handlers. Kelompokkan rute dalam `(public)`, `(auth)`, dan `(protected)`. Gunakan `mitra`, `admin`, `api/v1`, dan `auth/callback` sesuai fase.
- `src/features` menyimpan modul `auth`, `profile`, `exploration`, `learning`, `regeneration`, `experiences`, `programs`, `portfolio`, `cultural-ai`, `maps`, `search`, `bookmarks`, `notifications`, `transactions`, `partners`, `administration`, dan `privacy`.
- Tambahkan `components`, `hooks`, `schemas`, `server/services`, `server/repositories`, `server/actions`, `types`, `utils`, dan `constants` di modul ketika dibutuhkan.
- `src/components` untuk UI, layout, navigasi, umpan balik, dan komponen bersama. `src/lib` untuk integrasi dan utilitas teknis lintas fitur. Direktori bersama lain mencakup `hooks`, `providers`, `types`, `config`, `constants`, dan `styles` di bawah `src`.
- Simpan dokumentasi di `docs`, aset publik di `public`, skrip proyek di `scripts`, tes di `tests/{unit,integration,e2e}`, migrasi dan tes database di `supabase`, dan CI di `.github/workflows`.

Pertahankan satu aplikasi dan satu repositori backend. Jangan memperkenalkan microservices, framework backend tambahan, abstraksi prematur, dependensi siklik, atau logika bisnis spesifik fitur di utilitas bersama. Gunakan layanan aplikasi yang tepat untuk perubahan data lintas fitur.

## Standar kode dan frontend

Gunakan kebab-case untuk berkas dan direktori aplikasi, PascalCase untuk komponen dan tipe, camelCase untuk fungsi dan variabel, UPPER_SNAKE_CASE untuk konstanta yang sesuai, serta snake_case untuk kolom database dan payload API. Ikuti nama tetap yang diwajibkan framework dan tooling. Atur impor secara konsisten, hilangkan kode mati, dan hindari `any`, type assertion yang tidak perlu, penekanan error TypeScript, serta log yang tidak diperlukan.

Utamakan Server Components. Gunakan Client Components ketika interaksi browser membutuhkannya. Jaga logika bisnis dan akses data terpisah dari presentasi. Gunakan HTML semantik, desain mobile-first mulai 320 px, navigasi keyboard, fokus terlihat, preferensi reduced motion, dan target WCAG 2.2 AA. Tambahkan komponen, token, dan animasi sesuai kebutuhan fase frontend.

## Backend, data, dan keamanan

- Gunakan Node.js runtime, Route Handlers untuk kontrak HTTP dan Server Actions sesuai kebutuhan. Tempatkan endpoint API di `/api/v1`; pertahankan kontrak yang konsisten, validasi input dengan Zod di trust boundary, gunakan status HTTP yang sesuai, dan sanitasi respons kesalahan.
- Batasi modul server dengan `server-only`. Simpan rahasia di environment server, batasi `NEXT_PUBLIC_` pada nilai yang boleh dipublikasikan, dan validasi kredensial saat integrasi diinisialisasi. Jangan mencetak rahasia atau memasukkannya ke Git.
- Ikuti DBML dan gunakan migrasi Supabase berversi pada fase yang sesuai. Isolasi query dari UI, gunakan akses berhak minimum, dan uji RLS untuk operasi yang diizinkan maupun ditolak. Hindari mengubah migrasi yang sudah diterapkan.
- Phase 7.2 memakai Supabase Cloud Development. Ikuti [panduan database](docs/architecture/DATABASE_IMPLEMENTATION.md) untuk memeriksa target, menjalankan dry-run, dan memperoleh persetujuan sebelum menerapkan migrasi atau memakai fixture cloud.
- Implementasikan autentikasi email/password yang disetujui. Jangan menambahkan 2FA atau MFA tanpa perubahan persyaratan yang disetujui.
- Peran terautentikasi adalah User, Partner, dan Admin. Izinkan pengunjung mengakses konten publik yang memenuhi syarat. Periksa sesi, peran, kepemilikan, dan otorisasi di server sebelum operasi terlindungi. Pisahkan jalur publik dan operasi istimewa, lindungi data pribadi, serta terapkan kebijakan privasi dan retensi yang disetujui.
- Jangan melewati otorisasi, menonaktifkan pemeriksaan keamanan, atau menggunakan kredensial istimewa di browser.

## Git, pengujian, dan laporan

Pakai branch `main` saja. Jangan membuat branch tambahan, force push, menulis ulang riwayat, mengatur remote yang belum diketahui, atau push tanpa otorisasi. Gunakan Conventional Commits. Stage hanya berkas yang relevan, periksa staged diff dan rahasia, lalu commit setelah quality gate lulus. Jangan commit artefak hasil build, dependensi, atau kredensial. Deployment produksi memerlukan persetujuan.

Tulis pengujian untuk perilaku nyata. Jalankan instalasi reproducible dengan `npm ci` dan jalankan `npm run check` untuk lint, format, typecheck, tes unit dan komponen, build produksi, serta E2E. Jalankan pemeriksaan khusus perubahan dan tinjau diff Git. Jangan mengurangi pemeriksaan untuk meloloskan build. Bedakan hasil CI remote dari hasil lokal.

Perbarui README jika cara pengembangan berubah dan catat progres di `docs/DEVELOPMENT_STATUS.md`. Tandai fase COMPLETED setelah kriteria penerimaan dan quality gate lulus. Laporan akhir mencantumkan hasil implementasi, berkas, versi yang relevan, perintah serta hasil aktual, status Git dan CI, kendala, dan kesiapan fase berikutnya. Jangan mengarang hasil tes atau mengklaim sukses tanpa verifikasi.
