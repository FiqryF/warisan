import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import { GoogleButton } from "@/features/auth/components/google-button";
import { GoogleFeedback } from "@/features/auth/components/google-feedback";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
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
      <GoogleFeedback status={(await searchParams).google} />
      <GoogleButton mode="register" />
      <Link className="underline" href="/masuk">
        Sudah punya akun? Masuk
      </Link>
    </AuthShell>
  );
}
