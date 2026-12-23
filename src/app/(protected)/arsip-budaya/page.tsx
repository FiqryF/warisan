import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { ArchiveContent } from "@/features/exploration/components/archive";

export const metadata: Metadata = { title: "Arsip Budaya | WARISAN" };

export default async function Page({
  searchParams,
}: PageProps<"/arsip-budaya">) {
  return (
    <UserFeaturePage
      title="Arsip Budaya"
      description="Cari budaya, telusuri sumber, dan jelajahi lokasi melalui peta."
      photo="/images/discovery/home-naga.webp"
    >
      <ArchiveContent raw={await searchParams} base="/arsip-budaya" />
    </UserFeaturePage>
  );
}
