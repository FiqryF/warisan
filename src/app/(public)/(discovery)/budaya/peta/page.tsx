import { BackButton } from "@/components/ui/back-button";
import { ArchiveContent } from "@/features/exploration/components/archive";

export default async function Page({
  searchParams,
}: PageProps<"/budaya/peta">) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-16 pt-28"
    >
      <div>
        <BackButton fallbackHref="/budaya" label="Kembali" />
      </div>
      <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
        Peta Budaya Nusantara
      </h1>
      <ArchiveContent raw={await searchParams} base="/budaya" isMap />
    </main>
  );
}
