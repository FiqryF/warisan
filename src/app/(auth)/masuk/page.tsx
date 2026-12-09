import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  return (
    <AuthShell title="Masuk">
      {(await searchParams).status === "reset" && (
        <p role="status">Kata sandi sudah diperbarui. Silakan masuk kembali.</p>
      )}
      <AuthForm mode="login" />
      <Link className="underline" href="/lupa-password">
        Lupa kata sandi
      </Link>
      <Link className="underline" href="/daftar">
        Daftar akun
      </Link>
    </AuthShell>
  );
}
