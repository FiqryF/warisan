import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function RegisterPage() {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  return (
    <AuthShell title="Daftar">
      <details>
        <summary className="cursor-pointer underline">
          Syarat dan privasi pengembangan
        </summary>
        <p>
          Lingkungan WARISAN ini untuk pengembangan dan pengujian oleh pengguna
          berusia minimal 18 tahun. Nama dan alamat email diperlukan untuk
          mengelola akun, mengirim konfirmasi, dan memulihkan akses. Hindari
          memasukkan data pribadi sensitif atau menggunakan kata sandi dari
          layanan lain.
        </p>
      </details>
      <AuthForm mode="register" />
      <Link className="underline" href="/masuk">
        Sudah punya akun? Masuk
      </Link>
    </AuthShell>
  );
}
