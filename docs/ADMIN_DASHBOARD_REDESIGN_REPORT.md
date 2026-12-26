# Laporan Redesign Dasbor Admin WARISAN

## 1. Ringkasan Eksekutif

Seluruh antarmuka Dasbor Admin WARISAN (14 rute aktif, shell navigasi, komponen tabel/grafik/dialog, serta status loading dan error) telah diredesain dengan bahasa visual **Emerald, Putih Bersih, dan Aksen Emas Warisan** yang selaras dengan tipografi landing page. Seluruh gaya diisolasi pada cakupan `.admin-console`, `.admin-navigation-sheet`, dan `.admin-dialog` sehingga halaman publik, User, Auth, dan Mitra tidak mengalami regresi.

Seluruh aturan bisnis, autentikasi, otorisasi (`requirePageAccount("admin")` & `requireAdminApi()`), API REST `/api/v1/admin/*`, RLS, validasi Zod, reautentikasi kata sandi Admin untuk tindakan sensitif, dan logout otomatis setelah 2 jam tidak aktif tetap dipertahankan tanpa perubahan skema database maupun penambahan data fiktif.

## 2. Arah Desain & Token Visual

Berkas utama: [admin-console.css](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/styles/admin-console.css)

| Peran Token         | Nilai / Sumber                                                                                                 | Penggunaan                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Emerald Sidebar** | `#0f291f` (surface `#153528`, hover `#1a4031`, active `#1f4b3a`)                                               | Bilah samping desktop, drawer mobile, dan avatar Admin                        |
| **Emerald Utama**   | `#1a3a2e` (hover `#122b22`, tint `#edf4ef`, border `#bfd7c7`)                                                  | Tombol utama, judul seksi, badge sukses, dan indikator grafik                 |
| **Putih & Kanvas**  | `#ffffff` / kanvas `#f7f6f2` / permukaan hangat `#faf8f3`                                                      | Panel data, tabel, topbar, dan ruang kerja utama                              |
| **Emas Warisan**    | `#c49a3c` (border/rail), `#e5c470` (teks di sidebar gelap), `#7a5610` / `#fbf4e4` (kontras AA di latar terang) | Garis aktif sidebar, eyebrow label, banner Sandbox, badge perhatian/prioritas |
| **Display Serif**   | `Fraunces, Georgia, serif`                                                                                     | Judul halaman (`h1`), judul seksi (`admin-section-title`), nilai KPI utama    |
| **UI & Tabel Sans** | `"Plus Jakarta Sans", Inter, sans-serif`                                                                       | Navigasi, tombol, label, header tabel, formulir, dan dialog                   |
| **Data Mono**       | `"Sometype Mono", ui-monospace, monospace` (`tabular-nums`)                                                    | ID entitas, timestamp WIB, penghitung tab/badge, nominal, dan metrik runtime  |

## 3. Penyempurnaan Layout & Navigasi

Berkas utama: [layout.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/app/admin/layout.tsx), [admin-navigation.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/components/navigation/admin-navigation.tsx), [overview.ts](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/features/admin-dashboard/server/overview.ts)

- **Sidebar desktop collapsible**: Lebar `254px` (diperkecil menjadi `72px`), dikelompokkan berdasarkan fungsi (`Manajemen Pengguna`, `Manajemen Konten`, `Operasional`, `AI & Pengetahuan`, `Administrasi`) dengan indikator aktif garis kiri emas `#e5c470`.
- **Penghitung antrean aktual**: `readAdminHeaderAlerts()` mengambil jumlah aktual `partner_verifications`, `cultures`, `courses`, `programs`, `reviews`, dan `transactions` yang menunggu tindakan. Lencana pada sidebar memakai `aria-hidden="true"` agar nama aksesibel tautan tetap bersih.
- **Topbar administratif**:
  - **Breadcrumb dinamis** (`Administrasi › Grup › Halaman`, menghindari pengulangan `Administrasi › Administrasi`).
  - **Indikator lingkungan** `Sandbox Dev` (otomatis tersembunyi di layar `<640px` untuk menghindari tumpang tindih mobile).
  - **Popover Notifikasi Admin** yang menggabungkan _Perhatian Operasional_ (antrean database nyata) dan _Notifikasi Akun_ (`GET /api/v1/notifications?page_size=5` dengan aksi tandai dibaca).
  - **Dropdown Profil Admin** dengan inisial berbingkai emas, lencana `Administrator`, tautan cepat `/admin/pengaturan`, informasi sesi idle otomatis 2 jam, dan tombol keluar.
- **Drawer mobile**: Menggunakan `<dialog>` native di layar `<1024px` dengan dukungan tombol Escape dan pemulihan fokus ke tombol pemicu.

## 4. Variasi Layout pada 14 Halaman Admin

| #   | Halaman                        | Rute                    | Pola Layout                                                                                                                                                              |
| --- | ------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Dashboard Admin                | `/admin`                | Header editorial + strip KPI 4 kolom + ruang kerja asimetris (antrean _Perlu ditinjau_ & grafik _Konten terbit_ + denyut operasional) + timeline audit 2 kolom           |
| 2   | Pengelolaan Pengguna           | `/admin/pengguna`       | Strip KPI + toolbar filter/pencarian + tabel sortable/paginated dengan avatar inisial, lencana `Admin Resmi`, dan dialog konfirmasi reautentikasi                        |
| 3   | Verifikasi & Pengelolaan Mitra | `/admin/mitra`          | Panel sorotan prioritas emas untuk pengajuan `pending` + tab status berpenghitung + tabel direktori + pratinjau dokumen bertanda tangan 60 dtk + dialog keputusan atomik |
| 4   | Moderasi Arsip Budaya          | `/admin/budaya`         | Tab status cepat + tabel moderasi sortable/paginated + dialog catatan moderasi                                                                                           |
| 5   | Moderasi Pembelajaran          | `/admin/pembelajaran`   | Tab status cepat + tabel moderasi kursus bahasa daerah sortable/paginated + dialog konfirmasi                                                                            |
| 6   | Moderasi Regenerasi & Workshop | `/admin/kegiatan`       | Tab status cepat + filter jenis kegiatan (`Program Regenerasi` / `Workshop`) + tabel moderasi sortable/paginated + dialog konfirmasi                                     |
| 7   | Pengawasan Kompetensi          | `/admin/kompetensi`     | Strip ringkasan + buku besar integritas validasi keterampilan sortable/paginated + dialog pencabutan destruktif dengan reautentikasi kata sandi                          |
| 8   | Moderasi Ulasan                | `/admin/ulasan`         | Strip KPI rating + daftar ulasan editorial dengan kutipan berborder emas, filter bintang & urutan rating, paginasi, dan dialog moderasi                                  |
| 9   | Pengawasan Transaksi           | `/admin/transaksi`      | Banner transparansi emas Midtrans Snap Sandbox + strip finansial 4 kolom (`Rp0` eksplisit) + tabel read-only sortable/paginated                                          |
| 10  | AI Knowledge Base              | `/admin/knowledge-base` | Strip ringkasan RAG + tombol buka modal formulir `<dialog>` tambah kandidat sumber + tabel sumber dengan aksi `Re-index`, `Nonaktifkan`, `Arsipkan` + dialog konfirmasi  |
| 11  | AI Monitoring                  | `/admin/ai-monitoring`  | Panel 2 zona (Konfigurasi Runtime & Rasio Kesehatan/Umpan Balik jujur `Belum ada data` pada 0 permintaan) + tabel log metadata sortable/paginated                        |
| 12  | Statistik & Dampak Platform    | `/admin/statistik`      | Pengalih periode (`Seluruh Waktu`, `30 Hari`, `90 Hari`) + grafik area/garis tren aktivitas 6 periode WIB + kolom vertikal kategori budaya + batang horizontal provinsi + 2 donat komposisi (peran & aset ekosistem) + 3 gauge radial kinerja + ledger 6 domain |
| 13  | Audit Logs                     | `/admin/audit-logs`     | Buku besar append-only dengan label aksi berbahasa Indonesia + chip kode entitas, filter kelompok entitas, sorting, paginasi, dan waktu WIB                              |
| 14  | Pengaturan Platform            | `/admin/pengaturan`     | Spesifikasi baca-saja 3 bagian (Identitas, Autentikasi & Sesi 2 Jam + Sandbox, Runtime AI & Privasi Percakapan)                                                          |

## 5. Komponen Baru & Penyempurnaan

- **Primitif bersama** ([admin-ui.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/features/admin-dashboard/components/admin-ui.tsx)): `AdminConfirmDialog` (native `<dialog>` dengan fokus modal, backdrop, dan Escape), `AdminFeedbackBanner` (`role="alert"` / `<output>` dengan tombol tutup), `AdminPagination` (`10/25/50` baris), dan `AdminSortButton` + `ariaSortValue`.
- **State loading & error**: [loading.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/app/admin/loading.tsx) memakai skeleton fluid berbasis persentase + `grid-cols-1` (aman hingga lebar `320px`) dan [error.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/app/admin/error.tsx) dengan aksi `Muat Ulang` tanpa membocorkan stack trace.
- **Tabel log AI terpisah**: [admin-ai-logs-table.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/features/admin-dashboard/components/admin-ai-logs-table.tsx).
- **Grafik batang**: [admin-bar-chart.tsx](file:///c:/Users/FIQRY%20FIRMANSYAH/Documents/warisan/src/features/admin-dashboard/components/admin-bar-chart.tsx) kini mendukung aksen `emerald`/`gold` dan tampilan persentase.
- **Ketahanan data**: Pengurutan null-safe (`(value ?? "").localeCompare(...)`) di seluruh komponen tabel dan tampilan `—` saat nilai status/peran kosong agar tidak memunculkan pill kosong.

## 6. Hasil Verifikasi Aktual

| Pemeriksaan                      | Perintah / Cakupan                                                                                | Hasil                                                                                                                                                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Format**                       | `npm run format`                                                                                  | **PASS**                                                                                                                                                                                                                                                                               |
| **ESLint**                       | `npm run lint` (`--max-warnings=0`)                                                               | **PASS** (`0` error, `0` peringatan)                                                                                                                                                                                                                                                   |
| **TypeScript**                   | `npm run typecheck` (`next typegen && tsc --noEmit`)                                              | **PASS**                                                                                                                                                                                                                                                                               |
| **Vitest (Admin)**               | `npx vitest run tests/unit/admin-dashboard.test.ts tests/integration/admin-dashboard-api.test.ts` | **PASS** (`2` file, `8/8` tes)                                                                                                                                                                                                                                                         |
| **Vitest (Full)**                | `npm test` (dijalankan pada putaran awal sebelum polish CSS/UI)                                   | `24/25` file (`164/165` tes) **PASS**; 1 kegagalan pra-eksis di luar lingkup Admin pada `tests/integration/ui-primitives.test.tsx` (`border-input` vs `border-border` di `src/components/ui/button.tsx`, tidak diubah)                                                                 |
| **Production Build**             | `npm run build`                                                                                   | **PASS** (`108` rute terkompilasi)                                                                                                                                                                                                                                                     |
| **Playwright E2E (Admin)**       | `npx playwright test tests/e2e/admin-dashboard.spec.ts`                                           | **PASS** (`1/1`, guard 401/403, 14 rute Admin, popover notifikasi, sorting, paginasi, dialog konfirmasi & Escape, drawer mobile, overflow `<= 1px` di `1440px`/`390px`/`320px` termasuk saat `loading.tsx`, dan Axe WCAG 2.2 AA `0` pelanggaran)                                       |
| **Playwright Regresi Non-Admin** | `tests/e2e/home.spec.ts` & `tests/e2e/partner-dashboard.spec.ts` (putaran awal)                   | **PASS** (`2/2`)                                                                                                                                                                                                                                                                       |
| **Inspeksi Visual Browser**      | Tangkapan layar PNG pada `test-results/phase-7-14-admin-dashboard/`                               | **PASS** — perbaikan terverifikasi: overlap breadcrumb mobile `390px` teratasi, duplikasi breadcrumb `Administrasi` teratasi, KPI transaksi menampilkan `Rp0`, pill kosong diganti `—`, rasio AI pada `0` permintaan menampilkan `Belum ada data`, dan garis aksen emas atas KPI tajam |

## 7. Status Git & Catatan

- Tetap berada pada branch `main` tanpa `git add`, `commit`, `push`, atau deployment.
- Tidak ada migrasi database, perubahan API backend, perubahan RLS, ataupun data fiktif yang ditambahkan.
