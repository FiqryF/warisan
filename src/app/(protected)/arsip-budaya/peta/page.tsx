import type { Metadata } from "next";
import { ArchiveContent } from "@/features/exploration/components/archive";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";

export const metadata: Metadata = { title: "Peta Budaya | WARISAN" };

export default async function Page({
  searchParams,
}: PageProps<"/arsip-budaya/peta">) {
  return (
    <UserFeaturePage
      title="Peta Budaya Nusantara"
      description="Temukan lokasi budaya dan telusuri prioritas regenerasi yang telah diterbitkan."
    >
      <ArchiveContent raw={await searchParams} base="/arsip-budaya" isMap />
    </UserFeaturePage>
  );
}
