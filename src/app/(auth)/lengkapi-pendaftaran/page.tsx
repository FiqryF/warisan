import { redirect } from "next/navigation";
import { AuthForm, authButton } from "@/features/auth/components/form";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";
import { completeGoogleRegistration } from "@/features/auth/server/google-actions";

export default async function CompleteRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state !== "consent_required") redirect("/masuk");
  const { status } = await searchParams;
  return (
    <AuthShell title="Lengkapi pendaftaran">
      <p>Lengkapi persetujuan untuk memakai akun Google di WARISAN.</p>
      {status === "required" && (
        <p role="status">Centang ketiga pernyataan untuk melanjutkan.</p>
      )}
      {status === "unavailable" && (
        <p role="status">Persetujuan belum tersimpan. Silakan coba lagi.</p>
      )}
      <form action={completeGoogleRegistration} className="grid gap-4">
        <label className="flex items-start gap-3">
          <input name="age_18_confirmed" type="checkbox" required />
          Saya berusia minimal 18 tahun.
        </label>
        <label className="flex items-start gap-3">
          <input name="accept_terms" type="checkbox" required />
          Saya menyetujui Ketentuan Penggunaan WARISAN.
        </label>
        <label className="flex items-start gap-3">
          <input name="accept_privacy" type="checkbox" required />
          Saya menyetujui Pemberitahuan Privasi WARISAN.
        </label>
        <button className={authButton} type="submit">
          Simpan dan lanjutkan
        </button>
      </form>
      <AuthForm mode="logout" />
    </AuthShell>
  );
}
