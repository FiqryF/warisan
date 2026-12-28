import "server-only";

import { z } from "zod";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

const rupiah = z.string().regex(/^\d+$/);
const reportSchema = z.object({
  totals: z
    .object({
      available: rupiah,
      pending: rupiah,
      approved: rupiah,
      deficit: rupiah,
    })
    .nullable(),
  history: z.array(
    z.object({
      id: z.uuid(),
      partner_name: z.string(),
      amount: rupiah,
      status: z.enum(["pending", "approved", "rejected"]),
      requested_at: z.string(),
      reviewed_at: z.string().nullable(),
      review_note: z.string().nullable(),
    }),
  ),
});

export type WithdrawalReport = z.infer<typeof reportSchema>;

export function simulatedWithdrawalsEnabled() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ===
      "https://dodcgsuvunvkeihxmtmi.supabase.co" &&
    process.env.MIDTRANS_IS_PRODUCTION === "false"
  );
}

export async function readWithdrawalReport(actorId: string) {
  if (!simulatedWithdrawalsEnabled()) return null;
  const { data, error } = await createPrivilegedSupabaseClient().rpc(
    "warisan_simulated_withdrawal_report",
    { p_actor: actorId },
  );
  const parsed = reportSchema.safeParse(data);
  return !error && parsed.success ? parsed.data : null;
}
