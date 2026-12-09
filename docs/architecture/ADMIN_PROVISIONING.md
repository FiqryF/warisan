# Provisioning administrator resmi WARISAN

Identitas resmi yang ditetapkan ialah **warisanlch@gmail.com**. Pembuatan, pengiriman undangan nyata, dan promosi permanen memerlukan persetujuan khusus dari pemilik. Pemeriksaan dilakukan pada proyek Supabase yang dipilih secara eksplisit. Materi rahasia, kata sandi, dan token tautan hanya dipakai oleh pemilik dalam saluran privat.

1. Operator berwenang memeriksa apakah identitas sudah ada dan apakah profil terkait aktif. Jika akun ada, cocokkan ID Auth, alamat, status konfirmasi, dan profil. Gunakan akun yang cocok dan hentikan proses jika ada ketidaksesuaian. Jika belum ada, gunakan undangan Supabase setelah email transaksional disiapkan.
2. Pemilik membuka undangan/tautan melalui inbox dan menetapkan sendiri kata sandi lewat halaman pemulihan. Verifikasi `auth.users.email_confirmed_at` dan ID profil sebelum memberi hak Admin. Hak Admin tidak ditentukan oleh alamat atau metadata pengguna.
3. Operator mengubah `public.profiles.role` pada ID yang telah diverifikasi melalui akses database tepercaya yang disetujui. Pastikan `account_status='active'`. Catat perubahan dalam audit operasional.
4. Pemilik masuk sendiri melalui `/masuk` dan memverifikasi tujuan `/admin`, identitas, peran, status, dan logout. Lakukan verifikasi tanpa mencatat kata sandi. Pemulihan berikutnya mengikuti jalur email yang sama, sementara perubahan hak tetap memerlukan operator berwenang.
5. Bersihkan fixture berdasarkan ID dan email sintetis yang dibuat pada run tertentu. Kecualikan administrator resmi dan akun legitim lain.

Pemilik telah menyetujui pembuatan dan pengiriman undangan. Pengiriman awal dan percobaan ulang setelah App Password diperbarui mendapat HTTP 500. Log mencatat Gmail menolak autentikasi SMTP dengan kode 535. Pemeriksaan baca-saja setelahnya menemukan belum ada akun dengan email resmi. Promosi memerlukan persetujuan terpisah setelah pemilik berhasil membuka undangan dan menetapkan kata sandi secara privat. Uji Admin sintetis sudah membuktikan jalur peran pada lingkungan development.
