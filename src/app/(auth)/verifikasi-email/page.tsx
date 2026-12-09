import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "@/features/auth/components/shell";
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
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const status = (await searchParams).status ?? "";
  const pending = status === "link" && (await cookies()).has(LINK_COOKIE);
  return (
    <AuthShell title="Verifikasi email">
      {pending ? (
        <form className="grid gap-3" action="/auth/callback" method="post">
          <p>Lanjutkan hanya jika Anda meminta tindakan ini.</p>
          <button
            className="min-h-11 rounded bg-slate-900 px-4 text-white"
            type="submit"
          >
            Lanjutkan dari tautan email
          </button>
        </form>
      ) : (
        <>
          <p role="status">
            {Object.hasOwn(messages, status)
              ? messages[status]
              : "Buka tautan verifikasi dari email WARISAN."}
          </p>
          {status !== "confirmed" && (
            <form action={resendConfirmation} className="grid gap-3">
              <label className="grid gap-1">
                Email
                <input
                  className="min-h-11 rounded border border-slate-500 px-3"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
              <button
                className="min-h-11 rounded bg-slate-900 px-4 text-white"
                type="submit"
              >
                Minta ulang verifikasi
              </button>
            </form>
          )}
        </>
      )}
      <Link className="underline" href="/masuk">
        Kembali ke halaman masuk
      </Link>
    </AuthShell>
  );
}
