import Link from "next/link";
import { AuthShell } from "@/features/auth/components/shell";
import { AuthForm } from "@/features/auth/components/form";
import { readPageAccount } from "@/features/auth/server/account";

export default async function DeniedPage() {
  const account = await readPageAccount();
  return (
    <AuthShell title="Akses Ditolak">
      <p>Anda tidak memiliki izin untuk membuka halaman ini.</p>
      <Link
        className="underline"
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
