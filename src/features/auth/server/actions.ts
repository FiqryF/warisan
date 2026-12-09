"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { allowedOrigin, emailInput } from "../policy";
import { appOrigin, authCallbackUrl } from "./origin";
import { reserveAttempt } from "./throttle";

export async function resendConfirmation(form: FormData) {
  const requestHeaders = await headers();
  if (!allowedOrigin(requestHeaders.get("origin"), appOrigin()))
    redirect("/akses-ditolak");
  const inputs = emailInput.safeParse({
    email: form.get("email"),
    captcha_token: form.get("captcha_token") || undefined,
  });
  if (!inputs.success) redirect("/verifikasi-email?status=invalid-email");
  let result = "pending";
  try {
    if (!(await reserveAttempt("resend", inputs.data.email, requestHeaders))) {
      result = "limited";
    } else {
      const client = await createRequestSupabaseClient({ writeCookies: true });
      const { error } = await client.auth.resend({
        email: inputs.data.email,
        type: "signup",
        options: {
          emailRedirectTo: authCallbackUrl(),
          captchaToken: inputs.data.captcha_token,
        },
      });
      if (
        error &&
        !["user_not_found", "email_already_confirmed"].includes(
          error.code ?? "",
        )
      ) {
        result =
          error.status === 429 || error.code?.includes("rate_limit")
            ? "limited"
            : "unavailable";
      }
    }
  } catch {
    result = "unavailable";
  }
  redirect("/verifikasi-email?status=" + result);
}
