import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { ArchiveContent } from "@/features/exploration/components/archive";

export const metadata: Metadata = { title: "Arsip Budaya | WARISAN" };

export default async function Page({ searchParams }: PageProps<"/budaya">) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-16 pt-28"
    >
      <div>
        <BackButton fallbackHref="/" label="Kembali" />
      </div>
      <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
        Arsip Budaya
      </h1>
      <p className="stitch-intro text-[var(--ink-secondary)]">
        Temukan budaya, lokasi, dan sumber yang tersedia untuk publik.
      </p>
      <ArchiveContent raw={await searchParams} base="/budaya" />
    </main>
  );
}
