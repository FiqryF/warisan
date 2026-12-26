import { assignUniqueCataloguePhotos } from "@/features/discovery/user-catalogue-photos";
import type { Metadata } from "next";
import Link from "next/link";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";
import { UserCatalogCover } from "@/features/discovery/components/user-catalog-cover";
import { Calendar, Compass, Filter, MapPin, Users } from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  APPLICATION_STATUS_LABELS,
  PROGRAM_FORMAT_LABELS,
} from "@/features/regeneration/engine";
import { programListQuerySchema } from "@/features/regeneration/schemas";
import {
  listApplicationsForUser,
  listPublishedRegenerationPrograms,
} from "@/features/regeneration/server/catalogue";

export const metadata: Metadata = {
  title: "Program Regenerasi | WARISAN",
};

function readParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

const ENROLLMENT_LABELS = {
  open: "Pendaftaran Terbuka",
  full: "Kuota Penuh",
  closed: "Ditutup",
  upcoming: "Segera Dibuka",
} as const;

export default async function RegenerationCatalogPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const { profile } = await requirePageAccount("user");
  const rawParams = await searchParams;
  const parsedQuery = programListQuerySchema.safeParse({
    search: readParam(rawParams.search),
    category: readParam(rawParams.category),
    region: readParam(rawParams.region),
    availability: readParam(rawParams.availability) ?? "all",
    format: readParam(rawParams.format),
    sort: readParam(rawParams.sort) ?? "title",
    page: readParam(rawParams.page) ?? "1",
    page_size: "6",
  });
  const query = parsedQuery.success
    ? parsedQuery.data
    : programListQuerySchema.parse({ page_size: 6 });

  const client = await createRequestSupabaseClient();
  let catalog: Awaited<
    ReturnType<typeof listPublishedRegenerationPrograms>
  > | null = null;
  let userApps: Awaited<ReturnType<typeof listApplicationsForUser>> = [];
  let unavailable = false;

  try {
    [catalog, userApps] = await Promise.all([
      listPublishedRegenerationPrograms(query),
      listApplicationsForUser(client, profile.id),
    ]);
  } catch {
    unavailable = true;
  }

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category) params.set("category", query.category);
    if (query.region) params.set("region", query.region);
    if (query.availability !== "all") {
      params.set("availability", query.availability);
    }
    if (query.format) params.set("format", query.format);
    if (query.sort !== "title") params.set("sort", query.sort);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/regenerasi?${qs}` : "/regenerasi";
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page user-catalog-page"
    >
      <BackButton fallbackHref="/beranda" label="Kembali" />
      <UserCatalogCover
        title="Program Regenerasi"
        description="Belajar bersama mentor budaya, dokumentasikan praktik, dan ajukan hasilnya untuk penilaian kompetensi."
        photo="/images/discovery/home-wayang.webp"
      ></UserCatalogCover>

      {unavailable || !catalog ? (
        <ErrorState title="Katalog Program Regenerasi sementara tidak tersedia">
          <p>
            Terjadi kendala saat memuat data program dari database. Muat ulang
            halaman untuk mencoba lagi.
          </p>
          <p className="mt-3">
            <Link
              href="/regenerasi"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Muat ulang
            </Link>
          </p>
        </ErrorState>
      ) : (
        <div className="grid gap-8">
          {userApps.length > 0 && (
            <section
              aria-labelledby="lamaran-saya-heading"
              className="grid gap-3"
            >
              <h2
                id="lamaran-saya-heading"
                className="font-display text-xl font-bold text-primary"
              >
                Pendaftaran &amp; Pendampingan Saya ({userApps.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {userApps.map((app) => {
                  const isActive = [
                    "accepted",
                    "in_progress",
                    "completed",
                  ].includes(app.status);
                  return (
                    <Card
                      key={app.id}
                      className="grid gap-3 border-primary/25 bg-surface-sage p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="stitch-mono text-xs text-muted-foreground">
                          {app.program?.region ?? "Program Regenerasi"}
                        </span>
                        <Badge
                          className={
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-background text-primary border border-border"
                          }
                        >
                          {APPLICATION_STATUS_LABELS[app.status]}
                        </Badge>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-primary">
                        {app.program?.title ?? "Program Regenerasi"}
                      </h3>
                      {isActive && (
                        <p className="text-xs font-semibold text-foreground">
                          Progres milestone: {app.progress.approved_count} /{" "}
                          {app.progress.total_count} disetujui (
                          {app.progress.progress_percent}%)
                        </p>
                      )}
                      <div>
                        <Link
                          href={`/regenerasi/aplikasi/${app.id}`}
                          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                        >
                          {isActive
                            ? "Buka Ruang Belajar"
                            : "Lihat Status Pendaftaran"}
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          )}

          <section
            aria-label="Pencarian dan filter program"
            className="min-w-0"
          >
            <Card className="editorial-filter-bar min-w-0 p-4 sm:p-5">
              <form
                method="get"
                action="/regenerasi"
                className="grid min-w-0 gap-3 md:grid-cols-2 lg:grid-cols-6"
              >
                <label className="grid min-w-0 gap-1 text-xs font-bold text-primary lg:col-span-2">
                  <span>Cari program, budaya, atau mentor</span>
                  <input
                    type="search"
                    name="search"
                    defaultValue={query.search ?? ""}
                    placeholder="Contoh: Angklung, Batik, Papua..."
                    className="ui-focus min-h-11 w-full min-w-0 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                  />
                </label>

                <label className="grid min-w-0 gap-1 text-xs font-bold text-primary">
                  <span>Kategori</span>
                  <select
                    name="category"
                    defaultValue={query.category ?? ""}
                    className="ui-focus min-h-11 w-full min-w-0 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                  >
                    <option value="">Semua kategori</option>
                    {catalog.facets.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid min-w-0 gap-1 text-xs font-bold text-primary">
                  <span>Wilayah</span>
                  <select
                    name="region"
                    defaultValue={query.region ?? ""}
                    className="ui-focus min-h-11 w-full min-w-0 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                  >
                    <option value="">Semua wilayah</option>
                    {catalog.facets.regions.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid min-w-0 gap-1 text-xs font-bold text-primary">
                  <span>Format</span>
                  <select
                    name="format"
                    defaultValue={query.format ?? ""}
                    className="ui-focus min-h-11 w-full min-w-0 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                  >
                    <option value="">Semua format</option>
                    <option value="hybrid">Campuran</option>
                    <option value="in_person">Tatap Muka</option>
                    <option value="online">Daring Terbimbing</option>
                  </select>
                </label>

                <label className="grid min-w-0 gap-1 text-xs font-bold text-primary">
                  <span>Urutkan</span>
                  <select
                    name="sort"
                    defaultValue={query.sort}
                    className="ui-focus min-h-11 w-full min-w-0 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                  >
                    <option value="title">Nama A–Z</option>
                    <option value="duration_asc">Durasi Terpendek</option>
                    <option value="duration_desc">Durasi Terpanjang</option>
                    <option value="spots_desc">Sisa Kuota Terbanyak</option>
                  </select>
                </label>

                <div className="flex flex-wrap items-center gap-2 md:col-span-2 lg:col-span-6">
                  <button
                    type="submit"
                    className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <Filter size={15} aria-hidden="true" />
                    Terapkan Filter
                  </button>
                  {(query.search ||
                    query.category ||
                    query.region ||
                    query.format ||
                    query.availability !== "all") && (
                    <Link
                      href="/regenerasi"
                      className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border-strong bg-background px-4 text-sm font-semibold text-primary hover:bg-secondary"
                    >
                      Atur Ulang
                    </Link>
                  )}
                  <span className="stitch-mono ml-auto text-xs text-muted-foreground">
                    Menampilkan {catalog.items.length} dari {catalog.total}{" "}
                    program
                  </span>
                </div>
              </form>
            </Card>
          </section>

          <section
            aria-labelledby="katalog-program-heading"
            className="grid gap-4"
          >
            <h2
              id="katalog-program-heading"
              className="flex items-center gap-2 font-display text-xl font-bold text-primary"
            >
              <Compass size={20} aria-hidden="true" />
              Daftar Program Regenerasi ({catalog.total})
            </h2>

            {catalog.items.length === 0 ? (
              <EmptyState title="Tidak ada program yang cocok dengan filter">
                <p>
                  Coba ubah kata kunci pencarian atau pilih wilayah dan kategori
                  lain.
                </p>
                <p className="mt-3">
                  <Link
                    href="/regenerasi"
                    className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                  >
                    Tampilkan semua program
                  </Link>
                </p>
              </EmptyState>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {assignUniqueCataloguePhotos(catalog.items).map((program) => (
                  <Card
                    key={program.id}
                    className="editorial-card flex flex-col justify-between gap-4 p-5 sm:p-6"
                  >
                    <div className="grid gap-2.5">
                      {program.resolvedPhoto && (
                        <div className="relative aspect-video overflow-hidden rounded-md">
                          <DiscoveryPhoto
                            src={program.resolvedPhoto}
                            alt={program.photo_alt ?? ""}
                            sizes="(min-width: 768px) 33vw, 90vw"
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className={
                            program.enrollment_state === "open"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }
                        >
                          {ENROLLMENT_LABELS[program.enrollment_state]}
                        </Badge>
                        <span className="stitch-mono text-xs text-muted-foreground">
                          {program.category}
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-extrabold text-primary">
                        {program.title}
                      </h3>

                      <p className="text-sm leading-6 text-muted-foreground">
                        {program.summary}
                      </p>

                      <dl className="grid gap-1.5 pt-1 text-xs text-foreground">
                        <div className="flex items-center gap-1.5">
                          <MapPin
                            size={14}
                            aria-hidden="true"
                            className="text-primary"
                          />
                          <dt className="sr-only">Wilayah</dt>
                          <dd>
                            {program.region} ·{" "}
                            {PROGRAM_FORMAT_LABELS[program.format]}
                          </dd>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar
                            size={14}
                            aria-hidden="true"
                            className="text-primary"
                          />
                          <dt className="sr-only">Durasi dan milestone</dt>
                          <dd>
                            {program.duration_weeks} minggu ·{" "}
                            {program.milestone_count} milestone terstruktur
                          </dd>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users
                            size={14}
                            aria-hidden="true"
                            className="text-primary"
                          />
                          <dt className="sr-only">Kuota peserta</dt>
                          <dd>
                            Kuota:{" "}
                            {program.capacity !== null
                              ? `${program.occupied_seats}/${program.capacity} terisi (${program.remaining_seats} tersisa)`
                              : "Terbuka"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                      <div className="grid gap-1 text-xs">
                        <Link
                          href={`/regenerasi/mentor/${program.mentor.partner_id}`}
                          className="ui-focus inline-flex min-h-7 items-center font-semibold text-primary hover:underline"
                        >
                          {program.mentor.display_name}
                        </Link>
                        <Link
                          href={`/arsip-budaya/${program.culture.slug}`}
                          className="ui-focus inline-flex min-h-7 items-center text-muted-foreground hover:text-primary hover:underline"
                        >
                          Budaya: {program.culture.name}
                        </Link>
                      </div>
                      <Link
                        href={`/regenerasi/${program.slug}`}
                        className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        Lihat Detail
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {catalog.total_pages > 1 && (
              <nav
                aria-label="Navigasi halaman program regenerasi"
                className="flex flex-wrap items-center justify-between gap-3 pt-2"
              >
                <span className="stitch-mono text-xs text-muted-foreground">
                  Halaman {catalog.page} dari {catalog.total_pages}
                </span>
                <div className="flex items-center gap-2">
                  {catalog.page > 1 && (
                    <Link
                      href={buildPageHref(catalog.page - 1)}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border-strong bg-background px-4 text-sm font-semibold text-primary hover:bg-secondary"
                    >
                      Sebelumnya
                    </Link>
                  )}
                  {catalog.page < catalog.total_pages && (
                    <Link
                      href={buildPageHref(catalog.page + 1)}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border-strong bg-background px-4 text-sm font-semibold text-primary hover:bg-secondary"
                    >
                      Berikutnya
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
