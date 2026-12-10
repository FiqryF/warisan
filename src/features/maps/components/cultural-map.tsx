"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MapPin } from "lucide-react";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";
import { cn } from "@/lib/utils/cn";
import {
  culturalCategories,
  filterCulturalLocations,
  type CulturalCategory,
  type CulturalLocation,
} from "../preview-locations";

const MapCanvas = dynamic(
  () => import("./cultural-map-canvas").then((mod) => mod.CulturalMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="cultural-viewport cultural-map-placeholder">
        <output>Menyiapkan peta budaya…</output>
      </div>
    ),
  },
);
const initialCenter = [-6.63, 109.1] as const;

export function CulturalMap({
  locations,
  center = initialCenter,
  zoom = 6,
  mode = "public",
  selectedLocation,
  onLocationChange,
  categories = Object.keys(culturalCategories) as CulturalCategory[],
  selectedLocationContent,
}: Readonly<{
  locations: readonly CulturalLocation[];
  center?: readonly [number, number];
  zoom?: number;
  mode?: "public" | "user";
  selectedLocation?: string;
  onLocationChange?: (id: string) => void;
  categories?: readonly CulturalCategory[];
  selectedLocationContent?: ReactNode;
}>) {
  const section = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [category, setCategory] = useState<CulturalCategory | "all">("all");
  const [selected, setSelected] = useState(selectedLocation);
  const filtered = filterCulturalLocations(locations, category);
  const active =
    filtered.find(({ id }) => id === (selectedLocation ?? selected)) ??
    filtered[0];

  useEffect(() => {
    if (!section.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { rootMargin: "160px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  function select(id: string) {
    setSelected(id);
    onLocationChange?.(id);
  }

  function changeCategory(value: CulturalCategory | "all") {
    setCategory(value);
    const next = filterCulturalLocations(locations, value);
    if (next.length && !next.some(({ id }) => id === active?.id))
      select(next[0].id);
  }

  return (
    <div
      id="peta-lokasi"
      ref={section}
      className={cn("cultural-map", mode === "user" && "cultural-map-user")}
    >
      <fieldset className="cultural-map-filters flex min-w-0 items-center gap-2">
        <legend className="sr-only">Kategori lokasi budaya</legend>
        {(["all", ...categories] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => changeCategory(value)}
            aria-pressed={category === value}
            className={cn(
              "ui-focus min-h-11 shrink-0 rounded-full border border-border-strong px-3.5 text-sm font-semibold",
              category === value
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background text-primary hover:bg-secondary",
            )}
          >
            {value === "all" ? "Semua lokasi" : culturalCategories[value]}
          </button>
        ))}
      </fieldset>
      <div className="cultural-map-layout">
        {visible ? (
          <MapCanvas
            center={center}
            zoom={zoom}
            selected={active?.id}
            locations={filtered}
            onSelect={select}
          />
        ) : (
          <div className="cultural-viewport cultural-map-placeholder">
            <span>Peta budaya Nusantara</span>
          </div>
        )}
        <div className="cultural-map-details">
          <output className="sr-only">
            {active
              ? "Lokasi dipilih: " + active.name
              : "Tidak ada lokasi dalam kategori ini."}
          </output>
          {active && (
            <div>
              <div className="relative hidden aspect-[2.15] overflow-hidden rounded-lg bg-secondary lg:block">
                <DiscoveryPhoto
                  src={active.photo}
                  alt=""
                  sizes="(min-width: 1024px) 290px, 90vw"
                />
              </div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground lg:mt-4">
                <MapPin size={15} aria-hidden="true" />
                {active.region}
              </p>
              <h3 className="mt-1 font-display text-xl font-extrabold text-primary">
                {active.name}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {active.description}
              </p>
              {selectedLocationContent ?? (
                <a
                  href={active.source}
                  className="ui-focus inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
                >
                  Baca sumber lokasi
                </a>
              )}
            </div>
          )}
          {!active && (
            <p className="text-sm text-muted-foreground">
              Belum ada lokasi contoh untuk kategori ini.
            </p>
          )}
          {!!filtered.length && (
            <details className="border-t border-border">
              <summary className="ui-focus min-h-11 cursor-pointer rounded-md py-3 text-sm font-semibold text-primary">
                Daftar lokasi pada peta
              </summary>
              <fieldset className="grid gap-1">
                <legend className="sr-only">
                  Daftar lokasi alternatif peta
                </legend>
                {filtered.map((location) => (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => select(location.id)}
                    aria-pressed={location.id === active?.id}
                    className="ui-focus flex min-h-11 items-center gap-2 rounded-md px-2 text-left text-sm font-semibold text-primary hover:bg-secondary aria-pressed:bg-secondary"
                  >
                    <MapPin size={16} aria-hidden="true" />
                    {location.name}
                  </button>
                ))}
              </fieldset>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
