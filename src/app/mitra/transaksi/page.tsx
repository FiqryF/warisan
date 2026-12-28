import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { PaymentModeNotice } from "@/features/experiences/components/payment-mode-notice";
import { getPublicMidtransClientConfig } from "@/features/experiences/server/midtrans";
import {
  paymentStatuses,
  readWorkshopRevenue,
  type RevenueSearchParams,
} from "@/features/transactions/report";
import { PartnerPageHeader } from "@/features/partner-dashboard/components/partner-ui";
import { PartnerFinanceWorkspace } from "@/features/partner-dashboard/components/partner-finance-workspace";
import { WithdrawalPanel } from "@/features/transactions/withdrawal-panel";
import {
  readWithdrawalReport,
  simulatedWithdrawalsEnabled,
} from "@/features/transactions/withdrawal-report";

export const metadata: Metadata = {
  title: "Transaksi dan Pendapatan Mitra | WARISAN",
};

export default async function PartnerTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<RevenueSearchParams>;
}) {
  const { profile } = await requirePageAccount("partner");
  const params = await searchParams;
  const [data, withdrawals] = await Promise.all([
    readWorkshopRevenue({ role: "partner", ownerId: profile.id }, params),
    readWithdrawalReport(profile.id),
  ]);
  const { period, status, report } = data;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <PartnerPageHeader
        eyebrow="Keuangan & Saldo"
        title="Transaksi dan pendapatan Mitra"
        description="Rekap pembayaran workshop, komisi platform, refund, dan saldo bersih mitra."
      />

      <PaymentModeNotice
        context="summary"
        sandbox={getPublicMidtransClientConfig().sandbox_only}
      />

      {simulatedWithdrawalsEnabled() && (
        <WithdrawalPanel report={withdrawals} />
      )}

      <form
        action="/mitra/transaksi"
        method="get"
        className="partner-toolbar partner-toolbar-start"
      >
        <label className="grid gap-1 text-xs font-semibold text-foreground">
          <span>Periode</span>
          <select
            name="period"
            defaultValue={period}
            className="partner-select min-w-[160px]"
          >
            <option value="">Semua periode</option>
            <option value="30">30 hari terakhir</option>
            <option value="90">90 hari terakhir</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-foreground">
          <span>Status pembayaran</span>
          <select
            name="status"
            defaultValue={status}
            className="partner-select min-w-[190px]"
          >
            <option value="">Semua status</option>
            {Object.entries(paymentStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="self-end">
          <button type="submit" className="ui-focus partner-btn-primary">
            Terapkan filter
          </button>
        </div>
      </form>

      {report ? (
        <PartnerFinanceWorkspace report={report} />
      ) : (
        <p
          role="status"
          className="partner-panel partner-panel-body text-sm text-muted-foreground"
        >
          Laporan pendapatan belum tersedia. Muat ulang halaman untuk mencoba
          lagi.
        </p>
      )}
    </main>
  );
}
