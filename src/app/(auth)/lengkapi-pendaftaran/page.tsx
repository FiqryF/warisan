import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { CheckboxField } from "@/components/ui/form-controls";
import { AuthForm } from "@/features/auth/components/form";
import { AuthPolicyNotice } from "@/features/auth/components/policy-notice";
import { ServerSubmit } from "@/features/auth/components/server-submit";
import { AuthShell } from "@/features/auth/components/shell";
import { readPageAccount } from "@/features/auth/server/account";
import { completeGoogleRegistration } from "@/features/auth/server/google-actions";

export default async function CompleteRegistrationPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string }>;
}>) {
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state !== "consent_required") redirect("/masuk");
  const { status } = await searchParams;
  return (
    <AuthShell
      title="Lengkapi pendaftaran"
      description="Lengkapi persetujuan untuk mulai memakai akun Google Anda di WARISAN."
    >
      {status === "required" && (
        <Alert tone="warning" role="status">
          Centang ketiga pernyataan untuk melanjutkan.
        </Alert>
      )}
      {status === "unavailable" && (
        <Alert tone="error" role="status">
          Persetujuan belum tersimpan. Silakan coba lagi.
        </Alert>
      )}
      <AuthPolicyNotice />
      <form action={completeGoogleRegistration} className="grid gap-4">
        <fieldset className="rounded-xl border border-border bg-surface-sage px-4 py-2">
          <legend className="px-1 text-sm font-semibold text-primary">
            Persetujuan pendaftaran
          </legend>
          <CheckboxField name="age_18_confirmed" required>
            Saya berusia minimal 18 tahun.
          </CheckboxField>
          <CheckboxField name="accept_terms" required>
            Saya menyetujui Ketentuan Penggunaan WARISAN.
          </CheckboxField>
          <CheckboxField name="accept_privacy" required>
            Saya menyetujui Pemberitahuan Privasi WARISAN.
          </CheckboxField>
        </fieldset>
        <ServerSubmit pendingLabel="Menyimpan persetujuan…">
          Simpan dan lanjutkan
        </ServerSubmit>
      </form>
      <AuthForm mode="logout" />
    </AuthShell>
  );
}
