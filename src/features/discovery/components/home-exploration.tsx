import Link from "next/link";
import type { CultureSummary } from "@/features/exploration/server/catalogue";
import { archivePhoto, regionName } from "@/features/exploration/presentation";
import { ArrowUpRight, MapPin, Search, Sparkles, Drama } from "lucide-react";
import {
  DiscoveryPhoto,
  DiscoveryLink,
  DiscoveryBrand,
} from "@/components/shared/discovery-ui";

import { NearbyCulture, type NearbyPlace } from "./nearby-culture";

type Places = { readonly locations: readonly NearbyPlace[] };
export function QuickStrip({
  locations,
  href,
  progress,
  xp,
  active,
}: Places & {
  readonly href: string;
  readonly progress: string;
  readonly xp: number;
  readonly active: boolean;
}) {
  return (
    <section className="home-strip hidden lg:grid" aria-label="Akses cepat">
      <form action="/pencarian" role="search">
        <label className="relative flex w-full items-center">
          <Search
            className="absolute left-3.5 text-muted-foreground"
            size={18}
          />
          <input
            type="search"
            name="q"
            required
            aria-label="Cari budaya, bahasa, atau workshop"
            placeholder="Cari budaya atau workshop…"
            className="ui-focus min-h-11 w-full rounded-full border border-border bg-white pr-3 pl-10 text-sm"
          />
        </label>
      </form>
      <NearbyCulture locations={locations} />
      <div>
        <div>
          <strong>Belajar Budaya</strong>
          <p>
            {progress} · {xp} XP
          </p>
        </div>
        <Link href={href} className="home-pill">
          {active ? "Lanjutkan" : "Belajar"}
        </Link>
      </div>
    </section>
  );
}

export function Exploration({
  items,
}: {
  readonly items: readonly CultureSummary[];
}) {
  const selections = items
    .map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category.slug,
      categoryLabel: item.category.name,
      photo: archivePhoto(item.media[0]?.storage_path),
      region: regionName(item.locations[0]),
      detailHref: "/arsip-budaya/" + item.slug,
    }))
    .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  const categories = selections
    .filter(
      (item, i) =>
        selections.findIndex((other) => other.category === item.category) === i,
    )
    .slice(0, 5);
  return (
    <section
      className="home-explore hidden lg:grid"
      aria-label="Eksplorasi Budaya"
    >
      <h2>Eksplorasi Budaya</h2>
      <div className="home-categories">
        {categories.map((place) => (
          <Link
            className="ui-focus"
            key={place.category}
            href={
              "/arsip-budaya?category=" + encodeURIComponent(place.category)
            }
          >
            {place.photo ? (
              <span>
                <DiscoveryPhoto src={place.photo} alt="" sizes="52px" />
              </span>
            ) : (
              <span className="grid place-items-center bg-[#ebf3ec] text-primary">
                <Drama aria-hidden size={26} />
              </span>
            )}
            {place.categoryLabel === "Kriya dan keterampilan"
              ? "Kriya"
              : place.categoryLabel}
          </Link>
        ))}
      </div>
      <div className="user-section-heading">
        <h2>Rekomendasi Untukmu</h2>
        <DiscoveryLink href="/arsip-budaya" variant="text">
          Lihat Semua
        </DiscoveryLink>
      </div>
      <div className="grid grid-cols-4 gap-6">
        {selections.slice(0, 4).map((place) => (
          <Link
            key={place.id}
            className="ui-focus home-place"
            href={place.detailHref}
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-surface-sage">
              {place.photo && (
                <DiscoveryPhoto src={place.photo} alt="" sizes="24vw" />
              )}
            </div>
            <div className="grid gap-2 pt-4">
              <h3>{place.name}</h3>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin size={15} className="shrink-0" />
                {place.region}
              </p>
              <span className="mt-1 flex items-center justify-between text-sm font-semibold text-primary">
                Jelajahi <ArrowUpRight size={17} />
              </span>
            </div>
          </Link>
        ))}
        {!selections.length && (
          <p className="col-span-full">
            Belum ada pilihan arsip yang tersedia.
          </p>
        )}
      </div>
    </section>
  );
}
export function HomeFooter() {
  return (
    <div className="home-footer hidden lg:grid">
      <div>
        <DiscoveryBrand href="/beranda" />
        <p className="mt-3 max-w-sm">
          Jelajahi warisan Nusantara, belajar bersama pelaku budaya, dan
          dokumentasikan perjalananmu.
        </p>
      </div>
      {Object.entries({
        Eksplorasi: [
          ["Arsip Budaya", "/arsip-budaya"],
          ["Peta Budaya", "/arsip-budaya/peta"],
          ["Pelaku Budaya", "/pelaku-budaya"],
        ],
        "Komunitas & Belajar": [
          ["Bahasa Daerah", "/belajar-bahasa"],
          ["Program Regenerasi", "/regenerasi"],
          ["Katalog Workshop", "/workshop"],
        ],
        Informasi: [
          ["Kebijakan Privasi", "/kebijakan-privasi"],
          ["Syarat & Ketentuan", "/syarat-dan-ketentuan"],
        ],
      }).map(([title, links]) => (
        <div key={title} className="grid content-start gap-3">
          <strong>{title}</strong>
          {links.map(([label, href]) => (
            <Link className="ui-focus hover:underline" key={href} href={href}>
              {label}
            </Link>
          ))}
        </div>
      ))}
      <Link
        className="ui-focus fixed right-7 bottom-7 z-30 grid size-14 place-items-center rounded-full bg-primary text-white shadow-lg hover:bg-[#0e3727]"
        aria-label="Tanya Asisten Budaya AI"
        href="/asisten-budaya"
      >
        <Sparkles />
      </Link>
    </div>
  );
}
