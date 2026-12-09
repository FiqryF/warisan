# Provisioning administrator resmi WARISAN

Identitas resmi saat ini ialah **warisanusantaralch@gmail.com**, sesuai perubahan yang disetujui dalam [DD-009](DESIGN_DECISIONS.md#dd-009). Pembuatan, pengiriman undangan nyata, dan promosi permanen memerlukan persetujuan khusus dari pemilik. Pemeriksaan dilakukan pada proyek Supabase yang dipilih secara eksplisit. Materi rahasia, kata sandi, dan token tautan hanya dipakai oleh pemilik dalam saluran privat.

1. Operator berwenang memeriksa apakah identitas sudah ada dan apakah profil terkait aktif. Jika akun ada, cocokkan ID Auth, alamat, status konfirmasi, dan profil. Gunakan akun yang cocok dan hentikan proses jika ada ketidaksesuaian. Jika belum ada, gunakan undangan Supabase setelah email transaksional disiapkan.
2. Pemilik membuka undangan/tautan melalui inbox dan menetapkan sendiri kata sandi lewat halaman pemulihan. Verifikasi `auth.users.email_confirmed_at` dan ID profil sebelum memberi hak Admin. Hak Admin tidak ditentukan oleh alamat atau metadata pengguna.
3. Operator mengubah `public.profiles.role` pada ID yang telah diverifikasi melalui akses database tepercaya yang disetujui. Pastikan `account_status='active'`. Catat perubahan dalam audit operasional.
4. Pemilik masuk sendiri melalui `/masuk` dan memverifikasi tujuan `/admin`, identitas, peran, status, dan logout. Lakukan verifikasi tanpa mencatat kata sandi. Pemulihan berikutnya mengikuti jalur email yang sama, sementara perubahan hak tetap memerlukan operator berwenang.
5. Bersihkan fixture berdasarkan ID dan email sintetis yang dibuat pada run tertentu. Kecualikan administrator resmi dan akun legitim lain.

Pemilik telah menyetujui pembuatan dan pengiriman undangan. Pengiriman awal dan percobaan ulang setelah App Password diperbarui mendapat HTTP 500. Log mencatat Gmail menolak autentikasi SMTP dengan kode 535. Pemeriksaan baca-saja setelahnya menemukan belum ada akun dengan email resmi. Promosi memerlukan persetujuan terpisah setelah pemilik berhasil membuka undangan dan menetapkan kata sandi secara privat. Uji Admin sintetis sudah membuktikan jalur peran pada lingkungan development.

Pada pemeriksaan pengirim SMTP baru, pendaftaran publik kembali gagal dengan kode SMTP 535. Undangan resmi tidak diulang. Identitas `warisanlch@gmail.com` tetap ditetapkan untuk Admin dan belum tersedia di Supabase development.

Setelah Gmail SMTP pulih, Supabase menerima undangan ke alamat sebelumnya, `warisanlch@gmail.com`, dan membuat profil awal berperan User. Pemilik kemudian menetapkan identitas resmi baru. Akun undangan sebelumnya tetap User, tanpa perubahan akses ataupun penghapusan.

Pemilik menyetujui satu undangan ke `warisanusantaralch@gmail.com`, mengonfirmasi penerimaan email, lalu menetapkan kata sandi melalui aplikasi secara privat. Pemeriksaan baca-saja mengonfirmasi email terverifikasi, kata sandi telah ditetapkan, dan profil aktif. Setelah persetujuan promosi terpisah, satu transaksi mengubah peran profil terverifikasi menjadi `admin` dan menulis catatan `official_admin_promoted` pada audit aplikasi.

Login baru melalui `/masuk` setelah promosi diarahkan ke `/admin`. Pemilik mengonfirmasi nama, email, peran, dan status yang tampil. Setelah pemilik menekan Keluar, Supabase menunjukkan nol sesi tersisa untuk akun tersebut. Permintaan tanpa sesi ke `/admin` mengembalikan HTTP 307 menuju `/masuk`.
