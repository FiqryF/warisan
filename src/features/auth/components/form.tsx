"use client";

import Link from "next/link";
import {
  useId,
  useRef,
  useState,
  type SubmitEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusAlert } from "@/components/ui/feedback";
import { CheckboxField, FormField, Input } from "@/components/ui/form-controls";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/surfaces";
import { passwordRequirements } from "../password-policy";

const configurations = {
  login: { endpoint: "/api/v1/auth/login", submit: "Masuk" },
  register: { endpoint: "/api/v1/auth/register", submit: "Daftar Akun" },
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
  "/beranda",
  "/mitra",
  "/admin",
  "/masuk?status=reset",
  "/verifikasi-email?status=pending",
  "/",
]);
type AuthMode = keyof typeof configurations;

const compactStyles = {
  login: {
    input: "rounded-[0.65rem] border-input/85 min-h-[3.25rem] px-5 lg:min-h-14",
    submit: "w-full min-h-[3.25rem] text-base font-bold",
    form: "grid gap-3 lg:gap-4",
    email: "Email",
  },
  register: {
    input:
      "rounded-[0.65rem] border-input/85 min-h-[2.875rem] lg:min-h-[3.25rem]",
    submit: "w-full min-h-[2.875rem] text-base font-bold",
    form: "grid gap-1.5 lg:gap-2.5",
    email: "Email (contoh@email.com)",
  },
} as const;

function getCompactStyle(mode: AuthMode) {
  return mode === "login" || mode === "register"
    ? compactStyles[mode]
    : undefined;
}

function useAuthSubmission(mode: AuthMode) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ message: string; ok: boolean }>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const config = configurations[mode];

  async function submit(event: SubmitEvent<HTMLFormElement>) {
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
    setFeedback(undefined);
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
      setFeedback({
        ok: response.ok,
        message: response.ok
          ? (result.data?.message ?? "Permintaan selesai.")
          : (result.error?.message ?? "Permintaan belum berhasil."),
      });
    } catch {
      setFeedback({
        ok: false,
        message: "Layanan sementara tidak dapat dihubungi.",
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { feedback, pending, submit };
}

function AuthFields({
  mode,
  formId,
}: Readonly<{ mode: AuthMode; formId: string }>) {
  const changing = mode === "register" || mode === "reset";
  const style = getCompactStyle(mode);
  const compact = Boolean(style);
  const inputStyle = style?.input;
  const nameId = formId + "-name";
  const emailId = formId + "-email";
  const passwordId = formId + "-password";
  const confirmationId = formId + "-confirmation";
  return (
    <>
      {mode === "register" && (
        <FormField id={nameId} label="Nama lengkap" hideLabel={compact}>
          <Input
            id={nameId}
            name="full_name"
            placeholder="Nama lengkap"
            className={inputStyle}
            autoComplete="name"
            required
            maxLength={150}
          />
        </FormField>
      )}
      {mode !== "reset" && mode !== "logout" && (
        <FormField id={emailId} label="Email" hideLabel={compact}>
          <Input
            id={emailId}
            name="email"
            placeholder={style?.email}
            className={inputStyle}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </FormField>
      )}
      {(changing || mode === "login") && (
        <FormField
          id={passwordId}
          label={mode === "reset" ? "Kata sandi baru" : "Kata sandi"}
          hint={changing ? passwordRequirements : undefined}
          hideLabel={compact}
          hintOnFocus={compact}
        >
          <PasswordInput
            id={passwordId}
            name="password"
            placeholder={compact ? "Kata sandi" : undefined}
            className={inputStyle}
            autoComplete={changing ? "new-password" : "current-password"}
            required
            aria-describedby={changing ? passwordId + "-help" : undefined}
          />
        </FormField>
      )}
      {changing && (
        <FormField
          id={confirmationId}
          label="Konfirmasi kata sandi"
          hideLabel={compact}
        >
          <PasswordInput
            id={confirmationId}
            name="password_confirmation"
            placeholder={compact ? "Masukkan kata sandi lagi" : undefined}
            className={inputStyle}
            autoComplete="new-password"
            required
          />
        </FormField>
      )}
      {mode === "login" && (
        <Link
          className="auth-link -mt-1 min-h-9 justify-self-end text-sm no-underline hover:underline"
          href="/lupa-password"
        >
          Lupa kata sandi?
        </Link>
      )}
      {mode === "register" && (
        <div>
          <CheckboxField
            name="age_18_confirmed"
            labelClassName="min-h-7 gap-2 py-1"
            className="mt-0.5 size-4"
            required
          >
            Saya berusia minimal 18 tahun.
          </CheckboxField>
          <CheckboxField
            name="consent"
            labelClassName="min-h-7 gap-2 py-1"
            className="mt-0.5 size-4"
            required
          >
            Saya menerima syarat dan pemberitahuan privasi lingkungan
            pengembangan.
          </CheckboxField>
        </div>
      )}
    </>
  );
}

export function AuthForm({
  mode,
  preservePlaceholderStyle = false,
  alternative,
}: Readonly<{
  mode: AuthMode;
  preservePlaceholderStyle?: boolean;
  alternative?: ReactNode;
}>) {
  const formId = useId();
  const { feedback, pending, submit } = useAuthSubmission(mode);
  const config = configurations[mode];
  const style = getCompactStyle(mode);
  const button = pending ? "Memproses…" : config.submit;
  const submitButton = preservePlaceholderStyle ? (
    <button
      className="min-h-11 rounded border border-slate-900 bg-slate-900 px-4 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60"
      type="submit"
      form={formId}
      disabled={pending}
    >
      {button}
    </button>
  ) : (
    <Button
      variant={mode === "logout" ? "outline" : "primary"}
      type="submit"
      form={formId}
      pending={pending}
      className={style?.submit}
    >
      {button}
    </Button>
  );
  return (
    <>
      <form
        id={formId}
        method="post"
        action={config.endpoint}
        onSubmit={submit}
        className={
          preservePlaceholderStyle
            ? "grid gap-4"
            : (style?.form ?? "grid gap-3")
        }
        aria-busy={pending}
      >
        <AuthFields mode={mode} formId={formId} />
        {!alternative && submitButton}
        <StatusAlert
          message={feedback?.message}
          tone={feedback?.ok ? "info" : "error"}
        />
      </form>
      {alternative && (
        <div className={`grid ${mode === "login" ? "gap-4" : "gap-3"}`}>
          <Separator label="atau" />
          {alternative}
          {submitButton}
        </div>
      )}
    </>
  );
}
