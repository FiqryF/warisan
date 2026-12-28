# Revenue Sharing WARISAN

## Keputusan

WARISAN tetap memakai Midtrans Snap Sandbox untuk workshop berbayar. Saldo dihitung dari data pembayaran di PostgreSQL dan pencairannya hanya dicatat sebagai simulasi. Jalur Snap Production tetap diblokir oleh konfigurasi aplikasi. Skema pembagian hanya menerima lingkungan `sandbox`.

Saat pesanan Midtrans pertama kali dibuat, database menyimpan Mitra penerima, nilai kotor, tarif komisi, komisi platform, dan bagian Mitra. Tarif awalnya 1.000 basis poin atau 10%. Komisi dibulatkan ke rupiah terdekat dengan pecahan setengah dibulatkan ke atas. Mitra menerima sisanya, sehingga kedua bagian selalu tepat menjumlah ke nilai pembayaran. Pesanan lama tanpa catatan pembagian tetap tampil dalam riwayat dan tidak menambah saldo. Pengecualian memerlukan verifikasi pembayaran dan persetujuan pemilik.

Pemilik menyetujui pencatatan dua pembayaran lama milik Pengrajin Batik di Development. Status API Midtrans Sandbox mengonfirmasi kedua pembayaran berstatus `settlement`, masing-masing Rp150.000 dalam IDR, dengan ID dan nominal cocok serta tanpa refund tercatat. Pembagian satu kali memakai tanggal pembayaran asli. Saldo tersedia Mitra bertambah Rp270.000 dan komisi WARISAN bertambah Rp30.000. Setiap pencatatan mempunyai satu snapshot pembagian dan satu audit event.

Tarif berikutnya diubah oleh operator melalui database dan berlaku untuk pesanan baru. Contoh berikut menetapkan 12,5% pada lingkungan Sandbox setelah perubahan disetujui.

```sql
UPDATE warisan_private.workshop_revenue_settings
SET commission_bps = 1250
WHERE environment = 'sandbox';
```

## Implementasi

- Migrasi `20261222010200_workshop_revenue_sharing.sql` memakai satu catatan pembagian per transaksi. Pengakuan pendapatan terjadi dalam transaksi database yang sama dengan konfirmasi pembayaran, reservasi, dan penerbitan E-Tiket. Status pending, gagal, kedaluwarsa, dan pembayaran yang ditahan untuk peninjauan tidak langsung mengisi saldo.
- Webhook tetap memverifikasi status melalui Midtrans Status API. Rekonsiliasi yang gagal mengembalikan HTTP 503 agar dapat dicoba kembali. Status dan notifikasi mengikuti hasil yang tercatat di database.
- Refund parsial menggunakan `refund_amount` kumulatif dari respons Status API. Refund penuh atau chargeback memakai nilai penuh jika penyedia tidak mengirim nominal. Refund yang nilainya tidak dapat divalidasi tidak mengubah saldo. Database menyimpan setinggi-tingginya jumlah refund terverifikasi, sehingga kiriman ulang dan urutan kejadian lama tidak menggandakan pengurangan. Komisi yang dikurangi dihitung dari refund kumulatif dengan tarif awal. Bagian Mitra dikurangi sebesar sisa refund. [Midtrans Get Transaction Status](https://docs.midtrans.com/reference/get-transaction-status)
- Tabel finansial berada dalam skema privat dengan RLS aktif. RPC laporan hanya dapat dijalankan oleh `service_role`. Server memeriksa peran sebelum memanggil RPC dan menggunakan identitas sesi untuk membatasi data ke Mitra milik akun terverifikasi. Laporan tidak mengirim kredensial Snap atau informasi peserta.
- `/admin/transaksi` dan `/mitra/transaksi` menampilkan saldo sepanjang waktu, angka untuk periode dan status yang dipilih, grafik bulanan, serta 150 transaksi terakhir yang cocok. Grafik mengaitkan pendapatan dan refund dengan bulan pembayaran dikonfirmasi dalam zona Asia/Jakarta. Riwayat mengikuti tanggal transaksi dibuat. Rute API transaksi terdahulu mempertahankan kontraknya.

## Pencairan simulasi

Pencairan simulasi tersedia di halaman transaksi Mitra dan Admin pada Supabase Development. Permintaan mencadangkan nominal dari saldo tersedia. Keputusan Admin membutuhkan verifikasi ulang kata sandi dan catatan yang tampil pada riwayat. Persetujuan mengubah saldo tertahan menjadi pencairan tercatat. Penolakan mengembalikan saldo tertahan. Refund mengurangi pendapatan sumber, dan persetujuan ditolak bila saldo setelah refund tidak mencukupi. Kekurangan setelah pencairan disetujui ditutup oleh pendapatan berikutnya. Riwayat pembayaran dan komisi WARISAN tetap menunjukkan pendapatan sebelum pencairan Mitra.

Migrasi `20261222010300_simulated_workshop_withdrawals.sql` menyimpan transaksi pencairan di skema privat. Permintaan memakai ID idempoten. Database mengunci pengajuan, peninjauan, dan refund per Mitra serta mencatat keputusan Admin di audit log. Fitur hanya aktif untuk project Development dan `MIDTRANS_IS_PRODUCTION=false`. Uji SQL tersedia di `supabase/tests/verify-workshop-withdrawals.sql`.

## Verifikasi

- Migrasi pencairan diterapkan hanya pada Supabase Development setelah dry-run dan persetujuan pemilik. Uji SQL pencairan dan regresi pembagian pendapatan lulus. Skenario mencakup pendapatan pending, isolasi peran, saldo tertahan, persetujuan, penolakan, pengulangan permintaan, dan refund. Jumlah pengajuan tetap nol setelah rollback.

- PostgreSQL lokal sementara melalui PGlite menjalankan migrasi dasar, RPC workshop yang ada, dan migrasi pembagian. Skenario `supabase/tests/verify-workshop-revenue.sql` memeriksa pembagian Rp10.005 menjadi Rp1.001 + Rp9.004, perubahan tarif untuk pesanan berikutnya, pending/gagal/kedaluwarsa, webhook berulang, refund parsial dan penuh, filter, akses RPC, isolasi dua Mitra, serta E-Tiket. Skenario lulus dan melakukan rollback fixture.
- ESLint, TypeScript, dan build produksi lokal lulus pada Node.js 26.14.0, npm 11.21.3, dan Next.js 16.5.1. Format berkas perubahan dan pemeriksaan diff Git lulus. Vitest mencatat 164 lulus dan satu gagal pada pemeriksaan kelas `border-input` di `ui-primitives.test.tsx`. Pemeriksaan format seluruh repo berhenti pada `docs/ADMIN_DASHBOARD_REDESIGN_REPORT.md`. Kedua temuan berada di luar perubahan ini.
- Tiga skenario Playwright workshop, Admin, dan Mitra lulus dengan fixture Supabase dan Midtrans. Pembayaran Rp50.000 menghasilkan Rp5.000 untuk WARISAN dan Rp45.000 untuk Mitra. Refund parsial Rp10.000 menurunkan saldo menjadi Rp4.000 dan Rp36.000. Browser memeriksa pengiriman ulang webhook, E-Tiket, grafik, rincian transaksi, dan filter.
- Suite Playwright penuh mencatat 60 lulus dan dua gagal di luar alur pembayaran. Tes Landing tidak menemukan tombol “Mulai Belajar Bahasa”. Tes Portofolio tidak menemukan judul “Portofolio” pada Beranda.
- Phase 7.16 menerapkan migrasi di Supabase Development setelah dry-run dan persetujuan pemilik. Uji SQL live lulus dan seluruh fixture dalam transaksi di-rollback. Pembayaran QRIS Midtrans Sandbox Rp85.000 terkonfirmasi melalui webhook, menerbitkan satu E-Tiket QR, dan menambah Rp76.500 ke proyeksi Mitra serta Rp8.500 ke proyeksi WARISAN. Data sintetis dibersihkan setelah verifikasi.
