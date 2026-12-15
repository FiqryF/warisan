import type { Metadata } from "next";
import { ArchiveContent } from "@/features/exploration/components/archive";

export const metadata: Metadata = { title: "Arsip Budaya | WARISAN" };

export default async function Page({ searchParams }: PageProps<"/budaya">) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-12 pt-28"
    >
      <h1 className="stitch-display">Arsip Budaya</h1>
      <p className="stitch-intro">
        Temukan budaya, lokasi, dan sumber yang tersedia untuk publik.
      </p>
      <ArchiveContent raw={await searchParams} base="/budaya" />
    </main>
  );
}
