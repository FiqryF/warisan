import Link from "next/link";
import { AuthForm } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";

export default function ForgotPage() {
  return (
    <AuthShell title="Lupa kata sandi">
      <AuthForm mode="forgot" />
      <Link className="underline" href="/masuk">
        Kembali ke halaman masuk
      </Link>
    </AuthShell>
  );
}
