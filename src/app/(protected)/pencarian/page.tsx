import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { requirePageAccount } from "@/features/auth/server/account";
import { globalSearchQuerySchema } from "@/features/search/schemas";
import { runGlobalSearch } from "@/features/search/server/service";
import { SearchWorkspace } from "@/features/search/components/search-workspace";

export const metadata: Metadata = { title: "Pencarian Global | WARISAN" };

export default async function PencarianPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  await requirePageAccount("user");
  const sp = await searchParams;
  const parsed = globalSearchQuerySchema.safeParse({
    q: typeof sp.q === "string" ? sp.q : "",
    category: typeof sp.category === "string" ? sp.category : undefined,
    region: typeof sp.region === "string" ? sp.region : undefined,
    culture_category:
      typeof sp.culture_category === "string" ? sp.culture_category : undefined,
    price_type: typeof sp.price_type === "string" ? sp.price_type : undefined,
    partner_type:
      typeof sp.partner_type === "string" ? sp.partner_type : undefined,
    sort: typeof sp.sort === "string" ? sp.sort : undefined,
    page: typeof sp.page === "string" ? sp.page : undefined,
    page_size: typeof sp.page_size === "string" ? sp.page_size : undefined,
  });

  const query = parsed.success
    ? parsed.data
    : globalSearchQuerySchema.parse({});
  const initialData = await runGlobalSearch(query);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Pencarian Budaya &amp; Kegiatan</h1>
        <p className="stitch-intro">
          Temukan Arsip Budaya, Program Regenerasi, Katalog Workshop, Pelaku
          Budaya terverifikasi, dan Pembelajaran Bahasa Daerah.
        </p>
      </header>

      <SearchWorkspace
        initialData={initialData}
        initialFilters={{
          region: query.region ?? "",
          cultureCategory: query.culture_category ?? "",
          priceType: query.price_type,
          partnerType: query.partner_type ?? "",
        }}
      />
    </main>
  );
}
