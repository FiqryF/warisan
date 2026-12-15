# Finalisasi Phase 7.5 — Landing Page & User Homepage

## Penutupan resmi Phase 7.5

Pada **15 Desember 2026 WIB**, pemilik proyek menyetujui Landing Page, Beranda User, sidebar desktop, navigasi berbasis rute, tipografi, pratinjau peta budaya, dan navigasi bawah mobile. **Owner Visual Approval APPROVED**, **Development Quality Gate PASS**, dan **Phase 7.5 COMPLETED**. Phase 7.6 **READY** dengan status **NOT STARTED**. [Status pengembangan](../DEVELOPMENT_STATUS.md)

| Bukti verifikasi revisi           | Hasil aktual                                                                                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                   | Lint, format, TypeScript, build produksi lokal Next.js 16.5.1, 29 tes Vitest, dan 42 tes Playwright Chromium lulus.                                                   |
| `git diff --check`                | Lulus.                                                                                                                                                                |
| Navigasi User                     | Sepuluh tujuan rute terverifikasi, termasuk indikator aktif, riwayat browser, dan pemuatan ulang rute fitur. Sidebar desktop dan navigasi bawah mobile terverifikasi. |
| Baseline landing                  | Tangkapan sebelum dan sesudah revisi menghasilkan SHA-256 identik pada 390 dan 1440 px.                                                                               |
| Tipografi                         | Computed styles dan font yang benar-benar dirender diperiksa pada kedua ukuran.                                                                                       |
| Regresi autentikasi dan otorisasi | Skenario lokal dengan fixture lulus, termasuk sesi, tujuan peran, pembatasan akses, consent, OAuth, dan logout.                                                       |

Bukti lokal dan persetujuan pemilik memenuhi cakupan penerimaan Phase 7.5. Pemeriksaan di bawah berstatus **BELUM DIJALANKAN** untuk revisi ini dan dicatat sebagai verifikasi lanjutan. Fungsionalitas arsip, pembelajaran, regenerasi, workshop, portofolio, AI, dan fitur pendukung mengikuti fase 7.6–7.12. [Bukti revisi dashboard](../design/DISCOVERY_UI.md#verifikasi-revisi-dashboard)

| Verifikasi yang ditangguhkan                                                                                                               | Fase                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| CI remote serta regresi di lingkungan hosted, termasuk login Google Partner di browser                                                     | Phase 08                                |
| Audit manual dengan pembaca layar dan pengukuran INP dengan interaksi representatif                                                        | Phase 08                                |
| Validasi lingkungan produksi dan kesiapan rilis, termasuk review legal, CAPTCHA, konfigurasi OAuth produksi, dan kesiapan publikasi Google | Phase 7.15                              |
| Pengukuran performa pengguna produksi setelah lingkungan dan data pengukuran tersedia                                                      | Phase 7.15 dan pemantauan setelah rilis |

## Laporan historis baseline

Bagian A–W mencatat hasil pada 11 Desember 2026 WIB, termasuk **PASS WITH NOTES** dan status peninjauan pada saat itu. Direktori lokal `test-results/phase-7-5/` yang disebut di bawah dibersihkan oleh konfigurasi Playwright sebelumnya. Keluaran Playwright sekarang berada di subdirektori tersendiri. [Koreksi visual historis Phase 7.5](../design/DISCOVERY_VISUAL_CORRECTION.md)

## A. Ringkasan eksekutif

Baseline teknis Phase 7.5 selesai pada **11 Desember 2026 WIB** dengan quality gate development **PASS WITH NOTES**. Phase 7.6 dicatat **READY** dan **NOT STARTED**. Pada saat laporan baseline disusun, persetujuan visual final pemilik masih tertunda.

## B. Analisis referensi

Keempat HTML diperiksa tanpa menjalankan skripnya. Inventaris mencakup isi, simulasi, pola responsif, dan sumber foto. File ekstraksi sementara telah dibersihkan. [Inventaris empat referensi](../design/DISCOVERY_UI.md#inventaris-stitch)

## C. Status subfase

| Subfase                  | Status    | Bukti                                                         |
| ------------------------ | --------- | ------------------------------------------------------------- |
| 7.5.1 Analisis referensi | COMPLETED | Empat inventaris dan arah desain.                             |
| 7.5.2 Arsitektur layout  | COMPLETED | Layout publik dan shell User berjaga server.                  |
| 7.5.3 Landing page       | COMPLETED | Rute / dan seluruh bagian wajib.                              |
| 7.5.4 Navigasi desktop   | COMPLETED | Sidebar, pencarian, menu akun, logout.                        |
| 7.5.5 Navigasi mobile    | COMPLETED | Lima tujuan, grup tautan, safe area.                          |
| 7.5.6 Beranda User       | COMPLETED | Sapaan dinamis, banner, status aktivitas, peta dan pratinjau. |
| 7.5.7 Fondasi GIS        | COMPLETED | Leaflet, GeoJSON, marker, filter dan fallback.                |
| 7.5.8 Integrasi Auth     | COMPLETED | Redirect peran, consent, status, dan pembatasan Admin.        |
| 7.5.9 Responsivitas      | COMPLETED | Lima lebar layar, termasuk 320 × 568.                         |
| 7.5.10 Pengujian         | COMPLETED | Pemeriksaan lokal, bukti visual dan dokumentasi.              |

## D. Penyempurnaan visual

Hero Kampung Naga mempertemukan teks besar dengan lanskap dokumenter. Banyak kartu seragam diganti dengan daftar editorial, panel peta, dan proses regenerasi terhubung. Beranda memakai banner ringkas dan peta dekat bagian atas. Foto lokal memakai sumber berlisensi.

## E. Arsitektur frontend

Layout publik melayani landing. Beranda dan profil User berbagi navigasi setelah guard server. Konten editorial dirender server. Interaksi berada pada komponen menu, pencarian, kuis dan peta. [Arsitektur](FRONTEND_ARCHITECTURE.md)

## F. Landing page

Navbar, hero, urgensi budaya, Arsip Budaya, Program Regenerasi, alur pewarisan, Katalog Workshop, Bahasa Daerah, Asisten Budaya AI, undangan mitra, CTA dan footer legal tersedia. Contoh kegiatan dan percakapan AI diberi konteks. [Struktur landing](../design/DISCOVERY_UI.md#landing-page)

## G. Beranda User

Sapaan memakai nama profil. Banner Borobudur, status aktivitas, peta, pilihan editorial, program, workshop, kuis, dan asisten tersedia. Akun baru dan akun kembali mendapat pilihan awal yang sama selama data aktivitas belum tersedia. [Struktur beranda](../design/DISCOVERY_UI.md#beranda-user)

## H. Navigasi desktop

Sidebar dapat diringkas dan peta menyesuaikan lebar. Header menyediakan pencarian lokal, status notifikasi, dan menu akun. Avatar memakai foto publik profil ketika tersedia atau inisial nama. Logout memakai layanan Auth yang sama.

## I. Navigasi mobile

Bar bawah User memiliki Beranda, Jelajahi, Belajar, Aktivitas, dan Profil. Jelajahi menghubungkan arsip, peta, pilihan editorial dan workshop. Belajar menghubungkan latihan, regenerasi, dan AI. Layout menggunakan safe area, dan tautan aktif diuji saat berpindah bagian serta ke Profil.

## J. Fondasi Leaflet

Kedua halaman memakai satu peta browser-only dengan GeoJSON Natural Earth, data lokasi contoh, dan OpenStreetMap opsional. Pan, zoom, pemilihan marker, filter, reset, dan fallback diuji. Daftar lokasi tetap tersedia bila tile gagal. [Arsitektur peta dan sumber](CULTURAL_MAP_FOUNDATION.md)

## K. Integrasi autentikasi

User menuju /beranda sesudah login kata sandi, Google, dan penyelesaian consent Google. Partner tetap ke /mitra, Admin ke /admin. Email konfirmasi tetap meminta login karena sesi verifikasi diisolasi. Uji fixture mencakup tamu, consent belum lengkap, akun suspended/deactivated, dan penolakan OAuth Admin. Regresi mencakup /profil, origin dan validasi callback. Login browser Google hosted tidak diulang. [DD-011](DESIGN_DECISIONS.md#dd-011)

## L. Responsivitas

Kedua halaman diuji di Chromium pada 320 × 568, 390 × 844, 768 × 1024, 1024 × 850, dan 1440 × 900. Uji memeriksa lebar, menu, gambar, navigasi mobile dan perubahan ukuran peta. Reflow teks 200% dan aktivasi geser sentuh lulus pada 390 px. Peninjauan tangkapan akhir memastikan marker terpilih terpisah dari tombol peta di layar kecil.

## M. Aksesibilitas

Axe pada kedua halaman di 390 dan 1440 px melaporkan nol temuan pada aturan WCAG A/AA yang dijalankan. Pemeriksaan meliputi keyboard, alternatif peta dan reduced motion. Audit pembaca layar manual masih tertunda.

## N. Performa

Chromium headless memakai build produksi lokal, viewport 390 × 844 dan 1440 × 900, cache browser nonaktif, serta tanpa throttling CPU atau jaringan. Ada tiga navigasi per kombinasi. LCP dilaporkan sebagai median, CLS sebagai nilai tertinggi. Beranda menggunakan sesi sintetis. Tidak ada permintaan lintas origin pada pemuatan awal.

| Rute     | LCP 390 px | LCP 1440 px | CLS maksimum |
| -------- | ---------- | ----------- | ------------ |
| /        | 76 ms      | 80 ms       | 0            |
| /beranda | 88 ms      | 84 ms       | 0            |

Target laboratorium LCP ≤ 2,5 detik dan CLS ≤ 0,1 tercapai. INP berstatus NOT RUN karena rangkaian ini mengukur muat awal tanpa sampel interaksi representatif. Metrik pengguna produksi juga NOT RUN. Data mentah ada di `test-results/phase-7-5/performance.json`.

## O. Pengujian

Instalasi ulang dengan `npm ci --prefer-offline` pada salinan lockfile terisolasi lulus. Audit npm melaporkan 0 kerentanan. `npm run check` lulus untuk lint, format, typecheck, build Next.js 16.5.1, **29 Vitest** dan **39 Playwright**, tanpa kegagalan atau skip. `npm run auth:openapi` memvalidasi tujuh operasi. `git diff --check`, `git status --short`, dan `git branch --list` dijalankan. Tidak ada error runtime yang tidak diharapkan pada pemeriksaan browser. Build lokal dijalankan kembali memakai konfigurasi development setelah build fixture.

## P. Kriteria penerimaan

| ID    | Kriteria asli                                                                 | Status | Bukti                                                                                                         |
| ----- | ----------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------- |
| AC-01 | Required project documentation reviewed.                                      | PASS   | AGENTS, README, PRD, SDD, DBML, RLS, spesifikasi Auth, sistem desain, dan status dibaca sebelum implementasi. |
| AC-02 | All four supplied HTML references inspected.                                  | PASS   | Empat entri HTML diperiksa dari ZIP pemilik, dengan bagian dan pola interaksi dicatat.                        |
| AC-03 | Desktop and mobile design inventory completed.                                | PASS   | Inventaris pada DISCOVERY_UI.md membedakan pola desktop/mobile, simulasi, dan adaptasi.                       |
| AC-04 | Reference ZIP and raw HTML remain outside repository source.                  | PASS   | Ekstraksi empat entri memakai allowlist, di luar repo, lalu direktori sementara dibersihkan.                  |
| AC-05 | No iframe-based or Tailwind CDN implementation.                               | PASS   | Halaman memakai React dan build Tailwind lokal.                                                               |
| AC-06 | Existing Design System is reused.                                             | PASS   | Token warna, Inter, Plus Jakarta Sans, fokus, dan tombol Phase 7.4 dipakai kembali.                           |
| AC-07 | Maintainable shared public and User layouts are implemented.                  | PASS   | Route group publik dan protected menyediakan layout serta navigasi bersama.                                   |
| AC-08 | Reusable components are appropriately organized.                              | PASS   | Navigasi, heading, preview dan peta memakai komponen bersama dengan pemisahan fitur.                          |
| AC-09 | TypeScript strictness and Server/Client boundaries remain intact.             | PASS   | Typecheck lulus dan Leaflet hanya diinisialisasi browser.                                                     |
| AC-10 | Public landing page is accessible at `/`.                                     | PASS   | Tes Chromium membuka / tanpa sesi dan menerima 200.                                                           |
| AC-11 | Desktop public navigation works.                                              | PASS   | Navbar desktop menyediakan lima tautan fitur dan dua CTA autentikasi.                                         |
| AC-12 | Mobile public navigation works.                                               | PASS   | Tes keyboard membuka menu, memilih Bahasa Daerah, dan menutup menu.                                           |
| AC-13 | Hero section is complete and responsive.                                      | PASS   | Judul, foto Kampung Naga, dan dua CTA diuji pada lima viewport.                                               |
| AC-14 | Cultural problem section is complete.                                         | PASS   | Bagian Kenali WARISAN menjelaskan penerus, akses belajar, dan risiko kehilangan pengetahuan.                  |
| AC-15 | Arsip Budaya and map preview are complete.                                    | PASS   | Arsip menampilkan peta nyata, kategori dan sumber lokasi.                                                     |
| AC-16 | Program Regenerasi section is complete.                                       | PASS   | Bagian Program Regenerasi memakai foto perajin dan contoh format pendampingan.                                |
| AC-17 | Cultural regeneration concept is communicated clearly.                        | PASS   | Daftar alur menghubungkan Eksplorasi, Pembelajaran, Praktik, Regenerasi, dan Dokumentasi.                     |
| AC-18 | Katalog Workshop section is complete.                                         | PASS   | Workshop menampilkan kegiatan contoh yang bisa dibuka detailnya.                                              |
| AC-19 | Regional language learning preview is complete.                               | PASS   | Tes kuis memeriksa jawaban salah, benar, lanjut soal, dan pindah bahasa.                                      |
| AC-20 | Cultural AI assistant preview is complete.                                    | PASS   | Contoh percakapan editorial dengan dua pertanyaan bisa dibuka tanpa inferensi.                                |
| AC-21 | Cultural partner invitation is complete.                                      | PASS   | Undangan menjelaskan manfaat dan ketersediaan pendaftaran mitra.                                              |
| AC-22 | Final CTA and footer are complete.                                            | PASS   | CTA penutup dan navigasi footer mengarah ke rute/anchor yang tersedia.                                        |
| AC-23 | Existing legal links work.                                                    | PASS   | Tautan legal mengarah ke kedua halaman publik yang lulus regresi.                                             |
| AC-24 | Redundant feature overview section is not restored.                           | PASS   | Tes komponen memastikan overview lama tidak muncul.                                                           |
| AC-25 | Indonesian copywriting is natural and non-repetitive.                         | PASS   | Salinan Indonesia ditinjau untuk panjang, keterbacaan, dan makna.                                             |
| AC-26 | WARISAN visual identity remains consistent.                                   | PASS   | Palet hijau, tipografi dan gaya fokus konsisten pada dua halaman.                                             |
| AC-27 | Visual refinements are documented.                                            | PASS   | Inventaris desain menjelaskan perubahan tiap referensi.                                                       |
| AC-28 | Section compositions are varied and non-monotonous.                           | PASS   | Foto asimetris, peta, alur terhubung, daftar workshop, dan latihan memakai komposisi berbeda.                 |
| AC-29 | Typography and visual hierarchy are consistent.                               | PASS   | Foto, jenjang heading dan tampilan dua ukuran diperiksa.                                                      |
| AC-30 | Image sources and attribution are documented.                                 | PASS   | Kredit, sumber, lisensi, dan perubahan WebP tersedia di UI dan dokumentasi.                                   |
| AC-31 | Demonstration content is not presented as verified platform data.             | PASS   | Lokasi, program dan workshop contoh ditandai. Riwayat dan rekomendasi tidak disimulasikan.                    |
| AC-32 | Desktop User sidebar is implemented.                                          | PASS   | Sidebar desktop hadir pada 1024 dan 1440 px.                                                                  |
| AC-33 | Sidebar collapse and expansion work.                                          | PASS   | Tes mengecek sidebar ringkas, aria-expanded, dan lebar peta baru.                                             |
| AC-34 | Desktop top navigation is implemented.                                        | PASS   | Header menyediakan pencarian lokal, notifikasi dengan status, dan menu akun.                                  |
| AC-35 | Profile dropdown and logout work.                                             | PASS   | Tes membuka menu akun, profil dan keluar melalui layanan Auth.                                                |
| AC-36 | Active navigation states are correct.                                         | PASS   | aria-current diuji pada bagian Arsip, Belajar, dan Profil.                                                    |
| AC-37 | Fixed mobile bottom navigation is implemented.                                | PASS   | Navigasi mobile fixed dengan konten berpadding.                                                               |
| AC-38 | Five mobile navigation destinations are accessible.                           | PASS   | Tes mendapati lima tujuan dan mengoperasikan Jelajahi, Belajar, Aktivitas serta Profil.                       |
| AC-39 | Bottom navigation respects mobile safe areas and content spacing.             | PASS   | Safe area dan ruang bawah ditetapkan pada shell. Halaman diuji pada ponsel pendek.                            |
| AC-40 | Navigation does not contain misleading or broken links.                       | PASS   | Tautan mengarah ke rute yang ada atau bagian demo dengan ketersediaan yang jelas.                             |
| AC-41 | Authenticated User Homepage is available at `/beranda`.                       | PASS   | User dengan sesi valid membuka /beranda, tamu diarahkan ke /masuk.                                            |
| AC-42 | Actual authenticated profile name is displayed.                               | PASS   | Nama Rani Uji berasal dari profil respons fixture server.                                                     |
| AC-43 | Cultural banner is complete.                                                  | PASS   | Banner editorial Borobudur hadir dengan CTA ke Pilihan Budaya.                                                |
| AC-44 | Activity continuation state is appropriate.                                   | PASS   | Beranda mengungkap riwayat belum tersedia dan menawarkan aktivitas awal.                                      |
| AC-45 | Cultural map is prominent within the homepage.                                | PASS   | Peta hadir setelah banner dan panel aktivitas.                                                                |
| AC-46 | Cultural discovery section is complete.                                       | PASS   | Pilihan editorial menyertakan foto, wilayah, kategori dan tautan sumber.                                      |
| AC-47 | Regeneration program preview is complete.                                     | PASS   | Program Regenerasi tampil di beranda dengan contoh format dan lokasi.                                         |
| AC-48 | Workshop preview is complete.                                                 | PASS   | Workshop tampil di beranda sebagai contoh tanpa pemesanan.                                                    |
| AC-49 | Regional language learning preview is complete.                               | PASS   | Kuis lokal Sunda dan Jawa tersedia pada beranda.                                                              |
| AC-50 | Cultural AI assistant entry point is complete.                                | PASS   | Beranda memuat pertanyaan dan jawaban contoh editorial.                                                       |
| AC-51 | New-user and returning-user states are handled honestly.                      | PASS   | Riwayat yang belum tersedia diperlakukan sama untuk akun baru dan lama tanpa progres palsu.                   |
| AC-52 | Actual Leaflet map is implemented.                                            | PASS   | Leaflet 1.9.4 membuat layer marker dan poligon GeoJSON yang diuji di Chromium.                                |
| AC-53 | Map component is reusable across landing page and User Homepage.              | PASS   | CulturalMap dipakai oleh rute publik dan beranda.                                                             |
| AC-54 | Map pan, zoom, and markers work.                                              | PASS   | Tes pan keyboard, reset, zoom, dan klik marker lulus.                                                         |
| AC-55 | Cultural category filtering works.                                            | PASS   | Tes memilih Arsitektur lalu Semua lokasi serta memeriksa jumlah marker.                                       |
| AC-56 | Selected-location information works.                                          | PASS   | Tes marker dan daftar lokasi memeriksa detail yang berubah.                                                   |
| AC-57 | Map attribution is displayed correctly.                                       | PASS   | Kredit Natural Earth terlihat dan atribusi OSM muncul saat detail jalan diminta.                              |
| AC-58 | Map loading and failure states are handled.                                   | PASS   | Loading tersedia di UI, filter kosong diuji sebagai unit, dan kegagalan tile diuji di browser.                |
| AC-59 | Map interaction is usable on mobile.                                          | PASS   | Uji sentuh 390 px memeriksa aktivasi geser dan fungsi toggle.                                                 |
| AC-60 | Map rendering remains stable during layout changes.                           | PASS   | Tes lebar peta saat sidebar berubah dan viewport berganti lulus.                                              |
| AC-61 | Preview data is separated from actual database entities.                      | PASS   | Fixture statis terpisah. Query hosted baca-saja menemukan 0 budaya dan 0 lokasi.                              |
| AC-62 | User email/password login resolves to `/beranda`.                             | PASS   | Login kata sandi User melalui API dan browser fixture menuju /beranda.                                        |
| AC-63 | Google User login resolves to `/beranda`.                                     | PASS   | Callback PKCE Google User dengan transport terisolasi menuju /beranda.                                        |
| AC-64 | Google registration completion resolves to `/beranda`.                        | PASS   | Google consent memblokir akses terlebih dulu lalu menuju /beranda setelah disetujui.                          |
| AC-65 | Partner destination remains `/mitra`.                                         | PASS   | Login Partner fixture menuju /mitra.                                                                          |
| AC-66 | Administrator destination remains `/admin`.                                   | PASS   | Login Admin kata sandi fixture menuju /admin.                                                                 |
| AC-67 | Guest access to `/beranda` is restricted.                                     | PASS   | Regresi tamu /beranda menuju /masuk.                                                                          |
| AC-68 | Existing consent and account-status restrictions remain intact.               | PASS   | Sesi incomplete consent, suspended, dan deactivated diuji tetap dibatasi.                                     |
| AC-69 | Administrator password-only security remains intact.                          | PASS   | Callback Google Admin terisolasi ditolak, login kata sandi Admin tetap berhasil.                              |
| AC-70 | Existing `/profil` route remains available.                                   | PASS   | Navigasi Profil dan akses /profil tetap lulus.                                                                |
| AC-71 | Logout and session management remain functional.                              | PASS   | Logout menutup sesi fixture dan kunjungan privat berikutnya meminta login.                                    |
| AC-72 | Safe redirect protection remains intact.                                      | PASS   | Origin asing dan parameter next liar tetap ditolak. Jalur bawaan memakai allowlist yang ada.                  |
| AC-73 | Landing Page is usable at required viewport widths.                           | PASS   | Landing diuji pada 320, 390, 768, 1024 dan 1440 px.                                                           |
| AC-74 | User Homepage is usable at required viewport widths.                          | PASS   | Beranda diuji pada 320, 390, 768, 1024 dan 1440 px.                                                           |
| AC-75 | No unexpected horizontal overflow.                                            | PASS   | Pengujian lebar dokumen dan reflow teks 200% lulus.                                                           |
| AC-76 | Keyboard navigation remains functional.                                       | PASS   | Menu publik dengan Enter, penggeseran peta dengan panah, dan fokus terlihat diperiksa.                        |
| AC-77 | Interactive controls are accessible.                                          | PASS   | Kontrol bernama, checkbox/tautan, indikator dan bidang aksesibel diperiksa di browser.                        |
| AC-78 | Reduced-motion behavior is respected.                                         | PASS   | Sidebar memakai transisi hanya jika reduced motion mengizinkan. Uji navigasi dan sentuh memakai reduce.       |
| AC-79 | Accessibility verification is completed and documented.                       | PASS   | Axe menjalankan tag WCAG A/AA di dua ukuran pada dua rute, nol temuan. Pembaca layar manual tertunda.         |
| AC-80 | Available performance metrics are measured and documented.                    | PASS   | LCP dan CLS diukur dari build lokal. INP dan metrik lapangan dilaporkan belum diukur.                         |
| AC-81 | Existing authentication and Phase 7.4 regression tests remain passing.        | PASS   | Suite autentikasi dan Phase 7.4 tetap dijalankan.                                                             |
| AC-82 | New Phase 7.5 automated tests pass.                                           | PASS   | Suite discovery memeriksa layout, navigasi, peta, kuis, reflow, dan regresi peran.                            |
| AC-83 | Local build, lint, formatting, and typecheck pass.                            | PASS   | Lint, format, typecheck, dan build lulus.                                                                     |
| AC-84 | Existing OpenAPI contract remains valid or approved changes are documented.   | PASS   | OpenAPI memvalidasi tujuh operasi setelah enum redirect_to diubah.                                            |
| AC-85 | No unauthorized database, RLS, SMTP, or OAuth changes occur.                  | PASS   | Audit database baca-saja lulus. Diff tidak mengubah migrasi, RLS, atau konfigurasi provider.                  |
| AC-86 | Required visual evidence is captured and reviewed.                            | PASS   | Delapan tangkapan Chromium tercatat pada direktori QA yang diabaikan.                                         |
| AC-87 | Technical documentation is complete.                                          | PASS   | Dokumen desain, arsitektur, peta, Auth, dan bukti diperbarui.                                                 |
| AC-88 | Future business features remain outside scope.                                | PASS   | Data bisnis, AI, booking, pembayaran dan dasbor peran lanjutan berada pada roadmap.                           |
| AC-89 | Repository hygiene is verified.                                               | PASS   | Git dan ignore diperiksa, ZIP/HTML mentah berada di luar repo.                                                |
| AC-90 | No unauthorized staging, commit, push, branch creation, or deployment occurs. | PASS   | Main tetap satu-satunya branch lokal, index kosong, tidak ada commit/push/deploy dari pekerjaan ini.          |

## Q. Bukti visual

Semua file berada di `test-results/phase-7-5/` dan diabaikan Git. Tangkapan beranda menggunakan profil sintetis. Referensi Stitch ditinjau dari struktur HTML, dan keluaran akhir ditinjau dari tangkapan Chromium. Pemilik belum memberikan persetujuan visual final.

| Bukti                           | Berkas                                                 |
| ------------------------------- | ------------------------------------------------------ |
| Landing desktop                 | `test-results/phase-7-5/landing-1440.png`              |
| Landing mobile                  | `test-results/phase-7-5/landing-390.png`               |
| Beranda desktop                 | `test-results/phase-7-5/beranda-1440.png`              |
| Beranda mobile                  | `test-results/phase-7-5/beranda-390.png`               |
| Sidebar ringkas                 | `test-results/phase-7-5/sidebar-ringkas-1440.png`      |
| Navigasi mobile aktif           | `test-results/phase-7-5/navigasi-mobile-aktif-390.png` |
| Lokasi terpilih di peta desktop | `test-results/phase-7-5/peta-terpilih-1440.png`        |
| Lokasi terpilih di peta mobile  | `test-results/phase-7-5/peta-terpilih-390.png`         |

## R. Dokumentasi dan perubahan berkas

- Rute dan layout di `src/app/(public)/(discovery)`, `src/app/(protected)/beranda`, dan `src/app/(protected)/layout.tsx`.
- Komponen navigasi, editorial, kuis, dan peta di `src/components/navigation`, `src/components/shared`, `src/features/learning/components`, dan `src/features/maps`.
- CSS responsif di `src/styles/discovery.css`, foto di `public/images/discovery`, dan GeoJSON di `public/maps`.
- Tujuan Auth, proxy sesi, kontrak OpenAPI, serta keterangan privasi peta diperbarui. DD-011 mencatat keputusan yang disetujui.
- Dependensi baru `leaflet@1.9.4` dan `@types/leaflet@1.9.21` tercatat pada lockfile.
- Dokumentasi desain, peta, arsitektur, Auth, status dan laporan ini diperbarui. Pengujian utama Phase 7.5 ada di `tests/e2e/discovery.spec.ts` dan `tests/unit/discovery.test.ts`.

## S. Infrastruktur

Audit baca-saja Supabase Cloud Development mencocokkan **34 tabel, 51 relasi internal, 66 kebijakan RLS, 12 bucket, dan 309 kolom** pada PostgreSQL 17.12. Query baca-saja terpisah menemukan nol budaya dan nol lokasi. OpenAPI tetap mencakup tujuh operasi. Migrasi, skema, RLS, Storage, provider SMTP/OAuth dan akun Admin resmi tidak diubah oleh Phase 7.5.

## T. Git

Branch lokal **main** sejajar `origin/main` dengan 0 ahead dan 0 behind pada pemeriksaan lokal. Working tree memuat perubahan Phase 7.5 yang belum di-stage. `.env.local` dan artefak QA diabaikan. ZIP dan keempat HTML mentah berada di luar repo. Tidak ada staging, commit, push, cabang tambahan, atau deployment.

## U. Batasan dan pekerjaan lanjutan

Aktivitas pribadi, cakupan arsip, booking, mentor, pembayaran, notifikasi, dan AI langsung mengikuti roadmap. Peta detail OpenStreetMap opsional dan kegagalannya diuji dengan blokir jaringan eksternal. Pengujian Google sukses memakai transport terisolasi, dengan bukti hosted historis dari Phase 7.3.11. Uji browser Google Partner hosted, pemindaian pembaca layar manual, INP, persetujuan visual, CI remote, performa produksi, dan kesiapan rilis masih tertunda. Review legal, CAPTCHA, lingkungan Supabase produksi, OAuth produksi dan publikasi Google mengikuti Phase 7.15.

## V. Quality gate akhir

**PASS WITH NOTES.** Seluruh 90 kriteria teknis dinilai lulus dengan bukti lokal atau audit yang dicantumkan. Catatan menyangkut pengujian hosted, persetujuan visual dan validasi produksi.

## W. Kesiapan Phase 7.6

**READY — NOT STARTED.** Peta dan navigasi telah siap untuk menerima data dan layanan Arsip/GIS pada fase berikutnya. Phase 7.6–7.15 tetap NOT STARTED. [Status pengembangan](../DEVELOPMENT_STATUS.md)
