import { CultureDetailContent } from "@/features/exploration/components/culture-detail";

export default async function Page({ params }: PageProps<"/budaya/[slug]">) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-12 pt-28"
    >
      <CultureDetailContent slug={(await params).slug} base="/budaya" />
    </main>
  );
}
