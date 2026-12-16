# Strategi Dataset & Skenario Demonstrasi Portofolio Keterampilan (Phase 7.10)

Portofolio Keterampilan Budaya di WARISAN 100% berbasis basis data dan **tidak pernah menyisipkan pencapaian palsu ke akun pengguna nyata**.

## 1. Katalog Keterampilan Budaya yang Dipakai Ulang (8 Keterampilan Terkurasi)

Phase 7.10 memakai ulang seluruh **8 catatan keterampilan** yang sudah tersimpan di `public.skills` dari Phase 7.8 (terkait 8 budaya terbit dan 8 program regenerasi demonstrasi):

1. Angklung (_Pewaris Nada Angklung_)
2. Batik (_Jejak Canting Nusantara_)
3. Wayang (_Generasi Dalang Muda_)
4. Tari Saman (_Pewaris Gerak Saman_)
5. Pengetahuan Komunitas Wae Rebo (_Merawat Tradisi Komunitas Wae Rebo_)
6. Pinisi (_Pewaris Keterampilan Pinisi_)
7. Noken (_Noken untuk Generasi Baru_)
8. Gamelan Bali (_Harmoni Gamelan Bali_)

## 2. Tiga Skenario Demonstrasi Terisolasi

Pengujian dan demonstrasi Phase 7.10 memakai akun uji sintetis terisolasi (tidak mengubah akun pemilik proyek ataupun akun resmi lainnya) untuk memvalidasi:

- **Skenario A — Peserta Regenerasi**: Menuntaskan seluruh milestone Program Regenerasi, memperoleh evaluasi `competent` dari mentor berwenang, dan menampilkan **Keterampilan Tervalidasi** beserta pemisahan tegas dari sertifikasi resmi negara.
- **Skenario B — Pembelajar Bahasa Daerah**: Menampilkan progres aktual pelajaran, unit, XP, streak WIB, dan lencana dari modul Phase 7.7 (`DD-015`) tanpa mengubah aturan kuis dan tanpa mengklaim kefasihan formal.
- **Skenario C — Peserta Workshop & Kreator Budaya**: Menampilkan **Partisipasi Terverifikasi** hanya untuk workshop dengan check-in nyata (mengecualikan reservasi belum bayar / belum check-in), serta karya mandiri (`Karya Mandiri`) seperti _Latihan Pola Batik Tulis_ beserta unggahan media aman ke `portfolio-media`.

## 3. Kebersihan Fixture

Seluruh akun sintetis dan berkas uji pada `scripts/verify-portfolio-live.mjs` dibersihkan otomatis setelah pengujian selesai sehingga `0` akun sementara dan `0` berkas uji tertinggal di Supabase Cloud Development.
