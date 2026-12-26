import "server-only";

import { z } from "zod";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

const rupiah = z.string().regex(/^\d+$/);
const revenueReport = z.object({
  gross: rupiah,
  commission: rupiah,
  partner: rupiah,
  refunds: rupiah,
  platform_balance: rupiah,
  partner_balance: rupiah,
  months: z.array(
    z.object({ month: z.string(), platform: rupiah, partner: rupiah }),
  ),
  history: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      partner_name: z.string(),
      status: z.string(),
      gross: rupiah,
      commission: rupiah.nullable(),
      partner: rupiah.nullable(),
      commission_bps: z.number().nullable(),
      refund: rupiah,
      recognized_at: z.string().nullable(),
      created_at: z.string(),
    }),
  ),
});

export const paymentStatuses = {
  pending: "Menunggu pembayaran",
  confirmed: "Terkonfirmasi",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  cancelled: "Dibatalkan",
  review_required: "Perlu ditinjau",
  refund_pending: "Menunggu refund",
  refunded: "Dikembalikan",
} as const;

export type RevenueReport = z.infer<typeof revenueReport>;
export type RevenueSearchParams = Record<string, string | string[] | undefined>;

export async function readWorkshopRevenue(
  actor: { role: "admin" } | { role: "partner"; ownerId: string },
  params: RevenueSearchParams,
) {
  const period =
    params.period === "30" || params.period === "90" ? params.period : "";
  const status =
    typeof params.status === "string" &&
    Object.hasOwn(paymentStatuses, params.status)
      ? params.status
      : "";
  const { data, error } = await createPrivilegedSupabaseClient().rpc(
    "warisan_workshop_revenue_report",
    {
      ...(actor.role === "partner" && { p_owner_id: actor.ownerId }),
      ...(period && {
        p_since: new Date(
          Date.now() - Number(period) * 86_400_000,
        ).toISOString(),
      }),
      ...(status && { p_status: status }),
    },
  );
  const parsed = revenueReport.safeParse(data);
  return {
    period,
    status,
    report: !error && parsed.success ? parsed.data : null,
  };
}
