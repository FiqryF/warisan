"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  requireAdminApi,
  verifyAdminReauthPassword,
} from "@/features/admin-dashboard/server/guard";
import { requireVerifiedPartnerApi } from "@/features/partner-dashboard/server/guard";
import { simulatedWithdrawalsEnabled } from "./withdrawal-report";

type Result = { ok: boolean; message: string };
const unavailable: Result = {
  ok: false,
  message: "Layanan pencairan simulasi sementara tidak tersedia.",
};

function resultFor(code: string | null, success: string): Result {
  if (code === "ok") {
    revalidatePath("/mitra/transaksi");
    revalidatePath("/mitra");
    revalidatePath("/admin/transaksi");
    return { ok: true, message: success };
  }
  const errors = new Map([
    [
      "insufficient",
      "Saldo simulasi tidak cukup. Periksa saldo dan pengajuan terbaru.",
    ],
    ["forbidden", "Akun atau status kemitraan tidak memenuhi syarat."],
    ["conflict", "Pengajuan sudah diproses atau berubah. Muat ulang halaman."],
    ["not_found", "Pengajuan tidak ditemukan."],
    ["invalid", "Data pengajuan tidak valid."],
  ]);
  return { ok: false, message: errors.get(code ?? "") ?? unavailable.message };
}

export async function requestSimulatedWithdrawal(
  _previous: Result | null,
  form: FormData,
): Promise<Result> {
  if (!simulatedWithdrawalsEnabled()) return unavailable;
  const parsed = z
    .object({
      id: z.uuid(),
      amount: z
        .string()
        .regex(/^[1-9][0-9]{0,15}$/)
        .transform(Number)
        .pipe(z.int().positive()),
    })
    .safeParse({ id: form.get("id"), amount: form.get("amount") });
  if (!parsed.success)
    return {
      ok: false,
      message: "Masukkan nominal rupiah bulat lebih dari nol.",
    };
  const guard = await requireVerifiedPartnerApi();
  if (!guard.ok) return { ok: false, message: guard.message };
  const { data, error } = await guard.ctx.admin.rpc(
    "warisan_request_simulated_withdrawal",
    {
      p_actor: guard.ctx.profile.id,
      p_id: parsed.data.id,
      p_amount: parsed.data.amount,
    },
  );
  return error
    ? unavailable
    : resultFor(
        data,
        "Pengajuan dikirim. Saldo ditahan hingga Admin mengambil keputusan.",
      );
}

export async function reviewSimulatedWithdrawal(
  _previous: Result | null,
  form: FormData,
): Promise<Result> {
  if (!simulatedWithdrawalsEnabled()) return unavailable;
  const parsed = z
    .object({
      id: z.uuid(),
      decision: z.enum(["approved", "rejected"]),
      note: z.string().trim().min(5).max(500),
      password: z.string().min(6).max(128),
    })
    .safeParse({
      id: form.get("id"),
      decision: form.get("decision"),
      note: form.get("note"),
      password: form.get("password"),
    });
  if (!parsed.success)
    return {
      ok: false,
      message: "Pilih keputusan dan lengkapi catatan serta kata sandi Admin.",
    };
  const guard = await requireAdminApi();
  if (!guard.ok) return { ok: false, message: guard.message };
  const reauth = await verifyAdminReauthPassword(
    guard.ctx.email,
    parsed.data.password,
  );
  if (!reauth.ok) return { ok: false, message: reauth.message };
  const { data, error } = await guard.ctx.admin.rpc(
    "warisan_review_simulated_withdrawal",
    {
      p_actor: guard.ctx.profile.id,
      p_id: parsed.data.id,
      p_decision: parsed.data.decision,
      p_note: parsed.data.note,
    },
  );
  return error
    ? unavailable
    : resultFor(data, "Keputusan pencairan simulasi tersimpan.");
}
