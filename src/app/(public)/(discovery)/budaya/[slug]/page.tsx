import { CultureDetailContent } from "@/features/exploration/components/culture-detail";

export default async function Page({
  params,
}: Readonly<PageProps<"/budaya/[slug]">>) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-background pb-20 pt-24 sm:pt-28"
    >
      <div className="stitch-frame">
        <CultureDetailContent slug={(await params).slug} base="/budaya" />
      </div>
    </main>
  );
}
