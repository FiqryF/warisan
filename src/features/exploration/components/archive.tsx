import { publicAssessment } from "../assessment";
import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";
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
} from "../queries";
import {
  cultureCategories,
  cultureFeatures,
  cultureRegions,
  listCultures,
  type CultureSummary,
} from "../server/catalogue";
import { ArchiveMap } from "./archive-map";

type Parameters = Record<string, string | string[] | undefined>;
const control =
  "ui-focus min-h-11 w-full rounded-lg border border-input bg-background px-3";

function filterHref(base: string, params: object) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") query.set(key, String(value));
  return query.size ? base + "?" + query : base;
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
  const regionalFields = (
    <>
      <label className="grid gap-1 text-sm font-semibold">
        <span>Provinsi</span>
        <input
          className={control}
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
          className={control}
          name="city"
          list="cultural-cities"
          defaultValue={params.city}
          maxLength={100}
          placeholder="Contoh Tasikmalaya"
        />
        <datalist id="cultural-cities">
          {[
            ...new Set(
              regions
                .filter(
                  ({ province }) =>
                    !params.province || province === params.province,
                )
                .flatMap(({ cities }) => cities),
            ),
          ].map((city) => (
            <option value={city} key={city} />
          ))}
        </datalist>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        <span>Prioritas regenerasi</span>
        <select
          className={control}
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
    <form
      action={action}
      className={
        atlas
          ? "user-map-filters"
          : "editorial-filter-bar grid gap-4 rounded-2xl border border-border bg-surface-sage p-5"
      }
    >
      <div
        className={
          atlas
            ? "user-map-filter-fields"
            : "grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        }
      >
        <label className="user-map-search grid gap-1 text-sm font-semibold">
          <span>Cari budaya</span>
          <span className="relative">
            {atlas && <Search size={17} aria-hidden="true" />}
            <input
              className={control}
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
            className={control}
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
        {!atlas && regionalFields}
        {map ? (
          <label className="grid gap-1 text-sm font-semibold">
            <span>Lapisan peta</span>
            <select
              className={control}
              name="layer"
              defaultValue={params.layer ?? "culture"}
            >
              <option value="culture">Lokasi budaya</option>
              <option value="regeneration">Prioritas regenerasi</option>
            </select>
          </label>
        ) : (
          <label className="grid gap-1 text-sm font-semibold">
            <span>Urutkan</span>
            <select
              className={control}
              name="sort"
              defaultValue={params.sort ?? "name"}
            >
              <option value="name">Nama A–Z</option>
              <option value="recent">Terakhir diperbarui</option>
            </select>
          </label>
        )}
      </div>
      {atlas && (
        <details
          className="user-map-more"
          open={Boolean(params.province || params.city || params.priority)}
        >
          <summary className="ui-focus">
            Filter wilayah dan prioritas
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="user-map-regional-fields">{regionalFields}</div>
        </details>
      )}
      <div
        className={
          atlas
            ? "user-map-filter-actions"
            : "flex flex-wrap items-center gap-3"
        }
      >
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

function CultureCard({
  item,
  base,
}: Readonly<{ item: CultureSummary; base: string }>) {
  const photo = archivePhoto(item.media[0]?.storage_path);
  const region = regionName(item.locations[0]);
  const assessment = publicAssessment(item.assessments);
  return (
    <article className="editorial-card flex flex-col overflow-hidden">
      {photo ? (
        <div className="relative aspect-video overflow-hidden bg-muted">
          <DiscoveryPhoto
            src={photo}
            alt=""
            sizes="(min-width: 768px) 32vw, 90vw"
          />
        </div>
      ) : (
        <div className="flex aspect-video flex-col justify-between bg-gradient-to-br from-[#0c261c] to-[#1b4332] p-4 text-white">
          <span className="stitch-mono text-[11px] uppercase tracking-wider text-emerald-100">
            {region}
          </span>
          <span className="font-display text-base font-bold text-white">
            {item.category.name}
          </span>
        </div>
      )}
      <div className="grid content-start gap-2 p-4 sm:p-5">
        <p className="stitch-mono text-xs text-muted-foreground">
          {item.category.name} · {region}
        </p>
        <h2 className="font-display text-lg font-bold text-primary">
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
        <p className="pt-1 text-xs font-medium text-muted-foreground">
          Prioritas regenerasi · {priorityLabels[assessment.priority]}
        </p>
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
  const data = await cultureFeatures(mapParams).catch(() => null);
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
      <DiscoveryLink
        href={filterHref(base + "/peta", mapFilters)}
        variant="outline"
      >
        Buka Peta Budaya
      </DiscoveryLink>
      <ArchiveFilters
        params={list.data}
        action={action}
        categories={categories}
        regions={regions}
        map={false}
      />
      <section aria-label="Hasil pencarian arsip" className="grid gap-4">
        <p className="text-sm text-muted-foreground">
          {data.total} catatan budaya
        </p>
        {data.items.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map((item) => (
              <CultureCard key={item.id} item={item} base={base} />
            ))}
          </div>
        ) : (
          <p>
            Catatan budaya tidak ditemukan pada halaman ini. Coba ubah filter
            atau kembali ke halaman pertama.
          </p>
        )}
        {(pages > 1 || data.page > 1) && (
          <nav
            aria-label="Halaman hasil arsip"
            className="flex flex-wrap items-center gap-4 text-sm"
          >
            {data.page > 1 && (
              <Link
                className="ui-focus underline"
                href={filterHref(base, { ...list.data, page: data.page - 1 })}
              >
                Sebelumnya
              </Link>
            )}
            <span>
              Halaman {data.page} dari {Math.max(1, pages)}
            </span>
            {data.page < pages && data.page < 500 && (
              <Link
                className="ui-focus underline"
                href={filterHref(base, { ...list.data, page: data.page + 1 })}
              >
                Berikutnya
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
