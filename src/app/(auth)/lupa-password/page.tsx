import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";

export default function ForgotPage() {
  return (
    <AuthShell
      title="Lupa kata sandi"
      description="Masukkan alamat email akun Anda untuk meminta tautan pemulihan."
    >
      <AuthForm mode="forgot" />
      <Link
        className="auth-link gap-2 justify-self-center text-sm"
        href="/masuk"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Kembali ke halaman masuk
      </Link>
    </AuthShell>
  );
}
