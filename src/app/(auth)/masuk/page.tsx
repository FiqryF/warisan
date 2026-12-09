import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import { GoogleButton } from "@/features/auth/components/google-button";
import { GoogleFeedback } from "@/features/auth/components/google-feedback";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; google?: string }>;
}) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
  const { status, google } = await searchParams;
  return (
    <AuthShell title="Masuk">
      {status === "reset" && (
        <p role="status">Kata sandi sudah diperbarui. Silakan masuk kembali.</p>
      )}
      <AuthForm mode="login" />
      <GoogleFeedback status={google} />
      <GoogleButton mode="login" />
      <Link className="underline" href="/lupa-password">
        Lupa kata sandi
      </Link>
      <Link className="underline" href="/daftar">
        Daftar akun
      </Link>
    </AuthShell>
  );
}
