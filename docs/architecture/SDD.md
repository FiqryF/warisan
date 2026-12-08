# System Design Document WARISAN

**Baseline teknis otoritatif** sesuai [DD-003](DESIGN_DECISIONS.md#dd-003). Sumbernya adalah [System Design WARIS Phase 05](../references/SDD.pdf), **Final Design Baseline v1.2**, 6 Desember 2026. Penyebutan v1.1 di dalam sumber dipertahankan sebagai label versi historis.

[DBML](database.dbml) adalah acuan tabel, atribut, dan relasi. [ERD](ERD.png) adalah referensi visual. Data dictionary dan katalog 94 operasi REST yang direncanakan tersedia pada lampiran. Lihat [PRD v1.1](../planning/PRD.md) dan [keputusan desain](DESIGN_DECISIONS.md) untuk baseline pembayaran, basis data, dan API.

<!-- Sumber: halaman 1 -->

## Identitas dokumen

PHASE 05 / SYSTEM DESIGN

WARIS

Living Cultural Heritage Ecosystem

System Design Document

Blueprint teknis aplikasi WARISAN

Subtema Budaya dan Pariwisata

FINAL DESIGN BASELINE v1.2

6 Desember 2026 | Dokumentasi internal tim

Final pada tingkat rancangan; bukan hasil implementasi atau sertifikasi.

<!-- Sumber: halaman 2 -->

## NAVIGASI — Daftar isi

Struktur dokumen dan lampiran teknis.

- [01 Pendahuluan](#sdd-hlm-3) (hlm. 3)
- [02 Technology Stack](#sdd-hlm-4) (hlm. 4)
- [03 System Architecture](#sdd-hlm-5) (hlm. 5)
- [04 Component Design](#sdd-hlm-6) (hlm. 6)
- [05 Database Design](#sdd-hlm-7) (hlm. 7)
- [06 Api Design](#sdd-hlm-10) (hlm. 10)
- [07 Authentication & Authorization](#sdd-hlm-13) (hlm. 13)
- [08 Ai System Design](#sdd-hlm-15) (hlm. 15)
- [09 Gis System Design](#sdd-hlm-17) (hlm. 17)
- [10 Security & Privacy](#sdd-hlm-18) (hlm. 18)
- [11 Project Structure](#sdd-hlm-21) (hlm. 21)
- [12 Deployment & Infrastructure](#sdd-hlm-23) (hlm. 23)
- [13 System Validation](#sdd-hlm-26) (hlm. 26)
- [14 Finalisasi](#sdd-hlm-27) (hlm. 27)
- [Lampiran A Data dictionary 34 tabel](#sdd-hlm-28) (hlm. 28)
- [Lampiran B Katalog 94 operasi REST](#sdd-hlm-50) (hlm. 50)

<!-- Sumber: halaman 3 -->

<a id="sdd-hlm-3"></a>

## 01 / PENDAHULUAN — Ruang lingkup dan keputusan final

Dokumen ini menjadi acuan teknis Phase 06 UI/UX dan Phase 07 Development.

WARISAN menghubungkan eksplorasi budaya, edukasi, pewarisan keterampilan, pengalaman wisata dan portofolio. Asisten Budaya AI merupakan fitur pendukung, bukan pengganti mentor. Rancangan bersumber dari PRD v1.1 AI dan pembahasan Phase 5.1–5.11, dengan keputusan terbaru mengesampingkan keputusan lama yang bertentangan.

| Keputusan    | Baseline final                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Produk       | 5 fitur utama; 11 fitur pendukung                                                                               |
| Arsitektur   | Mobile-first, Modular Monolith, satu aplikasi Next.js                                                           |
| Database/API | 34 tabel aplikasi; 94 operasi HTTP baseline                                                                     |
| Identitas    | 3 role akun; guest tanpa akun; tanpa 2FA/MFA aplikasi                                                           |
| Git          | Hanya main; deployment production dengan persetujuan                                                            |
| AI/GIS       | RAG terkurasi; Leaflet dan GeoJSON                                                                              |
| Lingkup MVP  | 15 budaya, 3 kategori pembelajaran, satu bahasa daerah awal (Sunda), reservasi dan pencatatan pembayaran manual |

### Cultural Regeneration Loop

![Diagram Cultural Regeneration Loop](figures/cultural-regeneration-loop.png)

Siklus fleksibel; peserta tidak wajib melewati semua tahapan. Pengakuan penerus mengikuti keputusan komunitas.

Di luar MVP: aplikasi native, marketplace fisik, AR/VR, sertifikasi profesi, pelacakan lokasi, payment gateway otomatis, AI agent dan microservices. Batas usia registrasi 18+ merupakan kebijakan MVP; materi publik tetap terbuka.

### Cara membaca rancangan

Contoh perjalanan pengguna: seseorang menemukan budaya Sunda melalui peta, membuka materi pengenalan, kemudian mengikuti workshop. Jika ingin menguasai keterampilan secara lebih mendalam, ia dapat mendaftar program regenerasi dan dinilai oleh mentor. Hasil evaluasi dapat muncul pada portofolio, sesuai pengaturan privasi.

SDD menetapkan cara sistem mendukung perjalanan tersebut. PRD menetapkan kebutuhan produk; SDD menerjemahkannya menjadi struktur data, akses, proses dan layanan teknis. Keberhasilan pelestarian budaya tidak disimpulkan hanya dari jumlah akun atau kuis yang selesai.

<!-- Sumber: halaman 4 -->

<a id="sdd-hlm-4"></a>

## 02 / TECHNOLOGY STACK — Teknologi dan tanggung jawab

| Lapisan     | Teknologi final                                            | Fungsi                              |
| ----------- | ---------------------------------------------------------- | ----------------------------------- |
| UI          | Next.js App Router, React, TypeScript                      | Halaman dan interaksi               |
| Styling     | Tailwind CSS, shadcn/ui, Motion, Lucide                    | Design system, animasi aksesibel    |
| Data client | TanStack Query, React Hook Form, Zod                       | Server state, formulir dan validasi |
| Backend     | Route Handlers, Server Actions, Node.js                    | REST dan business logic             |
| Database    | Supabase PostgreSQL, Auth, Storage, RLS, pgvector          | Data, identitas, file, embedding    |
| AI          | Vercel AI SDK, Gemini / Mistral                            | RAG dan streaming                   |
| GIS         | Leaflet, React Leaflet, markercluster, GeoJSON             | Peta dan filter wilayah             |
| Tools       | npm, GitHub, VS Code, Codex                                | Pengembangan                        |
| Quality     | ESLint, Prettier, Vitest, Playwright, pgTAP, ZAP, Gitleaks | Verifikasi                          |
| Cloud       | Vercel, Supabase, SMTP                                     | Hosting dan layanan                 |

### Standar nonfungsional

Responsif mulai 320 px; target touch 44 × 44 px, WCAG 2.2 AA, reduced motion, loading/empty/error states. Versi Node.js LTS dan seluruh dependency dikunci melalui package-lock.json saat inisialisasi; tidak ada penambahan framework tanpa evaluasi.

### Alasan pemilihan teknologi

Next.js menyatukan halaman dan backend dalam satu proyek, sehingga tim tidak perlu mengelola dua aplikasi terpisah. TypeScript membantu menemukan ketidaksesuaian tipe sebelum aplikasi dijalankan; Zod memeriksa data yang benar-benar diterima dari pengguna. TanStack Query dipakai untuk data server yang interaktif, bukan sebagai penyimpanan seluruh state aplikasi.

Supabase menyediakan database relasional, autentikasi dan penyimpanan berkas. PostgreSQL dipilih karena hubungan program, mentor, peserta dan transaksi membutuhkan integritas data. Leaflet menampilkan peta; OpenStreetMap menyediakan basemap. Vercel AI SDK memisahkan kode aplikasi dari pilihan provider AI. Versi dependency aktual dikunci saat setup agar build dapat direproduksi.

<!-- Sumber: halaman 5 -->

<a id="sdd-hlm-5"></a>

## 03 / SYSTEM ARCHITECTURE — Modular Monolith

Satu codebase, dengan pemisahan tanggung jawab dan akses layanan terkelola.

![Diagram alur Modular Monolith](figures/modular-monolith.png)

Gambar 03.1. Jalur utama aplikasi; Supabase Auth dan Storage adalah layanan pendukung, bukan microservice aplikasi. Tile peta diakses browser.

| Lapisan         | Aturan dependensi                                                |
| --------------- | ---------------------------------------------------------------- |
| Presentation    | Server Components default; client hanya untuk interaksi.         |
| Application     | HTTP dan Server Actions menjadi entry point; pemeriksaan sesi.   |
| Domain/business | Aturan bisnis, ownership, state transition; tidak bergantung UI. |
| Data access     | Repository dan fungsi SQL; transaksi atomik pada operasi kritis. |
| Infrastructure  | Adapter Supabase, AI, SMTP, GIS; secret server-only.             |

### Hybrid access

Server Components memanggil service secara langsung. Client menggunakan REST API atau Server Actions. Ketiganya memakai aturan otorisasi yang sama; middleware/proxy hanya pemeriksaan awal. Tidak ada internal HTTP loop tanpa kebutuhan.

### Contoh alur dan batas tanggung jawab

Saat pengguna memesan workshop, halaman mengirim ID sesi dan jumlah peserta. Entry point memeriksa sesi pengguna dan bentuk data. Service booking memeriksa status program, menghitung harga dari database, lalu memanggil operasi transaksi untuk mengunci kuota. Repository mengembalikan hasil yang aman untuk ditampilkan.

Dengan cara ini, aturan kuota tidak perlu ditulis ulang pada halaman web, REST API maupun dashboard mitra. Modular Monolith tetap merupakan satu aplikasi yang dideploy bersama; pemisahan komponen adalah batas kode dan tanggung jawab, bukan pemisahan server. Kegagalan AI tidak boleh memblokir akses katalog, belajar atau reservasi.

<!-- Sumber: halaman 6 -->

<a id="sdd-hlm-6"></a>

## 04 / COMPONENT DESIGN — Komponen sistem dan alur bisnis

| Komponen utama          | Tanggung jawab dan data                                          |
| ----------------------- | ---------------------------------------------------------------- |
| Eksplorasi Budaya       | Ensiklopedia, lokasi, sumber, dokumentasi, prioritas regenerasi. |
| Belajar Budaya          | Course, lesson, kuis, progres, bahasa/aksara dasar.              |
| Program Regenerasi      | Mentor, seleksi, milestone, evaluasi dan validasi.               |
| Wisata & Workshop       | Jadwal, kuota, reservasi, pembayaran, kehadiran, ulasan.         |
| Portofolio Keterampilan | Karya, riwayat, kompetensi terverifikasi; privat default.        |

### Komponen pendukung

Masuk & Daftar, Profil Saya, Profil Pelaku Budaya, Pencarian & Filter, Koleksi Saya, Ulasan & Penilaian, Notifikasi, Transaksi, Dasbor Mitra, Dasbor Admin, Asisten Budaya AI. Komponen infrastruktur: auth, database, storage, validation, logging, security, AI, maps dan configuration.

![Diagram fondasi program bersama](figures/shared-programs.png)

Gambar 04.1. Dua proses menggunakan fondasi program bersama, tetapi tidak berbagi aturan status yang berbeda.

### Aturan integrasi

Fitur tidak menulis data fitur lain secara sewenang-wenang. Perubahan lintas fitur menggunakan service yang berwenang; misalnya skill validation memperbarui portofolio melalui query relasional, bukan menduplikasi data kompetensi.

### Hubungan fitur dalam praktik

Eksplorasi menjadi pintu masuk konten budaya. Materi pembelajaran dihubungkan ke budaya yang sama, sehingga pengguna dapat berpindah dari informasi umum ke latihan. Program regenerasi membutuhkan seleksi, target belajar dan evaluasi; workshop cukup menggunakan sesi, pemesanan, kehadiran dan ulasan.

Keduanya berbagi tabel programs dan data mitra, tetapi service membedakan tipe regeneration dan experience. Portofolio dapat menyimpan karya pribadi serta menampilkan kompetensi hasil validasi mentor. Nilai kuis tidak otomatis menjadi bukti keterampilan. Komponen pendukung seperti pencarian dan notifikasi membantu proses tersebut tanpa membuat salinan data bisnis.

<!-- Sumber: halaman 7 -->

<a id="sdd-hlm-7"></a>

## 05 / DATABASE DESIGN — Struktur data dan distribusi tabel

![Grafik distribusi tabel aplikasi](figures/database-table-distribution.png)

Gambar 05.1. Distribusi 34 tabel aplikasi menurut kelompok; auth.users dan storage.objects tidak dihitung.

| Standar         | Ketentuan                                                                      |
| --------------- | ------------------------------------------------------------------------------ |
| Identifier      | UUID; composite PK pada program_mentors                                        |
| Waktu           | TIMESTAMPTZ UTC; format ISO 8601 di API                                        |
| Nominal         | BIGINT rupiah; nonnegatif; batasi rentang aman JSON                            |
| Geo             | NUMERIC(9,6); latitude ±90, longitude ±180                                     |
| Semi-structured | JSONB tervalidasi; TSVECTOR dan VECTOR(768) pada AI                            |
| Lifecycle       | Archive/soft delete selektif; transaksi dan audit dipertahankan sesuai retensi |

ERD berikut menampilkan 34 tabel sebagai ilustrasi pilihan pengguna. Skema DBML memuat 51 relasi internal; atribut fisik, default, nullability dan indeks tercantum pada Lampiran A.

### Mengapa database dibagi menjadi delapan kelompok?

Pengelompokan memudahkan tim memahami kepemilikan data. Identity menyimpan akun dan mitra; Cultural Content menyimpan objek budaya dan bukti; Learning menyimpan materi serta progres; Cultural Programs menyimpan kegiatan dan pendaftaran. Portfolio menyimpan karya dan kompetensi; Business Operations menangani pembayaran dan interaksi; AI menyimpan pengetahuan dan metadata; Governance menyimpan audit dan persetujuan.

Relasi tetap melintasi kelompok bila dibutuhkan. Sebagai contoh, satu budaya dapat mempunyai banyak program, dan satu akun dapat mempunyai banyak booking. Pemisahan kelompok tidak berarti delapan database. Tabel penghubung program_mentors memakai dua kolom PK untuk mencegah duplikasi pasangan program dan mentor.

<!-- Sumber: halaman 8 -->

## 05 / DATABASE DESIGN — Entity Relationship Diagram (Ringkas)

### 34 tabel aplikasi | 8 kelompok data | ilustrasi pilihan pengguna

![ERD ringkas WARISAN](ERD.png)

Gambar 05.2. ERD ilustratif pilihan pengguna. Nama dan kelompok 34 tabel sesuai rancangan; beberapa garis relasi tidak akurat dan kardinalitas tidak ditampilkan. Acuan implementasi yang mengikat: WARISAN_Physical_ERD.dbml (51 relasi internal) dan kamus data Lampiran A, bukan garis pada ilustrasi.

<!-- Sumber: halaman 9 -->

## 05 / DATABASE DESIGN — Integritas, constraints dan indexing

| Aturan         | Implementasi wajib                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Identitas      | Role user/partner/admin; status aktif/suspended/deactivated; role bukan input profil.             |
| Konten         | Slug unik; lokasi/sumber/penilaian harus terkait budaya sama; publikasi hanya setelah review.     |
| Pembelajaran   | Skor 0–100; urutan lesson unik; snapshot kuis immutable; kunci jawaban tidak dikirim.             |
| Program        | Tipe regeneration/experience; jadwal valid; kapasitas positif; mentor ditugaskan.                 |
| Pendaftaran    | Satu pendaftaran aktif per user/program via partial unique index; cek kuota atomik.               |
| Booking        | Quantity positif; total = unit price × quantity; lock session; hold expiry; idempotency per user. |
| Evaluasi       | Milestone dan application satu program; skill satu budaya; evaluasi sah oleh mentor terkait.      |
| Transaksi      | Satu pembayaran berhasil per booking; referensi unik per metode; verifikasi jumlah dan rekening.  |
| Ulasan/koleksi | Rating 1–5; satu ulasan per booking selesai; tepat satu target bookmark; unique per target.       |
| AI/audit       | Embedding 768; sumber publik terverifikasi; audit append-only; consent revoked_at ≥ granted_at.   |

### Index dan referential integrity

B-tree pada FK/filter, GIN untuk full-text, HNSW opsional setelah benchmark. Partial unique index pada pendaftaran aktif, bookmark per target, dan pembayaran terkonfirmasi; indeks notifikasi belum dibaca. RESTRICT untuk histori transaksi/kompetensi; CASCADE selektif pada bookmark/notifikasi/chunk; audit actor SET NULL. RLS, trigger, check dan fungsi SQL adalah persyaratan migration, bukan fitur yang dibuktikan oleh DBML.

### Contoh penerapan integritas

Jika tersisa satu kursi dan dua pengguna memesan bersamaan, pengecekan kuota pada antarmuka saja tidak cukup. Database harus mengunci baris sesi, memeriksa reservasi yang masih berlaku, lalu mencatat booking dalam satu transaksi. Permintaan kedua menerima konflik apabila kapasitas telah habis.

Relasi biasa juga tidak cukup untuk menjamin bahwa milestone dan pendaftaran berada pada program yang sama. Constraint tambahan atau fungsi SQL harus memvalidasi pasangan tersebut. Penghapusan akun tidak boleh menghapus histori transaksi secara sembarangan; histori wajib dipertahankan atau dianonimkan sesuai kebijakan yang berlaku. Indeks mempercepat pencarian, tetapi harus diuji terhadap pola query nyata.

<!-- Sumber: halaman 10 -->

<a id="sdd-hlm-10"></a>

## 06 / API DESIGN — Arsitektur dan optimasi endpoint

![Grafik perbandingan jumlah operasi REST](figures/api-operation-count.png)

Gambar 06.1. Pengurangan 36 operasi HTTP (27,7%); proses bisnis tetap dipertahankan.

| Kelompok                 | Awal | Final |
| ------------------------ | ---- | ----- |
| Authentication & Profile | 8    | 7     |
| Eksplorasi               | 8    | 4     |
| Learning                 | 10   | 7     |
| Regenerasi               | 11   | 8     |
| Workshop                 | 10   | 7     |
| Portfolio                | 7    | 5     |
| AI                       | 3    | 3     |
| Supporting               | 17   | 13    |
| Partner                  | 24   | 18    |
| Admin                    | 32   | 22    |

Base path /api/v1; REST JSON, HTTPS, OpenAPI 3.1. Data privat no-store; publik menggunakan cache yang dapat diinvalidasi. Server Actions untuk mutasi internal; internal service untuk baca server-side. Daftar lengkap operasi berada pada Lampiran B.

### Makna optimasi API

Pengurangan 36 operasi HTTP tidak berarti menghilangkan fitur. Pada Next.js, pembacaan data di Server Components dapat memanggil service tanpa HTTP tambahan. Mutasi yang khusus dipakai halaman internal dapat memakai Server Actions. REST dipertahankan untuk interaksi client yang membutuhkan kontrak eksplisit, termasuk peta, pencarian, booking dan AI.

Satu service menjadi sumber aturan bisnis bagi ketiga jalur akses. Dengan demikian, pengguna tidak dapat melewati validasi hanya dengan memilih jalur pemanggilan yang berbeda. Katalog 94 operasi adalah baseline desain, bukan bukti bahwa seluruh endpoint sudah tersedia.

<!-- Sumber: halaman 11 -->

## 06 / API DESIGN — Kontrak lintas endpoint

| Aspek           | Ketentuan final                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Request         | JSON snake_case; UUID untuk ID; slug budaya; Zod strict; unknown field ditolak pada mutasi.                                   |
| Success         | {success: true, data: ..., meta?: ..., request_id: UUID}                                                                      |
| Error           | {success: false, error: {code, message, details?}, request_id: UUID}                                                          |
| Pagination      | page=1, limit=10, maksimum 50; cursor untuk audit/notifikasi; sort allowlist.                                                 |
| Response khusus | GeoJSON application/geo+json; AI streaming; 204 tanpa body.                                                                   |
| Auth            | Cookie SSR Supabase; server verifies identity, role, account status, ownership; public hanya published.                       |
| Idempotency     | Header Idempotency-Key untuk booking dan transaksi; payload berbeda dengan key sama = 409.                                    |
| HTTP            | 200 baca/update; 201 create; 202 ingestion; 204 delete; 400 malformed; 401/403/404; 409 conflict; 413/415; 422; 429; 500/503. |

### Kode error utama

VALIDATION_ERROR, UNAUTHENTICATED, FORBIDDEN, RESOURCE_NOT_FOUND, DUPLICATE_APPLICATION, BOOKING_CAPACITY_EXCEEDED, BOOKING_EXPIRED, INVALID_STATUS_TRANSITION, PAYMENT_ALREADY_CONFIRMED, IDEMPOTENCY_CONFLICT, RATE_LIMIT_EXCEEDED, AI_QUOTA_EXCEEDED, AI_PROVIDER_UNAVAILABLE. Tidak ada MFA_REQUIRED.

![Diagram request lifecycle](figures/request-lifecycle.png)

Gambar 06.2. Request lifecycle; validasi resource dan otorisasi juga dilakukan di service.

### Contoh penggunaan kontrak

GET /api/v1/cultures?page=1&limit=10 mengambil halaman pertama katalog. Respons sukses memuat data, metadata pagination dan request_id. Jika input tidak memenuhi aturan, API mengembalikan error terstruktur; UI dapat menampilkan pesan yang sesuai tanpa membaca stack trace.

Untuk POST booking, client hanya mengirim session_id dan quantity serta Idempotency-Key. Harga, kepemilikan akun dan status dihitung di server. Jika tombol ditekan ulang dengan key dan payload sama, sistem mengembalikan hasil operasi sebelumnya; jika payload berbeda, respons 409 mencegah perubahan tidak disengaja. Request ID membantu penelusuran log tanpa mengungkap secret.

<!-- Sumber: halaman 12 -->

## 06 / API DESIGN — Alur transaksi dan operasi internal

![Diagram reservasi](figures/booking-flow.png)

Gambar 06.3. Reservasi; pembayaran gratis langsung confirmed. Bukti pembayaran bukan bukti settlement otomatis.

| Proses     | Status / aturan                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Booking    | pending → awaiting_payment / confirmed; awaiting_payment → confirmed / expired / cancelled; confirmed → completed / cancelled / no_show. |
| Payment    | pending → under_review → confirmed/rejected; rejected dapat submit ulang; confirmed → refund_pending → refunded secara manual.           |
| Regenerasi | submitted → under_review → accepted/rejected; accepted → in_progress → completed; withdrawn sesuai aturan.                               |
| Publikasi  | draft → pending_review → published/rejected; rejected → draft; published → archived.                                                     |

### Operasi yang dialihkan dari HTTP

Server Actions: withdraw application, cancel booking, pengelolaan consent, mentor assignment, milestone, submit program, pengelolaan kategori/lokasi/media/sumber/penilaian/skill, data export/delete account. Internal reads: profil publik, detail mitra, riwayat kuis, transaksi mitra, ulasan dan analitik admin. Semua memiliki otorisasi dan validasi setara REST.

### Perbedaan reservasi dan regenerasi

Reservasi workshop ditujukan untuk satu sesi yang memiliki kuota. Booking berbayar menahan kursi sampai batas waktu; setelah kedaluwarsa kursi dapat digunakan kembali. Bukti transfer mengubah transaksi menjadi under_review, bukan langsung confirmed. Mitra harus mencocokkan dana yang benar-benar diterima.

Pada regenerasi, peserta mengajukan diri ke program dan mitra melakukan seleksi. Mentor yang ditugaskan memeriksa milestone serta evaluasi. Penyelesaian program tidak otomatis memberikan pengakuan penerus budaya. Perubahan status harus dilakukan oleh aktor berwenang dan diverifikasi terhadap status sebelumnya, agar pengguna tidak melompati proses.

<!-- Sumber: halaman 13 -->

<a id="sdd-hlm-13"></a>

## 07 / AUTHENTICATION & AUTHORIZATION — Identitas, sesi dan verifikasi mitra

| Aspek      | Keputusan                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------- |
| Login      | Email + password; minimum 12 karakter, maksimum kebijakan 64; verifikasi email registrasi.   |
| 2FA/MFA    | Tidak digunakan untuk login maupun role aplikasi.                                            |
| Session    | Supabase SSR cookies; getClaims untuk identitas; status/role dari server; logout dan revoke. |
| Admin      | Provisioning terbatas; akun individual; reautentikasi password untuk tindakan sensitif.      |
| Rate limit | Baseline 5 percobaan login/menit per identitas dan IP; CAPTCHA berbasis risiko.              |
| Recovery   | Tautan pemulihan target 60 menit; email generik; sesi lama dicabut sesuai kemampuan Auth.    |

### Registrasi dan login

![Diagram registrasi dan login](figures/registration-and-login.png)

Gambar 07.1. Email verification bukan 2FA saat login.

### Verifikasi mitra

![Diagram verifikasi mitra](figures/partner-verification.png)

Gambar 07.2. Jika approved, update role partner dan audit secara konsisten; jika rejected dapat ajukan ulang.

### Contoh identitas dan sesi

Saat registrasi, Supabase Auth membuat identitas; aplikasi membuat profil dengan role user. Setelah verifikasi email, pengguna masuk menggunakan password. Session cookie membawa identitas, tetapi role dan status akun tetap diperiksa di server setiap kali diperlukan. Jika akun disuspend, akses privat ditolak walaupun token lama masih berlaku.

Pengajuan mitra tidak mengubah role secara langsung. Admin memeriksa dokumen privat; keputusan diterima mengaktifkan kemitraan dan dicatat dalam audit. Tidak ada OTP atau faktor kedua saat login. Reautentikasi password untuk tindakan sensitif adalah pemeriksaan ulang faktor yang sama, bukan MFA. Risiko pengambilalihan akun tetap perlu dimitigasi.

<!-- Sumber: halaman 14 -->

## 07 / AUTHENTICATION & AUTHORIZATION — Matriks akses dan RLS

| Operasi                             | Guest | User | Mitra      | Admin    |
| ----------------------------------- | ----- | ---- | ---------- | -------- |
| Konten publik                       | Ya    | Ya   | Ya         | Ya       |
| Progres, booking, AI, karya sendiri | -     | Ya   | Ya         | Ya       |
| Pengajuan kemitraan                 | -     | Ya   | Terbatas   | -        |
| Kelola program dan transaksi        | -     | -    | Pemilik    | -        |
| Evaluasi / validasi skill           | -     | -    | Ditugaskan | -        |
| Moderasi/verifikasi mitra           | -     | -    | -          | Ya       |
| Audit dan status akun               | -     | -    | -          | Terbatas |

### Kebijakan akses database

| Kelompok   | Aturan default deny                                                |
| ---------- | ------------------------------------------------------------------ |
| Identity   | Profil sendiri; proyeksi publik minimal; role/status server-only.  |
| Culture    | Published + public; admin mengelola; sumber privat disembunyikan.  |
| Learning   | Published read; progress milik sendiri; kuis dan skor server-only. |
| Programs   | Publik read program published; owner/assigned mentor untuk mutasi. |
| Portfolio  | Pemilik; publik jika opt-in; validasi mentor saja.                 |
| Operations | Owner atau mitra terkait; ulasan published; audit payment.         |
| AI         | Knowledge dan log tidak diekspos langsung; admin/server terbatas.  |
| Governance | Audit append-only; consent owner; admin terbatas.                  |

RLS melindungi baris, bukan kolom. Gunakan column privileges atau DTO/view aman untuk role, dokumen, jawaban kuis dan data sensitif. Secret key hanya untuk privileged operation yang terotorisasi. Suspended account ditolak walaupun JWT belum kedaluwarsa.

### Bagaimana RLS melindungi data?

Misalnya, pengguna A mengetahui UUID booking milik pengguna B. Permintaan tetap harus ditolak karena kepemilikan booking tidak cocok. RLS pada PostgreSQL menjadi lapisan tambahan apabila terjadi kesalahan pemeriksaan di aplikasi. Policy harus menguji kepemilikan dan role berdasarkan identitas tepercaya, bukan nilai yang dikirim client.

Mitra dapat mengelola program miliknya sendiri; mentor hanya mengevaluasi peserta pada program yang ditugaskan. Admin mendapat izin terbatas sesuai operasi, bukan akses bebas melalui browser. Kunci service-role tidak pernah dikirim ke client. Atribut sensitif seperti jawaban kuis juga perlu disembunyikan menggunakan proyeksi dan izin kolom.

<!-- Sumber: halaman 15 -->

<a id="sdd-hlm-15"></a>

## 08 / AI SYSTEM DESIGN — RAG terkurasi dan provider adapter

![Diagram alur permintaan AI](figures/ai-request-flow.png)

Gambar 08.1. Jika bukti tidak cukup, jawab dengan keterbatasan; AI tidak mengubah data bisnis.

| Komponen     | Baseline final                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Provider     | Google Gemini ; Mistral Small stabil sebagai alternatif konfigurasi, bukan auto-failover.                                |
| Embedding    | Gemini embedding, output 768; model/ID diverifikasi saat setup; re-index jika model berubah.                             |
| Retrieval    | 20 semantic + 20 keyword candidates; RRF; maksimal 6 chunks; cosine similarity.                                          |
| Knowledge    | Sumber publik, verified, published, berizin; sumber resmi, jurnal, komunitas dan materi WARISAN.                         |
| Conversation | 6 putaran terakhir, client memory; tanpa riwayat permanen.                                                               |
| Limits       | 2.000 karakter; 1.200 output tokens; 5 req/menit; 30/hari; concurrency 1; timeout 30 detik.                              |
| Output       | Bahasa Indonesia, sitasi ID sumber tervalidasi; completed/insufficient_context/out_of_scope/partial/failed/rate_limited. |

Referensi hanya berasal dari sumber yang ditemukan, bukan URL buatan model. Prompt tidak dianggap sebagai boundary keamanan. Rekomendasi kegiatan berasal dari data terpublikasi, bukan tindakan otomatis.

### Mengapa menggunakan RAG?

Model AI dapat menghasilkan jawaban yang terdengar meyakinkan tanpa bukti. Retrieval-Augmented Generation (RAG) menambahkan potongan referensi yang sudah ditinjau ke dalam prompt. Jika pengguna bertanya tentang makna sebuah tradisi, sistem mencari sumber relevan, menyusun konteks, lalu meminta AI menjawab berdasarkan bukti tersebut.

Sumber yang tidak publik, belum terverifikasi atau dicabut izinnya tidak boleh digunakan. Jika konteks tidak cukup, asisten menyampaikan keterbatasannya. Model Gemini dipilih sebagai provider utama dan Mistral sebagai alternatif yang diaktifkan melalui konfigurasi. ID model spesifik dan dukungan output embedding 768 harus diverifikasi pada saat integrasi; tidak dianggap tersedia hanya dari nama model.

<!-- Sumber: halaman 16 -->

## 08 / AI SYSTEM DESIGN — Ingestion, retrieval dan evaluasi

![Diagram ingestion pengetahuan](figures/knowledge-ingestion.png)

Gambar 08.2. Ingestion terkontrol Admin; SHA-256 mendeteksi duplikasi, versioning dan re-index saat berubah.

### Hybrid search

![Diagram hybrid retrieval](figures/hybrid-retrieval.png)

Gambar 08.3. Kedua pencarian dijalankan independen lalu hasil peringkat digabung; filter akses diterapkan sebelum retrieval.

| Metrik pengujian               | Target                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Answer correctness / relevance | ≥90% / ≥90%                                                                                                                     |
| Citation validity / support    | 100% / ≥95%                                                                                                                     |
| Recall@6 / abstention          | ≥85% / ≥95%                                                                                                                     |
| Leakage / unauthorized action  | 0 kasus pada dataset uji                                                                                                        |
| Dataset                        | 100 pertanyaan: 20 sejarah, 15 filosofi, 15 bahasa, 10 follow-up, 10 rekomendasi, 10 tanpa sumber, 10 luar konteks, 10 security |

Target latensi retrieval p95 ≤1,5 s dan TTFT p95 ≤3 s. Model dan kuota diuji pada Phase 07–08; free tier hanya untuk data publik/sintetis. Pemrosesan pengguna nyata memerlukan ketentuan data provider yang sesuai.

### Cara pencarian gabungan dan evaluasi bekerja

Semantic search menemukan kesamaan makna, misalnya istilah yang berbeda tetapi merujuk pada tradisi sama. Keyword search membantu menemukan nama budaya dan kata daerah secara tepat. Reciprocal Rank Fusion (RRF) menggabungkan peringkat kedua hasil, bukan menjumlahkan skor yang skalanya berbeda.

Chunk adalah potongan teks sumber; overlap membantu konteks tidak hilang pada batas potongan. Ketika dokumen berubah, versi dan hash mencegah data lama tercampur. Evaluasi membandingkan jawaban dan sitasi dengan referensi yang sudah disiapkan. Persentase pada tabel adalah ambang penerimaan pengujian, bukan hasil akurasi aktual.

<!-- Sumber: halaman 17 -->

<a id="sdd-hlm-17"></a>

## 09 / GIS SYSTEM DESIGN — Peta budaya mobile-first

![Diagram arsitektur GIS](figures/gis-architecture.png)

Gambar 09.1. Tiles diakses browser; API menyediakan titik budaya/kegiatan, bukan tile server.

| Layer        | Isi dan aturan                                                                      |
| ------------ | ----------------------------------------------------------------------------------- |
| culture      | Lokasi asal, persebaran, komunitas, situs; presisi exact/approximate/city/province. |
| regeneration | High/medium/low/unassessed berdasarkan bukti dan review, bukan prediksi AI.         |
| experience   | Lokasi sesi wisata/workshop published dan public.                                   |
| mentorship   | Lokasi kegiatan mentoring yang diizinkan untuk publik.                              |

### Kontrak GIS

GET /api/v1/maps/cultures?layer=culture&bbox=west,south,east,north&zoom=5. Filter category, province, city, priority, search. Response FeatureCollection dengan koordinat [longitude, latitude] (RFC 7946); maksimum 500 titik, metadata truncated jika dibatasi. EPSG:4326 data; EPSG:3857 tampilan.

### Interaksi dan privasi

Zoom awal 5, min 4, max 19; cluster radius 60 px, disable zoom 16; debounce 350 ms. Bottom sheet mobile, panel desktop, katalog fallback. Geolocation opt-in; jarak Haversine dihitung client untuk data yang dimuat. Tidak ada tracking, PostGIS atau routing engine. External navigation hanya untuk lokasi publik yang tepat.

Prioritas regenerasi wajib memiliki sumber, alasan, tanggal dan cakupan; unassessed bukan low. Lokasi privat/sakral digeneralisasi atau tidak ditampilkan. Atribusi OpenStreetMap terlihat; tidak bulk download/prefetch offline.

### Alur peta dan kebutuhan regenerasi

Ketika pengguna menggeser peta, browser mengirim batas area tampilan (bounding box). API memilih titik yang berada di area tersebut dan sesuai layer, filter, izin publikasi serta presisi yang diizinkan. Titik berdekatan dikelompokkan pada zoom rendah agar layar mobile tidak dipenuhi marker.

Layer regenerasi bukan prediksi peluang kepunahan. Status high, medium atau low merupakan penilaian terkurasi berdasarkan sumber dan wilayah yang diperiksa. Unassessed berarti belum dinilai. Koordinat yang sensitif dapat digeneralisasi atau disembunyikan; pengguna tetap dapat membaca katalog melalui daftar apabila peta tidak tersedia.

<!-- Sumber: halaman 18 -->

<a id="sdd-hlm-18"></a>

## 10 / SECURITY & PRIVACY — Defense in depth dan threat model

![Diagram lapisan keamanan](figures/security-layers.png)

Gambar 10.1. Tujuh lapisan keamanan; perlindungan berlapis bukan jaminan bebas kerentanan.

![Grafik penilaian risiko desain awal](figures/initial-risk-distribution.png)

Gambar 10.2. Distribusi penilaian risiko desain awal, bukan hasil penetration test. Critical: broken access control, secret leakage, admin takeover, RLS misconfiguration. Medium: abuse AI dan outage provider. Dua belas risiko lain High.

| STRIDE                  | Kontrol                                           |
| ----------------------- | ------------------------------------------------- |
| Spoofing / elevation    | Auth, status, least privilege, assignment, RLS    |
| Tampering / repudiation | Validasi harga, locking, idempotency, audit trail |
| Disclosure / DoS        | Private storage, DTO, rate limit, quota, timeout  |

### Cara memahami threat model

STRIDE mengelompokkan ancaman seperti penyamaran identitas, perubahan data, penyangkalan tindakan, kebocoran, gangguan layanan dan peningkatan hak akses. Contoh pada WARISAN adalah pengubahan harga booking di client, akses dokumen mitra tanpa izin, atau mentor yang memvalidasi peserta di luar penugasannya.

Kontrol berlapis digunakan karena satu perlindungan tidak cukup. HTTPS menjaga jalur komunikasi, validasi memeriksa input, service memeriksa aturan bisnis, dan RLS membatasi data. Grafik adalah penilaian awal desain yang diwarisi dari SDD v1.0; tidak menunjukkan jumlah kerentanan yang ditemukan melalui pengujian.

<!-- Sumber: halaman 19 -->

## 10 / SECURITY & PRIVACY — Kontrol keamanan dan data

| Area         | Kontrol wajib                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Web/API      | CSP, HSTS, nosniff, frame-ancestors, CSRF origin check, same-origin CORS, parameterized query, SSRF allowlist.                             |
| Auth         | Tanpa MFA aplikasi; password kuat, CAPTCHA, throttle, reautentikasi sensitif, admin session lebih pendek. Risiko password theft tetap ada. |
| Storage      | Signed upload ke staging privat; cek MIME/signature/size, scan, hapus EXIF, nama acak; signed download target 5 menit.                     |
| AI/GIS       | Read-only AI, filter knowledge sebelum provider; safe Markdown; tidak mengekspos koordinat privat.                                         |
| Payment      | Manual verification terhadap catatan pembayaran, bukan screenshot saja; lock dan audit.                                                    |
| Development  | SAST, DAST, SCA, secret scan; environment terpisah; no secrets di Git.                                                                     |
| Release gate | Critical/High yang diketahui dan relevan memblokir release; Medium ditangani atau risk acceptance terdokumentasi.                          |

### Klasifikasi dan default

Public: budaya dan katalog yang diizinkan. Internal: statistik/moderasi. Confidential: email, progres, reservasi, portofolio. Restricted: token, identitas, bukti pembayaran, pengetahuan sakral. Portofolio private; marketing, nonessential analytics dan riwayat AI permanen nonaktif; tanpa advertising tracker.

### Privasi dan hak pengguna

UU 27/2022 menjadi acuan: dasar pemrosesan yang sah, minimisasi, akses/koreksi/penghapusan data, consent withdrawal, evaluasi transfer lintas negara. Pemberitahuan insiden PDP mengikuti Pasal 46 (maksimal 3 × 24 jam). Kebijakan registrasi MVP 18+; materi publik dapat dibaca tanpa akun. Hak penggunaan dokumentasi komunitas diverifikasi dan pencabutan izin menonaktifkan cache/retrieval.

### Contoh perlindungan data sejak awal

Portofolio bersifat privat ketika akun dibuat. Pengguna harus memilih untuk mempublikasikan karya, dan sistem hanya menampilkan atribut yang memang boleh dilihat publik. Dokumen verifikasi, bukti pembayaran dan token tidak boleh berada dalam bucket publik.

AI hanya menerima data yang dibutuhkan untuk menjawab pertanyaan dan referensi publik yang diizinkan. Informasi sensitif tidak dimasukkan ke log. Kebijakan usia 18+ merupakan baseline rancangan MVP yang tercantum pada SDD sebelumnya; penerapan nyata dan dokumen hukum harus ditinjau sebelum peluncuran publik.

<!-- Sumber: halaman 20 -->

## 10 / SECURITY & PRIVACY — Retensi, upload dan incident response

| Data                      | Retensi / batas                                               |
| ------------------------- | ------------------------------------------------------------- |
| AI usage logs             | 90 hari; metadata tanpa isi percakapan                        |
| Error logs / audit        | 30 hari / 365 hari                                            |
| Dokumen mitra ditolak     | 90 hari setelah keputusan akhir                               |
| Temporary upload          | 24 jam                                                        |
| Profil/progres/portofolio | Selama akun aktif atau hingga permintaan penghapusan yang sah |
| Transaksi/bukti           | Kewajiban pencatatan dan sengketa; akses terbatas             |
| Backup                    | Rolling 7 hari; hapus sesuai retensi                          |

| Upload                     | Batas awal    |
| -------------------------- | ------------- |
| Avatar / budaya            | 2 MB / 5 MB   |
| Karya / audio              | 10 MB / 10 MB |
| Video                      | 50 MB         |
| Dokumen mitra / pembayaran | 5 MB / 5 MB   |
| Knowledge base             | 20 MB         |

![Diagram respons insiden](figures/incident-response.png)

Gambar 10.3. Pemberitahuan hukum dilakukan paralel tanpa menunggu pemulihan.

Akses/hapus akun melalui Server Actions terotorisasi; nonaktifkan sesi, pertahankan data wajib secara terbatas, hapus/anonimkan data dan file yang memenuhi syarat. Dokumen privacy policy, terms, cultural content policy, community guidelines, refund dan AI disclaimer wajib sebelum public release.

### Siklus hidup berkas dan respons insiden

Berkas baru masuk ke staging privat menggunakan URL bertanda tangan. Server memeriksa ukuran, jenis dan signature, melakukan pemeriksaan keamanan dan menghapus metadata lokasi jika relevan. Berkas baru dapat dipindahkan ke lokasi final setelah lolos pemeriksaan serta otorisasi. Berkas sementara yang tidak diselesaikan dibersihkan.

Jika terjadi dugaan kebocoran, tim mengamankan akses dan bukti log, membatasi dampak, memperbaiki sumber masalah serta memulihkan sistem. Penghapusan atau retensi data tetap tunduk pada kebutuhan hukum dan sengketa. Uji pemulihan wajib dilakukan; keberadaan backup saja tidak membuktikan data dapat dipulihkan.

<!-- Sumber: halaman 21 -->

<a id="sdd-hlm-21"></a>

## 11 / PROJECT STRUCTURE — Single codebase dan struktur repository

| Path                                        | Tanggung jawab                                                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| src/app/(public), (auth), (protected)       | Halaman publik, login, halaman privat; route groups tidak masuk URL.                |
| src/app/mitra, admin, api/v1, auth/callback | Dashboard, endpoint HTTP, callback Auth.                                            |
| src/features/{feature}/                     | components, hooks, schemas, server/services, repositories, actions, types, utils.   |
| src/features/programs/                      | Shared logic program/jadwal/kapasitas; regeneration dan experiences tetap terpisah. |
| src/components/, hooks/, providers/         | UI bersama, layout, navigation, shared state.                                       |
| src/lib/                                    | supabase, ai, maps, storage, security, validation, api, logger, utils.              |
| src/types/, config/, constants/, styles/    | Generated database types, konfigurasi, tokens.                                      |
| supabase/                                   | migrations, tests, seed.sql, config.toml.                                           |
| tests/, scripts/, docs/                     | Unit, integration, e2e, security, performance, AI; maintenance dan dokumentasi.     |
| .github/workflows/                          | CI, staging, production, security, backup.                                          |
| Root                                        | AGENTS.md, README, .env.example, package.json/lock, Next/TS/ESLint/Prettier config. |

### Standar kode

Folder/file kebab-case; component/type PascalCase; function/variable camelCase; constant UPPER_SNAKE_CASE; DB dan API payload snake_case. TypeScript strict, Zod runtime, no any tanpa alasan. Server-only import untuk secret dan repository. Tidak menonaktifkan lint/typecheck demi build. Windows dan Ubuntu, UTF-8, LF, npm.

### Cara menggunakan struktur proyek

Halaman dan route berada dalam src/app, sedangkan aturan bisnis ditempatkan dalam src/features. Sebagai contoh, booking memiliki komponen UI, schema Zod, service dan repository yang terpisah. src/lib menyimpan adapter infrastruktur bersama, bukan tempat menumpuk aturan bisnis seluruh fitur.

Migration dan pengujian database berada pada folder supabase. Dokumentasi PRD, SDD dan kontrak API menjadi referensi perubahan. Pemisahan ini memudahkan Codex membaca ruang lingkup tugas dan membantu anggota tim menghindari perubahan lintas fitur yang tidak diperlukan.

<!-- Sumber: halaman 22 -->

## 11 / CODING STANDARDS — Workflow Git dan pedoman Codex

![Diagram alur kerja branch main](figures/main-only-workflow.png)

Gambar 11.1. Single Branch Workflow. Tidak ada feature branch, develop branch, atau kewajiban PR.

### AGENTS.md — aturan operasional final

Baca PRD/SDD/schema/API dan inspect code sebelum implementasi. Pertahankan mobile-first, Modular Monolith, 34 tabel baseline, 94 HTTP baseline, role user/partner/admin, tanpa MFA aplikasi, Git main-only. Gunakan approved stack; layanan AI read-only dan RAG publik; peta Leaflet dengan atribusi. Jangan mengubah arsitektur, kontrak breaking, data production atau melakukan deployment/push tanpa persetujuan.

Gunakan service bersama, validation Zod, RLS, least privilege dan migration; jangan menduplikasi business logic. Tambahkan test dan dokumentasi untuk perubahan. Jalankan pemeriksaan relevan, laporkan file berubah, hasil test aktual dan keterbatasan. Jangan menyatakan PASS tanpa bukti.

| Quality gate | Perintah/ketentuan                                        |
| ------------ | --------------------------------------------------------- |
| Dependency   | npm ci; lockfile konsisten                                |
| Quality      | npm run lint; typecheck; format:check                     |
| Verification | npm run test; test:e2e; build                             |
| Database     | Migration review, db:types, pgTAP, RLS                    |
| Security     | Gitleaks, npm audit, CodeQL jika tersedia, ZAP di staging |
| Commit       | Conventional Commits; no force push main                  |

### Workflow pengembangan sehari-hari

Sebelum mengubah kode, tarik perubahan terbaru dari main dan periksa file yang akan diubah. Implementasikan perubahan kecil, jalankan pemeriksaan lokal, lalu tinjau diff sebelum commit. Push hanya ketika diizinkan. CI mendeteksi masalah integrasi setelah push; kegagalan CI harus diperbaiki sebelum rilis.

Karena hanya ada branch main, risiko perubahan saling bertabrakan dikelola melalui koordinasi tugas dan commit kecil. Tidak ada feature branch atau pull request wajib. Deployment production tidak otomatis mengikuti push; commit yang lulus staging dan disetujui manusia menjadi satu-satunya kandidat rilis.

<!-- Sumber: halaman 23 -->

<a id="sdd-hlm-23"></a>

## 12 / DEPLOYMENT & INFRASTRUCTURE — Managed cloud dan environment

![Diagram infrastruktur cloud](figures/managed-infrastructure.png)

Gambar 12.1. Compute target Singapore; AI eksternal melalui server, tile OSM melalui browser, SMTP melalui Auth.

| Environment | Konfigurasi                                                                              |
| ----------- | ---------------------------------------------------------------------------------------- |
| Development | Local Windows/Ubuntu; Supabase local; data dummy.                                        |
| Staging     | Commit main yang lulus CI; preview deployment; Supabase project terpisah; data sintetis. |
| Production  | Commit SHA tervalidasi; production database dan secret terpisah; manual approval.        |

### Keputusan infrastruktur

Vercel Node.js runtime, region sin1, Supabase Singapore; npm ci / npm run build. Automatic Git deployment dimatikan (git.deploymentEnabled=false); Vercel CLI dan GitHub Actions mengendalikan release. Subdomain vercel.app untuk demo; custom domain setelah branding. Custom SMTP sebelum public release (Resend kandidat).

Direct signed upload ke Supabase staging bucket, validasi sebelum publikasi. Tidak ada VPS, Redis eksternal, Kubernetes, GPU, tile server atau worker khusus pada MVP. Maintenance job untuk expiry, retensi dan cleanup; operasi kritis tetap atomik walau scheduler terlambat.

### Pemisahan lingkungan

Development digunakan untuk menjalankan aplikasi dan database lokal. Staging merepresentasikan lingkungan cloud dengan data sintetis agar alur integrasi, Auth, Storage dan RLS dapat diuji tanpa menyentuh akun nyata. Production memakai secret, database dan domain yang terpisah.

Vercel menjalankan aplikasi Next.js, sementara Supabase mengelola PostgreSQL, Auth dan Storage. Browser meminta tile peta langsung dari penyedia basemap sesuai kebijakannya. AI dipanggil dari backend agar API key tidak bocor. Pilihan managed cloud mengurangi pekerjaan operasional, namun kuota dan keterbatasan paket harus diperiksa sebelum rilis.

<!-- Sumber: halaman 24 -->

## 12 / DEPLOYMENT & INFRASTRUCTURE — CI/CD, recovery dan monitoring

![Diagram alur rilis](figures/release-flow.png)

Gambar 12.2. Release berdasarkan SHA yang telah diuji; build staging tidak dipromosikan langsung jika environment berbeda.

### Backup dan rollback

![Diagram backup dan pemulihan](figures/backup-and-restore.png)

Gambar 12.3. Target RPO ≤24 jam, RTO ≤8 jam; backup database dan storage terpisah. Rollback aplikasi tidak membatalkan migration.

| Monitoring       | Target awal                                                             |
| ---------------- | ----------------------------------------------------------------------- |
| HTTP / AI errors | 5xx &gt;1% dengan volume memadai; AI failure &gt;5%                     |
| Capacity         | Alert pada ≥80% database/storage/AI budget                              |
| Latency          | API read ≤500 ms; search/GIS ≤800 ms; write ≤1 s; booking ≤2 s (p95)    |
| Web Vitals       | LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1                                       |
| Availability     | App 99,5%, AI 99% sebagai target internal, bukan SLA                    |
| Maintenance      | Expiry 5–15 menit jika didukung; cleanup harian; backup restore bulanan |

### Contoh rilis dan pemulihan

Setelah commit lulus CI, versi staging menggunakan SHA yang sama untuk smoke test dan pemeriksaan keamanan. Migration database harus kompatibel dengan versi aplikasi yang masih berjalan. Setelah persetujuan, aplikasi production dibangun dengan konfigurasi production dan dipromosikan melalui alur deployment terkontrol.

RPO 24 jam berarti target kehilangan data maksimal satu hari pada skenario pemulihan; RTO 8 jam adalah target waktu layanan kembali tersedia. Rollback aplikasi tidak otomatis mengembalikan skema database. Karena itu backup, migration yang kompatibel dan uji restore diperlukan. Seluruh angka monitoring merupakan target operasional, bukan SLA yang sudah terbukti.

<!-- Sumber: halaman 25 -->

## 12 / DEPLOYMENT & INFRASTRUCTURE — Estimasi biaya dan kapasitas

| Layanan     | Demo nonkomersial                     | Public release / bulan  |
| ----------- | ------------------------------------- | ----------------------- |
| Vercel      | Hobby jika memenuhi syarat            | US$20 (1 seat)          |
| Supabase    | Free                                  | US$25 (1 project dasar) |
| AI          | Kuota free untuk data publik/sintetis | US$5–30                 |
| SMTP        | Free jika tersedia                    | US$0–10                 |
| Monitoring  | Bawaan                                | US$0–10                 |
| Domain      | vercel.app                            | Tambahan tahunan        |
| Total dasar | US$0 jika memenuhi kuota              | US$50–95                |

![Grafik simulasi biaya dasar bulanan](figures/monthly-base-cost.png)

Gambar 12.4. Simulasi biaya dasar bulanan; belum termasuk pajak, overage, staging tambahan, domain, backup tambahan dan payment fees.

Dengan kurs asumsi Rp16.500/US$, skenario public = Rp825.000–Rp1.567.500 per bulan. Ini bukan kurs aktual atau penawaran tetap. Hobby hanya personal/nonkomersial; model komisi WARISAN memerlukan paket yang mengizinkan penggunaan komersial. Supabase Free tidak mencakup daily automatic backup; ekspor mandiri diperlukan.

### Strategi peningkatan kapasitas

Free-first untuk demo; public release mengevaluasi paket berbayar, SMTP, monitoring dan backup. Upgrade berdasarkan usage aktual dan load test. Tambahan managed Redis, PostGIS, dedicated search atau worker hanya jika bottleneck terbukti.

### Interpretasi biaya

Biaya dasar dihitung dari hosting, database, AI, email dan monitoring. Nilai demo nol hanya mungkin ketika penggunaan memenuhi syarat paket gratis dan tidak melampaui kuota. Skenario komersial tidak boleh memakai paket yang melarang penggunaan komersial.

Rentang US$50–95 adalah asumsi perencanaan dari dokumen awal, bukan harga yang diverifikasi saat revisi ini. Staging tambahan, penyimpanan media, backup, trafik, pajak dan domain dapat menambah biaya. Tim perlu mengukur penggunaan token, storage dan bandwidth sebelum menentukan anggaran aktual.

<!-- Sumber: halaman 26 -->

<a id="sdd-hlm-26"></a>

## 13 / SYSTEM VALIDATION — Acceptance criteria dan release gate

| Area           | Kriteria penerimaan                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| Functional     | 5 fitur utama dan 11 pendukung memenuhi PRD; alur end-to-end diverifikasi.                                     |
| Database       | 34 tabel dan 51 relasi baseline; migration fresh/reset, constraint, RLS, race condition dan idempotency diuji. |
| API            | 94 operasi HTTP sesuai kontrak; server actions diuji setara; error, schema, pagination, auth.                  |
| Auth           | Verifikasi email, login tanpa 2FA, recovery, logout, suspension, ownership dan privilege escalation.           |
| AI             | 100 pertanyaan dataset; sitasi valid, abstention, prompt injection, kuota atomik dan failure isolation.        |
| GIS            | 4 layer, filter, clustering, bbox, koordinat, privasi, attribution, fallback katalog.                          |
| Security       | Tidak ada temuan Critical/High relevan yang belum ditangani; file upload, secret, XSS, CSRF, RLS.              |
| UI/performance | 320 px+, keyboard, reduced motion, WCAG target, Web Vitals dan latensi.                                        |
| Infrastructure | CI, isolated staging, manual release, backup/restore, rollback dan monitoring.                                 |

### Status desain vs implementasi

Keputusan rancangan dikunci dalam dokumen ini. Tidak ada hasil pengujian runtime, sertifikasi, benchmark atau deployment yang diklaim. Physical schema diambil dari DBML; SQL-only constraints, kebijakan RLS, OpenAPI machine-readable, konfigurasi dan test suite merupakan artefak implementasi yang harus diverifikasi sebelum production.

### Kriteria selesai yang dapat diperiksa

Pengujian harus membuktikan alur utama, bukan sekadar bahwa halaman berhasil dibuka. Contoh: peserta menyelesaikan kuis dan progres tersimpan; dua pemesanan bersamaan tidak melampaui kapasitas; mentor yang tidak ditugaskan tidak bisa memvalidasi peserta; AI tidak mengutip sumber yang tidak ditemukan.

Hasil uji dicatat dengan lingkungan, skenario, hasil yang diharapkan, hasil aktual dan bukti. Rilis publik ditahan bila terdapat kegagalan kritis, termasuk pelanggaran otorisasi, kebocoran data atau transaksi tidak konsisten. Status final desain berbeda dengan status siap production.

<!-- Sumber: halaman 27 -->

<a id="sdd-hlm-27"></a>

## 14 / FINALISASI — Keputusan terkunci dan referensi

| Keputusan | Finalisasi                                                            |
| --------- | --------------------------------------------------------------------- |
| SDD       | Baseline v1.1; 11 bidang perancangan dikonsolidasikan.                |
| ERD       | Nama tabel + relasi; diagram utama ringkas; kamus data lampiran.      |
| Auth      | Tidak ada 2FA/MFA aplikasi; password reauth untuk tindakan sensitif.  |
| Git       | main saja; no feature branches; CI dan manual release.                |
| AI        | Gemini primary, Mistral alternative; RAG 768-dim; no persistent chat. |
| GIS       | Leaflet, 4 layer, OSM, no PostGIS MVP.                                |
| Scope     | Data awal terkurasi; no automated financial settlement.               |

### Referensi teknis

WARIS Phase 04 Product Planning & PRD v1.1 AI, 3 Desember 2026 (dokumen internal). WARISAN_Physical_ERD.dbml, 6 Desember 2026 (skema sumber internal).

- Next.js: https://nextjs.org/docs/app
- Supabase: https://supabase.com/docs ; https://supabase.com/pricing
- Vercel: https://vercel.com/docs ; https://vercel.com/pricing
- Google Gemini: https://ai.google.dev/gemini-api/docs ; https://ai-sdk.dev/docs
- Leaflet: https://leafletjs.com/reference.html ; RFC 7946: https://www.rfc-editor.org/rfc/rfc7946
- OSM Tile Policy: https://operations.osmfoundation.org/policies/tiles/
- OWASP Top 10 2025: https://top10.owasp.org/ ; ASVS: https://owasp.org/projects/asvs/
- UU PDP: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022

Referensi harga dan ketentuan provider merupakan snapshot perancangan; verifikasi ulang saat pembelian atau aktivasi production.

### Penggunaan dokumen setelah desain selesai

Dokumen ini menjadi baseline untuk Phase 06 UI/UX dan Phase 07 Development. Lampiran A mempertahankan atribut, tipe dan batasan dari DBML; Lampiran B menetapkan katalog operasi REST. Implementasi SQL, policy RLS dan kontrak OpenAPI executable harus mengikuti baseline tersebut serta diuji.

Revisi v1.1 memperjelas penjelasan dan mengganti ERD dengan render langsung dari 51 relasi DBML. Tidak ada perubahan jumlah tabel, endpoint atau keputusan produk. Jika kebutuhan baru muncul, dampaknya terhadap PRD, database, API, keamanan dan pengujian harus ditinjau sebelum baseline diubah.

<!-- Sumber: halaman 28 -->

<a id="sdd-hlm-28"></a>

## LAMPIRAN A / DATA DICTIONARY — Identity & Access (1/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### profiles

| Kolom                  | Tipe           | Constraint / default | FK target       |
| ---------------------- | -------------- | -------------------- | --------------- |
| `id`                   | `uuid`         | `pk, NN`             | `auth.users.id` |
| `full_name`            | `varchar(150)` | `NN`                 | -               |
| `role`                 | `varchar(20)`  | `NN, = 'user'`       | -               |
| `account_status`       | `varchar(20)`  | `NN, = 'active'`     | -               |
| `avatar_path`          | `text`         | `NULL`               | -               |
| `bio`                  | `text`         | `NULL`               | -               |
| `portfolio_visibility` | `varchar(20)`  | `NN, = 'private'`    | -               |
| `privacy_settings`     | `jsonb`        | `NN, = '{}'::jsonb`  | -               |
| `created_at`           | `timestamptz`  | `NN, = now()`        | -               |
| `updated_at`           | `timestamptz`  | `NN, = now()`        | -               |

Aturan: PK references managed auth.users.id; role and account_status server-controlled.

### partners

| Kolom          | Tipe           | Constraint / default          | FK target     |
| -------------- | -------------- | ----------------------------- | ------------- |
| `id`           | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `owner_id`     | `uuid`         | `NN`                          | `profiles.id` |
| `name`         | `varchar(150)` | `NN`                          | -             |
| `type`         | `varchar(30)`  | `NN`                          | -             |
| `description`  | `text`         | `NULL`                        | -             |
| `contact_info` | `jsonb`        | `NULL`                        | -             |
| `status`       | `varchar(30)`  | `NN, = 'pending'`             | -             |
| `created_at`   | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`   | `timestamptz`  | `NN, = now()`                 | -             |

Index: owner_id

<!-- Sumber: halaman 29 -->

## LAMPIRAN A / DATA DICTIONARY — Identity & Access (2/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### partner_verifications

| Kolom           | Tipe          | Constraint / default          | FK target     |
| --------------- | ------------- | ----------------------------- | ------------- |
| `id`            | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `partner_id`    | `uuid`        | `NN`                          | `partners.id` |
| `reviewer_id`   | `uuid`        | `NULL`                        | `profiles.id` |
| `document_path` | `text`        | `NULL`                        | -             |
| `status`        | `varchar(30)` | `NN, = 'pending'`             | -             |
| `notes`         | `text`        | `NULL`                        | -             |
| `reviewed_at`   | `timestamptz` | `NULL`                        | -             |
| `created_at`    | `timestamptz` | `NN, = now()`                 | -             |
| `updated_at`    | `timestamptz` | `NN, = now()`                 | -             |

Index: (partner_id, status)

<!-- Sumber: halaman 30 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Content (1/4)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### culture_categories

| Kolom        | Tipe           | Constraint / default          | FK target |
| ------------ | -------------- | ----------------------------- | --------- |
| `id`         | `uuid`         | `pk, NN, = gen_random_uuid()` | -         |
| `name`       | `varchar(150)` | `NN`                          | -         |
| `slug`       | `varchar(200)` | `NN, unique`                  | -         |
| `created_at` | `timestamptz`  | `NN, = now()`                 | -         |
| `updated_at` | `timestamptz`  | `NN, = now()`                 | -         |

### cultures

| Kolom         | Tipe           | Constraint / default          | FK target               |
| ------------- | -------------- | ----------------------------- | ----------------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -                       |
| `category_id` | `uuid`         | `NN`                          | `culture_categories.id` |
| `name`        | `varchar(150)` | `NN`                          | -                       |
| `slug`        | `varchar(200)` | `NN, unique`                  | -                       |
| `description` | `text`         | `NN`                          | -                       |
| `history`     | `text`         | `NULL`                        | -                       |
| `philosophy`  | `text`         | `NULL`                        | -                       |
| `status`      | `varchar(30)`  | `NN, = 'draft'`               | -                       |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -                       |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -                       |

Index: (category_id, status)

<!-- Sumber: halaman 31 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Content (2/4)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### culture_locations

| Kolom                  | Tipe           | Constraint / default          | FK target            |
| ---------------------- | -------------- | ----------------------------- | -------------------- |
| `id`                   | `uuid`         | `pk, NN, = gen_random_uuid()` | -                    |
| `culture_id`           | `uuid`         | `NN`                          | `cultures.id`        |
| `source_id`            | `uuid`         | `NULL`                        | `culture_sources.id` |
| `location_name`        | `varchar(150)` | `NN`                          | -                    |
| `location_type`        | `varchar(30)`  | `NN`                          | -                    |
| `province`             | `varchar(100)` | `NN`                          | -                    |
| `city`                 | `varchar(100)` | `NULL`                        | -                    |
| `latitude`             | `numeric(9,6)` | `NN`                          | -                    |
| `longitude`            | `numeric(9,6)` | `NN`                          | -                    |
| `coordinate_precision` | `varchar(20)`  | `NN`                          | -                    |
| `access_level`         | `varchar(20)`  | `NN, = 'private'`             | -                    |
| `status`               | `varchar(30)`  | `NN, = 'draft'`               | -                    |
| `created_at`           | `timestamptz`  | `NN, = now()`                 | -                    |
| `updated_at`           | `timestamptz`  | `NN, = now()`                 | -                    |

Index: (culture_id, province); (latitude, longitude); source_id Aturan: Coordinate range and same-culture source checks; published locations require verified evidence.

<!-- Sumber: halaman 32 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Content (3/4)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### culture_media

| Kolom             | Tipe          | Constraint / default          | FK target     |
| ----------------- | ------------- | ----------------------------- | ------------- |
| `id`              | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `culture_id`      | `uuid`        | `NN`                          | `cultures.id` |
| `media_type`      | `varchar(30)` | `NN`                          | -             |
| `storage_path`    | `text`        | `NN`                          | -             |
| `caption`         | `text`        | `NULL`                        | -             |
| `attribution`     | `text`        | `NULL`                        | -             |
| `rights_metadata` | `jsonb`       | `NULL`                        | -             |
| `access_level`    | `varchar(20)` | `NN, = 'private'`             | -             |
| `status`          | `varchar(30)` | `NN, = 'draft'`               | -             |
| `created_at`      | `timestamptz` | `NN, = now()`                 | -             |
| `updated_at`      | `timestamptz` | `NN, = now()`                 | -             |

Index: culture_id

### culture_sources

| Kolom                 | Tipe           | Constraint / default          | FK target     |
| --------------------- | -------------- | ----------------------------- | ------------- |
| `id`                  | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `culture_id`          | `uuid`         | `NN`                          | `cultures.id` |
| `title`               | `varchar(255)` | `NN`                          | -             |
| `publisher`           | `varchar(255)` | `NULL`                        | -             |
| `source_url`          | `text`         | `NULL`                        | -             |
| `verification_status` | `varchar(30)`  | `NN, = 'pending'`             | -             |
| `access_level`        | `varchar(20)`  | `NN, = 'private'`             | -             |
| `created_at`          | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`          | `timestamptz`  | `NN, = now()`                 | -             |

Index: culture_id

<!-- Sumber: halaman 33 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Content (4/4)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### regeneration_needs

| Kolom              | Tipe          | Constraint / default          | FK target              |
| ------------------ | ------------- | ----------------------------- | ---------------------- |
| `id`               | `uuid`        | `pk, NN, = gen_random_uuid()` | -                      |
| `culture_id`       | `uuid`        | `NN`                          | `cultures.id`          |
| `source_id`        | `uuid`        | `NN`                          | `culture_sources.id`   |
| `location_id`      | `uuid`        | `NULL`                        | `culture_locations.id` |
| `priority_level`   | `varchar(20)` | `NN`                          | -                      |
| `evidence`         | `text`        | `NN`                          | -                      |
| `assessment_notes` | `text`        | `NULL`                        | -                      |
| `reviewed_by`      | `uuid`        | `NULL`                        | `profiles.id`          |
| `reviewed_at`      | `timestamptz` | `NULL`                        | -                      |
| `status`           | `varchar(30)` | `NN, = 'draft'`               | -                      |
| `created_at`       | `timestamptz` | `NN, = now()`                 | -                      |
| `updated_at`       | `timestamptz` | `NN, = now()`                 | -                      |

Index: (culture_id, status); location_id; source_id; reviewed_by Aturan: Source and optional location must belong to same culture; published assessment requires reviewer and verified source.

<!-- Sumber: halaman 34 -->

## LAMPIRAN A / DATA DICTIONARY — Learning (1/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### courses

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `culture_id`  | `uuid`         | `NN`                          | `cultures.id` |
| `title`       | `varchar(255)` | `NN`                          | -             |
| `description` | `text`         | `NULL`                        | -             |
| `difficulty`  | `varchar(20)`  | `NN`                          | -             |
| `status`      | `varchar(30)`  | `NN, = 'draft'`               | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (culture_id, status)

### lessons

| Kolom        | Tipe           | Constraint / default          | FK target    |
| ------------ | -------------- | ----------------------------- | ------------ |
| `id`         | `uuid`         | `pk, NN, = gen_random_uuid()` | -            |
| `course_id`  | `uuid`         | `NN`                          | `courses.id` |
| `title`      | `varchar(255)` | `NN`                          | -            |
| `content`    | `jsonb`        | `NN`                          | -            |
| `sort_order` | `integer`      | `NN`                          | -            |
| `status`     | `varchar(30)`  | `NN, = 'draft'`               | -            |
| `created_at` | `timestamptz`  | `NN, = now()`                 | -            |
| `updated_at` | `timestamptz`  | `NN, = now()`                 | -            |

Index: (course_id, sort_order) [unique]

<!-- Sumber: halaman 35 -->

## LAMPIRAN A / DATA DICTIONARY — Learning (2/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### quizzes

| Kolom           | Tipe           | Constraint / default          | FK target    |
| --------------- | -------------- | ----------------------------- | ------------ |
| `id`            | `uuid`         | `pk, NN, = gen_random_uuid()` | -            |
| `lesson_id`     | `uuid`         | `NN`                          | `lessons.id` |
| `questions`     | `jsonb`        | `NN`                          | -            |
| `passing_score` | `numeric(5,2)` | `NN`                          | -            |
| `version`       | `integer`      | `NN, = 1`                     | -            |
| `status`        | `varchar(30)`  | `NN, = 'draft'`               | -            |
| `created_at`    | `timestamptz`  | `NN, = now()`                 | -            |
| `updated_at`    | `timestamptz`  | `NN, = now()`                 | -            |

Index: (lesson_id, version) [unique] Aturan: Answer keys and quiz snapshots are server-only; version semantics enforced in SQL/service.

### quiz_attempts

| Kolom           | Tipe           | Constraint / default          | FK target     |
| --------------- | -------------- | ----------------------------- | ------------- |
| `id`            | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `quiz_id`       | `uuid`         | `NN`                          | `quizzes.id`  |
| `user_id`       | `uuid`         | `NN`                          | `profiles.id` |
| `quiz_version`  | `integer`      | `NN`                          | -             |
| `quiz_snapshot` | `jsonb`        | `NN`                          | -             |
| `answers`       | `jsonb`        | `NN`                          | -             |
| `score`         | `numeric(5,2)` | `NN`                          | -             |
| `completed_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `created_at`    | `timestamptz`  | `NN, = now()`                 | -             |

Index: (user_id, quiz_id); quiz_id Aturan: Snapshot is immutable; do not expose answer keys via Data API.

<!-- Sumber: halaman 36 -->

## LAMPIRAN A / DATA DICTIONARY — Learning (3/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### learning_progress

| Kolom          | Tipe          | Constraint / default          | FK target     |
| -------------- | ------------- | ----------------------------- | ------------- |
| `id`           | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`      | `uuid`        | `NN`                          | `profiles.id` |
| `lesson_id`    | `uuid`        | `NN`                          | `lessons.id`  |
| `status`       | `varchar(30)` | `NN, = 'not_started'`         | -             |
| `completed_at` | `timestamptz` | `NULL`                        | -             |
| `created_at`   | `timestamptz` | `NN, = now()`                 | -             |
| `updated_at`   | `timestamptz` | `NN, = now()`                 | -             |

Index: (user_id, lesson_id) [unique]; lesson_id

<!-- Sumber: halaman 37 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Programs (1/5)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### programs

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `culture_id`  | `uuid`         | `NN`                          | `cultures.id` |
| `partner_id`  | `uuid`         | `NN`                          | `partners.id` |
| `type`        | `varchar(20)`  | `NN`                          | -             |
| `title`       | `varchar(255)` | `NN`                          | -             |
| `description` | `text`         | `NN`                          | -             |
| `capacity`    | `integer`      | `NULL`                        | -             |
| `status`      | `varchar(30)`  | `NN, = 'draft'`               | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (type, status); partner_id; culture_id

<!-- Sumber: halaman 38 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Programs (2/5)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### program_sessions

| Kolom                 | Tipe           | Constraint / default          | FK target     |
| --------------------- | -------------- | ----------------------------- | ------------- |
| `id`                  | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `program_id`          | `uuid`         | `NN`                          | `programs.id` |
| `starts_at`           | `timestamptz`  | `NN`                          | -             |
| `ends_at`             | `timestamptz`  | `NN`                          | -             |
| `capacity`            | `integer`      | `NN`                          | -             |
| `price`               | `bigint`       | `NN, = 0`                     | -             |
| `location_name`       | `varchar(150)` | `NULL`                        | -             |
| `address`             | `text`         | `NULL`                        | -             |
| `province`            | `varchar(100)` | `NULL`                        | -             |
| `city`                | `varchar(100)` | `NULL`                        | -             |
| `latitude`            | `numeric(9,6)` | `NULL`                        | -             |
| `longitude`           | `numeric(9,6)` | `NULL`                        | -             |
| `location_visibility` | `varchar(20)`  | `NN, = 'private'`             | -             |
| `created_at`          | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`          | `timestamptz`  | `NN, = now()`                 | -             |

Index: (program_id, starts_at) Aturan: Coordinate pair optional; ends_at > starts_at; capacity > 0; price >= 0.

### program_mentors

| Kolom        | Tipe          | Constraint / default | FK target     |
| ------------ | ------------- | -------------------- | ------------- |
| `program_id` | `uuid`        | `NN`                 | `programs.id` |
| `mentor_id`  | `uuid`        | `NN`                 | `profiles.id` |
| `created_at` | `timestamptz` | `NN, = now()`        | -             |

Index: (program_id, mentor_id) [pk]; mentor_id

<!-- Sumber: halaman 39 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Programs (3/5)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### program_applications

| Kolom        | Tipe          | Constraint / default          | FK target     |
| ------------ | ------------- | ----------------------------- | ------------- |
| `id`         | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `program_id` | `uuid`        | `NN`                          | `programs.id` |
| `user_id`    | `uuid`        | `NN`                          | `profiles.id` |
| `motivation` | `text`        | `NULL`                        | -             |
| `status`     | `varchar(30)` | `NN, = 'submitted'`           | -             |
| `created_at` | `timestamptz` | `NN, = now()`                 | -             |
| `updated_at` | `timestamptz` | `NN, = now()`                 | -             |

Index: (program_id, status); user_id Aturan: Partial unique index for one active application per user/program; capacity and type checked atomically.

### bookings

| Kolom             | Tipe           | Constraint / default          | FK target             |
| ----------------- | -------------- | ----------------------------- | --------------------- |
| `id`              | `uuid`         | `pk, NN, = gen_random_uuid()` | -                     |
| `session_id`      | `uuid`         | `NN`                          | `program_sessions.id` |
| `user_id`         | `uuid`         | `NN`                          | `profiles.id`         |
| `quantity`        | `integer`      | `NN`                          | -                     |
| `unit_price`      | `bigint`       | `NN`                          | -                     |
| `total_price`     | `bigint`       | `NN`                          | -                     |
| `status`          | `varchar(30)`  | `NN, = 'pending'`             | -                     |
| `expires_at`      | `timestamptz`  | `NULL`                        | -                     |
| `idempotency_key` | `varchar(128)` | `NN`                          | -                     |
| `created_at`      | `timestamptz`  | `NN, = now()`                 | -                     |
| `updated_at`      | `timestamptz`  | `NN, = now()`                 | -                     |

Index: (session_id, status); (user_id, created_at); (user_id, idempotency_key) [unique] Aturan: Atomic seat allocation, expiry, price snapshot and idempotency; enforce in SQL.

<!-- Sumber: halaman 40 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Programs (4/5)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### program_milestones

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `program_id`  | `uuid`         | `NN`                          | `programs.id` |
| `title`       | `varchar(255)` | `NN`                          | -             |
| `description` | `text`         | `NULL`                        | -             |
| `sort_order`  | `integer`      | `NN`                          | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (program_id, sort_order) [unique]

### milestone_progress

| Kolom            | Tipe          | Constraint / default          | FK target                 |
| ---------------- | ------------- | ----------------------------- | ------------------------- |
| `id`             | `uuid`        | `pk, NN, = gen_random_uuid()` | -                         |
| `milestone_id`   | `uuid`        | `NN`                          | `program_milestones.id`   |
| `application_id` | `uuid`        | `NN`                          | `program_applications.id` |
| `evidence_path`  | `text`        | `NULL`                        | -                         |
| `status`         | `varchar(30)` | `NN, = 'pending'`             | -                         |
| `reviewed_at`    | `timestamptz` | `NULL`                        | -                         |
| `created_at`     | `timestamptz` | `NN, = now()`                 | -                         |
| `updated_at`     | `timestamptz` | `NN, = now()`                 | -                         |

Index: (milestone_id, application_id) [unique]; application_id Aturan: Milestone and application must belong to same program.

<!-- Sumber: halaman 41 -->

## LAMPIRAN A / DATA DICTIONARY — Cultural Programs (5/5)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### skill_evaluations

| Kolom            | Tipe           | Constraint / default          | FK target                 |
| ---------------- | -------------- | ----------------------------- | ------------------------- |
| `id`             | `uuid`         | `pk, NN, = gen_random_uuid()` | -                         |
| `application_id` | `uuid`         | `NN`                          | `program_applications.id` |
| `mentor_id`      | `uuid`         | `NN`                          | `profiles.id`             |
| `score`          | `numeric(5,2)` | `NN`                          | -                         |
| `feedback`       | `text`         | `NULL`                        | -                         |
| `result`         | `varchar(30)`  | `NN`                          | -                         |
| `created_at`     | `timestamptz`  | `NN, = now()`                 | -                         |
| `updated_at`     | `timestamptz`  | `NN, = now()`                 | -                         |

Index: application_id; mentor_id Aturan: Mentor must be assigned to application program.

<!-- Sumber: halaman 42 -->

## LAMPIRAN A / DATA DICTIONARY — Skill Portfolio (1/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### portfolio_items

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`     | `uuid`         | `NN`                          | `profiles.id` |
| `culture_id`  | `uuid`         | `NN`                          | `cultures.id` |
| `title`       | `varchar(255)` | `NN`                          | -             |
| `description` | `text`         | `NULL`                        | -             |
| `media_path`  | `text`         | `NULL`                        | -             |
| `visibility`  | `varchar(20)`  | `NN, = 'private'`             | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (user_id, visibility); culture_id

### skills

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `culture_id`  | `uuid`         | `NN`                          | `cultures.id` |
| `name`        | `varchar(150)` | `NN`                          | -             |
| `description` | `text`         | `NULL`                        | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (culture_id, name) [unique]

<!-- Sumber: halaman 43 -->

## LAMPIRAN A / DATA DICTIONARY — Skill Portfolio (2/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### skill_validations

| Kolom           | Tipe          | Constraint / default          | FK target              |
| --------------- | ------------- | ----------------------------- | ---------------------- |
| `id`            | `uuid`        | `pk, NN, = gen_random_uuid()` | -                      |
| `evaluation_id` | `uuid`        | `NN`                          | `skill_evaluations.id` |
| `skill_id`      | `uuid`        | `NN`                          | `skills.id`            |
| `level`         | `varchar(30)` | `NN`                          | -                      |
| `status`        | `varchar(30)` | `NN, = 'valid'`               | -                      |
| `validated_at`  | `timestamptz` | `NN, = now()`                 | -                      |
| `created_at`    | `timestamptz` | `NN, = now()`                 | -                      |
| `updated_at`    | `timestamptz` | `NN, = now()`                 | -                      |

Index: (evaluation_id, skill_id) [unique]; skill_id Aturan: Skill must match program culture; valid evaluation required.

<!-- Sumber: halaman 44 -->

## LAMPIRAN A / DATA DICTIONARY — Business Operations (1/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### transactions

| Kolom             | Tipe           | Constraint / default          | FK target     |
| ----------------- | -------------- | ----------------------------- | ------------- |
| `id`              | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `booking_id`      | `uuid`         | `NN`                          | `bookings.id` |
| `amount`          | `bigint`       | `NN`                          | -             |
| `payment_method`  | `varchar(30)`  | `NN`                          | -             |
| `reference`       | `text`         | `NULL`                        | -             |
| `proof_path`      | `text`         | `NULL`                        | -             |
| `status`          | `varchar(30)`  | `NN, = 'pending'`             | -             |
| `paid_at`         | `timestamptz`  | `NULL`                        | -             |
| `idempotency_key` | `varchar(128)` | `NN`                          | -             |
| `created_at`      | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`      | `timestamptz`  | `NN, = now()`                 | -             |

Index: (booking_id, status); (booking_id, idempotency_key) [unique] Aturan: Payment reference uniqueness, one confirmed payment per booking and refund integrity enforced in SQL.

### reviews

| Kolom        | Tipe          | Constraint / default          | FK target     |
| ------------ | ------------- | ----------------------------- | ------------- |
| `id`         | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `booking_id` | `uuid`        | `NN, unique`                  | `bookings.id` |
| `rating`     | `smallint`    | `NN`                          | -             |
| `comment`    | `text`        | `NULL`                        | -             |
| `status`     | `varchar(30)` | `NN, = 'pending'`             | -             |
| `created_at` | `timestamptz` | `NN, = now()`                 | -             |
| `updated_at` | `timestamptz` | `NN, = now()`                 | -             |

<!-- Sumber: halaman 45 -->

## LAMPIRAN A / DATA DICTIONARY — Business Operations (2/2)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### notifications

| Kolom        | Tipe           | Constraint / default          | FK target     |
| ------------ | -------------- | ----------------------------- | ------------- |
| `id`         | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`    | `uuid`         | `NN`                          | `profiles.id` |
| `type`       | `varchar(30)`  | `NN`                          | -             |
| `title`      | `varchar(255)` | `NN`                          | -             |
| `message`    | `text`         | `NN`                          | -             |
| `read_at`    | `timestamptz`  | `NULL`                        | -             |
| `created_at` | `timestamptz`  | `NN, = now()`                 | -             |

Index: (user_id, created_at)

### bookmarks

| Kolom        | Tipe          | Constraint / default          | FK target     |
| ------------ | ------------- | ----------------------------- | ------------- |
| `id`         | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`    | `uuid`        | `NN`                          | `profiles.id` |
| `culture_id` | `uuid`        | `NULL`                        | `cultures.id` |
| `course_id`  | `uuid`        | `NULL`                        | `courses.id`  |
| `program_id` | `uuid`        | `NULL`                        | `programs.id` |
| `created_at` | `timestamptz` | `NN, = now()`                 | -             |

Index: user_id; culture_id; course_id; program_id Aturan: Exactly one target; partial unique indexes per target in SQL.

<!-- Sumber: halaman 46 -->

## LAMPIRAN A / DATA DICTIONARY — Artificial Intelligence (1/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### knowledge_sources

| Kolom                 | Tipe           | Constraint / default          | FK target     |
| --------------------- | -------------- | ----------------------------- | ------------- |
| `id`                  | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `title`               | `varchar(255)` | `NN`                          | -             |
| `publisher`           | `varchar(255)` | `NULL`                        | -             |
| `source_url`          | `text`         | `NULL`                        | -             |
| `storage_path`        | `text`         | `NULL`                        | -             |
| `source_type`         | `varchar(30)`  | `NN`                          | -             |
| `culture_id`          | `uuid`         | `NULL`                        | `cultures.id` |
| `content_hash`        | `varchar(64)`  | `NN`                          | -             |
| `access_level`        | `varchar(20)`  | `NN, = 'private'`             | -             |
| `verification_status` | `varchar(30)`  | `NN, = 'pending'`             | -             |
| `reviewed_by`         | `uuid`         | `NULL`                        | `profiles.id` |
| `reviewed_at`         | `timestamptz`  | `NULL`                        | -             |
| `rights_metadata`     | `jsonb`        | `NULL`                        | -             |
| `version`             | `integer`      | `NN, = 1`                     | -             |
| `status`              | `varchar(30)`  | `NN, = 'draft'`               | -             |
| `created_at`          | `timestamptz`  | `NN, = now()`                 | -             |
| `updated_at`          | `timestamptz`  | `NN, = now()`                 | -             |

Index: (culture_id, status); reviewed_by; (content_hash, version)

<!-- Sumber: halaman 47 -->

## LAMPIRAN A / DATA DICTIONARY — Artificial Intelligence (2/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### knowledge_chunks

| Kolom             | Tipe           | Constraint / default          | FK target              |
| ----------------- | -------------- | ----------------------------- | ---------------------- |
| `id`              | `uuid`         | `pk, NN, = gen_random_uuid()` | -                      |
| `source_id`       | `uuid`         | `NN`                          | `knowledge_sources.id` |
| `content`         | `text`         | `NN`                          | -                      |
| `chunk_index`     | `integer`      | `NN`                          | -                      |
| `embedding`       | `vector(768)`  | `NN`                          | -                      |
| `embedding_model` | `varchar(100)` | `NN`                          | -                      |
| `search_vector`   | `tsvector`     | `NN`                          | -                      |
| `token_count`     | `integer`      | `NN`                          | -                      |
| `metadata`        | `jsonb`        | `NULL`                        | -                      |
| `created_at`      | `timestamptz`  | `NN, = now()`                 | -                      |

Index: (source_id, chunk_index) [unique] Aturan: Vector dimension 768; GIN on search_vector and optional HNSW implemented in SQL.

<!-- Sumber: halaman 48 -->

## LAMPIRAN A / DATA DICTIONARY — Artificial Intelligence (3/3)

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### ai_request_logs

| Kolom               | Tipe           | Constraint / default          | FK target     |
| ------------------- | -------------- | ----------------------------- | ------------- |
| `id`                | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`           | `uuid`         | `NN`                          | `profiles.id` |
| `request_id`        | `uuid`         | `NN, unique`                  | -             |
| `provider`          | `varchar(30)`  | `NN`                          | -             |
| `model_name`        | `varchar(100)` | `NN`                          | -             |
| `source_references` | `jsonb`        | `NULL`                        | -             |
| `input_tokens`      | `integer`      | `NULL`                        | -             |
| `output_tokens`     | `integer`      | `NULL`                        | -             |
| `embedding_tokens`  | `integer`      | `NULL`                        | -             |
| `latency_ms`        | `integer`      | `NULL`                        | -             |
| `status`            | `varchar(30)`  | `NN`                          | -             |
| `error_code`        | `varchar(100)` | `NULL`                        | -             |
| `feedback_rating`   | `smallint`     | `NULL`                        | -             |
| `feedback_reason`   | `text`         | `NULL`                        | -             |
| `created_at`        | `timestamptz`  | `NN, = now()`                 | -             |

Index: (user_id, created_at)

<!-- Sumber: halaman 49 -->

## LAMPIRAN A / DATA DICTIONARY — Governance

Spesifikasi fisik dari DBML sumber. Kolom tanpa NOT NULL bersifat nullable.

### audit_logs

| Kolom         | Tipe           | Constraint / default          | FK target     |
| ------------- | -------------- | ----------------------------- | ------------- |
| `id`          | `uuid`         | `pk, NN, = gen_random_uuid()` | -             |
| `actor_id`    | `uuid`         | `NULL`                        | `profiles.id` |
| `action`      | `varchar(100)` | `NN`                          | -             |
| `entity_type` | `varchar(100)` | `NN`                          | -             |
| `entity_id`   | `uuid`         | `NULL`                        | -             |
| `request_id`  | `uuid`         | `NULL`                        | -             |
| `metadata`    | `jsonb`        | `NN, = '{}'::jsonb`           | -             |
| `created_at`  | `timestamptz`  | `NN, = now()`                 | -             |

Index: (actor_id, created_at) Aturan: Append-only; actor may be null for system or anonymized actor.

### consent_records

| Kolom            | Tipe          | Constraint / default          | FK target     |
| ---------------- | ------------- | ----------------------------- | ------------- |
| `id`             | `uuid`        | `pk, NN, = gen_random_uuid()` | -             |
| `user_id`        | `uuid`        | `NN`                          | `profiles.id` |
| `consent_type`   | `varchar(50)` | `NN`                          | -             |
| `policy_version` | `varchar(30)` | `NN`                          | -             |
| `granted_at`     | `timestamptz` | `NN, = now()`                 | -             |
| `revoked_at`     | `timestamptz` | `NULL`                        | -             |
| `created_at`     | `timestamptz` | `NN, = now()`                 | -             |

Index: (user_id, consent_type, granted_at)

<!-- Sumber: halaman 50 -->

<a id="sdd-hlm-50"></a>

## LAMPIRAN B / API CATALOGUE — REST API v1 — 1

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Authentication & Profile

Public; logout/profile authenticated; reset recovery session

| Method  | Endpoint               |
| ------- | ---------------------- |
| `POST`  | `auth/register`        |
| `POST`  | `auth/login`           |
| `POST`  | `auth/logout`          |
| `POST`  | `auth/forgot-password` |
| `POST`  | `auth/reset-password`  |
| `GET`   | `profiles/me`          |
| `PATCH` | `profiles/me`          |

### Eksplorasi Budaya

Public, published only

| Method | Endpoint             |
| ------ | -------------------- |
| `GET`  | `cultures`           |
| `GET`  | `cultures/{slug}`    |
| `GET`  | `culture-categories` |
| `GET`  | `maps/cultures`      |

### Belajar Budaya

GET katalog publik; quiz/progress authenticated dan own

| Method  | Endpoint                |
| ------- | ----------------------- |
| `GET`   | `courses`               |
| `GET`   | `courses/{id}`          |
| `GET`   | `lessons/{id}`          |
| `GET`   | `quizzes/{id}`          |
| `POST`  | `quizzes/{id}/attempts` |
| `GET`   | `learning/progress`     |
| `PATCH` | `lessons/{id}/progress` |

<!-- Sumber: halaman 51 -->

## LAMPIRAN B / API CATALOGUE — REST API v1 — 2

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Program Regenerasi

Katalog publik; application/milestone authenticated dan own

| Method  | Endpoint                                                  |
| ------- | --------------------------------------------------------- |
| `GET`   | `regeneration/programs`                                   |
| `GET`   | `regeneration/programs/{id}`                              |
| `GET`   | `mentors`                                                 |
| `GET`   | `mentors/{id}`                                            |
| `POST`  | `regeneration/programs/{id}/applications`                 |
| `GET`   | `regeneration/applications`                               |
| `GET`   | `regeneration/applications/{id}`                          |
| `PATCH` | `regeneration/applications/{id}/milestones/{milestoneId}` |

### Wisata & Workshop

Katalog publik; booking dan review authenticated/own

| Method | Endpoint                    |
| ------ | --------------------------- |
| `GET`  | `experiences`               |
| `GET`  | `experiences/{id}`          |
| `GET`  | `experiences/{id}/sessions` |
| `POST` | `bookings`                  |
| `GET`  | `bookings`                  |
| `GET`  | `bookings/{id}`             |
| `POST` | `bookings/{id}/reviews`     |

<!-- Sumber: halaman 52 -->

## LAMPIRAN B / API CATALOGUE — REST API v1 — 3

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Portofolio

Public view hanya opt-in; lainnya owner

| Method   | Endpoint               |
| -------- | ---------------------- |
| `GET`    | `portfolio/me`         |
| `GET`    | `portfolio/{userId}`   |
| `POST`   | `portfolio/items`      |
| `PATCH`  | `portfolio/items/{id}` |
| `DELETE` | `portfolio/items/{id}` |

### Asisten AI

Authenticated, quota dan owner

| Method | Endpoint      |
| ------ | ------------- |
| `POST` | `ai/chat`     |
| `GET`  | `ai/usage`    |
| `POST` | `ai/feedback` |

<!-- Sumber: halaman 53 -->

## LAMPIRAN B / API CATALOGUE — REST API v1 — 4

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Supporting

Search/partners public; lainnya authenticated/own

| Method   | Endpoint                     |
| -------- | ---------------------------- |
| `GET`    | `search`                     |
| `GET`    | `bookmarks`                  |
| `POST`   | `bookmarks`                  |
| `DELETE` | `bookmarks/{id}`             |
| `GET`    | `notifications`              |
| `PATCH`  | `notifications/{id}/read`    |
| `PATCH`  | `notifications/read-all`     |
| `POST`   | `bookings/{id}/transactions` |
| `GET`    | `transactions`               |
| `GET`    | `transactions/{id}`          |
| `POST`   | `transactions/{id}/proof`    |
| `POST`   | `files/upload-url`           |
| `GET`    | `partners`                   |

<!-- Sumber: halaman 54 -->

## LAMPIRAN B / API CATALOGUE — REST API v1 — 5

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Dasbor Mitra

Register/verifications untuk pemohon; lainnya verified partner owner/assigned

| Method  | Endpoint                                 |
| ------- | ---------------------------------------- |
| `POST`  | `partner/register`                       |
| `GET`   | `partner/dashboard`                      |
| `PATCH` | `partner/profile`                        |
| `GET`   | `partner/verifications`                  |
| `POST`  | `partner/verifications`                  |
| `GET`   | `partner/programs`                       |
| `POST`  | `partner/programs`                       |
| `PATCH` | `partner/programs/{id}`                  |
| `POST`  | `partner/programs/{id}/sessions`         |
| `PATCH` | `partner/sessions/{id}`                  |
| `GET`   | `partner/applications`                   |
| `POST`  | `partner/applications/{id}/decision`     |
| `POST`  | `partner/milestone-progress/{id}/review` |
| `POST`  | `partner/applications/{id}/evaluations`  |
| `POST`  | `partner/evaluations/{id}/validations`   |
| `GET`   | `partner/bookings`                       |
| `POST`  | `partner/bookings/{id}/attendance`       |
| `POST`  | `partner/transactions/{id}/verify`       |

<!-- Sumber: halaman 55 -->

## LAMPIRAN B / API CATALOGUE — REST API v1 — 6

Seluruh path diawali /api/v1. Operasi HTTP dihitung berdasarkan pasangan method dan path.

### Dasbor Admin

Admin aktif; reautentikasi untuk operasi sensitif

| Method  | Endpoint                              |
| ------- | ------------------------------------- |
| `GET`   | `admin/dashboard`                     |
| `GET`   | `admin/users`                         |
| `PATCH` | `admin/users/{id}/status`             |
| `GET`   | `admin/partners`                      |
| `POST`  | `admin/verifications/{id}/decision`   |
| `GET`   | `admin/cultures`                      |
| `POST`  | `admin/cultures`                      |
| `PATCH` | `admin/cultures/{id}`                 |
| `POST`  | `admin/courses`                       |
| `PATCH` | `admin/courses/{id}`                  |
| `POST`  | `admin/courses/{id}/lessons`          |
| `PATCH` | `admin/lessons/{id}`                  |
| `POST`  | `admin/lessons/{id}/quizzes`          |
| `PATCH` | `admin/quizzes/{id}`                  |
| `GET`   | `admin/programs`                      |
| `POST`  | `admin/programs/{id}/decision`        |
| `PATCH` | `admin/reviews/{id}/status`           |
| `GET`   | `admin/knowledge-sources`             |
| `POST`  | `admin/knowledge-sources`             |
| `PATCH` | `admin/knowledge-sources/{id}`        |
| `POST`  | `admin/knowledge-sources/{id}/ingest` |
| `GET`   | `admin/audit-logs`                    |

<!-- Sumber: halaman 56 -->

## LAMPIRAN B / API CATALOGUE — Payload kritis dan aturan kontrak

Contoh payload skematis; ID aktual harus UUID yang valid.

| Operasi                                      | Request / response                                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| POST bookings                                | session_id: UUID, quantity: integer ≥1; header Idempotency-Key. Response 201: id, quantity, unit_price, total_price, status, expires_at. |
| POST bookings/{id}/transactions              | payment_method, Idempotency-Key; amount diturunkan dari tagihan server. Response 201: id, amount, status.                                |
| POST quizzes/{id}/attempts                   | answers, quiz_version; response 201: score, completed_at, passed; snapshot server-only.                                                  |
| POST regeneration/programs/{id}/applications | motivation; response 201: id, status submitted.                                                                                          |
| POST ai/chat                                 | message, context culture_id/lesson_id opsional, history; streaming answer, source IDs, request_id, status.                               |
| POST ai/feedback                             | request_id UUID, rating 1–5, reason opsional; hanya pemilik.                                                                             |
| POST files/upload-url                        | purpose, filename, content_type, size; response signed URL, object path, expiration; server-generated path.                              |
| PATCH profiles/me                            | full_name, avatar_path, bio, portfolio_visibility, privacy_settings yang diizinkan; role/status ditolak.                                 |

Validasi request dan response terperinci untuk setiap resource dituangkan sebagai OpenAPI 3.1 dan schema Zod saat implementasi. Katalog dan aturan kontrak di atas mengunci baseline; OpenAPI executable belum dibuat.
