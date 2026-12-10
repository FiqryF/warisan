# Verifikasi frontend Phase 7.4

Audit ditutup pada **10 Desember 2026 WIB**. Phase 7.4 **COMPLETED** dengan quality gate development **PASS WITH NOTES**. Phase 7.5 **READY** dan berstatus **NOT STARTED**.

## Cakupan subfase

| Subfase                                | Status    | Bukti                                                                            |
| -------------------------------------- | --------- | -------------------------------------------------------------------------------- |
| 7.4.1 Design Reference Analysis        | COMPLETED | Inventaris 10 entri HTML Stitch dan spesimen sistem desain.                      |
| 7.4.2 Frontend Architecture            | COMPLETED | Route group, batas Server/Client Component, dan layanan Auth yang dipertahankan. |
| 7.4.3 Design System & Design Tokens    | COMPLETED | Token warna semantik, tipografi, jarak, radius, elevasi, fokus dan animasi.      |
| 7.4.4 Reusable UI Components           | COMPLETED | Tombol, formulir, visibilitas kata sandi, validasi dan umpan balik.              |
| 7.4.5 Shared Authentication Layout     | COMPLETED | Satu layout untuk enam halaman, panel kiri di desktop dan panel atas di mobile.  |
| 7.4.6 Cultural Showcase Component      | COMPLETED | Karusel foto lokal, navigasi keyboard dan sentuh, serta atribusi.                |
| 7.4.7 Authentication UI Implementation | COMPLETED | Enam rute Auth diuji sesuai konteks akses.                                       |
| 7.4.8 Responsive Design & Interaction  | COMPLETED | Lima lebar viewport dan pemeriksaan gulir mobile pendek.                         |
| 7.4.9 Accessibility & Performance      | COMPLETED | Axe, fokus, reflow, reduced motion, LCP dan CLS laboratorium.                    |
| 7.4.10 Frontend Testing & Quality Gate | COMPLETED | 27 tes Vitest, 28 Playwright dan validasi tujuh operasi OpenAPI.                 |

## Sistem desain dan halaman

Stitch menyediakan dasar tata letak dua kolom dan versi mobile. Revisi pemilik menetapkan foto di kiri dengan sisi luar lurus dan sisi dalam melengkung pada desktop, serta foto di atas pada mobile. Judul Masuk dan Daftar rata tengah, input membulat dan lebih lega pada desktop, Google di atas tombol utama, serta ikon dekoratif judul dihapus. Pergantian konten dan foto memakai animasi ringan dengan reduced motion. Arsitektur modular, Tailwind CSS 4, konfigurasi shadcn/ui, serta font lokal Inter dan Plus Jakarta Sans dipertahankan. [Sistem desain](../design/DESIGN_SYSTEM.md) · [Inventaris komponen](../design/UI_COMPONENTS.md) · [Pemetaan Stitch](../design/AUTHENTICATION_UI.md) · [Arsitektur frontend](FRONTEND_ARCHITECTURE.md)

| Rute                    | Verifikasi                                                         |
| ----------------------- | ------------------------------------------------------------------ |
| `/masuk`                | Login kata sandi, tombol Google, pemulihan, dan tautan kebijakan.  |
| `/daftar`               | Formulir email, deklarasi usia, persetujuan eksplisit, dan Google. |
| `/verifikasi-email`     | Instruksi email dan alur konfirmasi berbasis tautan.               |
| `/lupa-password`        | Permintaan pemulihan dengan umpan balik generik.                   |
| `/reset-password`       | Formulir diuji dengan konteks pemulihan fixture lokal.             |
| `/lengkapi-pendaftaran` | Sesi Google fixture, proteksi akses privat, dan persetujuan wajib. |
| `/syarat-dan-ketentuan` | Publik HTTP 200 tanpa sesi, navigasi dan konten Bahasa Indonesia.  |
| `/kebijakan-privasi`    | Publik HTTP 200 tanpa sesi, navigasi dan konten Bahasa Indonesia.  |

Cultural Showcase memakai gambar WebP lokal, ukuran stabil, lapisan gelap pada caption, teks alternatif, kredit, indikator, serta tombol sebelumnya dan berikutnya. Pergantian mengikuti kontrol pengguna tanpa rotasi otomatis. Rancabali memakai foto Kerildoank (CC BY-SA 4.0), Borobudur memakai foto Justine Hong (CC BY 2.0). Keduanya merupakan konten editorial statis. [Sumber foto dan lisensi](../design/AUTHENTICATION_UI.md)

## Halaman kebijakan dan persetujuan

Masuk, Daftar, dan Lengkapi Pendaftaran membuka kedua halaman kebijakan via keyboard di tab baru dengan `noopener noreferrer`. Nilai formulir bertahan di tab asal. Deklarasi usia minimum 18 tahun dan persetujuan eksplisit tetap wajib serta kosong secara default. Alur email memakai checkbox persetujuan gabungan, alur Google memakai checkbox usia, syarat, dan privasi terpisah. Server memvalidasi input yang diwajibkan dan menyimpan versi persetujuan melalui mekanisme yang berlaku. Akses privat tetap ditahan sebelum consent tuntas melalui pembatasan server dan RLS.

Kedua halaman mendeskripsikan lingkungan pengembangan. Tinjauan legal final menjadi syarat Phase 7.15 sebelum rilis publik. Status tinjauan legal formal masih tertunda. [Dokumentasi UI autentikasi](../design/AUTHENTICATION_UI.md)

## Responsif dan aksesibilitas

Keenam halaman Auth lulus pada 320, 390, 768, 1024, dan 1440 px. Pada 320 × 568 px aksi terakhir dapat dijangkau melalui gulir. Kedua halaman kebijakan diuji pada 390 × 844 dan 1440 × 936. Kombinasi tersebut lulus pemeriksaan overflow dan aset penting. Tidak ada error runtime halaman yang diamati. Audit visual membandingkan tangkapan terkini dengan referensi Stitch yang tersedia dan revisi pemilik. Persetujuan visual final pemilik belum tercatat.

Axe 4.14.1 pada 390 dan 1440 px melaporkan nol pelanggaran pada aturan yang dijalankan di delapan halaman. Tes mencakup landmark, label, nama kontrol, fokus terlihat, tautan pintas, navigasi keyboard, pesan validasi, toggle kata sandi, persetujuan, reduced motion, reflow teks 200 persen di Daftar dan tombol karusel dengan sentuhan. Rasio kontras terukur antara lain 11,08:1 untuk putih pada hijau, 6,45:1 untuk teks sekunder pada putih, dan 6,46:1 untuk teks error pada putih. Pembaca layar manual belum diuji. Target WCAG 2.2 AA tetap berlaku.

## Performa laboratorium

Chromium headless menjalankan build produksi lokal, cache browser dinonaktifkan, tanpa throttling. LCP dan CLS diukur sebelum interaksi. Respons foto pertama berukuran 42.318 byte pada mobile dan 69.648 byte pada desktop. LCP dan CLS lulus target laboratorium ≤ 2,5 detik dan ≤ 0,1. INP (target ≤ 200 ms) berstatus NOT RUN karena sesi pengukuran awal tidak menghasilkan sampel interaksi representatif. Metrik pengguna produksi juga NOT RUN.

| Rute                    | LCP 390 px | LCP 1440 px | CLS kedua ukuran |
| ----------------------- | ---------- | ----------- | ---------------- |
| `/masuk`                | 84 ms      | 116 ms      | 0                |
| `/daftar`               | 44 ms      | 72 ms       | 0                |
| `/verifikasi-email`     | 40 ms      | 60 ms       | 0                |
| `/lupa-password`        | 44 ms      | 64 ms       | 0                |
| `/reset-password`       | 44 ms      | 64 ms       | 0                |
| `/lengkapi-pendaftaran` | 48 ms      | 64 ms       | 0                |
| `/syarat-dan-ketentuan` | 60 ms      | 40 ms       | 0                |
| `/kebijakan-privasi`    | 36 ms      | 40 ms       | 0                |

## Regresi autentikasi dan infrastruktur

Pengujian saat ini meliputi asosiasi tombol, pengiriman klik dan Enter pada login, pesan validasi, visibilitas kata sandi, inisiasi Google login dan daftar hingga PKCE S256, pembatalan dan callback ditolak, perlindungan rute, consent dan reset berbasis fixture, dan konsistensi hydration. Pemeriksaan ini memakai transport fixture lokal. Audit tidak mengirim email, membuka sesi Google nyata, atau membuat akun hosted.

Bukti historis Phase 7.3 dan 7.3.11 mencakup email nyata, konfirmasi, pemulihan, reset, login ulang, logout, pendaftaran Google pertama, penautan identitas tanpa profil ganda, dan login ulang Google. Regresi hosted Phase 7.4 sebelumnya mencakup status akun, User, Partner, Admin, sesi, logout, tautan pemulihan, dan rate limit. Delapan fixture hosted saat itu telah dibersihkan. User tetap menuju `/profil`, Partner terverifikasi ke `/mitra`, dan Admin ke `/admin` melalui autentikasi kata sandi. [Riwayat tes autentikasi](AUTHENTICATION_TEST_REPORT.md) · [Matriks otorisasi](AUTHORIZATION_MATRIX.md)

`npm run db:verify` lulus secara baca-saja pada PostgreSQL 17.12 dengan 34 tabel, 309 kolom, 51 relasi internal, 66 kebijakan RLS, dan 12 bucket. Skema cocok dengan DBML. `npm run db:dry-run` melaporkan nol migrasi tertunda. Proyek yang diperiksa adalah Supabase Cloud Development. Pengaturan publik menunjukkan email dan Google aktif serta konfirmasi email tetap diwajibkan. Admin resmi aktif dan terkonfirmasi dengan nol identitas Google. Konfigurasi privat SMTP dan pengiriman inbox memakai bukti historis. Diff tidak memperlihatkan perubahan backend Auth, SQL, RLS, atau kontrak. [Panduan database](DATABASE_IMPLEMENTATION.md) · [Kontrak Auth](../api/authentication.openapi.yaml)

## Quality checks

| Perintah                                              | Hasil                                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm ci` di salinan terisolasi                        | PASS, instalasi dari lockfile dan audit npm melaporkan 0 kerentanan.                       |
| `npm run check`                                       | PASS, mencakup lint, format, typecheck, unit, build dan E2E.                               |
| `npm run lint`                                        | PASS melalui check.                                                                        |
| `npm run format:check`                                | PASS melalui check dan diperiksa ulang setelah dokumentasi final.                          |
| `npm run typecheck`                                   | PASS melalui check.                                                                        |
| `npm run test`                                        | PASS melalui check, 27 lulus, 0 gagal, 0 skip.                                             |
| `npm run build`                                       | PASS melalui check, Next.js 16.5.1 dengan Turbopack.                                       |
| `npm run test:e2e`                                    | PASS melalui check, 28 lulus, 0 gagal, 0 skip, Chromium.                                   |
| `npm run auth:openapi`                                | PASS, tujuh operasi.                                                                       |
| `git diff --check`                                    | PASS.                                                                                      |
| `git status --short --branch` dan `git branch --list` | `main` sejajar dengan `origin/main`, perubahan lokal unstaged dan untracked, index kosong. |

Lingkungan memakai Node.js 24.17.0, React 19.3.1 dan Tailwind CSS 4.3.5. CI remote belum dijalankan untuk finalisasi.

## Kriteria penerimaan asli

| ID    | Kriteria asli                                                              | Status | Bukti                                                                                                                                                                        |
| ----- | -------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Required project documentation reviewed.                                   | PASS   | AGENTS, README, BMC, PRD, SDD, keputusan desain, DBML, Auth/RLS, OpenAPI, dan panduan framework ditinjau.                                                                    |
| AC-02 | Supplied authentication ZIP inspected.                                     | PASS   | Arsip diperiksa dari entri ZIP. Ada 10 HTML, tanpa binary gambar.                                                                                                            |
| AC-03 | Supplied Design System reference inspected.                                | PASS   | Palet dan spesimen font pada tangkapan layar dibandingkan dengan konfigurasi Stitch.                                                                                         |
| AC-04 | Desktop and mobile design inventories completed.                           | PASS   | Pemetaan lima referensi desktop dan mobile tercatat dalam AUTHENTICATION_UI.                                                                                                 |
| AC-05 | Raw reference HTML and ZIP remain outside application source.              | PASS   | Ke-10 HTML diperiksa langsung dari ZIP di luar repo. Pemeriksaan Git tidak menemukan salinan referensi Stitch.                                                               |
| AC-06 | No iframe-based or Tailwind CDN implementation.                            | PASS   | Komponen React dan CSS lokal dipakai pada seluruh rute.                                                                                                                      |
| AC-07 | WARISAN branding is consistent.                                            | PASS   | Brand WARISAN ditinjau pada delapan halaman di mobile dan desktop.                                                                                                           |
| AC-08 | Existing frontend architecture remains maintainable.                       | PASS   | Route group yang ada dipertahankan dan layout dipakai bersama.                                                                                                               |
| AC-09 | Shared UI and feature components are appropriately separated.              | PASS   | Primitif ada di src/components/ui dan orkestrasi presentasi di fitur Auth.                                                                                                   |
| AC-10 | Existing authentication services are reused.                               | PASS   | Diff tidak mengubah Server Actions, Route Handlers, skema, atau kebijakan Auth.                                                                                              |
| AC-11 | Desktop and mobile share the same component system.                        | PASS   | Satu markup per halaman merespons lima viewport.                                                                                                                             |
| AC-12 | TypeScript strictness is preserved.                                        | PASS   | Typecheck Next.js dan TypeScript lulus.                                                                                                                                      |
| AC-13 | Semantic color tokens are implemented.                                     | PASS   | Token semantik di globals.css mendefinisikan palet komponen.                                                                                                                 |
| AC-14 | Typography system is implemented.                                          | PASS   | Inter dan Plus Jakarta Sans lokal terlihat pada hasil render.                                                                                                                |
| AC-15 | Spacing system is consistent.                                              | PASS   | Spacing dan lebar kolom diperiksa di dua ukuran.                                                                                                                             |
| AC-16 | Border radius and elevation system are consistent.                         | PASS   | Radius pill dan panel dipakai konsisten. Shadow tersedia sebagai token.                                                                                                      |
| AC-17 | Interaction states are consistent.                                         | PASS   | Fokus, hover, disabled, pending, success, dan error memakai gaya bersama.                                                                                                    |
| AC-18 | Reduced-motion preferences are respected.                                  | PASS   | Tes Chromium menggunakan preferensi reduce pada karusel. CSS guard membatasi animasi kontrol.                                                                                |
| AC-19 | Design tokens are integrated with Tailwind and shadcn/ui.                  | PASS   | Token Tailwind CSS 4 memakai alias dan konfigurasi shadcn/ui yang sudah ada.                                                                                                 |
| AC-20 | Core button components are reusable.                                       | PASS   | Button dan IconButton diuji dengan varian outline dan pending.                                                                                                               |
| AC-21 | Form controls are reusable.                                                | PASS   | Isian, label, checkbox, radio, select dan textarea tersedia sebagai primitif.                                                                                                |
| AC-22 | Password visibility controls work.                                         | PASS   | Tes browser menukar tipe password tanpa mengubah nilainya.                                                                                                                   |
| AC-23 | Form validation feedback is reusable and accessible.                       | PASS   | Tes komponen memeriksa asosiasi label/error serta role status.                                                                                                               |
| AC-24 | Loading, error, success, and empty states are available.                   | PASS   | Alert, Spinner, Skeleton, EmptyState, dan ErrorState tersedia.                                                                                                               |
| AC-25 | Relevant shared interactive components are implemented consistently.       | PASS   | Kontrol visibilitas kata sandi dan karusel memakai tombol native bersama dengan nama aksesibel.                                                                              |
| AC-26 | One shared authentication layout is implemented.                           | PASS   | Layout route group dipakai pada enam halaman.                                                                                                                                |
| AC-27 | Desktop split-screen layout follows the supplied reference.                | PASS   | Kelompok dua kolom dari Stitch dipertahankan. Penempatan foto di kiri dan tepi luarnya yang lurus mengikuti revisi pemilik.                                                  |
| AC-28 | Mobile layout follows the supplied reference.                              | PASS   | Tangkapan 390 px memperlihatkan foto di atas form, tanpa posisi fixed.                                                                                                       |
| AC-29 | Cultural Showcase is reusable.                                             | PASS   | CulturalShowcase memakai model data dan komponen bersama.                                                                                                                    |
| AC-30 | Showcase controls work where applicable.                                   | PASS   | Keyboard dan ketuk memutar slide, memperbarui indikator, dan mempertahankan ukuran panel.                                                                                    |
| AC-31 | Photography and captions remain readable.                                  | PASS   | Kedua foto dan caption diperiksa secara visual. Overlay diperkuat di bagian bawah.                                                                                           |
| AC-32 | Image rights and attribution status are documented.                        | PASS   | Penulis, sumber dan lisensi tercatat di UI dan dokumentasi.                                                                                                                  |
| AC-33 | Demonstration content is not misrepresented as verified partner data.      | PASS   | Data showcase berupa dua destinasi editorial sementara, tanpa afiliasi Mitra.                                                                                                |
| AC-34 | Login UI follows the supplied reference.                                   | PASS   | Perbandingan Stitch dan revisi pemilik mencakup judul terpusat, input, opsi Google, serta pengiriman formulir.                                                               |
| AC-35 | Registration UI follows the supplied reference.                            | PASS   | Perbandingan Stitch dan revisi pemilik mencakup urutan kolom, input, persetujuan, dan aksi daftar.                                                                           |
| AC-36 | Verification email UI follows the supplied reference and link-based flow.  | PASS   | Desktop dan mobile verifikasi ditinjau. Regresi hosted menguji callback link serta tautan gagal.                                                                             |
| AC-37 | Forgot-password UI follows the supplied reference.                         | PASS   | Desktop dan mobile lupa kata sandi ditinjau. Endpoint mempertahankan pesan generik.                                                                                          |
| AC-38 | Reset-password UI follows the supplied reference.                          | PASS   | Desktop dan mobile reset dirender dengan konteks fixture. Regresi hosted mengganti kata sandi.                                                                               |
| AC-39 | Google registration completion UI matches the shared design language.      | PASS   | Dua viewport memperlihatkan tiga checkbox awal kosong. Fixture memverifikasi proteksi akses dan tautan kebijakan.                                                            |
| AC-40 | Google login and registration buttons remain functional.                   | PASS   | Dua tombol memulai Google PKCE pada tes browser lokal.                                                                                                                       |
| AC-41 | Age declaration and mandatory consent remain available.                    | PASS   | Daftar email dan Google memerlukan deklarasi usia 18+ dan persetujuan. Tes browser serta inspeksi skema dan RLS sesuai.                                                      |
| AC-42 | Approved password requirements remain enforced.                            | PASS   | Petunjuk 6–64 karakter dan 72 byte tampil. Validasi server tetap.                                                                                                            |
| AC-43 | Authentication loading and error states function correctly.                | PASS   | Unit dan Playwright memeriksa pending, status, serta pesan gagal.                                                                                                            |
| AC-44 | Current role-based redirects remain unchanged.                             | PASS   | Regresi hosted sebelumnya mencakup /profil, /mitra, dan /admin. Regresi lokal dan inspeksi server mengonfirmasi baseline tetap dipakai.                                      |
| AC-45 | Pages are usable at 320px.                                                 | PASS   | Keenam halaman lulus di 320 × 568 dengan aksi terakhir terjangkau melalui gulir.                                                                                             |
| AC-46 | Pages are usable at 390px.                                                 | PASS   | Enam halaman lulus pada 390 px.                                                                                                                                              |
| AC-47 | Tablet layouts remain usable.                                              | PASS   | Enam halaman lulus pada 768 px.                                                                                                                                              |
| AC-48 | Desktop layouts remain consistent.                                         | PASS   | Enam halaman lulus pada 1024 dan 1440 px.                                                                                                                                    |
| AC-49 | No unexpected horizontal overflow.                                         | PASS   | Lebar dokumen sama dengan viewport untuk seluruh 30 kombinasi. Reflow teks 200 persen juga lulus pada daftar.                                                                |
| AC-50 | Keyboard navigation works.                                                 | PASS   | Tes Tab, fokus tautan pintas, Enter ke main, toggle password dan navigasi karusel lulus.                                                                                     |
| AC-51 | Form labels and validation feedback are accessible.                        | PASS   | Tes label, hint/error, live region, dan pemindaian axe lulus.                                                                                                                |
| AC-52 | Color contrast is verified and adjusted where necessary.                   | PASS   | Rasio pasangan warna dihitung. Border input dan token teks menyesuaikan kontras.                                                                                             |
| AC-53 | Relevant accessibility and performance checks are executed and documented. | PASS   | Axe, keyboard, reflow, inspeksi tangkapan, LCP dan CLS lulus. INP dan pembaca layar manual belum dijalankan.                                                                 |
| AC-54 | Existing authentication tests remain passing.                              | PASS   | 27 Vitest dan 28 Playwright lulus tanpa gagal atau skip.                                                                                                                     |
| AC-55 | Existing Google OAuth functionality remains preserved.                     | PASS   | Inisiasi kedua tombol, S256, pembatalan dan callback ditolak sesuai baseline. Login Google asli memakai bukti Phase 7.3.11.                                                  |
| AC-56 | Administrator password-only authorization remains intact.                  | PASS   | Regresi hosted historis menguji login kata sandi. Audit baca-saja memperoleh Admin aktif terkonfirmasi dengan nol identitas Google. Pembatasan server dan RLS tetap berlaku. |
| AC-57 | No unauthorized database, RLS, or provider changes occur.                  | PASS   | Audit katalog baca-saja mencocokkan 34 tabel, 51 relasi, 66 kebijakan RLS dan 12 bucket. Dry-run tidak menemukan perubahan tertunda.                                         |
| AC-58 | Local lint, formatting, typecheck, tests, and build pass.                  | PASS   | npm run check, auth:openapi, dan git diff --check lulus.                                                                                                                     |
| AC-59 | Desktop and mobile screenshots are captured and reviewed.                  | PASS   | 16 tangkapan pada 390 dan 1440 px direkam, dibandingkan, dan ditinjau.                                                                                                       |
| AC-60 | Frontend documentation is complete.                                        | PASS   | Enam dokumen frontend dan status diselaraskan. Rujukan lokal diperiksa.                                                                                                      |
| AC-61 | No unrelated future-phase implementation occurs.                           | PASS   | Fase berikutnya belum dimulai. Halaman di luar lingkup tetap memakai presentasi semula.                                                                                      |
| AC-62 | No staging, commit, push, additional branch, or deployment occurs.         | PASS   | main sejajar origin/main, index kosong, serta tidak ada staging, commit, push, cabang tambahan atau deployment dalam audit.                                                  |

## Kriteria revisi tambahan

| ID    | Kriteria revisi                                                                          | Status | Bukti                                                                                                                     |
| ----- | ---------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| RV-01 | Login and registration headings are centered according to the latest revision.           | PASS   | Screenshot dan cek geometri Masuk serta Daftar pada 390 dan 1440 px.                                                      |
| RV-02 | Rounded inputs and revised desktop form spacing are preserved.                           | PASS   | Radius input dipertahankan. Tes membandingkan tinggi dan jarak input mobile serta desktop.                                |
| RV-03 | Google authentication buttons appear above the primary submit buttons.                   | PASS   | Urutan Google sebelum tombol utama dan pemilik form masing-masing diverifikasi.                                           |
| RV-04 | Desktop and mobile Cultural Showcase positioning matches the latest approved direction.  | PASS   | Playwright dan 12 tangkapan Auth memperlihatkan foto di kiri pada desktop serta di atas formulir pada mobile.             |
| RV-05 | Removed decorative heading icons are not unintentionally restored.                       | PASS   | Judul Masuk dan Daftar tidak memiliki ikon dekoratif. Kontrol fungsional tetap tersedia.                                  |
| RV-06 | Form and photography transitions respect reduced-motion preferences.                     | PASS   | Tes browser memeriksa reduced motion pada konten formulir serta karusel.                                                  |
| RV-07 | Email/password forms support primary-button and Enter submission.                        | PASS   | Klik tombol utama dan Enter menghasilkan payload login yang sama di Chromium dengan endpoint uji terisolasi.              |
| RV-08 | Terms and Conditions page is publicly accessible and functional.                         | PASS   | HTTP 200 tanpa sesi, dua ukuran, keyboard, dan axe lulus.                                                                 |
| RV-09 | Privacy Policy page is publicly accessible and functional.                               | PASS   | HTTP 200 tanpa sesi, dua ukuran, keyboard, dan axe lulus.                                                                 |
| RV-10 | Legal links open the correct pages in a new tab without discarding existing form values. | PASS   | Masuk, Daftar, dan consent Google mengarah ke dua rute yang benar. Tab baru aman dan nilai tab asal tetap tersedia.       |
| RV-11 | Required explicit consent and age declaration remain enforced.                           | PASS   | Input wajib awal kosong. Akses privat dengan consent belum lengkap ditahan. Validasi server dan RLS dipertahankan.        |
| RV-12 | Development-stage legal documents and production review requirements are documented.     | PASS   | Kedua halaman ditandai sebagai dokumen pengembangan. Tinjauan legal final dijadwalkan di Phase 7.15 sebelum rilis publik. |

## Bukti visual

Direktori QA lokal yang diabaikan Git adalah `test-results/frontend-auth/`. Reset dan consent memakai fixture lokal. Kontak visual tersedia di `audit-preview-1.png` dan `audit-preview-2.png` pada direktori tersebut.

| Rute                    | Mobile 390 px                                             | Desktop 1440 px                                            |
| ----------------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| `/masuk`                | `test-results/frontend-auth/masuk-390.png`                | `test-results/frontend-auth/masuk-1440.png`                |
| `/daftar`               | `test-results/frontend-auth/daftar-390.png`               | `test-results/frontend-auth/daftar-1440.png`               |
| `/verifikasi-email`     | `test-results/frontend-auth/verifikasi-email-390.png`     | `test-results/frontend-auth/verifikasi-email-1440.png`     |
| `/lupa-password`        | `test-results/frontend-auth/lupa-password-390.png`        | `test-results/frontend-auth/lupa-password-1440.png`        |
| `/reset-password`       | `test-results/frontend-auth/reset-password-390.png`       | `test-results/frontend-auth/reset-password-1440.png`       |
| `/lengkapi-pendaftaran` | `test-results/frontend-auth/lengkapi-pendaftaran-390.png` | `test-results/frontend-auth/lengkapi-pendaftaran-1440.png` |
| `/syarat-dan-ketentuan` | `test-results/frontend-auth/syarat-dan-ketentuan-390.png` | `test-results/frontend-auth/syarat-dan-ketentuan-1440.png` |
| `/kebijakan-privasi`    | `test-results/frontend-auth/kebijakan-privasi-390.png`    | `test-results/frontend-auth/kebijakan-privasi-1440.png`    |

## Dokumentasi, Git, dan pekerjaan tertunda

Finalisasi memperbarui sistem desain, inventaris UI, pemetaan Auth, arsitektur frontend, laporan ini dan status proyek. `tests/e2e/auth-ui.spec.ts` menambahkan audit kebijakan, consent, layar 320 × 568, serta interaksi karusel sentuh. Kode aplikasi dipertahankan dari baseline revisi pemilik. Git hanya memiliki branch lokal `main`, sejajar dengan `origin/main`. `.env.local` dan artefak QA diabaikan. Pemeriksaan berkas perubahan tidak menemukan kredensial terkonfirmasi atau salinan ZIP dan HTML Stitch. Audit tidak melakukan staging, commit, push, atau deployment.

Deployment publik, lingkungan Supabase dan Google produksi, publikasi OAuth, CAPTCHA berbasis risiko, dan tinjauan legal final ditunda ke fase yang berlaku, termasuk Phase 7.15. Konten karusel dinamis mengikuti fase konten budaya dan Partner. Uji hosted browser Google untuk Partner, CI remote, INP, metrik produksi, dan audit pembaca layar manual masih tertunda. Phase 7.5 siap memasuki implementasi Landing Page dan Beranda User setelah diminta. Fase 7.5–7.15 tetap NOT STARTED. [Status pengembangan](../DEVELOPMENT_STATUS.md)

## Riwayat revisi

Log development mencatat satu mismatch pada caption Cultural Showcase. Error tersebut tidak muncul kembali ketika sesi Chromium baru membuka halaman sebelum revisi, sehingga pemicu persis dari tab awal belum dapat dipastikan. Revisi memisahkan markup foto, caption, dan kredit dari kontrol perpindahan slide. Uji regresi membandingkan foto dan caption awal tanpa JavaScript, lalu menguji interaksi, navigasi dari login ke daftar, dan pemuatan ulang. Pemeriksaan di `localhost:3000` pada 390 dan 1440 px lulus tanpa error hydration.

`npm run check` pada revisi lulus dengan 27 tes Vitest dan 21 tes Playwright. Tangkapan visual keenam halaman di 390 dan 1440 px diperbarui, dan `npm run auth:openapi` lulus untuk tujuh operasi yang ada.

Pada penyesuaian visual berikutnya, Playwright memverifikasi formulir di kiri foto pada desktop dan pertemuan panel foto dengan formulir di mobile untuk keenam halaman. Pengujian lokal kembali lulus dengan 27 tes Vitest dan 21 tes Playwright, termasuk regresi hydration dan audit aksesibilitas. Preview development diuji kembali pada 390 dan 1440 px.

Pada revisi layar penuh, Playwright mengecek ukuran panel desktop pada keenam halaman dan pada perpindahan Masuk, Daftar, Lupa Kata Sandi, serta Reset. Uji memverifikasi scroll internal hingga tombol Daftar, posisi foto dan brand saat scroll, reset posisi scroll ketika berganti rute, serta penghormatan reduced motion. Quality gate lokal lulus dengan 27 tes Vitest dan 22 tes Playwright, serta validasi tujuh operasi OpenAPI.

Revisi pertukaran panel menguji perpindahan foto kanan ke kiri saat Masuk menuju Daftar, dan kiri ke kanan saat kembali. Pengujian juga memeriksa bahwa ukuran panel tidak berubah, karusel mempertahankan slide aktif, dan reduced motion menonaktifkan transisi. Preview development mencatat posisi perantara selama pergeseran. Quality gate lokal kembali lulus dengan 27 tes Vitest, 22 tes Playwright, dan validasi tujuh operasi OpenAPI.

Koreksi berikutnya menempatkan foto di kiri pada Masuk dan di kanan pada Daftar. Playwright memverifikasi arah baru untuk dua arah navigasi serta transisi caption dan panel. Rekaman diperbarui dari preview development setelah pergerakan bertahap keduanya teramati. Quality gate lokal kembali lulus dengan 27 tes Vitest dan 22 tes Playwright.

Revisi tanpa animasi mempertahankan profil lengkung dan sudut luar membulat. Preview lokal memverifikasi sudut foto pada Masuk dan Daftar di desktop serta mobile.

Revisi tampilan ringkas menempatkan foto di kiri untuk semua halaman desktop, menghapus ikon dekoratif di atas judul, dan menambahkan animasi ringan yang menghormati reduced motion. Playwright memverifikasi posisi panel saat navigasi, ketiadaan ikon heading, dan kontras pada tampilan yang diperbarui. Quality gate lokal lulus dengan 27 tes Vitest, 22 tes Playwright, dan validasi tujuh operasi OpenAPI.

Revisi formulir memeriksa posisi input dan persetujuan sebelum Google, posisi Google sebelum tombol utama, pemilik formulir untuk tiap tombol, dan pengiriman kata sandi dengan Enter. Preview mobile 390 px juga memverifikasi urutan dan reflow tanpa error browser. Quality gate lokal lulus dengan 27 tes Vitest, 23 tes Playwright, dan validasi tujuh operasi OpenAPI.

Revisi kebijakan memeriksa tepi kiri foto desktop, perbedaan ukuran dan jarak input desktop dari mobile, serta pembukaan dua halaman kebijakan di tab baru tanpa mengosongkan isi Daftar. Preview localhost mengembalikan HTTP 200 untuk kedua halaman publik. Quality gate lokal lulus dengan 27 tes Vitest, 24 tes Playwright, dan validasi tujuh operasi OpenAPI.

## Pengujian Phase 7.5

Bukti di atas merekam kondisi akhir Phase 7.4. Regresi UI autentikasi dan perubahan tujuan User mulai Phase 7.5 tercatat di [laporan Phase 7.5](DISCOVERY_TEST_REPORT.md).
