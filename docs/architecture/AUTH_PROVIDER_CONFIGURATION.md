# Konfigurasi penyedia autentikasi

Proyek Supabase `warisan` (`dodcgsuvunvkeihxmtmi`) dipakai sebagai development. CLI menampilkan label cabang hosted `production` pada proyek tersebut. Deployment aplikasi menggunakan URL development yang ditetapkan pemilik proyek.

| Pengaturan                  | Nilai development                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Site URL                    | `http://localhost:3000`                                                                                                |
| Callback yang diizinkan     | `http://localhost:3000/auth/callback`                                                                                  |
| Konfirmasi alamat email     | Aktif                                                                                                                  |
| Panjang minimum kata sandi  | 12 karakter di Auth; aplikasi juga memeriksa batas 64 karakter dan 72 byte                                             |
| JWT                         | 3.600 detik                                                                                                            |
| OTP/tautan                  | 3.600 detik                                                                                                            |
| Jeda kirim email per alamat | 60 detik                                                                                                               |
| SMTP                        | SMTP kustom aktif. Pengirim `warisanlch@gmail.com`, nama `WARISAN`, host `smtp.gmail.com`, port `465`.                 |
| CAPTCHA                     | Integrasi penyedia belum dikonfigurasi. REST mempunyai field opsional `captcha_token`; formulir belum memasang widget. |

Pemilik mengaktifkan dan menyimpan SMTP Gmail dengan Google App Password di Dashboard. Status dan pengaturan nonrahasia diperiksa setelah pemuatan ulang. Ketiga perubahan templat diterima oleh Dashboard. Pada pengiriman undangan, Gmail mengembalikan SMTP 535, termasuk setelah pemilik menyimpan App Password baru. Uji pengiriman ke inbox dan detail regresi dicatat pada [laporan autentikasi](AUTHENTICATION_TEST_REPORT.md).

Templat konfirmasi, pemulihan, dan undangan berbahasa Indonesia tersimpan di Supabase Cloud Development. Sumbernya berada di [supabase/config.jsonc](../../supabase/config.jsonc) dan [supabase/templates](../../supabase/templates). Putuskan kebutuhan CAPTCHA dan pasang widget sebelum menyalakan kewajiban CAPTCHA pada penyedia. [Dokumentasi SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

Simpan publishable key sebagaimana di [.env.example](../../.env.example). Simpan service secret, password database, kredensial SMTP, dan `AUTH_FLOW_SECRET` di penyimpanan rahasia server. Untuk produksi gunakan HTTPS dan allowlist callback persis. Bersihkan konfigurasi development dari allowlist produksi.
