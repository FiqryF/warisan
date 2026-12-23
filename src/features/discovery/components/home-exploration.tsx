"use client";
import { useEffect, useRef, useState } from "react";
import { HomeDetail } from "./home-detail";
import Link from "next/link";

import { ArrowUpRight, MapPin, Search, Sparkles, Drama } from "lucide-react";
import {
  DiscoveryPhoto,
  DiscoveryLink,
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
      <section className="home-strip hidden lg:grid" aria-label="Akses cepat">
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
            <kbd className="rounded border border-stone-300 px-1.5 text-xs">
              /
            </kbd>
          </label>
        </form>
        <NearbyCulture locations={locations} />
        <div>
          <div>
            <strong>Belajar Budaya</strong>{" "}
            <b className="ml-2 rounded-full bg-[#f6e2da] px-2 py-0.5 text-xs text-[#9a3918]">
              {xp} XP
            </b>
            <p>{progress}</p>
          </div>
          <Link href={href} className="home-pill">
            {active ? "Lanjutkan" : "Belajar"} <ArrowUpRight size={14} />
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
      className="home-explore hidden lg:block"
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
      <div className="home-categories">
        <button
          type="button"
          aria-pressed={!category}
          onClick={() => select("")}
        >
          <span>
            <Sparkles size={20} />
          </span>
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
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-6">
        {matches.slice(0, 4).map((place) => (
          <HomeDetail
            title={place.name}
            description={place.description}
            meta={place.categoryLabel + " · " + place.region}
            action="Buka arsip budaya"
            photo={place.photo}
            key={place.id}
            className="ui-focus home-place"
            href={place.detailHref}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-surface-sage">
              {place.photo && (
                <DiscoveryPhoto src={place.photo} alt="" sizes="24vw" />
              )}
            </div>
            <div className="grid gap-2 pt-4">
              <span className="text-xs font-semibold text-[#9a3918]">
                {place.categoryLabel}
              </span>
              <h3 className="flex justify-between">
                {place.name}
                <ArrowUpRight size={20} />
              </h3>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin size={15} className="shrink-0" />
                {place.region}
              </p>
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
    <div className="home-footer hidden lg:grid">
      <div>
        <Link href="/beranda" className="home-wordmark">
          Warisan.id
        </Link>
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
