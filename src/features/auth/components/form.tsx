"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { passwordRequirements } from "../password-policy";

const configurations = {
  login: { endpoint: "/api/v1/auth/login", submit: "Masuk" },
  register: { endpoint: "/api/v1/auth/register", submit: "Daftar" },
  forgot: {
    endpoint: "/api/v1/auth/forgot-password",
    submit: "Minta tautan pemulihan",
  },
  reset: {
    endpoint: "/api/v1/auth/reset-password",
    submit: "Simpan kata sandi baru",
  },
  logout: { endpoint: "/api/v1/auth/logout", submit: "Keluar" },
} as const;

const destinations = new Set([
  "/profil",
  "/mitra",
  "/admin",
  "/masuk?status=reset",
  "/verifikasi-email?status=pending",
  "/",
]);
export const authField =
  "min-h-11 w-full rounded border border-slate-500 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900";
export const authButton =
  "min-h-11 rounded border border-slate-900 bg-slate-900 px-4 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60";

export function AuthForm({ mode }: { mode: keyof typeof configurations }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const config = configurations[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const payload =
      mode === "register"
        ? {
            ...body,
            consent: body.consent === "on",
            age_18_confirmed: body.age_18_confirmed === "on",
          }
        : body;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (mode === "logout" && response.status === 204) {
        router.replace("/");
        router.refresh();
        return;
      }
      const result = await response.json();
      const destination: unknown = result.data?.redirect_to;
      if (
        response.ok &&
        typeof destination === "string" &&
        destinations.has(destination)
      ) {
        router.replace(destination);
        router.refresh();
        return;
      }
      setMessage(
        response.ok
          ? (result.data?.message ?? "Permintaan selesai.")
          : (result.error?.message ?? "Permintaan belum berhasil."),
      );
    } catch {
      setMessage("Layanan sementara tidak dapat dihubungi.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const changing = mode === "register" || mode === "reset";
  return (
    <form
      method="post"
      action={config.endpoint}
      onSubmit={submit}
      className="grid gap-4"
      aria-busy={pending}
      aria-describedby="form-status"
    >
      {mode === "register" && (
        <label className="grid gap-1">
          Nama lengkap
          <input
            className={authField}
            name="full_name"
            autoComplete="name"
            required
            maxLength={150}
          />
        </label>
      )}
      {mode !== "reset" && mode !== "logout" && (
        <label className="grid gap-1">
          Email
          <input
            className={authField}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
      )}
      {(changing || mode === "login") && (
        <label className="grid gap-1">
          {mode === "reset" ? "Kata sandi baru" : "Kata sandi"}
          <input
            className={authField}
            type="password"
            name="password"
            autoComplete={changing ? "new-password" : "current-password"}
            required
            aria-describedby={changing ? "password-rules" : undefined}
          />
        </label>
      )}
      {changing && (
        <>
          <p id="password-rules" className="text-sm">
            {passwordRequirements}
          </p>
          <label className="grid gap-1">
            Konfirmasi kata sandi
            <input
              className={authField}
              type="password"
              name="password_confirmation"
              autoComplete="new-password"
              required
            />
          </label>
        </>
      )}
      {mode === "register" && (
        <>
          <label className="flex min-h-11 items-start gap-2">
            <input
              className="mt-1 size-5 shrink-0"
              type="checkbox"
              name="age_18_confirmed"
              required
            />
            Saya berusia minimal 18 tahun.
          </label>
          <label className="flex min-h-11 items-start gap-2">
            <input
              className="mt-1 size-5 shrink-0"
              type="checkbox"
              name="consent"
              required
            />
            Saya menerima syarat dan pemberitahuan privasi lingkungan
            pengembangan.
          </label>
        </>
      )}
      <button className={authButton} type="submit" disabled={pending}>
        {pending ? "Memproses…" : config.submit}
      </button>
      <p id="form-status" role="status" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
