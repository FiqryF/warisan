# Revenue Sharing WARISAN

## Keputusan

WARISAN tetap memakai Midtrans Snap Sandbox untuk workshop berbayar. Saldo dihitung dari data pembayaran di PostgreSQL dan tidak dapat dicairkan. Jalur Snap Production tetap diblokir oleh konfigurasi aplikasi. Skema pembagian hanya menerima lingkungan `sandbox`.

Saat pesanan Midtrans pertama kali dibuat, database menyimpan Mitra penerima, nilai kotor, tarif komisi, komisi platform, dan bagian Mitra. Tarif awalnya 1.000 basis poin atau 10%. Komisi dibulatkan ke rupiah terdekat dengan pecahan setengah dibulatkan ke atas. Mitra menerima sisanya, sehingga kedua bagian selalu tepat menjumlah ke nilai pembayaran. Pesanan lama tetap tampil dalam riwayat dengan struktur pembagian kosong. Pesanan tersebut tidak mengisi saldo simulasi karena belum memiliki tarif tercatat.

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

## Verifikasi

- PostgreSQL lokal sementara melalui PGlite menjalankan migrasi dasar, RPC workshop yang ada, dan migrasi pembagian. Skenario `supabase/tests/verify-workshop-revenue.sql` memeriksa pembagian Rp10.005 menjadi Rp1.001 + Rp9.004, perubahan tarif untuk pesanan berikutnya, pending/gagal/kedaluwarsa, webhook berulang, refund parsial dan penuh, filter, akses RPC, isolasi dua Mitra, serta E-Tiket. Skenario lulus dan melakukan rollback fixture.
- ESLint, TypeScript, dan build produksi lokal lulus pada Node.js 26.14.0, npm 11.21.3, dan Next.js 16.5.1. Format berkas perubahan dan pemeriksaan diff Git lulus. Vitest mencatat 164 lulus dan satu gagal pada pemeriksaan kelas `border-input` di `ui-primitives.test.tsx`. Pemeriksaan format seluruh repo berhenti pada `docs/ADMIN_DASHBOARD_REDESIGN_REPORT.md`. Kedua temuan berada di luar perubahan ini.
- Tiga skenario Playwright workshop, Admin, dan Mitra lulus dengan fixture Supabase dan Midtrans. Pembayaran Rp50.000 menghasilkan Rp5.000 untuk WARISAN dan Rp45.000 untuk Mitra. Refund parsial Rp10.000 menurunkan saldo menjadi Rp4.000 dan Rp36.000. Browser memeriksa pengiriman ulang webhook, E-Tiket, grafik, rincian transaksi, dan filter.
- Suite Playwright penuh mencatat 60 lulus dan dua gagal di luar alur pembayaran. Tes Landing tidak menemukan tombol “Mulai Belajar Bahasa”. Tes Portofolio tidak menemukan judul “Portofolio” pada Beranda.
- Migrasi dan pembayaran belum dijalankan pada Supabase Development dan Midtrans Sandbox hosted. Panduan database mensyaratkan persetujuan target dan dry-run sebelum migrasi atau fixture hosted.
