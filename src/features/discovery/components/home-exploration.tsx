"use client";
import { useEffect, useRef, useState } from "react";
import { HomeDetail } from "./home-detail";
import Link from "next/link";

import { ArrowUpRight, MapPin, Search } from "lucide-react";
import {
  DiscoveryPhoto,
  DiscoveryLink,
  DiscoveryBrand,
} from "@/components/shared/discovery-ui";

import { NearbyCulture, type NearbyPlace } from "./nearby-culture";

type Place = {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  photo: string;
  region: string;
  detailHref: string;
  description: string;
};
type Places = { readonly locations: readonly NearbyPlace[] };
export function QuickStrip({
  locations,
  selections,
  href,
  progress,
  xp,
  active,
}: Places & {
  readonly selections: Place[];
  readonly href: string;
  readonly progress: string;
  readonly xp: number;
  readonly active: boolean;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        !(event.target instanceof HTMLElement) ||
        event.target.closest("input,textarea,select,[contenteditable]") ||
        !search.current?.offsetWidth
      )
        return;
      event.preventDefault();
      search.current.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  return (
    <>
      <section className="home-strip" aria-label="Akses cepat">
        <form action="/pencarian" role="search">
          <label className="relative flex w-full items-center">
            <Search
              className="absolute left-3.5 text-muted-foreground"
              size={18}
            />
            <input
              ref={search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              type="search"
              name="q"
              required
              aria-label="Cari budaya, bahasa, atau workshop"
              placeholder="Cari budaya, bahasa, atau workshop..."
              className="ui-focus min-h-11 w-full rounded-full border border-border bg-white pr-3 pl-10 text-sm"
            />
            <kbd className="hidden rounded border border-stone-300 px-1.5 text-xs lg:inline-flex">
              /
            </kbd>
          </label>
        </form>
        <NearbyCulture locations={locations} />
        <div>
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5 lg:justify-start lg:gap-2">
              <strong>Bahasa Daerah</strong>
              <b className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[#f6e2da] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#9a3918]">
                {xp} XP
              </b>
            </div>
            <p>{progress}</p>
          </div>
          <Link href={href} className="home-pill">
            {active ? "Lanjutkan Belajar" : "Mulai Belajar"}
          </Link>
        </div>
      </section>
      <Exploration query={query} selections={selections} />
    </>
  );
}

function Exploration({
  query,
  selections,
}: {
  query: string;
  selections: Place[];
}) {
  const [category, select] = useState("");
  const matches = selections.filter(
    (place) =>
      (!category || place.category === category) &&
      [place.name, place.region, place.categoryLabel]
        .join(" ")
        .toLocaleLowerCase("id")
        .includes(query.trim().toLocaleLowerCase("id")),
  );
  const categories = selections
    .filter(
      (item, i) =>
        selections.findIndex((other) => other.category === item.category) === i,
    )
    .slice(0, 5);
  return (
    <section
      id="eksplorasi"
      className="home-explore"
      aria-label="Eksplorasi Budaya"
    >
      <div className="user-section-heading">
        <div>
          <p className="home-label">Eksplorasi Budaya</p>
          <h2>
            Rekomendasi <em>untukmu</em> hari ini
          </h2>
        </div>
        <DiscoveryLink href="/arsip-budaya" variant="text">
          Lihat Semua
        </DiscoveryLink>
      </div>
      <div
        className="home-categories"
        role="group"
        aria-label="Filter kategori budaya"
      >
        <button
          type="button"
          className="ui-focus"
          aria-pressed={!category}
          onClick={() => select("")}
        >
          Semua
        </button>
        {categories.map((place) => (
          <button
            type="button"
            className="ui-focus"
            key={place.category}
            aria-pressed={category === place.category}
            onClick={() => select(place.category)}
          >
            {place.categoryLabel === "Kriya dan keterampilan"
              ? "Kriya"
              : place.categoryLabel}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {matches.slice(0, 4).map((place) => (
          <HomeDetail
            title={place.name}
            description={place.description}
            meta={place.categoryLabel + " · " + place.region}
            action="Buka arsip budaya"
            photo={place.photo}
            key={place.id}
            className="ui-focus home-place group flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left shadow-[0_1px_3px_rgb(28_27_24/0.04)] transition-[border-color,box-shadow,transform] duration-200 ease-out hover:border-[#c9c1b2] hover:shadow-[0_12px_28px_-18px_rgba(26,58,46,0.28)] lg:rounded-[12px] lg:hover:-translate-y-0.5 lg:hover:border-[#1a3a2e]/35 lg:hover:shadow-[0_14px_30px_-18px_rgba(26,58,46,0.22)]"
            href={place.detailHref}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-sage">
              {place.photo && (
                <DiscoveryPhoto
                  src={place.photo}
                  alt=""
                  sizes="(min-width: 1024px) 24vw, 46vw"
                />
              )}
              <span className="absolute top-2.5 left-2.5 max-w-[calc(100%-20px)] truncate rounded-full border border-[var(--border-hairline)] bg-[#faf8f3]/92 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-primary)] backdrop-blur-xs lg:hidden">
                {place.categoryLabel}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4 lg:gap-2.5 lg:p-5">
              <span className="hidden truncate text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#8c3a1e] lg:block">
                {place.categoryLabel}
              </span>
              <h3 className="line-clamp-2 min-w-0">{place.name}</h3>
              {place.description && (
                <p className="hidden text-[13px] leading-[1.55] text-[var(--ink-secondary)] lg:line-clamp-2">
                  {place.description}
                </p>
              )}
              <div className="mt-auto flex min-w-0 items-center justify-between gap-1.5 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-secondary)] sm:text-xs lg:pt-3">
                <p className="flex min-w-0 items-center gap-1">
                  <MapPin
                    size={12}
                    className="shrink-0 text-[var(--accent-forest)] sm:size-3.5"
                    aria-hidden="true"
                  />
                  <span className="truncate">{place.region}</span>
                </p>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-[var(--accent-forest)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-4 lg:hidden"
                  aria-hidden="true"
                />
              </div>
            </div>
          </HomeDetail>
        ))}
        {!matches.length && (
          <p className="col-span-full">
            Tidak ada rekomendasi yang cocok. Coba kategori lain atau buka
            pencarian lengkap.
          </p>
        )}
      </div>
    </section>
  );
}
export function HomeFooter() {
  return (
    <div className="home-footer grid">
      <div>
        <DiscoveryBrand href="/beranda" variant="full" inverse />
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
    </div>
  );
}
