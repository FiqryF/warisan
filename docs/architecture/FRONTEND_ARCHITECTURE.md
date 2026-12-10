# Arsitektur frontend WARISAN

## Phase 7.4

- Route group `src/app/(auth)` menyediakan layout bersama, font lokal, dan enam halaman Auth. Template menjaga scroll formulir dalam kolom kanan pada desktop, sementara foto tetap terlihat.
- Route group `src/app/(public)` menayangkan dokumen ketentuan dan privasi dari Server Components dengan `PolicyPage`. Isi legal tidak bergantung pada cookie, token, atau data akun.
- `src/components/ui` menyediakan kontrol, permukaan, feedback, dan disclosure dengan token semantik. Tailwind CSS 4 memetakan token melalui `@theme inline` dan konfigurasi shadcn/ui New York tetap menunjuk ke `src/app/globals.css`.

- `src/features/auth/components` menghubungkan presentasi dengan REST dan Server Actions yang sudah tersedia. Server Components mengatur layout, konteks sesi, foto, serta markup statis. Client Components menangani formulir, toggle kata sandi, pending Server Action, serta kontrol karusel. Tombol utama Masuk dan Daftar memakai atribut `form` untuk terhubung ke formulir email, sementara Google tetap mempunyai formulir tersendiri.
- `public/images/auth` menyimpan aset WebP berlisensi. `next/image` menentukan ukuran responsif. File font variabel dalam `src/styles/fonts` dilayani oleh Next.js Font.
- Halaman uji terproteksi menggunakan transport terisolasi di Playwright untuk merender keadaan consent dan recovery tanpa permintaan hosted. Regresi hosted menggunakan skrip Auth development yang sudah ada, dengan fixture sementara.

Pertahankan aksi bisnis pada modul server. Primitif UI menerima props HTML dan desain tanpa mengetahui status produk, peran, atau layanan backend. Layout halaman produk, situs pemasaran, dan dashboard memakai token yang sama saat fasenya dimulai.

[Sistem desain](../design/DESIGN_SYSTEM.md) · [Komponen](../design/UI_COMPONENTS.md) · [Pemetaan autentikasi](../design/AUTHENTICATION_UI.md)

## Phase 7.5

- Landing page memakai layout navigasi dan footer publik di `src/app/(public)/(discovery)`. Halaman kebijakan mempertahankan rute dan layout semula.
- `src/app/(protected)` memakai guard akun dan menyediakan shell khusus User. `/beranda` menegaskan peran User, dan `/profil` mempertahankan izin peran sebelumnya.
- Navigasi, pencarian pratinjau, kuis, dan peta memakai komponen client. Konten editorial memakai komponen server dan token bersama.

[Peta budaya](CULTURAL_MAP_FOUNDATION.md) · [Desain](../design/DISCOVERY_UI.md)
