import { userCataloguePhoto } from "@/features/discovery/user-catalogue-photos";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { UserCatalogCover } from "@/features/discovery/components/user-catalog-cover";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatShortWorkshopDate,
} from "@/features/experiences/engine";
import { workshopListQuerySchema } from "@/features/experiences/schemas";
import {
  listPublishedWorkshops,
  listUserWorkshopBookings,
} from "@/features/experiences/server/catalogue";

export const metadata: Metadata = {
  title: "Katalog Workshop | WARISAN",
  description:
    "Temukan dan reservasi pengalaman workshop budaya Nusantara secara terstruktur dengan pembayaran simulasi Midtrans Sandbox dan e-tiket QR.",
};

interface WorkshopCatalogPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function WorkshopCatalogPage({
  searchParams,
}: WorkshopCatalogPageProps) {
  const { profile } = await requirePageAccount("user");
  const rawParams = await searchParams;
  const parsed = workshopListQuerySchema.safeParse({
    q: firstParam(rawParams.q),
    category: firstParam(rawParams.category),
    region: firstParam(rawParams.region),
    culture: firstParam(rawParams.culture),
    price_type: firstParam(rawParams.price_type),
    availability: firstParam(rawParams.availability),
    date_from: firstParam(rawParams.date_from),
    date_to: firstParam(rawParams.date_to),
    sort: firstParam(rawParams.sort),
    page: firstParam(rawParams.page),
    page_size: 12,
  });

  const query = parsed.success
    ? parsed.data
    : workshopListQuerySchema.parse({});

  const client = await createRequestSupabaseClient();
  const [catalog, userBookings] = await Promise.all([
    listPublishedWorkshops(query, client),
    listUserWorkshopBookings(client, profile.id).catch(() => []),
  ]);

  const activeBookings = userBookings.filter(
    (b) =>
      b.status === "awaiting_payment" ||
      b.status === "confirmed" ||
      b.status === "completed",
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-catalog-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <UserCatalogCover
        title="Katalog Workshop Nusantara"
        description="Ikuti sesi praktik bersama pelaku budaya. Pilih jadwal, reservasi tempat, dan gunakan e-tiket untuk check-in."
        photo="/images/discovery/home-canting.webp"
      >
        <Badge className="border border-amber-300/40 bg-amber-400/15 text-amber-100">
          Pembayaran Simulasi — Midtrans Sandbox
        </Badge>
      </UserCatalogCover>

      {activeBookings.length > 0 && (
        <section
          aria-labelledby="reservasi-aktif-heading"
          className="grid gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="reservasi-aktif-heading"
              className="font-display text-lg font-bold text-primary"
            >
              Reservasi Workshop Anda ({activeBookings.length})
            </h2>
            <Link
              href="/aktivitas"
              className="ui-focus text-xs font-semibold text-primary underline"
            >
              Lihat Semua di Aktivitas Saya
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeBookings.slice(0, 3).map((booking) => (
              <Card key={booking.id} className="grid gap-2 bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>{formatBookingStatusLabel(booking.status)}</Badge>
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {formatShortWorkshopDate(booking.starts_at)}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-primary">
                  {booking.workshop_title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {formatRupiah(booking.total_price)} · {booking.organizer_name}
                </p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                  <Link
                    href={`/workshop/reservasi/${booking.id}`}
                    className="ui-focus text-primary underline"
                  >
                    Detail Reservasi
                  </Link>
                  {booking.ticket && (
                    <Link
                      href={`/workshop/tiket/${booking.ticket.id}`}
                      className="ui-focus text-primary underline"
                    >
                      Buka E-Tiket ({booking.ticket.ticket_code})
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Pencarian dan filter katalog workshop">
        <form
          method="get"
          action="/workshop"
          className="user-catalog-filters grid gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]"
        >
          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Cari Workshop
            </span>
            <input
              type="search"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder="Angklung, Batik, Saman, Bali..."
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Kategori
            </span>
            <select
              name="category"
              defaultValue={query.category ?? ""}
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="">Semua Kategori</option>
              {catalog.facets.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Wilayah
            </span>
            <select
              name="region"
              defaultValue={query.region ?? ""}
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="">Semua Wilayah</option>
              {catalog.facets.regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">Biaya</span>
            <select
              name="price_type"
              defaultValue={query.price_type}
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="all">
                Semua ({catalog.facets.total_free + catalog.facets.total_paid})
              </option>
              <option value="free">Gratis ({catalog.facets.total_free})</option>
              <option value="paid">
                Berbayar ({catalog.facets.total_paid})
              </option>
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Urutkan
            </span>
            <select
              name="sort"
              defaultValue={query.sort}
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="nearest">Jadwal Terdekat</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="title_asc">Nama A–Z</option>
            </select>
          </label>

          <div className="col-span-full flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                name="availability"
                value="available"
                defaultChecked={query.availability === "available"}
                className="size-4 accent-primary"
              />
              <span>Hanya sesi dengan kursi tersedia</span>
            </label>
            <button
              type="submit"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Terapkan Filter
            </button>
            <Link
              href="/workshop"
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Reset
            </Link>
            <span className="stitch-mono ml-auto text-xs text-muted-foreground">
              Menampilkan {catalog.items.length} dari {catalog.pagination.total}{" "}
              workshop
            </span>
          </div>
        </form>
      </section>

      {catalog.items.length === 0 ? (
        <Card className="grid gap-3 bg-surface-sage p-8 text-center">
          <h2 className="font-display text-lg font-bold text-primary">
            Tidak ada workshop yang cocok dengan filter Anda
          </h2>
          <p className="text-sm text-muted-foreground">
            Coba ubah kata kunci pencarian, kategori, wilayah, atau filter biaya
            untuk melihat seluruh katalog workshop budaya.
          </p>
          <div>
            <Link
              href="/workshop"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Tampilkan Semua Workshop
            </Link>
          </div>
        </Card>
      ) : (
        <section
          aria-label="Daftar workshop budaya"
          className="user-catalog-gallery grid gap-7 md:grid-cols-2"
        >
          {catalog.items.map((workshop) => {
            const photo = workshop.photo ?? userCataloguePhoto(workshop.slug);
            return (
              <article
                key={workshop.id}
                className="editorial-card flex flex-col overflow-hidden"
              >
                {photo ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={photo}
                      alt={workshop.photo_alt ?? ""}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] w-full flex-col justify-between bg-surface-warm p-5 text-primary">
                    <span className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {workshop.region}
                    </span>
                    <p className="font-display text-lg font-bold leading-snug text-primary">
                      {workshop.category}
                    </p>
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-primary text-primary-foreground">
                      {formatRupiah(workshop.price)}
                    </Badge>
                    <Badge>{workshop.demo_label}</Badge>
                  </div>

                  <div className="grid gap-1">
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {workshop.region} · {workshop.category} ·{" "}
                      {workshop.duration_hours} jam
                    </span>
                    <h2 className="font-display text-xl font-extrabold text-primary">
                      <Link
                        href={`/workshop/${workshop.slug}`}
                        className="ui-focus hover:underline"
                      >
                        {workshop.title}
                      </Link>
                    </h2>
                  </div>

                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {workshop.summary}
                  </p>

                  <dl className="mt-auto grid gap-1 border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex justify-between gap-2">
                      <dt>Penyelenggara</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {workshop.organizer.organization_name}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Jadwal Terdekat</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {workshop.next_session
                          ? formatShortWorkshopDate(
                              workshop.next_session.starts_at,
                            )
                          : "Belum dijadwalkan"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Ketersediaan</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {workshop.available_sessions} sesi ·{" "}
                        {workshop.total_remaining_seats} kursi tersisa
                      </dd>
                    </div>
                  </dl>

                  {workshop.payment_notice && (
                    <p className="stitch-mono text-[11px] text-muted-foreground">
                      {workshop.payment_notice}
                    </p>
                  )}

                  <div className="pt-1">
                    <Link
                      href={`/workshop/${workshop.slug}`}
                      className="ui-focus inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      Lihat Jadwal & Reservasi
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
