# Review & Rating Policy (Phase 7.12.5)

## 1. Aturan Kelayakan (Eligibility)

Pengguna hanya diizinkan mengirim ulasan atas kegiatan workshop melalui `POST /api/v1/reviews` apabila seluruh syarat berikut terpenuhi (divalidasi di server **dan** ditegakkan oleh RLS PostgreSQL `completed_booking_review`):

1. Pengguna terautentikasi dan memiliki status akun aktif.
2. `booking_id` dimiliki oleh pengguna yang bersangkutan (`bookings.user_id = auth.uid()`).
3. Status reservasi telah **`completed`** (kehadiran/kegiatan selesai). Reservasi `pending`, `awaiting_payment`, `confirmed` (belum selesai), `cancelled`, atau `expired` ditolak dengan HTTP `403`.
4. **Anti-Self-Review**: Pemilik mitra penyelenggara (`partners.owner_id`) dilarang mengulas kegiatannya sendiri (`403 SELF_REVIEW_FORBIDDEN`).
5. **Anti-Duplikasi**: Satu `booking_id` hanya dapat memiliki satu ulasan (`UNIQUE (booking_id)` → HTTP `409 Conflict` bila dikirim ulang).

## 2. Moderasi & Agregasi Rating Publik

- Setiap ulasan baru otomatis disimpan dengan **`status = 'pending'`** (menunggu moderasi).
- Pengulas dapat melihat ulasan miliknya yang masih berstatus `pending` dengan lencana **Menunggu Moderasi**, sementara pengguna lain tidak dapat melihat ulasan yang belum dipublikasikan.
- Fungsi `computePublishedRatingAggregate` menghitung rata-rata rating (`average_rating`) dan jumlah ulasan (`review_count`) **hanya** dari baris dengan **`status = 'published'`**.
- Ulasan berstatus `pending`, `rejected`, atau `archived` tidak pernah memengaruhi skor rating publik.
- Bila belum ada ulasan terbit, UI menampilkan empty state yang jujur tanpa angka rating fiktif.

## 3. Validasi Input

- `rating`: bilangan bulat `1` hingga `5`.
- `comment`: teks bersih minimal `10` karakter dan maksimal `1.200` karakter.
- Seluruh input disanitasi oleh Zod dan dirender sebagai teks biasa oleh React (bebas XSS / tanpa `dangerouslySetInnerHTML`).
