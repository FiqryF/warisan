import { publicAssessment } from "../assessment";
import Link from "next/link";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import { archivePhoto, regionName } from "../presentation";
import {
  listQuery,
  mapQuery,
  priorities,
  priorityLabels,
  type CultureListQuery,
  type CultureMapQuery,
  type Priority,
} from "../queries";
import {
  cultureCategories,
  cultureFeatures,
  cultureRegions,
  listCultures,
  type CultureSummary,
} from "../server/catalogue";
import { ArchiveMap } from "./archive-map";
import { readPublicCultureFeatures } from "../server/preview";

type Parameters = Record<string, string | string[] | undefined>;
const atlasControl =
  "ui-focus min-h-11 w-full rounded-lg border border-input bg-background px-3";
const dockControl =
  "ui-focus min-h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:border-[#cfc8ba] focus:border-primary";
const dockSelect =
  "ui-focus min-h-10 w-full cursor-pointer appearance-none rounded-lg border border-border bg-card pl-3 pr-9 text-sm text-foreground transition-colors hover:border-[#cfc8ba] focus:border-primary";
const dockLabel =
  "stitch-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground";

function filterHref(base: string, params: object) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") query.set(key, String(value));
  return query.size ? base + "?" + query : base;
}

function priorityToneClass(priority: Priority): string {
  switch (priority) {
    case "high":
      return "bg-[#f4e1d6] text-[#8c3a1e]";
    case "medium":
      return "bg-[#fbf4e4] text-[#7a5610]";
    case "low":
      return "bg-[#edf4ef] text-[#1a3a2e]";
    default:
      return "bg-[#f2efe7] text-[#57524a]";
  }
}

function priorityDotClass(priority: Priority): string {
  switch (priority) {
    case "high":
      return "bg-[#b85032]";
    case "medium":
      return "bg-[#b4821a]";
    case "low":
      return "bg-[#1a3a2e]";
    default:
      return "bg-[#756f65]";
  }
}

interface ActiveFilterChip {
  readonly key: string;
  readonly label: string;
  readonly removeLabel: string;
  readonly href: string;
}

function buildActiveFilterChips(
  params: Partial<CultureListQuery & CultureMapQuery>,
  action: string,
  categories: readonly { slug: string; name: string }[],
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (params.search) {
    chips.push({
      key: "search",
      label: `Kata kunci: "${params.search}"`,
      removeLabel: `Hapus filter kata kunci ${params.search}`,
      href: filterHref(action, {
        ...params,
        search: undefined,
        page: undefined,
      }),
    });
  }

  if (params.category) {
    const matched = categories.find((c) => c.slug === params.category);
    const catName = matched?.name ?? params.category;
    chips.push({
      key: "category",
      label: `Kategori: ${catName}`,
      removeLabel: `Hapus filter kategori ${catName}`,
      href: filterHref(action, {
        ...params,
        category: undefined,
        page: undefined,
      }),
    });
  }

  if (params.province) {
    chips.push({
      key: "province",
      label: `Provinsi: ${params.province}`,
      removeLabel: `Hapus filter provinsi ${params.province}`,
      href: filterHref(action, {
        ...params,
        province: undefined,
        page: undefined,
      }),
    });
  }

  if (params.city) {
    chips.push({
      key: "city",
      label: `Kota/Kab: ${params.city}`,
      removeLabel: `Hapus filter kabupaten atau kota ${params.city}`,
      href: filterHref(action, { ...params, city: undefined, page: undefined }),
    });
  }

  if (params.priority) {
    const pLabel = priorityLabels[params.priority];
    chips.push({
      key: "priority",
      label: `Prioritas: ${pLabel}`,
      removeLabel: `Hapus filter prioritas ${pLabel}`,
      href: filterHref(action, {
        ...params,
        priority: undefined,
        page: undefined,
      }),
    });
  }

  return chips;
}

function SelectChevron() {
  return (
    <ChevronDown
      size={15}
      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
  );
}

function ArchiveFilters({
  params,
  action,
  categories,
  regions,
  map,
  atlas = false,
}: Readonly<{
  params: Partial<CultureListQuery & CultureMapQuery>;
  action: string;
  categories: readonly { slug: string; name: string }[];
  regions: Awaited<ReturnType<typeof cultureRegions>>;
  map: boolean;
  atlas?: boolean;
}>) {
  const cities = [
    ...new Set(
      regions
        .filter(
          ({ province }) => !params.province || province === params.province,
        )
        .flatMap(({ cities: regionCities }) => regionCities),
    ),
  ];

  // Keep dedicated map atlas filter layout intact
  if (atlas) {
    const atlasRegionalFields = (
      <>
        <label className="grid gap-1 text-sm font-semibold">
          <span>Provinsi</span>
          <input
            className={atlasControl}
            name="province"
            list="cultural-provinces"
            defaultValue={params.province}
            maxLength={100}
            placeholder="Contoh Jawa Barat"
          />
          <datalist id="cultural-provinces">
            {regions.map(({ province }) => (
              <option value={province} key={province} />
            ))}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          <span>Kabupaten atau kota</span>
          <input
            className={atlasControl}
            name="city"
            list="cultural-cities"
            defaultValue={params.city}
            maxLength={100}
            placeholder="Contoh Tasikmalaya"
          />
          <datalist id="cultural-cities">
            {cities.map((city) => (
              <option value={city} key={city} />
            ))}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          <span>Prioritas regenerasi</span>
          <select
            className={atlasControl}
            name="priority"
            defaultValue={params.priority ?? ""}
          >
            <option value="">Semua prioritas</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </select>
        </label>
      </>
    );

    return (
      <form action={action} className="user-map-filters">
        <div className="user-map-filter-fields">
          <label className="user-map-search grid gap-1 text-sm font-semibold">
            <span>Cari budaya</span>
            <span className="relative">
              <Search size={17} aria-hidden="true" />
              <input
                className={atlasControl}
                type="search"
                name="search"
                defaultValue={params.search}
                maxLength={120}
                placeholder="Contoh Candi Borobudur"
              />
            </span>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            <span>Kategori</span>
            <select
              className={atlasControl}
              name="category"
              defaultValue={params.category ?? ""}
            >
              <option value="">Semua kategori</option>
              {categories.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            <span>Lapisan peta</span>
            <select
              className={atlasControl}
              name="layer"
              defaultValue={params.layer ?? "culture"}
            >
              <option value="culture">Lokasi budaya</option>
              <option value="regeneration">Prioritas regenerasi</option>
            </select>
          </label>
        </div>
        <details
          className="user-map-more"
          open={Boolean(params.province || params.city || params.priority)}
        >
          <summary className="ui-focus">
            Filter wilayah dan prioritas
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="user-map-regional-fields">{atlasRegionalFields}</div>
        </details>
        <div className="user-map-filter-actions">
          <button
            type="submit"
            className="ui-focus min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Terapkan filter
          </button>
          <Link
            href={action}
            className="ui-focus min-h-11 content-center px-2 text-sm font-semibold underline"
          >
            Atur ulang
          </Link>
        </div>
      </form>
    );
  }

  const activeChips = !map
    ? buildActiveFilterChips(params, action, categories)
    : [];

  return (
    <form
      action={action}
      aria-label="Filter arsip budaya"
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
    >
      {/* Tier 1: Primary search & actions */}
      <div className="flex min-w-0 flex-col gap-3 border-b border-border p-3.5 sm:p-4 lg:flex-row lg:items-center">
        <label className="relative flex min-w-0 flex-1 items-center">
          <span className="sr-only">Cari budaya</span>
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            className="ui-focus min-h-11 w-full min-w-0 rounded-full border border-border bg-[#faf8f3] pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:bg-card"
            type="search"
            name="search"
            defaultValue={params.search}
            maxLength={120}
            placeholder="Cari tradisi, situs, kuliner, atau daerah (mis. Candi Borobudur)..."
          />
        </label>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="submit"
            className="ui-focus inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover sm:flex-none"
          >
            Terapkan filter
          </button>
          <Link
            href={action}
            className="ui-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-secondary hover:text-primary"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Atur ulang</span>
          </Link>
        </div>
      </div>

      {/* Tier 2: Compact single-row structured filters */}
      <div className="grid min-w-0 gap-3 bg-[#faf8f3]/80 p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-5">
        <label className="grid min-w-0 gap-1.5">
          <span className={dockLabel}>Kategori</span>
          <span className="relative block min-w-0">
            <select
              className={dockSelect}
              name="category"
              defaultValue={params.category ?? ""}
            >
              <option value="">Semua kategori</option>
              {categories.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
            <SelectChevron />
          </span>
        </label>

        <label className="grid min-w-0 gap-1.5">
          <span className={dockLabel}>Provinsi</span>
          <input
            className={dockControl}
            name="province"
            list="cultural-provinces"
            defaultValue={params.province}
            maxLength={100}
            placeholder="Semua provinsi"
          />
          <datalist id="cultural-provinces">
            {regions.map(({ province }) => (
              <option value={province} key={province} />
            ))}
          </datalist>
        </label>

        <label className="grid min-w-0 gap-1.5">
          <span className={dockLabel}>Kabupaten atau kota</span>
          <input
            className={dockControl}
            name="city"
            list="cultural-cities"
            defaultValue={params.city}
            maxLength={100}
            placeholder="Semua wilayah"
          />
          <datalist id="cultural-cities">
            {cities.map((city) => (
              <option value={city} key={city} />
            ))}
          </datalist>
        </label>

        <label className="grid min-w-0 gap-1.5">
          <span className={dockLabel}>Prioritas regenerasi</span>
          <span className="relative block min-w-0">
            <select
              className={dockSelect}
              name="priority"
              defaultValue={params.priority ?? ""}
            >
              <option value="">Semua prioritas</option>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabels[priority]}
                </option>
              ))}
            </select>
            <SelectChevron />
          </span>
        </label>

        {map ? (
          <label className="grid min-w-0 gap-1.5">
            <span className={dockLabel}>Lapisan peta</span>
            <span className="relative block min-w-0">
              <select
                className={dockSelect}
                name="layer"
                defaultValue={params.layer ?? "culture"}
              >
                <option value="culture">Lokasi budaya</option>
                <option value="regeneration">Prioritas regenerasi</option>
              </select>
              <SelectChevron />
            </span>
          </label>
        ) : (
          <label className="grid min-w-0 gap-1.5">
            <span className={dockLabel}>Urutkan</span>
            <span className="relative block min-w-0">
              <select
                className={dockSelect}
                name="sort"
                defaultValue={params.sort ?? "name"}
              >
                <option value="name">Nama A–Z</option>
                <option value="recent">Terakhir diperbarui</option>
              </select>
              <SelectChevron />
            </span>
          </label>
        )}
      </div>

      {/* Tier 3: One-click category filter pills */}
      {!map && categories.length > 0 && (
        <nav
          aria-label="Filter cepat kategori"
          className="flex min-w-0 items-center gap-1.5 overflow-x-auto border-t border-border bg-card px-3.5 py-3 sm:flex-wrap sm:overflow-visible sm:px-4"
        >
          <span className="stitch-mono mr-1 inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal size={12} aria-hidden="true" />
            <span>Kategori:</span>
          </span>
          <Link
            href={filterHref(action, {
              ...params,
              category: undefined,
              page: undefined,
            })}
            aria-current={!params.category ? "true" : undefined}
            className={`ui-focus inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-xs transition-colors ${
              !params.category
                ? "border-primary bg-primary font-semibold text-[#faf8f3]"
                : "border-border bg-[#faf8f3] font-medium text-foreground hover:border-primary hover:text-primary"
            }`}
          >
            Semua
          </Link>
          {categories.map(({ slug, name }) => {
            const isActive = params.category === slug;
            return (
              <Link
                key={slug}
                href={filterHref(action, {
                  ...params,
                  category: slug,
                  page: undefined,
                })}
                aria-current={isActive ? "true" : undefined}
                className={`ui-focus inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-xs transition-colors ${
                  isActive
                    ? "border-primary bg-primary font-semibold text-[#faf8f3]"
                    : "border-border bg-[#faf8f3] font-medium text-foreground hover:border-primary hover:text-primary"
                }`}
              >
                {name}
              </Link>
            );
          })}
        </nav>
      )}

      {/* Active removable filter chips */}
      {activeChips.length > 0 && (
        <nav
          aria-label="Filter aktif"
          className="flex flex-wrap items-center gap-2 border-t border-border bg-[#faf8f3]/50 px-3.5 py-2.5 text-xs sm:px-4"
        >
          <span className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Aktif:
          </span>
          {activeChips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.href}
              aria-label={chip.removeLabel}
              className="ui-focus inline-flex min-h-7 items-center gap-1.5 rounded-full border border-primary/25 bg-[#edf4ef] px-2.5 font-medium text-primary transition-colors hover:border-primary hover:bg-[#dfece4]"
            >
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      )}
    </form>
  );
}

function CultureCard({
  item,
  base,
}: Readonly<{ item: CultureSummary; base: string }>) {
  const photo = archivePhoto(item.media[0]?.storage_path);
  const region = regionName(item.locations[0]);
  const assessment = publicAssessment(item.assessments);
  return (
    <article className="editorial-card group flex min-w-0 flex-col overflow-hidden">
      {photo ? (
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <DiscoveryPhoto
            src={photo}
            alt=""
            sizes="(min-width: 1280px) 32vw, (min-width: 640px) 48vw, 95vw"
          />
        </div>
      ) : (
        <div className="flex aspect-[4/3] flex-col justify-between bg-gradient-to-br from-[#0f291f] to-[#1a3a2e] p-4 text-[#faf8f3]">
          <span className="stitch-mono text-[11px] uppercase tracking-wider text-[#d8e7de]">
            {region}
          </span>
          <span className="font-display text-lg font-medium text-[#faf8f3]">
            {item.category.name}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <p className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {item.category.name} · {region}
        </p>
        <h2 className="archive-card-title text-primary">
          <Link
            href={base + "/" + item.slug}
            className="ui-focus underline-offset-4 hover:underline"
          >
            {item.name}
          </Link>
        </h2>
        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
          {item.description}
        </p>
        <div className="mt-auto pt-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${priorityToneClass(assessment.priority)}`}
          >
            <span
              className={`size-1.5 rounded-full ${priorityDotClass(assessment.priority)}`}
              aria-hidden="true"
            />
            <span>
              Prioritas regenerasi · {priorityLabels[assessment.priority]}
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

async function ArchiveMapSection({
  mapParams,
  base,
  action,
  categories,
  regions,
  failure,
  atlas,
}: Readonly<{
  mapParams: CultureMapQuery;
  base: string;
  action: string;
  categories: readonly { slug: string; name: string }[];
  regions: Awaited<ReturnType<typeof cultureRegions>>;
  failure: React.ReactNode;
  atlas: boolean;
}>) {
  const isUnfilteredCultureMap =
    mapParams.layer === "culture" &&
    !mapParams.bbox &&
    !mapParams.search &&
    !mapParams.category &&
    !mapParams.province &&
    !mapParams.city &&
    !mapParams.priority;
  const data = await (
    isUnfilteredCultureMap
      ? readPublicCultureFeatures()
      : cultureFeatures(mapParams)
  ).catch(() => null);
  if (!data) return failure;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(mapParams))
    if (value !== undefined) query.set(key, String(value));
  return (
    <>
      {!atlas && (
        <DiscoveryLink href={base} variant="text">
          Kembali ke Arsip Budaya
        </DiscoveryLink>
      )}
      <ArchiveFilters
        key={atlas ? query.toString() : undefined}
        params={mapParams}
        action={action}
        categories={categories}
        regions={regions}
        map
        atlas={atlas}
      />
      <section
        id="arsip"
        aria-label="Peta Budaya Nusantara"
        className={
          atlas
            ? "stitch-map-section stitch-map-landing user-map-atlas grid gap-3"
            : "grid gap-3"
        }
      >
        <ArchiveMap
          key={query.toString()}
          initial={data}
          query={query.toString()}
          base={base}
          atlas={atlas}
        />
      </section>
    </>
  );
}

export async function ArchiveContent({
  raw,
  base,
  isMap = false,
  atlas = false,
}: Readonly<{
  raw: Parameters;
  base: string;
  isMap?: boolean;
  atlas?: boolean;
}>) {
  const input = Object.fromEntries(
    Object.entries(raw).filter(
      ([, value]) => value !== "" && value !== undefined,
    ),
  );
  const action = isMap ? base + "/peta" : base;
  const list = isMap ? undefined : listQuery.safeParse(input);
  const map = isMap ? mapQuery.safeParse(input) : undefined;
  if (!list?.success && !map?.success)
    return (
      <p role="alert">
        Parameter Arsip Budaya tidak valid.{" "}
        <Link className="underline" href={action}>
          Atur ulang filter
        </Link>
      </p>
    );

  const failure = (
    <p role="alert">
      Arsip Budaya sementara tidak tersedia.{" "}
      <a className="ui-focus underline" href={filterHref(action, input)}>
        Coba lagi
      </a>
    </p>
  );
  const [categories, regions] = await Promise.all([
    cultureCategories().catch(() => null),
    cultureRegions().catch(() => []),
  ]);
  if (!categories) return failure;
  if (map?.success) {
    return (
      <ArchiveMapSection
        mapParams={map.data}
        base={base}
        action={action}
        categories={categories}
        regions={regions}
        failure={failure}
        atlas={atlas}
      />
    );
  }
  if (!list?.success) return null;
  const data = await listCultures(list.data).catch(() => null);
  if (!data) return failure;
  const { search, category, province, city, priority } = list.data;
  const mapFilters = { search, category, province, city, priority };
  const pages = Math.ceil(data.total / data.page_size);
  return (
    <>
      <ArchiveFilters
        params={list.data}
        action={action}
        categories={categories}
        regions={regions}
        map={false}
      />
      <section
        aria-label="Hasil pencarian arsip"
        className="grid min-w-0 gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <p className="text-sm font-semibold text-foreground tabular-nums">
            {data.total} catatan budaya
          </p>
          <Link
            href={filterHref(base + "/peta", mapFilters)}
            className="ui-focus inline-flex min-h-10 items-center gap-2 rounded-full border border-primary/35 bg-card px-4 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <MapIcon size={15} aria-hidden="true" />
            <span>Buka Peta Budaya</span>
          </Link>
        </div>

        {data.items.length ? (
          <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map((item) => (
              <CultureCard key={item.id} item={item} base={base} />
            ))}
          </div>
        ) : (
          <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border bg-card px-5 py-10 text-center">
            <Search
              size={22}
              className="text-muted-foreground"
              aria-hidden="true"
            />
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Catatan budaya tidak ditemukan pada halaman ini. Coba ubah filter
              atau kembali ke halaman pertama.
            </p>
            <Link
              href={action}
              className="ui-focus inline-flex min-h-10 items-center rounded-full border border-border bg-[#faf8f3] px-4 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary"
            >
              Atur ulang filter
            </Link>
          </div>
        )}

        {(pages > 1 || data.page > 1) && (
          <nav
            aria-label="Halaman hasil arsip"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm"
          >
            <span className="stitch-mono text-xs text-muted-foreground tabular-nums">
              Halaman {data.page} dari {Math.max(1, pages)}
            </span>
            <div className="flex items-center gap-2">
              {data.page > 1 && (
                <Link
                  className="ui-focus inline-flex min-h-10 items-center gap-1 rounded-full border border-border bg-card px-4 font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary"
                  href={filterHref(base, { ...list.data, page: data.page - 1 })}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>Sebelumnya</span>
                </Link>
              )}
              {data.page < pages && data.page < 500 && (
                <Link
                  className="ui-focus inline-flex min-h-10 items-center gap-1 rounded-full border border-border bg-card px-4 font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary"
                  href={filterHref(base, { ...list.data, page: data.page + 1 })}
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </section>
    </>
  );
}
