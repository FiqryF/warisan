import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";
import {
  EMPTY_ADMIN_HEADER_ALERTS,
  readAdminHeaderAlerts,
} from "@/features/admin-dashboard/server/overview";
import { AdminDashboardLayout } from "@/components/navigation/admin-navigation";
import "@/styles/admin-console.css";

export default async function AdminProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [{ profile, email }, alerts] = await Promise.all([
    requirePageAccount("admin"),
    readAdminHeaderAlerts().catch(() => EMPTY_ADMIN_HEADER_ALERTS),
  ]);

  return (
    <AdminDashboardLayout
      name={profile.full_name}
      email={email ?? "admin@warisan"}
      alerts={alerts}
    >
      {children}
    </AdminDashboardLayout>
  );
}
