# Pengelolaan sesi WARISAN

## Penyebab dan keputusan

Sebelum DD-022, proxy memanggil `getClaims()`, lalu `readAccount` memanggil `getUser()` dan `current_auth_context()`. Fungsi SQL memeriksa pemilik, keberadaan sesi Auth dan `not_after`. Tidak ada pengukuran idle. Cookie SSR HttpOnly memakai persistensi bawaan (maksimum 400 hari pada @supabase/ssr 0.12.7). Sesudah browser dibuka, refresh masih dapat menghasilkan JWT baru. Masa berlaku JWT tidak menunjukkan kapan orang terakhir berinteraksi. Tidak ditemukan bukti bahwa polling tertentu menjadi penyebab tunggal. Klien browser bukan sumber otorisasi.

User, Partner dan Admin mendapat 120 menit sejak login atau aktivitas terakhir. Batas berlaku untuk password dan Google PKCE. DD-010 tetap membatasi Admin pada password dan reautentikasi sensitif. Tidak ada batas absolut baru, Remember Me atau MFA. Alur verifikasi dan pemulihan tetap memakai jar terpisah serta bukti recovery berumur pendek.

## Siklus hidup

```mermaid
flowchart TD
  A[Auth membuat sesi] --> B[Trigger mencatat waktu database]
  B --> C{Sesi cocok dan belum 120 menit?}
  C -->|Tidak| D[Tolak akses dan arahkan login ulang]
  C -->|Ya| E{Interaksi pengguna?}
  E -->|Ya| F[Kunci baris dan periksa ulang batas]
  F -->|Valid| B2[Perbarui waktu aktivitas]
  F -->|Kedaluwarsa| D
  E -->|Tidak| G[Validasi tanpa menulis]
  G --> H[Dialog pada menit 115]
  H -->|Lanjutkan| F
  H -->|Keluar| I[Cabut sesi lokal]
  H -->|Waktu habis| C
```

- `20261222010100_session_idle.sql` menambahkan satu baris privat per INSERT Auth, termasuk sesi sementara. FK ke auth.sessions menghapus baris terkait ketika Auth menghapus sesi. Identitas pengguna diperoleh dari relasi tersebut. Tidak ada token atau password di tabel. Tidak ada backfill, upsert maupun inisialisasi dari JWT lama.
- `GET /api/v1/auth/session` membaca sisa milidetik dan penanda generasi sesi. `POST` memerlukan Origin aplikasi dan mencatat interaksi tanpa waktu dari client. Status 401 menandakan sesi tidak sah, 403 untuk Origin salah, 503 untuk kegagalan verifikasi. Respons privat no-store. Proxy menangani pengalihan, guard akun tetap memeriksa sesi di server. Webhook Midtrans dan proses internal memakai mekanisme otorisasi sendiri.
- RPC `session_status` memakai klaim JWT dari PostgREST. Pemeriksaan membaca waktu database. Touch dan logout mengunci baris, mengecek ulang waktu setelah menunggu, lalu memperbarui hanya sesi yang cocok. Sesi berakhir secara logis saat batas tercapai walaupun perangkat mati. Pembersihan opsional oleh operator melalui `warisan_private.cleanup_sessions()` tidak menentukan validitas. Tidak ada penjadwal baru.
- Logout manual mencatat pencabutan sebelum sign-out lokal. Ketika aplikasi mendeteksi expiry, sign-out lokal mencoba mencabut refresh dan membersihkan cookie. Saat browser tertutup tidak ada panggilan Auth. Validitas akses WARISAN tetap diperiksa terpisah. Lihat [sesi Supabase](https://supabase.com/docs/guides/auth/sessions) dan [logout lokal](https://supabase.com/docs/guides/auth/signout).
- RLS restriktif pada 35 tabel publik dan storage.objects melengkapi kebijakan lama. RPC konteks dan persetujuan Google menggunakan current_session_valid. Query istimewa tetap memerlukan guard aplikasi. URL baca privat yang diterbitkan aplikasi dibatasi sisa waktu dikurangi margin lima detik dan maksimum 60 atau 300 detik. URL bertanda tangan yang sudah diterbitkan adalah kapabilitas mandiri hingga kedaluwarsa. Pencabutan langsung URL tersebut dan URL yang dibuat langsung melalui API Storage tidak dijamin. Pada 22 Desember 2026, pemilik menyetujui mempertahankan unggah langsung. SDK createSignedUploadUrl menerbitkan URL unggah khusus jalur objek dengan masa berlaku dua jam sejak terbit, tanpa opsi TTL khusus. Logout dan batas idle tidak membatalkan URL unggah tersebut.

## Browser dan kinerja

Monitor menggunakan pointer, sentuhan, roda gulir, keyboard, input, klik dan submit tepercaya pada tab terlihat. Pengiriman pertama segera, berikutnya digabung hingga 10 detik termasuk pengiriman terakhir jika halaman tetap hidup. Database membatasi penulisan satu kali per detik per sesi. Batas ini tidak membatasi jumlah request masuk. Sinyal tersebut tidak membuktikan kehadiran manusia. Penutupan tab tidak mengirim aktivitas. Aktivitas yang belum terkirim dapat hilang saat tab ditutup atau koneksi terputus.

Countdown menggunakan selisih waktu server dan jam monoton browser. Dialog native menjaga fokus. Saat batas habis monitor memeriksa ulang server sebelum memutuskan logout. Tidak ada heartbeat. Perubahan storage dengan nilai acak atau BroadcastChannel hanya memicu pembacaan ulang, tanpa token. Login baru pada perangkat lain memiliki session_id tersendiri. Navigasi penuh mengganti state memori saat keluar. Pagehide, visibility, pageshow dari BFCache, fokus dan reconnect memicu perlindungan atau pemeriksaan ulang. Kegagalan jaringan menutupi halaman privat dan menyediakan percobaan ulang.

[Laporan hasil pengujian dan AC-01 sampai AC-50](SESSION_SECURITY_TEST_REPORT.md)
