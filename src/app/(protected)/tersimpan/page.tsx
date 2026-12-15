import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";

export const metadata: Metadata = { title: "Tersimpan | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Tersimpan"
      description="Koleksi budaya dan kegiatan yang kamu simpan akan tersedia ketika fitur penyimpanan terhubung."
    >
      <DiscoveryLink href={userRoutes.arsip.href}>
        Jelajahi Arsip Budaya
      </DiscoveryLink>
    </UserFeaturePage>
  );
}
