import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { AuthForm } from "@/features/auth/components/form";
import { GoogleButton } from "@/features/auth/components/google-button";
import { GoogleFeedback } from "@/features/auth/components/google-feedback";
import { AuthPolicyNotice } from "@/features/auth/components/policy-notice";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function RegisterPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ google?: string }>;
}>) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
  return (
    <AuthShell
      title="Daftar Akun"
      description="Mulai langkah melestarikan budaya Nusantara"
      backHref="/"
    >
      {account.state === "unavailable" && (
        <Alert tone="warning" role="status">
          Layanan autentikasi sementara tidak tersedia. Silakan coba lagi.
        </Alert>
      )}
      <GoogleFeedback status={(await searchParams).google} />
      <AuthForm
        mode="register"
        alternative={<GoogleButton mode="register" />}
      />
      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link className="auth-link no-underline hover:underline" href="/masuk">
          Masuk
        </Link>
      </p>
      <AuthPolicyNotice />
    </AuthShell>
  );
}
