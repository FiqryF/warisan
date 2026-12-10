import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormField, Input } from "@/components/ui/form-controls";
import { AuthShell } from "@/features/auth/components/shell";
import { ServerSubmit } from "@/features/auth/components/server-submit";
import { resendConfirmation } from "@/features/auth/server/actions";
import { LINK_COOKIE } from "@/features/auth/server/flow";

const messages: Record<string, string> = {
  pending:
    "Jika email memenuhi syarat, petunjuk verifikasi akan dikirim. Periksa kotak masuk dan spam.",
  confirmed: "Email berhasil diverifikasi. Silakan masuk.",
  invalid: "Tautan tidak valid, sudah dipakai, atau kedaluwarsa.",
  unavailable: "Layanan email sementara tidak tersedia. Coba lagi nanti.",
  limited: "Permintaan terlalu sering. Coba lagi nanti.",
  "invalid-email": "Masukkan alamat email yang valid.",
};

export default async function VerifyPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ status?: string }>;
}>) {
  const status = (await searchParams).status ?? "";
  const pending = status === "link" && (await cookies()).has(LINK_COOKIE);
  let tone: "success" | "warning" | "info" = "info";
  if (status === "confirmed") tone = "success";
  else if (status && status !== "pending") tone = "warning";
  return (
    <AuthShell
      title="Verifikasi email"
      description={
        status !== "confirmed" && !pending
          ? "Gunakan tautan konfirmasi dari email WARISAN untuk mengaktifkan akun Anda."
          : undefined
      }
    >
      {pending ? (
        <form className="grid gap-3" action="/auth/callback" method="post">
          <Alert>Lanjutkan hanya jika Anda meminta tindakan ini.</Alert>
          <Button type="submit">Lanjutkan dari tautan email</Button>
        </form>
      ) : (
        <>
          <Alert role="status" tone={tone}>
            {Object.hasOwn(messages, status)
              ? messages[status]
              : "Periksa kotak masuk dan folder spam untuk menemukan email verifikasi."}
          </Alert>
          {status !== "confirmed" && (
            <form action={resendConfirmation} className="grid gap-3">
              <FormField id="verify-email" label="Email">
                <Input
                  id="verify-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </FormField>
              <ServerSubmit variant="outline" pendingLabel="Meminta tautan…">
                Minta ulang verifikasi
              </ServerSubmit>
            </form>
          )}
        </>
      )}
      <Link
        className="auth-link gap-2 justify-self-center text-sm"
        href="/masuk"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Kembali ke halaman masuk
      </Link>
    </AuthShell>
  );
}
