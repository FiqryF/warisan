"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { allowedOrigin, googleConsentInput, googleFlowMode } from "../policy";
import { readAccount, readPageAccount } from "./account";
import { googleEntry, startGoogleFlow } from "./google";
import { appOrigin } from "./origin";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

export async function beginGoogleSignIn(form: FormData) {
  const mode = googleFlowMode.safeParse(form.get("mode"));
  if (
    !mode.success ||
    !allowedOrigin((await headers()).get("origin"), appOrigin())
  )
    redirect("/masuk?google=invalid");
  const account = await readPageAccount();
  if (account.state === "allowed") redirect(account.destination);
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
  let destination = googleEntry(mode.data, "unavailable");
  try {
    destination = await startGoogleFlow(mode.data);
  } catch {
    // Keep provider details and any request authentication material out of the response.
  }
  redirect(destination);
}

export async function completeGoogleRegistration(form: FormData) {
  if (!allowedOrigin((await headers()).get("origin"), appOrigin()))
    redirect("/masuk?google=invalid");
  const client = await createRequestSupabaseClient({ writeCookies: true });
  const account = await readAccount(client, true);
  if (account.state === "allowed") redirect(account.destination);
  if (account.state !== "consent_required") redirect("/masuk?google=invalid");

  const inputs = googleConsentInput.safeParse({
    age_18_confirmed: form.get("age_18_confirmed") === "on",
    accept_terms: form.get("accept_terms") === "on",
    accept_privacy: form.get("accept_privacy") === "on",
  });
  if (!inputs.success) redirect("/lengkapi-pendaftaran?status=required");
  const completed = await client.rpc(
    "complete_google_registration",
    inputs.data,
  );
  if (completed.error) redirect("/lengkapi-pendaftaran?status=unavailable");

  const verified = await readAccount(client, true);
  if (verified.state === "allowed") redirect(verified.destination);
  redirect("/lengkapi-pendaftaran?status=unavailable");
}
