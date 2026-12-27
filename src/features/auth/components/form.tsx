"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type SubmitEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { clearClientAuthState, notifySession } from "./session-monitor";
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
  const [feedback, setFeedback] = useState<{ message: string; ok: boolean }>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const config = configurations[mode];

  async function execute(
    payload?: Record<string, FormDataEntryValue | boolean>,
  ) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setFeedback(undefined);
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload ?? {}),
      });
      if (mode === "logout" && response.status === 204) {
        clearClientAuthState();
        notifySession();
        window.location.replace("/");

        return;
      }
      const result = await response.json();
      const destination: unknown = result.data?.redirect_to;
      if (
        response.ok &&
        typeof destination === "string" &&
        destinations.has(destination)
      ) {
        notifySession();
        window.location.replace(destination);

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

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const payload =
      mode === "register"
        ? {
            ...body,
            consent: body.consent === "on",
            age_18_confirmed: body.age_18_confirmed === "on",
          }
        : body;
    await execute(payload);
  }

  function clearFeedback() {
    setFeedback(undefined);
  }

  return {
    feedback,
    pending,
    submit,
    confirmLogout: () => execute(),
    clearFeedback,
  };
}

function LogoutConfirmDialog({
  pending,
  feedback,
  onCancel,
  onConfirm,
}: Readonly<{
  pending: boolean;
  feedback?: { message: string; ok: boolean };
  onCancel: () => void;
  onConfirm: () => void;
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="visible fixed inset-0 m-auto w-[min(25rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#d8d1c4] bg-[#faf8f3] p-0 text-[#1c1b18] shadow-[0_28px_72px_-20px_rgba(12,34,25,0.45),0_4px_18px_rgba(12,34,25,0.12)] backdrop:bg-[#0d2118]/65 backdrop:backdrop-blur-[3px]"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <div className="bg-[#1a3a2e] px-6 py-3.5 sm:px-7">
        <Image
          src="/images/brand/logo-horizontal-beige.webp"
          alt="WARISAN"
          width={108}
          height={22}
          className="h-[18px] w-auto select-none"
          unoptimized
        />
      </div>
      <div className="px-6 pt-6 pb-6 sm:px-7 sm:pt-7 sm:pb-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#645e55]">
          Konfirmasi Sesi
        </p>
        <h2
          id={titleId}
          className="font-display mt-2 text-[1.65rem] leading-[1.2] font-semibold tracking-[-0.02em] text-[#1c1b18] sm:text-[1.8rem]"
        >
          Yakin ingin keluar?
        </h2>
        <p
          id={descriptionId}
          className="mt-2.5 text-sm leading-[1.6] text-[#57524a]"
        >
          Sesi Anda di perangkat ini akan diakhiri. Untuk masuk kembali ke
          WARISAN, Anda perlu memasukkan email dan kata sandi lagi.
        </p>
        {feedback && !feedback.ok && (
          <div className="mt-4">
            <StatusAlert message={feedback.message} tone="error" />
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[#e4dfd4] pt-5 sm:grid sm:grid-cols-2 sm:gap-3">
          <button
            ref={cancelRef}
            type="button"
            disabled={pending}
            onClick={onCancel}
            className="ui-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#cfc8ba] bg-[#ffffff] px-5 text-sm font-semibold text-[#1c1b18] transition-colors hover:border-[#1a3a2e] hover:bg-[#f2efe7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Tidak
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="ui-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-[#b91c1c] px-5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Keluar…" : "Ya, Keluar"}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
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
            autoComplete={mode === "login" ? "off" : "email"}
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
            autoComplete={
              changing || mode === "login" ? "new-password" : "current-password"
            }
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
  const formRef = useRef<HTMLFormElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { feedback, pending, submit, confirmLogout, clearFeedback } =
    useAuthSubmission(mode);
  const config = configurations[mode];
  const style = getCompactStyle(mode);
  const button = pending && mode !== "logout" ? "Memproses…" : config.submit;

  useEffect(() => {
    if (mode !== "login") return;
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) formRef.current?.reset();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [mode]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    if (mode === "logout") {
      event.preventDefault();
      event.currentTarget.closest("details")?.removeAttribute("open");
      clearFeedback();
      setConfirmOpen(true);
      return;
    }
    void submit(event);
  }

  const submitButton = preservePlaceholderStyle ? (
    <button
      className={
        mode === "logout"
          ? "min-h-11 cursor-pointer rounded border border-[#b91c1c] bg-[#b91c1c] px-4 py-2 font-semibold text-white hover:bg-[#991b1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b91c1c] disabled:opacity-60"
          : "min-h-11 rounded border border-slate-900 bg-slate-900 px-4 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60"
      }
      type="submit"
      form={formId}
      disabled={pending}
    >
      {button}
    </button>
  ) : (
    <Button
      variant={mode === "logout" ? "destructive" : "primary"}
      type="submit"
      form={formId}
      pending={pending && mode !== "logout"}
      className={
        mode === "logout"
          ? "cursor-pointer bg-[#b91c1c] text-[#ffffff] hover:bg-[#991b1b]"
          : style?.submit
      }
    >
      {button}
    </Button>
  );
  return (
    <>
      <form
        ref={formRef}
        id={formId}
        method="post"
        action={config.endpoint}
        onSubmit={handleSubmit}
        autoComplete={mode === "login" ? "off" : undefined}
        className={
          preservePlaceholderStyle
            ? "grid gap-4"
            : (style?.form ?? "grid gap-3")
        }
        aria-busy={pending}
      >
        <AuthFields mode={mode} formId={formId} />
        {!alternative && submitButton}
        {mode !== "logout" && (
          <StatusAlert
            message={feedback?.message}
            tone={feedback?.ok ? "info" : "error"}
          />
        )}
      </form>
      {mode === "logout" && confirmOpen && (
        <LogoutConfirmDialog
          pending={pending}
          feedback={feedback}
          onCancel={() => {
            clearFeedback();
            setConfirmOpen(false);
          }}
          onConfirm={() => void confirmLogout()}
        />
      )}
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
