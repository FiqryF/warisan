import Link from "next/link";
import { ErrorState } from "@/components/ui/feedback";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { AuthForm } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";
import { confirmedRecovery } from "@/features/auth/server/flow";

async function canReset() {
  try {
    const client = await createRequestSupabaseClient({ recovery: true });
    const user = await client.auth.getUser();
    const claims = await client.auth.getClaims();
    return (
      !!user.data.user &&
      !user.error &&
      !claims.error &&
      (await confirmedRecovery(
        user.data.user.id,
        claims.data?.claims.session_id,
      ))
    );
  } catch {
    return false;
  }
}

export default async function ResetPage() {
  const allowed = await canReset();
  return (
    <AuthShell
      title="Atur ulang kata sandi"
      description={
        allowed
          ? "Tetapkan kata sandi baru untuk akun WARISAN Anda."
          : undefined
      }
    >
      {allowed ? (
        <AuthForm mode="reset" />
      ) : (
        <>
          <ErrorState title="Tautan pemulihan tidak tersedia">
            Tautan mungkin sudah dipakai atau kedaluwarsa.
          </ErrorState>
          <Link
            className="auth-link justify-self-start text-sm"
            href="/lupa-password"
          >
            Minta tautan pemulihan baru
          </Link>
          <Link className="auth-link justify-self-start text-sm" href="/masuk">
            Kembali ke halaman masuk
          </Link>
        </>
      )}
    </AuthShell>
  );
}
