"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowRight, ListFilter, MapPin, Search } from "lucide-react";
import {
  DiscoveryIcon,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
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

function getCategoryLabels(locations: readonly CulturalLocation[]) {
  const labels = new Map<string, string>(Object.entries(culturalCategories));
  for (const location of locations) {
    if (location.categoryLabel) {
      labels.set(location.category, location.categoryLabel);
    }
  }
  return labels;
}

function LocationPriority({
  location,
}: Readonly<{ location: CulturalLocation }>) {
  if (!location.priorityLabel) return null;

  return (
    <div className="my-2 grid gap-1 text-sm">
      <p>Prioritas regenerasi · {location.priorityLabel}</p>
      {location.priorityScope && <p>{location.priorityScope}</p>}
      {location.priorityHref && (
        <a className="ui-focus underline" href={location.priorityHref}>
          Lihat alasan dan sumber
        </a>
      )}
    </div>
  );
}

export function CulturalMap({
  locations,
  center = initialCenter,
  zoom = 6,
  mode = "public",
  selectedLocation,
  onLocationChange,
  categories = Object.keys(culturalCategories) as CulturalCategory[],
  selectedLocationContent,
  heading,
  onViewportChange,
  displayPriority = false,
  markPriority = false,
  cluster = false,
  filterControls = true,
  atlas = false,
}: Readonly<{
  locations: readonly CulturalLocation[];
  center?: readonly [number, number];
  zoom?: number;
  mode?: "public" | "user";
  selectedLocation?: string;
  onLocationChange?: (id: string) => void;
  categories?: readonly string[];
  selectedLocationContent?: ReactNode;
  heading?: ReactNode;
  onViewportChange?: (bbox: string, zoom: number) => void;
  displayPriority?: boolean;
  markPriority?: boolean;
  cluster?: boolean;
  filterControls?: boolean;
  atlas?: boolean;
}>) {
  const section = useRef<HTMLDivElement>(null);
  const filterMenu = useRef<HTMLDetailsElement>(null);
  const filterTrigger = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState(selectedLocation);
  const filtered = filterCulturalLocations(locations, category, query);
  const active =
    filtered.find(({ id }) => id === (selectedLocation ?? selected)) ??
    filtered[0];
  const emptyMessage = atlas
    ? "Tidak ada lokasi di area ini. Geser peta atau ubah filter untuk mencari lokasi lain."
    : mode === "public"
      ? "Destinasi tidak ditemukan. Coba kata kunci atau kategori lain."
      : "Belum ada lokasi contoh untuk kategori ini.";
  const cardStyle: (CSSProperties & { "--location-tone": string }) | undefined =
    mode === "public" && active?.photoTone
      ? { "--location-tone": active.photoTone }
      : undefined;
  const categoryLabels = getCategoryLabels(locations);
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

  function changeCategory(value: string) {
    setCategory(value);
    const next = filterCulturalLocations(locations, value, query);
    if (next.length && !next.some(({ id }) => id === active?.id))
      select(next[0].id);
  }

  function closeFilterMenu() {
    if (filterMenu.current) filterMenu.current.open = false;
    filterTrigger.current?.focus();
  }

  function handleFilterKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !filterMenu.current?.open) return;
    event.preventDefault();
    closeFilterMenu();
  }

  return (
    <div
      id="peta-lokasi"
      ref={section}
      className={cn(
        "cultural-map",
        mode === "user" && "cultural-map-user",
        atlas && "cultural-map-atlas",
      )}
    >
      {(!atlas || heading || filterControls) && (
        <div className="cultural-map-header">
          {heading}
          {filterControls && (
            <div className="cultural-map-toolbar">
              {mode === "public" ? (
                <>
                  <label className="cultural-map-search">
                    <Search size={18} aria-hidden="true" />
                    <span className="sr-only">Cari destinasi budaya</span>
                    <input
                      type="search"
                      value={query}
                      placeholder="Cari destinasi budaya…"
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                  <details
                    className="cultural-map-filter-menu"
                    ref={filterMenu}
                  >
                    <summary
                      className="ui-focus"
                      ref={filterTrigger}
                      data-active={category !== "all"}
                      onKeyDown={handleFilterKeyDown}
                    >
                      <ListFilter size={20} aria-hidden="true" />
                      <span className="sr-only">
                        Filter kategori:{" "}
                        {category === "all"
                          ? "Semua lokasi"
                          : (categoryLabels.get(category) ?? category)}
                      </span>
                    </summary>
                    <fieldset className="cultural-map-filter-options">
                      <legend className="sr-only">
                        Kategori lokasi budaya
                      </legend>
                      {(["all", ...categories] as const).map((value) => (
                        <button
                          className="ui-focus"
                          key={value}
                          type="button"
                          onKeyDown={handleFilterKeyDown}
                          onClick={() => {
                            changeCategory(value);
                            closeFilterMenu();
                          }}
                          aria-pressed={category === value}
                        >
                          {value === "all"
                            ? "Semua lokasi"
                            : (categoryLabels.get(value) ?? value)}
                        </button>
                      ))}
                    </fieldset>
                  </details>
                </>
              ) : (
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
                      {value === "all"
                        ? "Semua lokasi"
                        : (categoryLabels.get(value) ?? value)}
                    </button>
                  ))}
                </fieldset>
              )}
            </div>
          )}
        </div>
      )}
      <div className="cultural-map-layout">
        {visible ? (
          <MapCanvas
            center={center}
            zoom={zoom}
            selected={active?.id}
            locations={filtered}
            onSelect={select}
            overview={mode === "public"}
            onViewportChange={onViewportChange}
            markPriority={markPriority}
            cluster={cluster}
            followSelection={!cluster || selected === active?.id}
          />
        ) : (
          <div className="cultural-viewport cultural-map-placeholder">
            <span>Peta budaya Nusantara</span>
          </div>
        )}
        <div className="cultural-map-details" style={cardStyle}>
          <output className="sr-only">
            {active ? "Lokasi dipilih: " + active.name : emptyMessage}
          </output>
          {active && (
            <div className="cultural-location-content">
              {(!atlas || active.photo) && (
                <div
                  className={cn(
                    "cultural-location-photo relative overflow-hidden bg-secondary",
                    mode === "user" &&
                      "hidden aspect-[2.15] rounded-lg lg:block",
                  )}
                >
                  {active.photo && (
                    <DiscoveryPhoto
                      src={active.photo}
                      alt=""
                      sizes={
                        mode === "public"
                          ? "(min-width: 1024px) 296px, min(296px, 90vw)"
                          : "290px"
                      }
                    />
                  )}
                </div>
              )}
              {mode === "public" ? (
                <div className="cultural-location-summaries">
                  {locations.map((location) => (
                    <div
                      key={location.id}
                      aria-hidden={location.id !== active.id || undefined}
                    >
                      <p className="cultural-location-mobile-category">
                        {categoryLabels.get(location.category) ??
                          location.category}
                      </p>
                      <h3 className="cultural-location-title">
                        {location.name}
                      </h3>
                      <p className="cultural-location-description">
                        {location.description}
                      </p>
                      <div className="cultural-location-meta">
                        <p>
                          {categoryLabels.get(location.category) ??
                            location.category}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin size={14} aria-hidden="true" />
                          {location.region}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : atlas ? (
                <>
                  <h2>{active.name}</h2>
                  <p className="cultural-atlas-meta">
                    {categoryLabels.get(active.category) ?? active.category}
                  </p>
                  <p className="cultural-atlas-meta">
                    <MapPin size={15} aria-hidden="true" />
                    {active.region}
                  </p>
                  <p className="cultural-atlas-description">
                    {active.description}
                  </p>
                </>
              ) : (
                <>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground lg:mt-4">
                    <MapPin size={14} aria-hidden="true" />
                    {active.region}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-extrabold text-primary">
                    {active.name}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {active.description}
                  </p>
                </>
              )}
              {displayPriority && <LocationPriority location={active} />}
              {selectedLocationContent ?? (
                <a
                  href={active.detailHref || active.source}
                  className={cn(
                    "ui-focus cultural-location-source inline-flex min-h-11 items-center gap-2",
                    mode === "user" &&
                      "text-sm font-semibold text-primary underline underline-offset-4",
                  )}
                >
                  {active.detailHref
                    ? "Lihat detail budaya"
                    : "Baca sumber lokasi"}
                  {mode === "public" && <DiscoveryIcon name="arrow_forward" />}
                  {atlas && <ArrowRight size={16} aria-hidden="true" />}
                </a>
              )}
            </div>
          )}
          {!active && (
            <p
              className={cn(
                "text-sm",
                mode === "user" && "text-muted-foreground",
              )}
            >
              {emptyMessage}
            </p>
          )}
          {mode === "user" && !!filtered.length && (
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
