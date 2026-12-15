import { ArchiveContent } from "@/features/exploration/components/archive";

export default async function Page({
  searchParams,
}: PageProps<"/budaya/peta">) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-12 pt-28"
    >
      <h1 className="stitch-display">Peta Budaya Nusantara</h1>
      <ArchiveContent raw={await searchParams} base="/budaya" isMap />
    </main>
  );
}
