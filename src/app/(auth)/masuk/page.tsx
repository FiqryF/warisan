import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { AuthForm } from "@/features/auth/components/form";
import { GoogleButton } from "@/features/auth/components/google-button";
import { GoogleFeedback } from "@/features/auth/components/google-feedback";
import { AuthPolicyNotice } from "@/features/auth/components/policy-notice";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function LoginPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string; google?: string }>;
}>) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
  const { status, google } = await searchParams;
  return (
    <AuthShell
      title="Halo Pelestari"
      description="Selamat datang kembali di WARISAN"
      backHref="/"
    >
      {status === "expired" && (
        <Alert tone="warning" role="status">
          <strong className="block">Sesi Anda telah berakhir</strong>Untuk
          menjaga keamanan akun Anda, silakan masuk kembali untuk melanjutkan
          aktivitas di WARISAN.
        </Alert>
      )}
      {status === "reset" && (
        <Alert tone="success" role="status">
          Kata sandi sudah diperbarui. Silakan masuk kembali.
        </Alert>
      )}
      {account.state === "unavailable" && (
        <Alert tone="warning" role="status">
          Layanan autentikasi sementara tidak tersedia. Silakan coba lagi.
        </Alert>
      )}
      <GoogleFeedback status={google} />
      <AuthForm mode="login" alternative={<GoogleButton mode="login" />} />
      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link className="auth-link no-underline hover:underline" href="/daftar">
          Daftar
        </Link>
      </p>
      <AuthPolicyNotice />
    </AuthShell>
  );
}
