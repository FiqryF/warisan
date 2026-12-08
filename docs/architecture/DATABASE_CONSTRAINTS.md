# Constraint dan integritas database

## Integritas fisik

- DBML menetapkan 34 tabel, 309 kolom, dan 51 FK internal. FK eksternal menghubungkan profil ke akun Auth terkelola. Histori transaksi dan evaluasi memakai `RESTRICT`; bookmark, notifikasi, dan chunk memakai cascade yang terbatas. FK aktor audit memakai `SET NULL`.
- CHECK menegakkan role, status akun dan proses, visibilitas, presisi serta rentang koordinat, skor, monetary integer IDR, kapasitas, waktu sesi, satu target bookmark, dan waktu consent. DBML tidak memuat enum SQL untuk semua kolom domain. Nilai operasional yang ditetapkan dalam CHECK adalah konvensi implementasi yang harus dipakai konsisten oleh subfase fitur.
- Indeks DBML dipertahankan. Indeks tambahan mencakup FK reviewer, notifikasi yang belum dibaca, hold yang kedaluwarsa, konten terbit, GIN pencarian konten dan chunk, serta partial unique untuk pembayaran, pendaftaran aktif, dan bookmark. HNSW opsional menunggu pengukuran volume dan kinerja pgvector.

## Integritas lintas tabel

- BR-05 dan BR-10/11. Lokasi serta penilaian regenerasi memakai sumber dari budaya yang sama. Publikasi membutuhkan bukti terverifikasi. Lokasi terkait harus berada pada budaya yang sama. Visibilitas dan generalisasi koordinat merupakan bagian dari peninjauan konten.
- BR-06 dan BR-07. Pendaftaran menggunakan row lock pada program. Peserta terpilih memakai kuota program. Booking menggunakan row lock pada sesi, mengabaikan hold kedaluwarsa, dan menyimpan harga snapshot dari database. Retry memakai advisory lock per pengguna dan kunci idempotensi, didukung unique index. Penurunan kapasitas di bawah jumlah peserta aktif ditolak.
- DD-004. Booking berbayar membutuhkan hold yang berlaku. Unggahan bukti menempatkan transaksi dalam `under_review`. Fungsi konfirmasi membutuhkan actor berupa mitra terverifikasi pemilik program yang berbeda dari peserta, jumlah dana yang diterima, dan referensi penerimaan. Fungsi mengunci booking, lalu mengonfirmasi transaksi dan booking serta menulis audit dalam satu operasi. Validasi bahwa bukti cocok dengan mutasi rekening tetap menjadi tanggung jawab verifikator.
- BR-08, BR-09, dan BR-12. Evaluasi membutuhkan mentor yang ditugaskan. Penilaian diri sendiri dan validasi untuk keterampilan dari budaya lain ditolak. Evaluasi kompeten diperlukan untuk validasi. Ulasan membutuhkan booking yang selesai. Snapshot kuis diambil dari versi terbit dan bersifat immutable untuk UPDATE.
- BR-13 sampai BR-17. Sumber AI terbit membutuhkan verifikasi, reviewer admin, akses publik, dan izin penggunaan. Log tidak memiliki kolom teks percakapan. Kuota SQL memakai lock per pengguna, 5 permintaan per menit, 30 per hari UTC, dan satu permintaan aktif dengan jendela 30 detik.
- Audit append-only. Satu pengecualian yang sempit mempertahankan peristiwa saat FK mengosongkan actor untuk kebutuhan anonimisasi. Profil dibuat otomatis dari Auth dengan role `user`; role dan status ditetapkan di sisi tepercaya.

Pengaturan durasi hold dikirim sebagai batas waktu tepercaya dari sisi server dan tidak boleh melampaui waktu mulai sesi. Pemanggil terjadwal untuk expiry, validasi signature berkas, workflow retensi, alur refund dan moderasi, serta integrasi OpenAPI adalah tanggung jawab subfase terkait. Uji dua koneksi pada PostgreSQL cloud membuktikan koneksi kedua menunggu lock, lalu ditolak setelah kursi terakhir ditempati.
