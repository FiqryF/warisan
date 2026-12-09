import Link from "next/link";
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
  return (
    <AuthShell title="Atur ulang kata sandi">
      {(await canReset()) ? (
        <AuthForm mode="reset" />
      ) : (
        <>
          <p>Tautan pemulihan tidak tersedia atau sudah kedaluwarsa.</p>
          <Link className="underline" href="/lupa-password">
            Minta tautan pemulihan baru
          </Link>
        </>
      )}
    </AuthShell>
  );
}
