# Partner Dashboard Implementation (Phase 7.13)

> **Status**: Implemented & Verified (Phase 7.13 — Partner Dashboard)  
> **Arsitektur**: Modular Monolith (Next.js App Router, TypeScript strict, Supabase PostgreSQL, RLS, Audit Trail)  
> **Skema Database**: Memanfaatkan 100% tabel, constraint, trigger, kebijakan RLS, dan bucket Storage existing (0 migrasi destruktif / 0 tabel baru).

## 1. Peta 10 Kelompok Fitur Partner Dashboard

| Sub-lingkup | Fitur                             | Rute UI (`/mitra/...`) | Endpoint REST API (`/api/v1/partner/...`)                                                                                                                 |
| ----------- | --------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **7.13.1**  | Ringkasan Dasbor Mitra            | `/mitra`               | `GET /overview`                                                                                                                                           |
| **7.13.2**  | Profil & Verifikasi Mitra         | `/mitra/profil`        | `GET/PATCH /profile`                                                                                                                                      |
| **7.13.3**  | Pengelolaan Konten Budaya         | `/mitra/konten-budaya` | `GET/POST /cultures`, `PATCH /cultures/[id]`                                                                                                              |
| **7.13.4**  | Pengelolaan Materi Pembelajaran   | `/mitra/pembelajaran`  | `GET/POST /learning`, `PATCH /learning/[id]`                                                                                                              |
| **7.13.5**  | Pengelolaan Program Regenerasi    | `/mitra/regenerasi`    | `GET/POST /programs?type=regeneration`, `PATCH /programs/[id]`, `POST /programs/[id]/milestones`, `GET /applications`, `POST /applications/[id]/decision` |
| **7.13.6**  | Pengelolaan Workshop & Check-in   | `/mitra/workshop`      | `GET/POST /programs?type=experience`, `PATCH /programs/[id]`, `POST/PATCH /programs/[id]/sessions`, `GET /workshops`, `POST /workshops/checkin`           |
| **7.13.7**  | Pusat Pengelolaan Peserta         | `/mitra/peserta`       | Terintegrasi pada `/applications` & `/workshops`                                                                                                          |
| **7.13.8**  | Evaluasi & Validasi Kompetensi    | `/mitra/evaluasi`      | `POST /milestone-progress/[id]/review`, `POST /applications/[id]/evaluations`                                                                             |
| **7.13.9**  | Transaksi & Penghasilan (Sandbox) | `/mitra/transaksi`     | `GET /transactions`                                                                                                                                       |
| **7.13.10** | Statistik & Dampak Pelestarian    | `/mitra/statistik`     | `GET /statistics`                                                                                                                                         |
| —           | Notifikasi Mitra                  | `/mitra/notifikasi`    | Menggunakan `/api/v1/notifications` existing                                                                                                              |

## 2. Navigasi & Shell Mitra

- **Desktop**: Sidebar berbasis rute (`PartnerDashboardLayout` pada [`src/components/navigation/partner-navigation.tsx`](../../src/components/navigation/partner-navigation.tsx)) dengan kelompok _Operasional Mitra_ dan _Laporan & Akun_, tombol lipat sidebar, lonceng `<NotificationBellMenu />`, serta dropdown akun & logout.
- **Mobile**: Navigasi bawah 5 menu (_Beranda_, _Program_, _Workshop_, _Peserta_, _Lainnya_) dengan dialog sheet untuk seluruh halaman pengelolaan lainnya.
- Seluruh rute di bawah `/mitra/*` dilindungi server-side oleh `requirePageAccount("partner")` pada [`src/app/mitra/layout.tsx`](../../src/app/mitra/layout.tsx).

## 3. Integrasi Lintas Fitur

- Perubahan profil mitra pada `/mitra/profil` langsung tersinkronisasi ke halaman publik `/pelaku-budaya/[id]`.
- Draf konten budaya, materi pembelajaran, program regenerasi, dan workshop berstatus `draft`/`pending_review` **tidak pernah muncul** di Arsip Budaya publik, Peta publik, Global Search, maupun Knowledge Base AI.
- Perubahan jadwal sesi workshop memicu notifikasi nyata ke peserta aktif via `createSystemNotification`.
- Evaluasi mentor & validasi kompetensi pada `/mitra/evaluasi` terintegrasi langsung dengan Portofolio Kompetensi Phase 7.10.
- Seluruh operasi mutasi Mitra tercatat pada `public.audit_logs`.
