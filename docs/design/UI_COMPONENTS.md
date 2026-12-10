# Komponen UI WARISAN

Primitif menggunakan token semantik di Tailwind CSS 4 dan mengikuti alias shadcn/ui `@/components/ui`. Ikon umum diimpor dari Lucide.

| Komponen                                                   | Penggunaan                                                                                                                                                                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`, `IconButton`                                     | Varian primary, secondary, outline, ghost, destructive, link. `pending` menampilkan spinner, mengisi `aria-busy`, dan mencegah aksi ganda. Tombol ikon memerlukan `aria-label`.                                 |
| `Input`, `Textarea`, `Select`, `Label`                     | Kontrol native bertipe dengan fokus, status disabled, dan batas isian yang kontras. Pertahankan `name`, `autoComplete`, dan `required` yang sesuai.                                                             |
| `PasswordInput`                                            | Toggle jenis field memakai tombol terpisah dan tidak mengubah nilai, label, atau autocomplete.                                                                                                                  |
| `Checkbox`, `CheckboxField`, `RadioGroup`                  | Checkbox berlabel dengan area sentuh luas. Radio menggunakan fieldset dan legend, dengan interaksi panah native.                                                                                                |
| `FormField`, `FormHelper`, `FormError`                     | Hubungkan label melalui `id`. Pasang `aria-describedby` pada kontrol untuk hint berakhiran `-help` atau error berakhiran `-error`, serta `aria-invalid` ketika perlu.                                           |
| `Card`, `Badge`, `Avatar`, `Separator`                     | Permukaan, chip, identitas berlabel, dan pembatas dengan atau tanpa teks.                                                                                                                                       |
| `Alert`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState` | Empat tingkat feedback, indikator pending, kerangka loading, dan keadaan kosong atau gagal. Gunakan `role="status"` untuk pembaruan, dengan live region yang sudah ada sebelum pesan dinamis bila memungkinkan. |
| `Disclosure`                                               | Accordion native berbasis `details` dan `summary` tersedia bagi konten yang dapat diperluas.                                                                                                                    |
| `ServerSubmit`                                             | Tombol pending untuk React Server Action. Tinggal di modul Auth karena dipakai oleh alur fitur tersebut.                                                                                                        |

```tsx
<FormField id="email" label="Email" hint="Masukkan email akun Anda.">
  <Input
    id="email"
    name="email"
    type="email"
    autoComplete="email"
    aria-describedby="email-help"
    required
  />
</FormField>
```

Dialog, dropdown, tabs, tooltip, dan toast belum punya kebutuhan pada enam halaman ini. Penambahan pola tersebut mengikuti fitur yang menggunakannya.

Formulir Masuk dan Daftar memakai `FormField` dengan label yang dapat dibaca teknologi bantu serta placeholder visual. `AuthPolicyNotice` memasang tautan internal yang membuka tab baru dari Masuk, Daftar, dan persetujuan Google. `PolicyPage` menyediakan landmark, heading, dan navigasi dokumen publik untuk dua halaman kebijakan.
