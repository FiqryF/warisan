import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";

export const metadata: Metadata = { title: "Aktivitas Saya | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Aktivitas Saya"
      description="Riwayat belajar, program, dan workshop akan tersedia ketika pencatatan aktivitas terhubung."
    >
      <div className="user-feature-actions">
        <DiscoveryLink href={userRoutes.belajar.href}>
          Mulai Belajar
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.workshop.href} variant="outline">
          Jelajahi Workshop
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.tersimpan.href} variant="text">
          Buka Tersimpan
        </DiscoveryLink>
      </div>
    </UserFeaturePage>
  );
}
