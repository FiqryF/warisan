# Kebijakan Moderasi Konten, Kegiatan, Kompetensi & Ulasan (Phase 7.14.4–7.14.8)

## 1. Mesin Transisi Publikasi (`guard_publication`)

Seluruh entitas berstatus publikasi (`cultures`, `culture_locations`, `courses`, `lessons`, `programs`, `knowledge_sources`) mematuhi transisi status yang ditegakkan di server dan trigger PostgreSQL `warisan_private.guard_publication()`:

- `draft` -> `pending_review` -> `published` atau `rejected`
- `rejected` -> `draft` (revisi ulang)
- `published` -> `archived` (arsip non-destruktif)
- Transisi ilegal (misalnya `archived` langsung ke `published`) ditolak dengan status `409 INVALID_TRANSITION`.

## 2. Aturan Per Domain

### A. Arsip Budaya (`/admin/budaya`)

- Publikasi budaya mewajibkan minimal **1 sumber referensi** pada `culture_sources`.
- Saat disetujui (`publish`), sumber `pending` diverifikasi (`verified`, `access_level = 'public'`) dan lokasi terkait yang berstatus `draft`/`pending_review` turut dipublikasikan agar tampil di Peta Budaya Leaflet tanpa melanggar trigger `guard_evidence`.
- Data publikasi existing (20 budaya, 13 lokasi, 33 sumber) serta catatan asesmen regenerasi (DD-014) tetap terjaga.

### B. Materi Pembelajaran (`/admin/pembelajaran`)

- Moderasi kursus (`courses`) men cascading publikasi secara aman ke pelajaran anak (`lessons`).
- **Larangan Mutasi Progres:** moderasi kursus tidak pernah menghapus atau mengubah `learning_progress` maupun `quiz_attempts` peserta.

### C. Program Regenerasi & Workshop (`/admin/kegiatan`)

- Mendukung `programs.type = 'regeneration'` (Program Regenerasi) dan `programs.type = 'experience'` (Workshop).
- Keputusan moderasi mengirimkan notifikasi otomatis kepada pemilik mitra terkait dan dicatat pada `audit_logs`.

### D. Evaluasi & Kompetensi (`/admin/kompetensi`)

- Pemantauan terhadap hasil `skill_evaluations` dan `skill_validations`.
- Intervensi korektif Admin (misalnya pencabutan `revoked` atau pemulihan `verified`) wajib menyertakan **reautentikasi kata sandi Admin** dan **alasan administratif**, serta dicatat permanen pada `audit_logs`.

### E. Ulasan & Laporan (`/admin/ulasan`)

- Admin hanya dapat mengubah visibilitas status moderasi ulasan (`published`, `hidden`, `flagged`).
- **Integritas Suara Pengguna:** Admin tidak dapat mengedit isi teks ulasan maupun rating milik pengguna.
