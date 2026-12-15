import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { UserWorkshopList } from "@/features/discovery/components/user-discovery-previews";

export const metadata: Metadata = { title: "Katalog Workshop | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Katalog Workshop"
      description="Lihat contoh pengalaman budaya dari komunitas. Jadwal dan reservasi mengikuti pengembangan katalog."
    >
      <UserWorkshopList />
    </UserFeaturePage>
  );
}
