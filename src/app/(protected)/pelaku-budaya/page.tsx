import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, Star } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import { listPublicPractitioners } from "@/features/partners/server/service";
import { PARTNER_TYPE_LABELS } from "@/features/partners/schemas";

export const metadata: Metadata = {
  title: "Direktori Pelaku Budaya | WARISAN",
};

export default async function PelakuBudayaPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  await requirePageAccount("user");
  const sp = await searchParams;
  const search = typeof sp.search === "string" ? sp.search : undefined;
  const region = typeof sp.region === "string" ? sp.region : undefined;
  const type = typeof sp.type === "string" ? sp.type : undefined;

  const data = await listPublicPractitioners({
    search,
    region,
    type,
    page: 1,
    page_size: 24,
  });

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
        <h1 className="stitch-display">Pelaku Budaya Terverifikasi</h1>
        <p className="stitch-intro">
          Kenali sanggar, komunitas, mentor, dan mitra budaya terverifikasi yang
          menyelenggarakan Program Regenerasi dan Workshop di WARISAN.
        </p>
      </header>

      <form
        method="get"
        className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-4"
      >
        <input
          type="search"
          name="search"
          defaultValue={search ?? ""}
          placeholder="Cari nama, keahlian, atau wilayah..."
          aria-label="Cari pelaku budaya"
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm sm:col-span-2"
        />
        <select
          name="region"
          defaultValue={region ?? ""}
          aria-label="Filter wilayah"
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
        >
          <option value="">Semua Wilayah</option>
          {data.filters.regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            name="type"
            defaultValue={type ?? ""}
            aria-label="Filter jenis pelaku budaya"
            className="ui-focus min-h-11 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">Semua Jenis</option>
            {data.filters.types.map((t) => (
              <option key={t} value={t}>
                {PARTNER_TYPE_LABELS[t] ?? t}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="ui-focus min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Terapkan
          </button>
        </div>
      </form>

      {data.items.length === 0 ? (
        <Card className="grid gap-2 bg-background p-6 text-center">
          <p className="font-display text-base font-bold text-primary">
            Belum ada pelaku budaya yang cocok dengan filter tersebut
          </p>
          <p className="text-sm text-muted-foreground">
            Coba atur ulang filter wilayah atau kata kunci pencarian.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((partner) => (
            <Card
              key={partner.id}
              className="flex flex-col justify-between gap-4 bg-background p-5"
            >
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground">
                    <CheckCircle2
                      size={12}
                      aria-hidden="true"
                      className="mr-1"
                    />
                    {partner.is_demo
                      ? "Mitra Demonstrasi"
                      : "Mitra Terverifikasi"}
                  </Badge>
                  <Badge>{partner.type_label}</Badge>
                </div>
                <h2 className="font-display text-lg font-extrabold text-primary">
                  {partner.name}
                </h2>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <MapPin
                    size={14}
                    aria-hidden="true"
                    className="text-primary"
                  />
                  <span>
                    {partner.region} · {partner.expertise}
                  </span>
                </p>
                {partner.description && (
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {partner.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                  <span>{partner.regeneration_count} Program Regenerasi</span>
                  <span>·</span>
                  <span>{partner.workshop_count} Workshop</span>
                  {partner.average_rating !== null && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Star
                          size={12}
                          aria-hidden="true"
                          className="text-amber-500"
                        />
                        {partner.average_rating} ({partner.review_count} ulasan)
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div>
                <Link
                  href={`/pelaku-budaya/${partner.id}`}
                  className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <span>Lihat Profil Publik</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
