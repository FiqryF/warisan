import Link from "next/link";
import { Alert } from "@/components/ui/feedback";
import { AuthShell } from "@/features/auth/components/shell";
import { AuthForm } from "@/features/auth/components/form";
import { readPageAccount } from "@/features/auth/server/account";

export default async function DeniedPage() {
  const account = await readPageAccount();
  return (
    <AuthShell title="Akses ditolak">
      <Alert tone="warning">
        Anda tidak memiliki izin untuk membuka halaman ini.
      </Alert>
      <Link
        className="auth-link justify-self-start text-sm"
        href={account.state === "allowed" ? account.destination : "/masuk"}
      >
        {account.state === "allowed"
          ? "Kembali ke halaman yang diizinkan"
          : "Kembali ke halaman masuk"}
      </Link>
      {account.state !== "guest" && <AuthForm mode="logout" />}
    </AuthShell>
  );
}
