# Partner Competency Validation Policy (Phase 7.13.8)

## 1. Alur Cultural Regeneration Loop

1. **Pendaftaran & Seleksi**: Peserta mendaftar Program Regenerasi; Mitra meninjau motivasi dan menerima/menolak dengan perlindungan kapasitas atomik (`guard_application`).
2. **Progresi Milestone**: Peserta mengirim bukti praktik pada setiap milestone; mentor yang ditugaskan meninjau, meminta revisi, atau menyetujui (`milestone_progress`).
3. **Evaluasi Mentor**: Setelah seluruh milestone disetujui, mentor mencatat skor, umpan balik, dan hasil evaluasi (`skill_evaluations`) dengan penegakan RLS `assigned_evaluation` (`mentor_id = auth.uid()` dan `my_mentored_application`).
4. **Validasi Kompetensi**: Mentor menerbitkan catatan validasi keterampilan (`skill_validations`) yang terkait dengan evaluasi sah tersebut (`mentor_validates` RLS).

## 2. Batasan & Integrasi Portofolio (Phase 7.10)

- Kompetensi tervalidasi otomatis terbaca pada kategori **Keterampilan Tervalidasi** di Portofolio Kompetensi peserta (`/profil/portofolio`).
- Visibilitas publik portofolio tetap dikendalikan sepenuhnya oleh peserta (default `private`).
- Kehadiran Workshop (`bookings.status = 'completed'`) dicatat sebagai **Partisipasi Budaya**, **bukan** kompetensi regenerasi tervalidasi.
- Tidak ada penilaian AI otomatis dan tidak ada klaim sertifikasi profesional formal di luar lingkup WARISAN.
