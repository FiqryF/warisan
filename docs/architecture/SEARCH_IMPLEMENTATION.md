# Global Search & Filter Implementation (Phase 7.12.3)

## 1. Tujuan & Cakupan

Halaman `/pencarian` dan endpoint `GET /api/v1/search` menyediakan pencarian lintas fitur berbasis database nyata pada konten publik terbit WARISAN:

1. **Arsip Budaya** (`cultures.status = 'published'`)
2. **Program Regenerasi** (`programs.type = 'regeneration'`, `status = 'published'`, mitra `verified`)
3. **Workshop Budaya** (`programs.type = 'experience'`, `status = 'published'`, mitra `verified`)
4. **Pelaku Budaya** (`partners.status = 'verified'`)
5. **Kursus Bahasa Daerah** (`courses.status = 'published'`)

## 2. Parameter Kueri & Penyaringan

| Parameter           | Nilai Valid                                                                | Keterangan                                                                                                 |
| ------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `q`                 | string (maks 120 karakter)                                                 | Kata kunci dinormalisasi (`normalizeSearchQuery`); dicocokkan pada judul, ringkasan, wilayah, dan keahlian |
| `category`          | `all`, `culture`, `regeneration`, `workshop`, `partner`, `course`          | Tab kategori lintas fitur                                                                                  |
| `region`            | string (opsional)                                                          | Filter wilayah/provinsi dari facet database aktual                                                         |
| `culture_category`  | string (opsional)                                                          | Filter slug kategori budaya dari `culture_categories`                                                      |
| `price_type`        | `all`, `free`, `paid`                                                      | Filter gratis vs berbayar untuk workshop                                                                   |
| `partner_type`      | string (opsional)                                                          | Filter jenis pelaku budaya (`sanggar`, `komunitas`, `mentor`, dll.)                                        |
| `sort`              | `relevance`, `newest`, `price_asc`, `price_desc`, `nearest`, `rating_desc` | Pengurutan hasil                                                                                           |
| `page`, `page_size` | integer (`page >= 1`, `1..24`)                                             | Paginasi respons                                                                                           |

## 3. Keamanan & Isolasi Konten

- Seluruh query secara eksplisit memfilter `status = 'published'` (atau `partners.status = 'verified'`).
- Konten berstatus `draft`, `pending`, `rejected`, `archived`, data privat pengguna, transaksi, dan dokumen mitra tidak pernah masuk ke indeks hasil pencarian.
- State filter disinkronkan dengan URL query string (`/pencarian?q=...&category=...`) agar dapat dibagikan dan dipertahankan saat refresh.
- Pada viewport mobile (< 1024 px), kontrol filter disediakan dalam panel lipat (`<details>`) agar hemat ruang dan bebas overflow horizontal.
