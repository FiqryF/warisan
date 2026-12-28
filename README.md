# WARISAN

WARISAN adalah platform pelestarian budaya Nusantara dari proyek WARIS, Living Cultural Heritage Ecosystem. Platform ini membantu masyarakat mengenal budaya, mempelajari bahasa dan keterampilan daerah, bertemu pelaku budaya, serta mengikuti kegiatan pelestarian. Mitra Budaya dapat mengelola kegiatan dan peserta. Admin mengelola mutu konten, akses, dan operasional platform.

## Tujuan

Budaya hidup melalui pengetahuan yang dibagikan, keterampilan yang dipraktikkan, dan kesempatan bagi generasi penerus untuk belajar langsung dari pelaku budaya. WARISAN menghubungkan langkah-langkah tersebut di satu tempat: dari eksplorasi budaya sampai pengalaman belajar, kegiatan bersama mitra, dan dokumentasi keterampilan.

Platform memiliki tiga peran terautentikasi:

- **User** menjelajahi budaya, belajar, mendaftar kegiatan, dan menyimpan portofolio.
- **Mitra Budaya** menerbitkan materi dan kegiatan serta mengelola peserta.
- **Admin** memverifikasi mitra, memoderasi konten, dan mengelola operasional.

Konten publik yang memenuhi syarat dapat dijelajahi tanpa masuk. Akses fitur privat mengikuti sesi, status akun, kepemilikan data, dan peran.

## Fitur WARISAN

### Jelajahi budaya

Arsip Budaya memuat informasi budaya Nusantara dengan kategori dan asal daerah. Peta Budaya menampilkan lokasi budaya publik dan menyediakan pencarian serta filter. Direktori Pelaku Budaya membantu pengunjung menemukan mitra terverifikasi dan profilnya. Pencarian Global menghubungkan hasil budaya, kegiatan, bahasa, dan pelaku budaya.

- Arsip dan detail budaya: `/arsip-budaya`
- Peta budaya: `/arsip-budaya/peta`
- Direktori pelaku budaya: `/pelaku-budaya`
- Pencarian: `/pencarian`

### Belajar bahasa daerah

Pengguna dapat memilih kursus bahasa, membuka materi secara bertahap, dan mengerjakan latihan interaktif. Sistem menyimpan progres pembelajaran serta pencapaian. Audio pelafalan memakai ElevenLabs dan disimpan agar audio yang sama dapat digunakan ulang.

- Katalog bahasa: `/belajar-bahasa`
- Materi dan pelajaran: `/belajar-bahasa/[slug]`
- Latihan: `/belajar-bahasa/[slug]/pelajaran/[lessonId]`

### Regenerasi budaya

Program Regenerasi menghubungkan peserta dengan mentor dan pelaku budaya. Program menyediakan informasi kegiatan, pendaftaran, kurikulum atau milestone, serta evaluasi kompetensi. Peserta dapat melihat status aplikasi dan perkembangan programnya.

- Katalog: `/regenerasi`
- Program: `/regenerasi/[slug]`
- Portofolio keterampilan: `/profil/portofolio`

### Workshop dan e-tiket

Katalog Workshop berisi sesi budaya beserta jadwal, kapasitas, lokasi, fasilitas, dan biaya. User dapat membuat reservasi dan mengakses e-tiket QR setelah pembayaran terkonfirmasi. Mitra memvalidasi tiket melalui pemindai QR atau kode tiket dan mencatat check-in.

Pembayaran menggunakan **Midtrans Snap Sandbox**. Tidak ada transfer uang nyata pada konfigurasi lomba. Pendapatan dan pencairan saldo Mitra merupakan simulasi.

- Katalog: `/workshop`
- Reservasi: `/workshop/reservasi/[bookingId]`
- E-tiket: `/workshop/tiket/[ticketId]`
- Aktivitas dan riwayat: `/aktivitas` dan `/transaksi`

### Portofolio keterampilan

User dapat mengelola karya mandiri dan melihat pencapaian dari pembelajaran, kegiatan, serta evaluasi yang tercatat. Portofolio dimulai privat dan dapat dibagikan sesuai pengaturan visibilitas pengguna. Keterampilan tervalidasi menampilkan hasil penilaian mentor.

### Asisten Budaya AI

Asisten Budaya membantu menjawab pertanyaan seputar budaya Indonesia, pariwisata, dan penggunaan WARISAN. Jawaban menggabungkan basis pengetahuan internal dengan pencarian web terkurasi dan menampilkan rujukan yang digunakan.

- Asisten: `/asisten-budaya`

### Fitur akun dan pendukung

Profil, pengajuan Mitra, notifikasi, koleksi tersimpan, ulasan, aktivitas, dan transaksi menyatukan aktivitas User di berbagai fitur. Autentikasi tersedia melalui email dan kata sandi serta Google OAuth. Verifikasi email dan pemulihan kata sandi mengikuti alur Supabase Auth.

### Dashboard Mitra

Mitra terverifikasi mengelola profil, konten budaya, materi bahasa, program Regenerasi, Workshop, peserta, evaluasi, statistik, notifikasi, dan transaksi simulasi.

Dashboard Mitra: `/mitra`

### Dashboard Admin

Admin mengelola pengguna dan verifikasi Mitra, budaya, pembelajaran, program, Workshop, kompetensi, ulasan, transaksi, basis pengetahuan AI, pemantauan AI, statistik, audit, dan pengaturan platform.

Dashboard Admin: `/admin`

## Akun untuk penilaian juri

Gunakan akun Admin khusus demo dengan akses minimum yang diperlukan. Jangan mencantumkan password atau kredensial aktif pada README, repository, maupun commit. Bagikan melalui kanal privat kepada juri.

| Informasi        | Nilai                            |
| ---------------- | -------------------------------- |
| URL aplikasi     | https://warisan-seven.vercel.app |
| Email Admin demo | `warisanusantaralch@gmail.com`   |
| Password         | `AdminWarisan1234` |

## Teknologi

WARISAN menggunakan arsitektur Modular Monolith dengan Next.js App Router, React, TypeScript strict, dan Tailwind CSS.

- **Data dan akun:** Supabase PostgreSQL, Auth, Storage, Supabase SSR, dan Row-Level Security.
- **Peta:** Leaflet, React Leaflet, GeoJSON, dan OpenStreetMap.
- **Asisten Budaya:** Vercel AI SDK, Gemini, retrieval dari basis pengetahuan PostgreSQL, dan pencarian web terkurasi.
- **Pembayaran:** Midtrans Snap Sandbox.
- **Audio pelafalan:** ElevenLabs dengan cache audio di Supabase Storage.
- **Mutu kode:** ESLint, Prettier, TypeScript, Vitest, React Testing Library, Playwright, dan GitHub Actions.
- **Hosting:** Vercel.

## Menjalankan secara lokal

Persyaratan: Git, Node.js LTS 24 sesuai [`.nvmrc`](.nvmrc), dan npm versi 11.13 atau lebih baru dalam seri 11.

```bash
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Untuk konfigurasi lokal, salin [`.env.example`](.env.example) menjadi `.env.local`, kemudian isi variabel yang diperlukan. File environment lokal diabaikan Git. Jangan salin secret ke variabel dengan awalan `NEXT_PUBLIC_`, karena variabel tersebut dapat dikirim ke browser.

Build aplikasi memerlukan konfigurasi publik Supabase yang valid saat konfigurasi Next.js dimuat. Sebagian fitur server memerlukan secret atau provider terkait saat digunakan.

## Environment utama

| Variabel                                               | Fungsi                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_NAME`                                 | Nama aplikasi yang tampil kepada pengguna.                                         |
| `NEXT_PUBLIC_APP_URL`                                  | Origin aplikasi yang dipakai untuk pemeriksaan Origin, callback, dan cookie HTTPS. |
| `NEXT_PUBLIC_SUPABASE_URL`                             | URL project Supabase.                                                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                 | Kunci publik Supabase yang boleh digunakan browser.                                |
| `SUPABASE_SECRET_KEY`                                  | Akses istimewa server. Jangan pernah publikasikan.                                 |
| `AUTH_FLOW_SECRET`                                     | Rahasia server untuk alur autentikasi.                                             |
| `GEMINI_API_KEY`                                       | Kunci server untuk Asisten Budaya AI.                                              |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`            | Konfigurasi suara pelafalan server.                                                |
| `MIDTRANS_IS_PRODUCTION`                               | Tetap `false` untuk pembayaran Sandbox.                                            |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY` | Kredensial server untuk Midtrans Sandbox.                                          |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`                      | Kunci klien Midtrans Sandbox untuk checkout.                                       |
| `MIDTRANS_NOTIFICATION_URL`                            | URL HTTPS publik endpoint webhook Midtrans.                                        |

Daftar provider dan variabel opsional tersedia di [`.env.example`](.env.example). `SUPABASE_PROJECT_REF` dan `SUPABASE_DB_PASSWORD` digunakan untuk pekerjaan Supabase CLI development, bukan runtime aplikasi.

## Konfigurasi autentikasi deployment

Untuk domain production `https://warisan-seven.vercel.app`, setel `NEXT_PUBLIC_APP_URL` ke origin tersebut persis, tanpa path atau garis miring penutup. API autentikasi dan Server Actions membandingkan header `Origin` dengan nilai ini. Ketidakcocokan seperti localhost, Dev Tunnel, atau domain preview Vercel dapat menyebabkan request autentikasi ditolak.

Pada Supabase Auth, gunakan Site URL deployment dan tambahkan `https://warisan-seven.vercel.app/auth/callback` ke Redirect URLs. Google mengarahkan pengguna ke callback Supabase, kemudian Supabase mengarahkan kembali ke callback aplikasi yang telah diizinkan. Setelah mengubah environment variable Vercel, deploy ulang supaya konfigurasi baru dipakai runtime. Lihat [konfigurasi provider autentikasi](docs/architecture/AUTH_PROVIDER_CONFIGURATION.md).

## Pengembangan Supabase

Project Cloud Development dan kebijakan migrasinya dijelaskan di [panduan implementasi database](docs/architecture/DATABASE_IMPLEMENTATION.md). Perintah pemeriksaan:

```bash
npm run db:inspect
npm run db:dry-run
npm run db:verify
npm run db:types
```

Uji SQL cloud memakai `npm run db:test -- --approved-rollback-tests` dan memerlukan persetujuan khusus. Uji Auth live menggunakan akun sementara dan memerlukan persetujuan terpisah sebelum menjalankan `npm run auth:test:live -- --approved-temporary-development-fixtures`.

## Perintah proyek

| Perintah               | Fungsi                                                               |
| ---------------------- | -------------------------------------------------------------------- |
| `npm run dev`          | Menjalankan Next.js untuk pengembangan.                              |
| `npm run build`        | Membuat build produksi.                                              |
| `npm run start`        | Menjalankan build produksi secara lokal.                             |
| `npm run lint`         | Memeriksa kode dengan ESLint.                                        |
| `npm run format:check` | Memeriksa format Prettier.                                           |
| `npm run typecheck`    | Membuat tipe rute dan memeriksa TypeScript.                          |
| `npm test`             | Menjalankan unit test dan tes komponen.                              |
| `npm run test:e2e`     | Menjalankan tes browser Playwright pada build produksi di port 3100. |
| `npm run check`        | Menjalankan lint, format, typecheck, unit test, build, dan E2E.      |
| `npm run auth:openapi` | Memvalidasi kontrak OpenAPI autentikasi dan API terkait.             |

Siapkan Chromium sebelum menjalankan tes E2E:

```bash
npx playwright install chromium
npm run check
```

Untuk Ubuntu yang belum memiliki dependensi browser, gunakan `npx playwright install --with-deps chromium`.

## Struktur proyek

| Lokasi                  | Isi                                                      |
| ----------------------- | -------------------------------------------------------- |
| `src/app`               | Rute App Router, halaman, layout, dan Route Handler API. |
| `src/features`          | Modul fitur dan logika domain WARISAN.                   |
| `src/components`        | Komponen antarmuka bersama.                              |
| `src/lib`, `src/config` | Integrasi teknis dan konfigurasi lintas fitur.           |
| `tests`                 | Unit, integration, dan end-to-end.                       |
| `supabase`              | Migrasi, seed, dan tes database.                         |
| `docs`                  | Perencanaan, arsitektur, kontrak API, dan laporan.       |

## Dokumentasi

- [Status pengembangan](docs/DEVELOPMENT_STATUS.md)
- [PRD](docs/planning/PRD.md)
- [System Design Document](docs/architecture/SDD.md)
- [Keputusan desain](docs/architecture/DESIGN_DECISIONS.md)
- [Implementasi autentikasi](docs/architecture/AUTHENTICATION_IMPLEMENTATION.md)
- [Matriks otorisasi](docs/architecture/AUTHORIZATION_MATRIX.md)
- [Implementasi Workshop](docs/architecture/TOURISM_WORKSHOP_IMPLEMENTATION.md)
- [Implementasi dashboard Mitra](docs/architecture/PARTNER_DASHBOARD_IMPLEMENTATION.md)
- [Kontrak API](docs/api)

Gunakan branch `main`, tinjau perubahan dan secret sebelum commit, dan minta persetujuan eksplisit sebelum push atau deployment.
