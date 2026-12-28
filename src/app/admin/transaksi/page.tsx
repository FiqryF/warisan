import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { WorkshopRevenueDashboard } from "@/features/transactions/revenue-dashboard";
import { WithdrawalPanel } from "@/features/transactions/withdrawal-panel";
import {
  readWithdrawalReport,
  simulatedWithdrawalsEnabled,
} from "@/features/transactions/withdrawal-report";
import {
  readWorkshopRevenue,
  type RevenueSearchParams,
} from "@/features/transactions/report";

export const metadata: Metadata = {
  title: "Transaksi dan Pendapatan Platform | WARISAN",
};

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<RevenueSearchParams>;
}) {
  const { profile } = await requirePageAccount("admin");
  const params = await searchParams;
  const [data, withdrawals] = await Promise.all([
    readWorkshopRevenue({ role: "admin" }, params),
    readWithdrawalReport(profile.id),
  ]);
  return (
    <WorkshopRevenueDashboard
      admin
      {...data}
      withdrawals={
        simulatedWithdrawalsEnabled() && (
          <WithdrawalPanel admin report={withdrawals} />
        )
      }
    />
  );
}
