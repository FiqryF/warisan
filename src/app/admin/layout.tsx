import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";
import { AdminDashboardLayout } from "@/components/navigation/admin-navigation";
import "@/styles/admin-console.css";

export default async function AdminProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { profile, email } = await requirePageAccount("admin");
  return (
    <AdminDashboardLayout
      name={profile.full_name}
      email={email ?? "admin@warisan"}
    >
      {children}
    </AdminDashboardLayout>
  );
}
