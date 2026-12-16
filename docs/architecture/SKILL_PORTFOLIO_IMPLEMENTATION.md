# Implementasi Portofolio Keterampilan Budaya (Phase 7.10)

Dokumen ini mendokumentasikan arsitektur implementasi **Portofolio Keterampilan Budaya & Pencapaian** pada aplikasi **WARISAN** (Phase 7.10) sesuai [PRD](../planning/PRD.md), [SDD](SDD.md), [DD-013](DESIGN_DECISIONS.md#dd-013), [DD-015](DESIGN_DECISIONS.md#dd-015), [DD-016](DESIGN_DECISIONS.md#dd-016), [DD-017](DESIGN_DECISIONS.md#dd-017), dan [DD-018](DESIGN_DECISIONS.md#dd-018).

## 1. Pemanfaatan Ulang Skema & Nol Migrasi Baru

Phase 7.10 tidak memerlukan migrasi SQL, perubahan RLS, ataupun perubahan bucket Storage baru. Seluruh kemampuan dibangun di atas entitas tervalidasi Phase 7.2–7.9:

| Kategori / Kemampuan                        | Entitas Sumber Otoritatif                                                                                 | Aturan Akses & Keamanan                                                                                                           |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Identitas & Visibilitas Portofolio          | `public.profiles` (`portfolio_visibility`, `privacy_settings`, `bio`, `full_name`)                        | Default `private`; pemilik memperbarui lewat RLS `own_profile`                                                                    |
| Kategori A — Keterampilan Tervalidasi       | `public.skill_validations` → `public.skill_evaluations` → `public.skills` → `public.program_applications` | Hanya `status = 'valid'`, `result = 'competent'`, `application.status = 'completed'`; `INSERT` dibatasi RLS `mentor_validates`    |
| Kategori B — Karya Budaya (`Karya Mandiri`) | `public.portfolio_items` (`user_id`, `culture_id`, `title`, `description`, `media_path`, `visibility`)    | CRUD pemilik via RLS `owner_portfolio`; `media_path` dilindungi column-grant dan signed URL 5 menit                               |
| Media Karya Privat                          | Bucket privat `portfolio-media` (10 MB; JPG/PNG/WebP/PDF)                                                 | Jalur `<userId>/pf_<id>.<ext>` dihasilkan server; penghapusan menjaga objek yang masih dirujuk `milestone_progress.evidence_path` |
| Kategori C — Pencapaian Pembelajaran        | `readUserLearningOverview` (Phase 7.7 — `courses`, `learning_progress`, `quiz_attempts`)                  | Mempertahankan DD-015; tidak membuat tabel XP/streak duplikat; kunci jawaban tetap terlindungi                                    |
| Kategori D — Partisipasi Budaya             | `listUserWorkshopBookings` (Phase 7.9 — `bookings`, `workshop_tickets`)                                   | Hanya menghitung kehadiran nyata (`completed` / `ticket.used`); tanpa kredensial pembayaran atau token QR                         |

## 2. Arsitektur Modul (`src/features/portfolio`)

- [schemas.ts](../../src/features/portfolio/schemas.ts) — Validasi Zod v4 ketat (`z.strictObject` menolak manipulasi status seperti `verified`, `competent`, `validated_by`, `validation_status`, `user_id`; validasi batas ukuran 10 MB dan MIME/jalur media).
- [engine.ts](../../src/features/portfolio/engine.ts) — Logika domain murni: enkoding/ekstraksi metadata karya, generator jalur aman `buildSafePortfolioObjectPath`, validasi kepemilikan jalur anti path-traversal, pencocokan ekstensi–MIME, deduplikasi keterampilan tervalidasi, perhitungan statistik otoritatif tanpa penghitungan ganda, serta proyeksi aman portofolio publik `projectPublicPortfolio`.
- [server/api.ts](../../src/features/portfolio/server/api.ts) — Pemeriksaan autentikasi/peran `user`, proteksi Origin CSRF pada mutasi, batas body 16 KiB, serta `Cache-Control: private, no-store` (pribadi) dan `no-store` (publik).
- [server/catalogue.ts](../../src/features/portfolio/server/catalogue.ts) — Agregasi lintas modul (`readPersonalPortfolio`, `readPublicPortfolioByUserId`, `readUserPortfolioPreview`), CRUD `portfolio_items` berbasis RLS pemilik, pembuatan signed upload/read URL `portfolio-media`, pembersihan media aman yang melindungi bukti regenerasi, serta pembaruan visibilitas opt-in.

## 3. Kontrak REST API & OpenAPI 3.1

Delapan operasi REST baru terdokumentasi dan tervalidasi pada [portfolio.openapi.yaml](../api/portfolio.openapi.yaml) (total **53 operasi OpenAPI 3.1** WARISAN):

- `GET /api/v1/portfolio/me`
- `PATCH /api/v1/portfolio/visibility`
- `POST /api/v1/portfolio/media/upload-url`
- `POST /api/v1/portfolio/items`
- `GET /api/v1/portfolio/items/[id]`, `PATCH /api/v1/portfolio/items/[id]`, `DELETE /api/v1/portfolio/items/[id]`
- `GET /api/v1/portfolio/[userId]` (proyeksi publik opt-in; `404` bila privat)

## 4. Rute Frontend & Integrasi Lintas Fitur

- `/profil/portofolio` ([page.tsx](<../../src/app/(protected)/profil/portofolio/page.tsx>), [portfolio-workspace.tsx](../../src/features/portfolio/components/portfolio-workspace.tsx), [portfolio-work-form.tsx](../../src/features/portfolio/components/portfolio-work-form.tsx)) — Ruang portofolio pribadi dengan ringkasan statistik, navigasi bagian, galeri & form CRUD Karya Budaya + unggah media, detail keterampilan tervalidasi, pencapaian belajar, partisipasi workshop, dan kontrol privasi/publikasi opt-in.
- `/portofolio/[userId]` ([page.tsx](<../../src/app/(public)/(discovery)/portofolio/[userId]/page.tsx>), [not-found.tsx](<../../src/app/(public)/(discovery)/portofolio/[userId]/not-found.tsx>)) — Halaman publik hanya-baca (`force-dynamic`) untuk portofolio opt-in dengan 4 penafian transparansi; mengembalikan `404` bila privat atau publikasi dicabut.
- Integrasi lintas fitur pada `/beranda`, `/profil`, `/regenerasi/aplikasi/[applicationId]` (CTA saat status `completed`), `/belajar-bahasa`, dan `/aktivitas`.
