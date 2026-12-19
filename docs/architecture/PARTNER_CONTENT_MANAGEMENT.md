# Partner Content & Learning Management (Phase 7.13.3 & 7.13.4)

## 1. Pengelolaan Konten Budaya (`/mitra/konten-budaya`)

- Mitra terverifikasi dapat membuat draf catatan budaya (`cultures`), lokasi geografis (`culture_locations`), dan referensi sumber (`culture_sources`).
- **Validasi Koordinat & Sumber**:
  - Rentang koordinat dibatasi pada wilayah Indonesia (`latitude: -11..6`, `longitude: 95..141`).
  - URL referensi wajib berprotokol `http://` atau `https://` dengan judul dan penerbit yang jelas.
- **Alur Publikasi**:
  - Setiap konten baru disimpan dengan `status = 'draft'` (lokasi & sumber berstatus `private` / `pending`).
  - Mitra dapat mengajukan moderasi (`draft` → `pending_review`) atau mengarsipkan (`archived`), tetapi **tidak dapat memublikasikan langsung** (`published` khusus Admin Phase 7.14).
  - Status prioritas regenerasi tetap **`Belum dinilai (DD-014)`**; tidak ada skor risiko otomatis atau fiktif.
  - Konten berstatus `draft` dan `pending_review` tidak tampil di Arsip Budaya publik, Peta publik, Global Search, maupun AI Knowledge Base.

## 2. Pengelolaan Materi Pembelajaran (`/mitra/pembelajaran`)

- Memanfaatkan struktur existing Phase 7.7 (`courses` → `lessons` → `quizzes`).
- **Validasi Editor**: Setiap draf kursus menyertakan pelajaran awal dan minimal 1 soal pilihan ganda dengan pilihan valid, `correct_index` berada dalam rentang pilihan, dan penjelasan jawaban.
- **Perlindungan Progres & Kunci Jawaban**:
  - Materi baru mulai dari `status = 'draft'` dan mengikuti moderasi (`pending_review`).
  - Perubahan draf tidak pernah menghapus `learning_progress` atau `quiz_attempts` peserta existing dan tidak mengubah aturan XP/streak (DD-015).
  - Kunci jawaban kuis tetap tersimpan di server tanpa terekspos melalui API publik pengguna.
