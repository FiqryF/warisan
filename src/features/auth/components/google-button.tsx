"use client";

import { useFormStatus } from "react-dom";
import type { GoogleFlowMode } from "../policy";
import { beginGoogleSignIn } from "../server/google-actions";

function GoogleSubmit({ mode }: { mode: GoogleFlowMode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 rounded border border-slate-500 px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
    >
      {pending
        ? "Membuka Google…"
        : mode === "login"
          ? "Masuk dengan Google"
          : "Daftar dengan Google"}
    </button>
  );
}

export function GoogleButton({ mode }: { mode: GoogleFlowMode }) {
  return (
    <form action={beginGoogleSignIn} className="grid">
      <input type="hidden" name="mode" value={mode} />
      <GoogleSubmit mode={mode} />
    </form>
  );
}
