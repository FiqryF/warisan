import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { PartnerDashboardLayout } from "@/components/navigation/partner-navigation";
import "@/styles/partner-console.css";

export default async function PartnerProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { profile } = await requirePageAccount("partner");

  let organizationName: string | null = null;
  try {
    const admin = createPrivilegedSupabaseClient();
    const { data } = await admin
      .from("partners")
      .select("name")
      .eq("owner_id", profile.id)
      .maybeSingle();
    organizationName = data?.name ?? null;
  } catch {
    organizationName = null;
  }

  return (
    <PartnerDashboardLayout
      name={profile.full_name}
      organizationName={organizationName}
    >
      {children}
    </PartnerDashboardLayout>
  );
}
