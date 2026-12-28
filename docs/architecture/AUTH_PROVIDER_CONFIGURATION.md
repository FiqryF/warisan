# Konfigurasi penyedia autentikasi

Proyek Supabase `warisan` (`dodcgsuvunvkeihxmtmi`) dipakai sebagai development. CLI menampilkan label cabang hosted `production` pada proyek tersebut. Deployment aplikasi menggunakan URL development yang ditetapkan pemilik proyek.

| Pengaturan                  | Nilai development                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Site URL                    | `http://localhost:3000`                                                                                                     |
| Callback yang diizinkan     | `http://localhost:3000/auth/callback`                                                                                       |
| Konfirmasi alamat email     | Aktif                                                                                                                       |
| Panjang minimum kata sandi  | 6 karakter di Supabase development dan aplikasi. Aplikasi juga memeriksa batas 64 karakter dan 72 byte UTF-8.               |
| JWT                         | 3.600 detik                                                                                                                 |
| OTP/tautan                  | 3.600 detik                                                                                                                 |
| Jeda kirim email per alamat | 60 detik                                                                                                                    |
| SMTP                        | SMTP kustom aktif. Pengirim dan username `warisanusantaralch@gmail.com`, nama `WARISAN`, host `smtp.gmail.com`, port `465`. |
| CAPTCHA                     | Integrasi penyedia belum dikonfigurasi. REST mempunyai field opsional `captcha_token`; formulir belum memasang widget.      |

Pemilik mengganti akun Gmail pengirim dan memasukkan Google App Password di Dashboard. Pemeriksaan baca-saja mengonfirmasi bahwa pengirim dan username cocok. Pada 9 Desember 2026 pukul 11.19 WIB, percobaan pendaftaran mendapat HTTP 500 dari Auth dan log mencatat kode SMTP 535. Detail pengujian dicatat pada [laporan autentikasi](AUTHENTICATION_TEST_REPORT.md). Pada penutupan Phase 7.3, pemilik menetapkan alamat pengirim yang sama sebagai identitas Administrator resmi sesuai [DD-009](DESIGN_DECISIONS.md#dd-009).

Setelah pemilik memperbarui App Password, uji langsung ke Gmail melalui port 465 berhasil dengan SMTP `235`. Pemilik kemudian menyimpan kredensial baru di Supabase, menguji pendaftaran melalui aplikasi, dan mengonfirmasi penerimaan email verifikasi di inbox.

SDD menetapkan CAPTCHA berbasis risiko. Aplikasi meneruskan token opsional ke Supabase dan pembatasan percobaan sudah diuji. Pemilik menyetujui konfigurasi provider, integrasi widget, dan pengujian CAPTCHA pada Phase 7.16 (revisi dari Phase 7.15 sesuai [DD-019](DESIGN_DECISIONS.md#dd-019)) sebelum rilis publik. [DD-008](DESIGN_DECISIONS.md#dd-008)

Templat konfirmasi, pemulihan, dan undangan berbahasa Indonesia tersimpan di Supabase Cloud Development. Pemilik menerima email konfirmasi dan pemulihan melalui Gmail SMTP. Sumber templat berada di [supabase/config.jsonc](../../supabase/config.jsonc) dan [supabase/templates](../../supabase/templates). [Dokumentasi SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

Simpan publishable key sebagaimana di [.env.example](../../.env.example). Simpan service secret, password database, kredensial SMTP, dan `AUTH_FLOW_SECRET` di penyimpanan rahasia server. Untuk produksi gunakan HTTPS dan allowlist callback persis. Bersihkan konfigurasi development dari allowlist produksi.

## Google OAuth development

Untuk menguji OAuth lewat Dev Tunnel, atur `NEXT_PUBLIC_APP_URL` pada instans development ke URL HTTPS tunnel yang persis. Konfigurasi Next.js memakai hostname tersebut untuk aset development dan host untuk Server Actions. Pastikan tunnel meneruskan `Origin` browser tanpa penulisan ulang. Dev Tunnels CLI menyediakan opsi `--origin-header unchanged`.

Tambahkan URL `/auth/callback` pada origin tunnel ke daftar Redirect URLs di Supabase Development. Pertahankan callback localhost untuk pengujian lokal. Redirect Google Cloud tetap mengarah ke callback Supabase. Gunakan satu origin aplikasi per instans dan mulai ulang Next.js setelah mengganti `NEXT_PUBLIC_APP_URL`.

| Pengaturan                    | Nilai                                                       |
| ----------------------------- | ----------------------------------------------------------- |
| Proyek Google Cloud           | `warisan-517213`                                            |
| Tipe dan nama OAuth client    | Web application, `WARISAN Web Client`                       |
| Redirect Google ke Supabase   | `https://dodcgsuvunvkeihxmtmi.supabase.co/auth/v1/callback` |
| Redirect Supabase ke aplikasi | `http://localhost:3000/auth/callback`                       |
| Provider Auth                 | Google dan email aktif pada pemeriksaan baca-saja           |
| Scope aplikasi                | `openid`, `email`, `profile`                                |

Pemilik mengelola kredensial Google langsung di Supabase. Aplikasi menyerahkan penautan otomatis ke Supabase dan tidak menyediakan penautan manual. Pemilik memverifikasi origin HTTPS, callback produksi, status publikasi Google, dan kredensial produksi terpisah di Phase 7.16 (revisi dari Phase 7.15 sesuai [DD-019](DESIGN_DECISIONS.md#dd-019)). Lihat [panduan Google Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) dan [penautan identitas Supabase](https://supabase.com/docs/guides/auth/auth-identity-linking).
