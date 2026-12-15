import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";

export const metadata: Metadata = { title: "Portofolio | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Portofolio"
      description="Ruang privat untuk karya dan keterampilan budaya. Unggahan karya dan validasi mentor mengikuti Phase 7.10."
    >
      <DiscoveryLink href={userRoutes.profil.href} variant="outline">
        Kembali ke Profil
      </DiscoveryLink>
    </UserFeaturePage>
  );
}
