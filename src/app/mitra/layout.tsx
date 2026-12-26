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
  const { profile, email } = await requirePageAccount("partner");

  let organizationName: string | null = null;
  let partnerStatus: string | null = null;
  let partnerType: string | null = null;
  try {
    const admin = createPrivilegedSupabaseClient();
    const { data } = await admin
      .from("partners")
      .select("name, type, status")
      .eq("owner_id", profile.id)
      .maybeSingle();
    organizationName = data?.name ?? null;
    partnerStatus = data?.status ?? null;
    partnerType = data?.type ?? null;
  } catch {
    organizationName = null;
    partnerStatus = null;
    partnerType = null;
  }

  return (
    <PartnerDashboardLayout
      name={profile.full_name}
      email={email ?? undefined}
      organizationName={organizationName}
      partnerStatus={partnerStatus}
      partnerType={partnerType}
    >
      {children}
    </PartnerDashboardLayout>
  );
}
