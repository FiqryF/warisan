import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { WorkshopRevenueDashboard } from "@/features/transactions/revenue-dashboard";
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
  await requirePageAccount("admin");
  const data = await readWorkshopRevenue({ role: "admin" }, await searchParams);
  return <WorkshopRevenueDashboard admin {...data} />;
}
