import { headers } from "next/headers";
import type { GoogleFlowMode } from "../policy";
import { beginGoogleSignIn } from "../server/google-actions";
import { appOrigin } from "../server/origin";
import { ServerSubmit } from "./server-submit";

export async function GoogleButton({
  mode,
}: Readonly<{ mode: GoogleFlowMode }>) {
  if (process.env.NODE_ENV === "development") {
    const requestHeaders = await headers();
    const host = (
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
    )
      ?.split(",")[0]
      ?.trim();
    if (
      host?.endsWith(".devtunnels.ms") &&
      host !== new URL(appOrigin()).host
    ) {
      return (
        <p
          role="status"
          className="rounded-lg border border-border p-3 text-sm text-muted-foreground"
        >
          Akses Google belum dikonfigurasi untuk alamat pratinjau ini.
        </p>
      );
    }
  }

  return (
    <form action={beginGoogleSignIn} className="grid">
      <input type="hidden" name="mode" value={mode} />
      <ServerSubmit
        variant="outline"
        pendingLabel="Membuka Google…"
        className={`rounded-[0.65rem] border-input/75 text-base font-semibold ${mode === "login" ? "min-h-[3.25rem]" : "min-h-[2.875rem]"}`}
      >
        {mode === "login" ? "Masuk dengan Google" : "Daftar dengan Google"}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
          <path
            fill="#4285f4"
            d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.9 6-15.1z"
          />
          <path
            fill="#34a853"
            d="M24 44c5.5 0 10.1-1.8 13.6-4.9l-6.7-5.2c-1.8 1.2-4.2 1.9-6.9 1.9a12 12 0 0 1-11.2-8.3H5.9v5.4A20 20 0 0 0 24 44z"
          />
          <path
            fill="#fbbc05"
            d="M12.8 27.5a12 12 0 0 1 0-7V15H5.9a20 20 0 0 0 0 18z"
          />
          <path
            fill="#ea4335"
            d="M24 12.2c3 0 5.6 1 7.6 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.9 15l6.9 5.5A12 12 0 0 1 24 12.2z"
          />
        </svg>
      </ServerSubmit>
    </form>
  );
}
