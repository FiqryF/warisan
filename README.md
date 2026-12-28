# WARISAN

WARISAN adalah aplikasi dari proyek WARIS, Living Cultural Heritage Ecosystem. Proyek ini bertujuan memperluas akses terhadap budaya Nusantara, mendukung pembelajaran dan regenerasi, mempertemukan masyarakat dengan pengalaman budaya, serta mendokumentasikan keterampilan budaya yang tervalidasi.

## Fitur inti dalam roadmap

1. Eksplorasi Budaya
2. Belajar Budaya
3. Program Regenerasi
4. Wisata & Workshop
5. Portofolio Keterampilan

Fitur pendukung direncanakan untuk pencarian, bookmark, notifikasi, transaksi, ulasan, profil, privasi, pengelolaan mitra, administrasi, dan asisten AI budaya. Peran pengguna terautentikasi adalah User, Partner, dan Admin. Pengunjung dapat mengakses konten publik yang memenuhi syarat.

## Teknologi dan arsitektur

Aplikasi memakai Modular Monolith dalam satu proyek Next.js App Router dengan React, TypeScript strict, Tailwind CSS, dan Zod. shadcn/ui disiapkan melalui konfigurasi CLI dan utilitas kelas. ESLint, Prettier, Vitest, React Testing Library, Playwright, dan GitHub Actions mendukung pemeriksaan kode.

Lucide React, Motion, TanStack Query, dan React Hook Form termasuk stack frontend yang disetujui dan dipasang ketika digunakan. Supabase PostgreSQL, Auth, Storage, RLS, pgvector, dan Supabase SSR dijadwalkan pada fase database dan autentikasi. GIS, AI, email, dan pemantauan mengikuti fase masing-masing. Target deployment adalah Vercel.

## Menjalankan secara lokal

Siapkan Git, Node.js LTS 24 sesuai [`.nvmrc`](.nvmrc), dan npm 11.13 atau lebih baru dalam seri 11. Gunakan Visual Studio Code untuk pengembangan.

```bash
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) untuk landing page publik. User yang sudah masuk dapat membuka `/beranda` dan `/profil`.

Untuk mengubah konfigurasi lokal, salin `.env.example` ke `.env.local` lalu sesuaikan `NEXT_PUBLIC_APP_NAME` dan `NEXT_PUBLIC_APP_URL`. Keduanya memiliki default lokal dan divalidasi saat konfigurasi Next.js dimuat. Variabel dengan awalan `NEXT_PUBLIC_` boleh terlihat di browser. Simpan kredensial privat di penyimpanan rahasia lingkungan atau di `.env.local` selama pengembangan. Kredensial fase mendatang boleh kosong.

## Perintah

| Perintah               | Kegunaan                                                         |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run dev`          | Menjalankan server pengembangan.                                 |
| `npm run build`        | Membuat build produksi.                                          |
| `npm run start`        | Menjalankan build produksi.                                      |
| `npm run lint`         | Memeriksa kode dengan ESLint.                                    |
| `npm run typecheck`    | Membuat tipe rute dan memeriksa TypeScript.                      |
| `npm run format`       | Menerapkan format Prettier.                                      |
| `npm run format:check` | Memeriksa format Prettier.                                       |
| `npm test`             | Menjalankan unit test dan tes komponen satu kali.                |
| `npm run test:watch`   | Menjalankan Vitest dalam mode watch.                             |
| `npm run test:e2e`     | Menguji build produksi dengan Chromium pada port 3100.           |
| `npm run check`        | Menjalankan lint, format, typecheck, tes, build, dan smoke test. |

Siapkan Chromium sebelum menjalankan quality gate. Pada Ubuntu yang belum memiliki pustaka sistem browser, gunakan `npx playwright install --with-deps chromium`.

```bash
npx playwright install chromium
npm run check
```

Untuk menjalankan E2E sendiri, jalankan `npm run build` terlebih dahulu. Playwright akan memulai server produksinya.

## Database development

WARISAN memakai Supabase Cloud Development. Gunakan URL HTTPS dan project reference yang tercantum dalam [panduan database](docs/architecture/DATABASE_IMPLEMENTATION.md). Salin variabel dari `.env.example` sesuai kebutuhan. Konfigurasi Supabase divalidasi ketika factory klien dipanggil. Build dan CI aplikasi dapat berjalan tanpa kredensial Supabase.

Gunakan `npm run db:inspect` untuk inventaris read-only, `npm run db:dry-run` untuk pratinjau migrasi, dan `npm run db:verify` untuk pemeriksaan skema setelah penerapan. `npm run db:types` menghasilkan tipe dari skema development yang sudah diterapkan. Tes SQL cloud membutuhkan persetujuan eksplisit dan dijalankan melalui `npm run db:test -- --approved-rollback-tests`. Tes dengan akun Auth dan objek sementara membutuhkan persetujuan terpisah melalui `npm run db:test:live -- --approved-temporary-development-fixtures`.

## Autentikasi development

Buka `/masuk` untuk ketiga peran. Server mengarahkan User ke `/beranda`, Partner terverifikasi ke `/mitra`, dan Admin ke `/admin`. Siapkan konfigurasi Supabase development dan `AUTH_FLOW_SECRET` privat untuk uji autentikasi. [Implementasi autentikasi](docs/architecture/AUTHENTICATION_IMPLEMENTATION.md) · [Konfigurasi penyedia](docs/architecture/AUTH_PROVIDER_CONFIGURATION.md) · [Kontrak REST](docs/api/authentication.openapi.yaml)

Jalankan `npm run auth:openapi` untuk validasi kontrak. Setelah menyelesaikan build produksi lokal dan menyiapkan Chromium, jalankan `npm run auth:test:live -- --approved-temporary-development-fixtures` hanya setelah ada persetujuan khusus untuk akun sementara pada proyek development.

## Asisten Budaya AI (Web-Augmented RAG — Phase 7.11 & 7.11.1)

Halaman terautentikasi `/asisten-budaya` menyediakan tanya jawab khusus **Budaya & Pariwisata Indonesia serta fitur WARISAN** berbasis Web-Augmented Retrieval-Augmented Generation (RAG) dengan Google Gemini (`gemini-3.5-flash-lite` + `gemini-embedding-001` 768 dimensi), PostgreSQL `pgvector`, Full-Text Search, Reciprocal Rank Fusion berdiversitas sumber, intelligent retrieval routing, pembatasan domain ketat, dan pencarian sumber web terkurasi (`AI_WEB_SEARCH_ENABLED`, `AI_WEB_SEARCH_PROVIDER=open_web`, `AI_WEB_SEARCH_MAX_PER_DAY=15`). Atur `GEMINI_API_KEY` pada `.env.local` (server-only, tanpa `NEXT_PUBLIC_`); build aplikasi tetap berjalan tanpa kunci AI maupun saat pencarian web dinonaktifkan. Jalankan `node scripts/ingest-knowledge-base.mjs --dry-run` untuk pratinjau basis pengetahuan sebelum ingestion. [Implementasi AI](docs/architecture/AI_ASSISTANT_IMPLEMENTATION.md) · [Web-Augmented RAG](docs/architecture/WEB_AUGMENTED_RAG.md) · [Pembatasan Domain](docs/architecture/AI_DOMAIN_RESTRICTION.md) · [Konfigurasi Provider](docs/architecture/AI_PROVIDER_CONFIGURATION.md) · [Kontrak OpenAPI](docs/api/ai-assistant.openapi.yaml)

## Fitur Pendukung (Phase 7.12)

WARISAN menyediakan ekosistem pendukung lintas fitur meliputi Profil Saya & Pengajuan Mitra (`/profil`), Direktori & Detail Pelaku Budaya terverifikasi (`/pelaku-budaya`, `/pelaku-budaya/[id]`), Pencarian & Filter Global (`/pencarian`), Koleksi Saya (`/tersimpan`), Ulasan & Penilaian terverifikasi pada detail workshop, Pusat Notifikasi & Lonceng Topbar (`/notifikasi`), serta Riwayat Transaksi (`/transaksi`, `/transaksi/[id]`) yang terhubung ke E-Tiket QR. Kontrak API tersedia pada [`docs/api/supporting-features.openapi.yaml`](docs/api/supporting-features.openapi.yaml) dan laporan implementasi pada [`docs/architecture/SUPPORTING_FEATURES_IMPLEMENTATION.md`](docs/architecture/SUPPORTING_FEATURES_IMPLEMENTATION.md).

## Dasbor Mitra (Phase 7.13)

Mitra Budaya terverifikasi mengakses pusat operasional pada `/mitra` dengan navigasi berbasis rute meliputi Ringkasan (`/mitra`), Profil & Verifikasi (`/mitra/profil`), Konten Budaya (`/mitra/konten-budaya`), Materi Pembelajaran (`/mitra/pembelajaran`), Program Regenerasi (`/mitra/regenerasi`), Workshop & QR Check-in (`/mitra/workshop`), Peserta (`/mitra/peserta`), Evaluasi Kompetensi (`/mitra/evaluasi`), Transaksi Sandbox (`/mitra/transaksi`), Statistik & Dampak (`/mitra/statistik`), dan Notifikasi (`/mitra/notifikasi`). Kontrak API tersedia pada [`docs/api/partner.openapi.yaml`](docs/api/partner.openapi.yaml) dan panduan teknis pada [`docs/architecture/PARTNER_DASHBOARD_IMPLEMENTATION.md`](docs/architecture/PARTNER_DASHBOARD_IMPLEMENTATION.md).

## Dasbor Admin (Phase 7.14)

Administrator terotorisasi (login berbasis email/kata sandi) mengakses pusat tata kelola platform pada `/admin` dengan 14 rute meliputi Ringkasan (`/admin`), Pengguna (`/admin/pengguna`), Verifikasi Mitra (`/admin/mitra`), Arsip Budaya (`/admin/budaya`), Materi Pembelajaran (`/admin/pembelajaran`), Program & Workshop (`/admin/kegiatan`), Evaluasi & Kompetensi (`/admin/kompetensi`), Moderasi Ulasan (`/admin/ulasan`), Transaksi Sandbox (`/admin/transaksi`), AI Knowledge Base (`/admin/knowledge-base`), AI Monitoring (`/admin/ai-monitoring`), Statistik Platform (`/admin/statistik`), Audit Logs (`/admin/audit-logs`), dan Pengaturan Platform (`/admin/pengaturan`). Kontrak API tersedia pada [`docs/api/admin.openapi.yaml`](docs/api/admin.openapi.yaml) (total **116 operasi OpenAPI 3.1 tervalidasi**) dan dokumentasi teknis pada [`docs/architecture/ADMIN_DASHBOARD_IMPLEMENTATION.md`](docs/architecture/ADMIN_DASHBOARD_IMPLEMENTATION.md).

## Struktur proyek

| Direktori               | Isi                                           |
| ----------------------- | --------------------------------------------- |
| `src/app`               | Rute, layout, dan CSS global.                 |
| `src/features`          | Modul bisnis berdasarkan fitur.               |
| `src/components`        | Komponen bersama dan ruang untuk shadcn/ui.   |
| `src/config`, `src/lib` | Konfigurasi dan utilitas teknis lintas fitur. |
| `tests`                 | Unit test, tes integrasi komponen, dan E2E.   |
| `supabase`              | Ruang untuk migrasi dan tes database.         |
| `.github/workflows`     | CI untuk `main` dan eksekusi manual.          |
| `docs`                  | Referensi proyek dan status pengembangan.     |

## Alur kerja dan referensi

Gunakan branch `main` dan Conventional Commits. Jalankan `npm run check` dan periksa staged diff sebelum commit. Push memerlukan otorisasi eksplisit.

Phase 7.1, Project Initialization, telah selesai. Lihat [status dan roadmap](docs/DEVELOPMENT_STATUS.md) serta [panduan pengembangan](AGENTS.md). Referensi proyek mencakup [PRD v1.1](docs/planning/PRD.md), [BMC](docs/planning/BMC.md), [SDD Final v1.2](docs/architecture/SDD.md), [DBML](docs/architecture/database.dbml), [ERD ringkas](docs/architecture/ERD.png), dan [prototipe landing page](docs/design/landing-page.html). [Keputusan desain](docs/architecture/DESIGN_DECISIONS.md) mencatat baseline yang disetujui. [Arsip sumber](docs/references/README.md) mencatat versi, asal berkas, dan konteks historis.

## Sesi pengguna (Phase 7.14.1)

Development memerlukan migrasi `20261222010100_session_idle.sql`. Masuk kembali setelah pembaruan. Peringatan muncul setelah 115 menit tanpa interaksi dan akses berakhir setelah 120 menit. Lihat [mekanisme sesi](docs/architecture/SESSION_MANAGEMENT.md) dan [laporan uji](docs/architecture/SESSION_SECURITY_TEST_REPORT.md).

## Integrasi Development

Untuk pembayaran uji, isi variabel Midtrans Sandbox dari `.env.example` dan jalankan [relay webhook](docs/architecture/MIDTRANS_PAYMENT_INTEGRATION.md). Laporan saldo memakai migrasi `20261222010200_workshop_revenue_sharing.sql`. Untuk audio pelafalan, isi `ELEVENLABS_API_KEY` dan `ELEVENLABS_VOICE_ID` pada server. Lihat [panduan pembelajaran](docs/architecture/CULTURAL_LEARNING_IMPLEMENTATION.md).

Jalankan `npm run check` dan `npm run auth:openapi` untuk regresi lokal. Verifikasi Cloud dengan akun sementara memerlukan persetujuan terpisah. [Laporan integrasi Phase 7.16](docs/architecture/SYSTEM_INTEGRATION_FINAL_REPORT.md)
