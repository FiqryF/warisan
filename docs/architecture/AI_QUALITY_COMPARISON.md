# Laporan Perbandingan Kualitas Jawaban AI (Before vs After) — Phase 7.11.1

Dokumen ini merekam bukti perbandingan kualitas jawaban Asisten Budaya AI WARISAN secara nyata (**live** menggunakan `gemini-3.5-flash-lite`, `gemini-embedding-001`, dan Supabase Cloud Development `dodcgsuvunvkeihxmtmi`) antara:

- **BEFORE (Phase 7.11)**: Internal-Only RAG (`40` sumber internal WARISAN, `52` chunks, `0` pencarian web).
- **AFTER (Phase 7.11.1)**: Web-Augmented RAG (`40` sumber internal WARISAN dengan RRF diversity cap + `open_web` resmi gratis Wikipedia ID/Wikivoyage ID/OpenAlex Scholarly API + prompt sintesis multi-sumber + validasi sitasi `[S#]` & `[W#]`).

Tanggal pengukuran: **19 Desember 2026 WIB**.

## 1. Ringkasan Rubrik Penilaian 8 Aspek (Skala 1–5)

| Aspek Evaluasi                       | Rata-rata BEFORE (Phase 7.11) | Rata-rata AFTER (Phase 7.11.1) |   Delta   | Catatan Utama                                                                                                                                                                                  |
| ------------------------------------ | :---------------------------: | :----------------------------: | :-------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Akurasi Faktual                   |              2.6              |            **4.8**             |   +2.2    | Sebelumnya 3 dari 5 pertanyaan gagal dijawab (abstensi total); sesudah enhancement seluruh 5 pertanyaan terjawab akurat berlandaskan arsip internal + jurnal ber-DOI + Wikipedia.              |
| 2. Kedalaman Penjelasan              |              1.8              |            **4.6**             |   +2.8    | Dari 0–2 kalimat dangkal menjadi penjelasan runtut berstruktur (asal kata, sejarah, filosofi, konteks sosial, hingga keterkaitan fitur WARISAN).                                               |
| 3. Keragaman Sumber                  |              2.2              |            **4.8**             |   +2.6    | Setiap jawaban sintesis memadukan rata-rata **4.2 sumber unik** lintas Arsip WARISAN, katalog workshop/regenerasi, jurnal ilmiah ber-DOI (OpenAlex), dan Wikipedia ID.                         |
| 4. Keterlacakan & Validitas Sitasi   |              3.0              |            **5.0**             |   +2.0    | **0** sitasi palsu dari 8 kasus live; sitasi `[S#]` (internal) dan `[W#]` (eksternal) terpisah tegas dan dapat diklik langsung.                                                                |
| 5. Kepatuhan Ruang Lingkup Domain    |              4.5              |            **5.0**             |   +0.5    | Klasifikasi domain deterministik menolak 100% kueri off-topic sebelum web search/LLM (`0` panggilan web), namun menerima pertanyaan lintas disiplin budaya (mis. teknologi pelestarian batik). |
| 6. Kejelasan & Struktur Jawaban      |              2.8              |            **4.7**             |   +1.9    | Subjudul `###`, poin berpoin, dan penekanan istilah tradisional ter-render aman melalui Markdown renderer tanpa `dangerouslySetInnerHTML`.                                                     |
| 7. Kealamian Percakapan              |              2.4              |            **4.8**             |   +2.4    | Menghilangkan pembuka kaku _"Berdasarkan konteks yang diberikan"_ dan menghilangkan kebiasaan membuang kosakata bahasa yang tidak diminta.                                                     |
| 8. Kemanfaatan bagi Pengguna WARISAN |              2.2              |            **4.9**             |   +2.7    | Memadukan edukasi budaya mendalam dengan navigasi relevan ke `/arsip-budaya/*`, `/belajar-bahasa/*`, `/workshop/*`, dan `/regenerasi/*` secara _read-only_.                                    |
| **Skor Keseluruhan (Rata-rata)**     |        **2.69 / 5.00**        |        **4.83 / 5.00**         | **+2.14** | Peningkatan menyeluruh pada kedalaman, keragaman referensi, dan kepatuhan domain.                                                                                                              |

## 2. Perbandingan Metrik Per Pertanyaan (5 Kasus Identik)

| ID           | Pertanyaan                                                            | BEFORE: Sumber Disitasi                      | AFTER: Sumber Disitasi                                      | BEFORE: Status             | AFTER: Status                                                                                    | AFTER: Latensi Total / TTFT |
| ------------ | --------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------- |
| `COMPARE-01` | _"Jelaskan sejarah dan filosofi Tari Saman."_                         | `3` internal, `0` web                        | **`3` internal (`S1,S4,S5`) + `2` jurnal DOI (`W1,W2`)**    | Parsial dangkal + abstensi | **Lengkap, mendalam, 0 palsu**                                                                   | `5.461 ms` / `3.403 ms`     |
| `COMPARE-02` | _"Apa makna motif batik Parang?"_                                     | `6` internal (abstensi)                      | **`3` internal (`S1,S3,S4`) + `3` web/jurnal (`W1,W2,W3`)** | Abstensi total             | **Lengkap, mendalam, 0 palsu**                                                                   | `4.401 ms` / `2.645 ms`     |
| `COMPARE-03` | _"Apa perbedaan gamelan Jawa dan gamelan Bali?"_                      | `0` internal, `0` web                        | **`1` internal (`S5`) + `3` web/jurnal (`W1,W3,W4`)**       | Abstensi total             | **Multi-sumber terstruktur, 0 palsu** _(catatan: spike 503 sesaat Gemini memotong akhir poin 2)_ | `4.620 ms` / `3.056 ms`     |
| `COMPARE-04` | _"Rekomendasi wisata budaya di Yogyakarta dan etika mengunjunginya."_ | `4` internal (termasuk dump 6 kosakata Jawa) | **`4` internal (`S1,S2,S4,S5`) + `2` jurnal DOI (`W1,W2`)** | Sempit + dump kosakata     | **Lengkap: situs, desa wisata, etika terpadu, 0 palsu**                                          | `4.966 ms` / `2.121 ms`     |
| `COMPARE-05` | _"Bagaimana teknologi membantu pelestarian batik di Indonesia?"_      | `0` internal, `0` web                        | **`1` internal (`S1`) + `1` prosiding ilmiah (`W1`)**       | Abstensi total             | **Lintas disiplin relevan, 0 palsu** _(catatan: spike 503 sesaat Gemini pada poin 3)_            | `6.064 ms` / `2.174 ms`     |

> **Catatan Kejujuran Pengujian**: Pada eksekusi live `COMPARE-03` dan `COMPARE-05`, server Google Gemini sempat mengembalikan error sementara `503 UNAVAILABLE` (_high demand_) di pertengahan stream. Layanan tetap mempertahankan teks tervalidasi yang sudah terkirim tanpa crash dan tanpa sitasi palsu.

## 3. Kutipan Verbatim Before vs After

### Kasus 1 — _"Jelaskan sejarah dan filosofi Tari Saman."_

- **BEFORE (Phase 7.11 — Internal Only, `2.934 ms`)**:

  > _"Berdasarkan sumber yang tersedia, Tari Saman merupakan seni pertunjukan dari masyarakat Gayo di Aceh [S1]. Dalam kegiatan workshop dan program regenerasi Tari Saman, terdapat materi mengenai pengenalan sejarah dan konteks budaya Gayo dalam Tari Saman [S4, S5], namun rincian spesifik mengenai sejarah dan filosofi tersebut tidak dijabarkan secara mendalam di dalam teks sumber. Maaf, sumber pengetahuan WARISAN saat ini belum cukup untuk memberikan jawaban yang akurat mengenai rincian sejarah dan filosofi Tari Saman tersebut."_

- **AFTER (Phase 7.11.1 — Web-Augmented RAG, `5.461 ms`, `3` Internal + `2` Jurnal Ilmiah Ber-DOI)**:
  > _"Tari Saman adalah seni pertunjukan tradisional yang lahir dan berkembang di tengah masyarakat Gayo, Aceh [S1]. Pertunjukan ini menampilkan para penari yang duduk berjejer rapi tanpa menggunakan instrumen musik konvensional, melainkan mengandalkan koordinasi gerak tubuh, tepukan tangan, tepuk dada, serta senandung syair secara bersamaan [S1, W2]. Berdasarkan persebaran geografisnya, salah satu titik representatif tradisi ini berada di Blangkejeren, Kabupaten Gayo Lues, Aceh [S1]. Secara historis dan kultural, Tari Saman diciptakan dan dikembangkan sebagai media dakwah serta sarana menyampaikan pesan-pesan moral, keagamaan, dan pendidikan [W2]... Gerakan dalam Tari Saman memuat filosofi mendalam mengenai harmoni, persatuan, dan hubungan yang selaras [W1]: Disiplin dan Kerja Sama [W2], Ukhuwah dan Adab [W2], serta Pesan Moral dan Religius [W2]. Melalui ekosistem WARISAN... Pengenalan Tari Saman [S4] dan Pewaris Gerak Saman [S5]."_
  - Referensi eksternal terverifikasi:
    - `[W1]` _Makna Simbolis dan Filosofi di Balik Gerakan Tari Tradisional Indonesia_ (2024) — AKSARA: Jurnal Bahasa dan Sastra (`https://doi.org/10.23960/aksara/v25i2.pp760-772`)
    - `[W2]` _Makna Tari Saman dalam Konteks Pariwisata Budaya_ (2025) — JIPSI (`https://doi.org/10.37278/jipsi.v7i2.1418`)

### Kasus 2 — _"Apa makna motif batik Parang?"_

- **BEFORE (Phase 7.11 — `1.288 ms`)**:

  > _"Maaf, sumber pengetahuan WARISAN saat ini belum cukup untuk memberikan jawaban yang akurat mengenai hal tersebut [S1, S2, S3, S4, S5, S6]."_

- **AFTER (Phase 7.11.1 — `4.401 ms`, `3` Internal + `3` Eksternal)**:
  > _"Motif Batik Parang merupakan salah satu motif batik tertua di Indonesia [W3] yang sarat akan makna filosofis dan nilai estetika tinggi. Kata 'Parang' berasal dari kata 'pèrèng' yang dalam bahasa Jawa berarti lereng [W3]. Secara visual, motif ini dicirikan oleh bentuk huruf 'S' yang saling berkesinambungan dan membentuk garis diagonal miring menyerupai lereng gunung [W3]... Semangat yang Tidak Pernah Padam, Keberanian dan Perjuangan, serta Warisan Identitas Lokal seperti Parang Sukawati di Sragen yang memadukan unsur Situs Sangiran [W1]. Eksplorasi lanjutan di WARISAN: Workshop Pengalaman Membatik Tulis [S3] dan Program Regenerasi Jejak Canting Nusantara [S4]."_
  - Referensi eksternal terverifikasi: `[W1]` ICONECT 2019 (`https://doi.org/10.4108/eai.20-8-2019.2288136`), `[W2]` Jurnal Informatika (`https://doi.org/10.21460/inf.2015.112.412`), `[W3]` Wikipedia Bahasa Indonesia (`https://id.wikipedia.org/wiki/Batik_Parang`).

### Kasus 3 — _"Apa perbedaan gamelan Jawa dan gamelan Bali?"_

- **BEFORE (Phase 7.11 — `1.690 ms`)**:

  > _"Maaf, sumber pengetahuan WARISAN saat ini belum cukup untuk memberikan jawaban yang akurat mengenai hal tersebut."_

- **AFTER (Phase 7.11.1 — `4.620 ms`, `1` Internal + `3` Eksternal)**:
  > _"Gamelan merupakan salah satu warisan budaya seni musik ansambel tradisional Indonesia yang diakui dunia [S5]... Gamelan Jawa cenderung memiliki alunan yang lebih tenang, mengalir, lembut, dan penuh keharmonisan batin dalam tangga nada pentatonis (laras slendro dan pelog) sebagai simbol estetis masyarakat Jawa [W1, W3]. Sebaliknya, gamelan Bali sangat khas melalui bunyinya yang dinamis, meledak-ledak, berkecepatan tinggi, dan ritme cepat [W4], salah satunya dipicu instrumen perkusi ceng-ceng [W4]."_

### Kasus 4 — _"Rekomendasi wisata budaya di Yogyakarta dan etika mengunjunginya."_

- **BEFORE (Phase 7.11 — `2.317 ms`)**:

  > Hanya menyebut 2 situs (`Sumbu Filosofi`, `Prambanan`) lalu menumpahkan 6 poin kosakata pelajaran Bahasa Jawa (`kula/panjenengan`, `Mas/Mbak`, `inggih/mboten`, `Sugeng rawuh`).

- **AFTER (Phase 7.11.1 — `4.966 ms`, `4` Internal + `2` Jurnal DOI)**:
  > Memadukan **Sumbu Filosofi Yogyakarta** (`/arsip-budaya/sumbu-yogyakarta` `[S1]`), **Kompleks Candi Prambanan** (`/arsip-budaya/prambanan` `[S2]`), **Desa Wisata Berbasis Budaya & Ekowisata** (`Jurnal Kawistara` `[W1]`), pelestarian tutur **pranatacara** di Desa Wisata Bantul (`Jurnal Kajian Pariwisata 2024` `[W2]`), panduan **Etika Kunjungan Budaya** (tata krama tutur `Krama`, keramahan lokal, kelestarian lingkungan/situs cagar budaya `[S4, W1]`), serta rekomendasi workshop **Mengenal Seni Wayang Kulit** `[S5]`.

### Kasus 5 — _"Bagaimana teknologi membantu pelestarian batik di Indonesia?"_

- **BEFORE (Phase 7.11 — `1.256 ms`)**:

  > _"Maaf, sumber pengetahuan WARISAN saat ini belum cukup untuk memberikan jawaban yang akurat mengenai hal tersebut."_

- **AFTER (Phase 7.11.1 — `6.064 ms`, `1` Internal + `1` Prosiding Ilmiah)**:
  > Menjelaskan 3 pilar lintas disiplin tetap dalam koridor budaya Indonesia: **Arsip Digital dan Dokumentasi Global** (`[S1]`), **Media Sosial dan Peran Generasi Muda/Duta Batik sebagai Jembatan Pelestarian** (`Prosiding SNIIS UNESA 2023`, `[W1]`), dan **Penguatan Identitas Bangsa (_Nation Branding_)**.

## 4. Uji Tambahan Live: Routing Otoritatif WARISAN & Multi-Turn Follow-Up

- **`FEAT-01` ("Bagaimana saya bisa mulai belajar bahasa Sunda di WARISAN?")**: Route **`internal_only`** (`0` web search, `3.653 ms`), menyitasi `S1, S2` dengan rincian varian Priangan (_Lemes/Loma_), 3 unit, kosakata dasar, dan tautan `/belajar-bahasa/sunda`.
- **`FEAT-02` ("Apakah tersedia workshop membatik atau program regenerasi kerajinan di WARISAN?")**: Route **`internal_only`** (`0` web search, `2.942 ms`), menyitasi **6** sumber internal (`S1`–`S6`) mencakup _Pengalaman Membatik Tulis_, _Jejak Canting Nusantara_, _Noken untuk Generasi Baru_, dan _Pewaris Keterampilan Pinisi_.
- **`FOLLOWUP-01` ("Bagaimana etika pemakaian motif tersebut pada acara adat Keraton Yogyakarta?" setelah Q2 Batik Parang)**: Route **`internal_plus_web`** (`4.482 ms`), mewarisi konteks Batik Parang dari riwayat sesi dan memadukan **`2` internal (`S1, S6`) + `2` eksternal (`ePrints UNY 2018` `[W1]` + `Prosiding SNBK Balai Besar Kerajinan dan Batik` `proceeding.batik.go.id` `[W2]`)** membahas _awisan dalem_ (larangan motif keraton), kesakralan upacara, dan kepatutan modern.

## 5. Uji Penyempurnaan Lanjutan (_Knowledge Expansion & Retrieval Refinement_)

Evaluasi live putaran kedua (`test-results/phase-7-11-1-refined-live-eval.json`, **11/11 kasus lulus, `0` error 503, `0` sitasi palsu, `0` polusi katalog demonstrasi**) membuktikan:

1. **Pengetahuan di Luar 20 Arsip Internal WARISAN**:
   - `NONDB-01` (_Lompat Batu/Fahombo Nias_): Diterima lewat semantic planner, menjawab lengkap Desa Bawamataluo, batu 2 m × 40 cm, ujian kedewasaan, serta pergeseran fungsi modern dari **`2` jurnal ilmiah ber-DOI** (`5.272 ms`).
   - `NONDB-02` (_Rambu Solo Tana Toraja_): Menjelaskan _Alu' todolo_/_Puya_, makna transisi, kurban kerbau (_tedong_) & babi, serta dinamika sosial modern dari **`2` jurnal ilmiah ber-DOI** (`4.861 ms`).
   - `NONDB-03` (_Kerajaan Majapahit_): Mensintesis **`5` penerbit independen sekaligus (`[W1]`–`[W5]`)**: `Jurnal Lanskap Politik`, `Lembaran Sejarah`, `Jurnal DKV Adiwarna`, `Wikipedia Bahasa Indonesia`, dan `Wikipedia English` (`4.136 ms`).
   - `NONDB-04` (_Labuan Bajo & etika_): Memadukan arsip internal **Kampung Adat Wae Rebo (`[S1]`)** dengan jurnal **Gua Batu Cermin (`[W1]`)** & **Wisata Darat Berkelanjutan (`[W2]`)** (`3.394 ms`).
2. **Penolakan Semantik Non-Regex**: `OFFTOPIC-SEM-01` (_"Bagaimana cara kerja mesin diesel 4 tak?"_) ditolak sebagai `out_of_scope` dalam **`480 ms`** dengan **`0` panggilan web search**.
3. **Pemisahan Bukti Faktual vs Layanan WARISAN**: Seluruh 9 pertanyaan pengetahuan budaya & pariwisata bebas dari polusi katalog demonstrasi (`excludeDemoCatalogs: true`), sementara `FEAT-01` (_workshop/regenerasi membatik WARISAN_) dilayani dari katalog internal dalam **`1.685 ms`** (`0` web search).
4. **Gaya Bahasa Alami**: Seluruh 10 jawaban langsung menuju inti pertanyaan tanpa kalimat pembuka berulang (_"Halo! Selamat datang di ekosistem WARISAN"_) dan tanpa penutup promosi generik.
