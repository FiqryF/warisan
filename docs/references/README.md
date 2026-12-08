# Arsip sumber dan catatan sinkronisasi

| Sumber asli                                     | Salinan di repositori                               | Peran                                                                         |
| ----------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| Research & Problem Validation WARIS PHASE 1.pdf | [PDF Phase 01](research-and-problem-validation.pdf) | Latar belakang riset dan validasi masalah, 10 halaman.                        |
| Competitor Analysis WARIS PHASE 2.pdf           | [PDF Phase 02](competitor-analysis.pdf)             | Analisis kompetitor, 7 halaman.                                               |
| Novelty & Value Proposition WARIS PHASE 3.pdf   | [PDF Phase 03](novelty-and-value-proposition.pdf)   | Strategi dan proposisi nilai, 8 halaman.                                      |
| Product Planning & PRD WARIS PHASE 4.pdf        | [PRD.pdf](PRD.pdf)                                  | PRD v1.1, 3 Desember 2026, 13 halaman. §14–14.1 memuat sumber BMC.            |
| System Design WARIS Phase 5.pdf                 | [SDD.pdf](SDD.pdf)                                  | SDD Final Design Baseline v1.2, 6 Desember 2026, 56 halaman.                  |
| WARISAN_Physical_ERD.dbml                       | [database.dbml](../architecture/database.dbml)      | Acuan fisik, baseline 6 Desember 2026.                                        |
| WARISAN Entity Relationship Diagram.png         | [ERD.png](../architecture/ERD.png)                  | Diagram ringkas untuk referensi visual.                                       |
| WARISAN_Landing_Page_Revisi.html                | [landing-page.html](../design/landing-page.html)    | Prototipe revisi untuk panduan visual, dengan data contoh dan aset eksternal. |

[PRD](../planning/PRD.md) dan [SDD](../architecture/SDD.md) memuat hasil konversi Markdown dengan penanda halaman sumber. [BMC](../planning/BMC.md) adalah referensi resmi model bisnis yang diekstrak dari [PRD halaman 10–11](PRD.pdf#page=10). Arsip PRD menjadi rujukan PDF untuk BMC.

## Catatan historis dan keputusan final

Keputusan di bawah mengacu pada [keputusan desain Phase 7.1](../architecture/DESIGN_DECISIONS.md).

- **Status PRD.** PRD v1.1 adalah baseline produk yang disetujui. Label “Ready for Review” pada sampul adalah catatan historis. Target dan simulasi keuangan mempertahankan konteks sumber.
- **Label versi SDD.** Final v1.2 adalah baseline teknis otoritatif. Tabel finalisasi di §14, hlm. 27, memuat label historis “Baseline v1.1”.
- **Pembayaran.** Opsi payment gateway pada PRD §10, hlm. 6, merupakan pertimbangan pengembangan mendatang. MVP menggunakan pengajuan dan verifikasi manual. Konfirmasi transaksi mensyaratkan dana benar-benar diterima.
- **ERD dan relasi.** SDD §05, hlm. 8, menyatakan sebagian garis pada ERD ringkas kurang akurat dan kardinalitas tidak ditampilkan. DBML menetapkan 34 tabel aplikasi dan 51 relasi internal. Gunakan DBML untuk struktur fisik dan gunakan ERD untuk navigasi visual.
- **API.** SDD menyertakan 94 operasi REST yang direncanakan pada Lampiran B, hlm. 50–55. Kontrak OpenAPI yang dapat dijalankan dikembangkan bertahap seiring implementasi API. Katalog Markdown mempertahankan pasangan method dan path dari sumber.
- **Skema pembanding.** Downloads juga memuat `WARISAN_34_tables.dbml` dengan 34 tabel dan satu deklarasi relasi, serta dua render ERD fisik tambahan. Referensi repo memakai DBML fisik yang dilampirkan dan disebut langsung oleh SDD, serta ERD ringkas yang dilampirkan. Berkas pembanding tetap berada di lokasi asal.
